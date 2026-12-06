(()=>{'use strict';
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
const button=(text,callback,cls)=>{const el=make('button',text,cls);el.type='button';el.addEventListener('click',callback);return el};
const roomNames={'elephant-slide':'大象滑梯',screen:'老影视剧',keepsakes:'童年旧物'};
function mount({base='',seekRoomId='elephant-slide',rooms=()=>Object.entries(roomNames).map(([id,name])=>({id,name})),onRoom=()=>{},onEvidence=()=>{}}={}){
 const dlg=make('dialog',null,'memory-chat');
 const head=make('header',null,'mc-top'), label=make('div'), title=make('h2'), mode=make('span','等待开始','mc-mode');
 title.id='mc-title-'+(document.querySelectorAll('.memory-chat').length+1);dlg.setAttribute('aria-labelledby',title.id);
 label.append(title,mode);
 const exit=button('关闭',()=>dlg.close(),'mc-plain');head.append(label,exit);
 const log=make('div',null,'mc-log');log.setAttribute('role','log');log.setAttribute('aria-label','对话记录');
 const form=make('form',null,'mc-form'), input=make('input'), submit=make('button','发送','mc-send');
 input.setAttribute('aria-label','写下你的回答');input.placeholder='写下一句话';input.maxLength=300;submit.type='submit';form.append(input,submit);
 const foot=make('div',null,'mc-foot'), wander=button('先自己逛逛',()=>dlg.close(),'mc-plain'), sample=button('试一个示例',()=>{if(!state)return;const example=state.kind==='guide'?'记得放学后的那一刻':'小时候玩过灰色水泥大象滑梯';if(!state.memory){state.sample=true;send(example)}else{input.focus()}},'mc-plain'), again=button('重新开始',()=>start(state.kind),'mc-plain');
 foot.append(wander,sample,again);
 dlg.append(head,log,form,foot);document.body.append(dlg);
 let state=null,ticket=0,lastFocus=null;const current=()=>state?.kind;
 function append(text,who='bot'){const msg=make('p',text,'mc-msg mc-'+who);log.append(msg);log.scrollTop=log.scrollHeight;return msg}
 function actions(rows){
   const row=make('div',null,'mc-actions');
   for(const [text,action] of rows)row.append(button(text,action,'mc-action'));
   if(row.childElementCount){log.append(row);log.scrollTop=log.scrollHeight}
 }
 function done(ended){state.ended=ended;input.disabled=ended;submit.disabled=ended;sample.hidden=Boolean(state.memory)}
 function start(which){
  ticket++;state={kind:which,memory:'',answers:[],question:null,busy:false,ended:false,sample:false};
  title.textContent=which==='guide'?'走廊引导员':'滑梯寻物员';mode.textContent='等待开始';log.replaceChildren();
  append(which==='guide'?'有哪一幕忽然想起来了？不用讲完整，说一个小细节就好。':'你还记得它旁边有什么吗？说一个就行。');
  input.placeholder=which==='seek'?'比如：好像在一个有湖的公园':'写下一句话';
  input.value='';done(false);
 }
 function open(which){
  if(!dlg.open){lastFocus=document.activeElement;dlg.showModal()}
  if(!state||current()!==which)start(which);
  if(!input.disabled)input.focus();
 }
 dlg.addEventListener('close',()=>{if(lastFocus?.isConnected&&lastFocus.getClientRects().length)lastFocus.focus()});
 function finish(text,items=[]){append(text);done(true);actions(items)}
 async function run(){
  if(state.busy||state.ended)return;
  const s=state,index=++ticket,which=s.kind;s.busy=true;input.disabled=true;submit.disabled=true;
  let status=append('正在翻找…','wait');
  try{
   const payload={memory:s.memory,answers:s.answers};payload.roomId=which==='guide'?null:seekRoomId;
   const r=await fetch(base+'/api/'+which,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const j=await r.json();if(!r.ok)throw Error(j.message||'后端暂时没回答。');
   if(index!==ticket)return;
   status.remove();mode.textContent=r.headers.get(which==='guide'?'X-Guide-Mode':'X-Seek-Mode')==='live'?'真实模型':'模拟联调';
   const displayRooms=()=>rooms().filter(x=>Object.hasOwn(roomNames,x.id)||/^[a-z][a-z0-9-]{0,39}$/.test(x.id));
   const links=arr=>arr.map(x=>['进入「'+x.name+'」',()=>{dlg.close();onRoom(x.id)}]);
   if(j.action==='ask'&&typeof j.question==='string'){
     s.question=j.question;append(j.question);done(false);
     if(s.sample&&mode.textContent==='模拟联调'){
       const choices=which==='guide'?['下课玩的滑梯','动画片的片尾曲','双层文具盒','记不清']:['有湖的公园','家属院晾衣场','记不清'];
       actions(choices.map(v=>[v,()=>send(v)]));
     }
   }else if(j.action==='recommend'&&which==='guide'){
     const next=displayRooms().find(x=>x.id===j.roomId);
     finish(j.reason||'这间房可能和你的记忆有关。',links(next?[next]:displayRooms()));
   }else if(j.action==='choose'&&which==='guide'){
     finish(j.message||'现在还不好判断，你可以自己选。',links(displayRooms()));
   }else if(j.action==='found'&&which==='seek'){
     const ids=Array.isArray(j.clueIds)?j.clueIds.filter(x=>typeof x==='string'&&/^[A-Za-z0-9-]+$/.test(x)):[];
     finish(j.message||'找到一条候选线索。',ids.map(id=>['查看线索 '+id,()=>{dlg.close();onEvidence(id)}]));
   }else finish(j.message||'线索还不够，我先不猜。');
  }catch(e){
   if(index!==ticket)return;
   status.remove();append(e instanceof TypeError?'没连到后端。确认服务已运行，再重试。':e.message,'error');
   done(true);actions([['重试这一步',()=>{done(false);run()}]]);
  }finally{
   if(index===ticket){s.busy=false;if(!s.ended){input.disabled=false;submit.disabled=false;if(dlg.open)input.focus()}}
  }
 }
 function send(str){
  if(!state||state.busy||state.ended||!str.trim())return;
  for(const a of log.querySelectorAll('.mc-actions'))a.remove();
  const msg=str.trim();input.value='';append(msg,'human');
  if(!state.memory)state.memory=msg;
  else if(state.question){state.answers.push({question:state.question,answer:msg});state.question=null}
  else return;
  sample.hidden=true;run();
 }
 form.addEventListener('submit',e=>{e.preventDefault();send(input.value)});
 return {openGuide:()=>open('guide'),openSeek:()=>open('seek'),resetSeek:()=>{if(current()==='seek'){if(dlg.open)dlg.close();start('seek')}}};
}
window.MemoryChat={mount};
})();
