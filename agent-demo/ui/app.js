'use strict';
const $ = id => document.getElementById(id);
const info = {
 'elephant-slide':{n:'01',name:'大象滑梯',description:'小朋友都跑到滑梯那边去了。'},
 'screen':{n:'02',name:'老影视剧',description:'电视亮了。翻翻当年看过的故事。'},
 'keepsakes':{n:'03',name:'童年旧物',description:'抽屉拉开了。弹珠、铁皮青蛙，还有双层文具盒。'},
};
const mk=(name,text,cls)=>{const z=document.createElement(name);if(text!==undefined)z.textContent=text;if(cls)z.className=cls;return z};
function btn(text,fn,cls='secondary'){const b=mk('button',text,cls);b.type='button';b.addEventListener('click',fn);return b}
let active=null,nav=0;
async function request(path,payload){
 const response=await fetch(path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:undefined);
 const body=await response.json();
 if(!response.ok)throw Error(typeof body.message==='string'?body.message:'没能完成这次请求，请重试。');
 return {body,mode:response.headers.get(path==='/api/guide'?'X-Guide-Mode':'X-Seek-Mode')};
}
const chat=window.MemoryChat.mount({
 seekRoomId:'elephant-slide',
 onEvidence:id=>{const record=$('archive-'+id);if(record){record.focus({preventScroll:true});record.scrollIntoView({block:'center'})}},
});
$('open-seek').addEventListener('click',chat.openSeek);
$('see-clues').addEventListener('click',()=>{
 const archive=$('room-archive');archive.focus({preventScroll:true});archive.scrollIntoView({block:'start'});
});
const interestKey=()=> 'memory-station-2008:'+active;
let transientInterest={};
function marked(){try{return localStorage.getItem(interestKey())==='1'}catch{return Boolean(transientInterest[active])}}
function showInterest(){
 const yes=marked();$('interest').setAttribute('aria-pressed',String(yes));
 $('interest').textContent=yes?'已记下意向 · 可撤回':'我也想一起去找';
 $('interest-note').textContent=yes?'已在本机记下，不会通知别人。':'只记录在这台设备，不会发消息或安排见面。';
}
$('interest').addEventListener('click',()=>{
 if(!active)return;
 const yes=marked();
 try{if(yes)localStorage.removeItem(interestKey());else localStorage.setItem(interestKey(),'1')}catch{transientInterest[active]=!yes}
 showInterest()
});
const wake=$('wake-chat');
wake.addEventListener('cancel',event=>event.preventDefault());
function showOpening(){
 window.showMeet(false);nav++;active=null;chat.resetSeek();$('room-view').hidden=true;
 if(!wake.open)wake.showModal();
}
function showItem(x){
 const card=mk('article',undefined,'item');
 if(/^[A-Za-z0-9-]+$/.test(x.id)){card.id='archive-'+x.id;card.tabIndex=-1;}
 card.append(mk('small',x.id+' · 演示资料'),mk('p',x.description));
 return card;
}
async function showRoom(id){
 window.showMeet(id==='elephant-slide');
 document.querySelector('.interest-wrap').hidden=id==='elephant-slide';
 const key=++nav;active=id;chat.resetSeek();
 if(wake.open)wake.close();$('room-view').hidden=false;$('room-title').textContent=info[id].name;
 $('room-index').textContent='ROOM '+info[id].n;$('room-description').textContent=info[id].description;
 $('room-art').setAttribute('href','#'+id);
 $('seek-panel').hidden=id!=='elephant-slide';
 $('archive-title').textContent=id==='elephant-slide'?'滑梯线索':'房间档案';
 $('items').replaceChildren(mk('p','打开档案中…','muted'));showInterest();
 window.scrollTo(0,0);$('room-title').focus({preventScroll:true});
 try{const {body}=await request('/api/rooms/'+encodeURIComponent(id));
   if(key!==nav)return;
   const room=body.room||body;
   $('room-title').textContent=room.name||$('room-title').textContent;
   $('items').replaceChildren();
   if((room.items||[]).length)for(const it of room.items)$('items').append(showItem(it));
   else $('items').append(mk('p','还没有陈列的资料，可以先向寻物员描述你记得的滑梯。','muted'));
 }catch{if(key===nav)$('items').replaceChildren(mk('p','房间档案暂时打不开。','muted'),btn('重试',()=>showRoom(id)))}
}
function route(){const id=location.hash.match(/^#room\/([a-z-]+)$/)?.[1];if(id&&Object.hasOwn(info,id))showRoom(id);else showOpening()}
document.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',()=>{location.hash='';window.scrollTo(0,0)}));
window.addEventListener('hashchange',route);
route();
