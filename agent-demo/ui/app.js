'use strict';
const $ = id => document.getElementById(id);
const info = {
 'elephant-slide':{n:'01',caption:'一起找一座快要记不清的滑梯。',description:'有人记得湖，有人记得家属院的晾衣场。你还记得滑梯旁边有什么吗？',suggest:'下课玩的滑梯'},
 'screen':{n:'02',caption:'那些放学后听过的片尾曲。',description:'坐到旧电视机前，翻翻当年差点忘掉的故事。',suggest:'动画片的片尾曲'},
 'keepsakes':{n:'03',caption:'翻开从前装过宝贝的小盒子。',description:'弹珠、铁皮青蛙，还有你的双层文具盒。',suggest:'双层文具盒'},
};
const mk=(name,text,cls)=>{const z=document.createElement(name);if(text!==undefined)z.textContent=text;if(cls)z.className=cls;return z};
function btn(text,fn,cls='secondary'){const b=mk('button',text,cls);b.type='button';b.addEventListener('click',fn);return b}
const ns='http://www.w3.org/2000/svg';
function art(id){const s=document.createElementNS(ns,'svg'),u=document.createElementNS(ns,'use');s.setAttribute('aria-hidden','true');u.setAttribute('href','#'+id);s.append(u);return s}
let catalog=[],active=null,nav=0;
async function request(path,payload){
 const response=await fetch(path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:undefined);
 const body=await response.json();
 if(!response.ok)throw Error(typeof body.message==='string'?body.message:'没能完成这次请求，请重试。');
 return {body,mode:response.headers.get(path==='/api/guide'?'X-Guide-Mode':'X-Seek-Mode')};
}
const chat=window.MemoryChat.mount({
 rooms:()=>catalog,
 onRoom:id=>{location.hash='room/'+id},
 onEvidence:id=>{const record=$('archive-'+id);if(record){record.focus({preventScroll:true});record.scrollIntoView({block:'center'})}},
});
$('open-guide').addEventListener('click',chat.openGuide);
$('open-seek').addEventListener('click',chat.openSeek);
async function listRooms(){
 try{
   const {body}=await request('/api/rooms');
   catalog=body.rooms.filter(r=>info[r.id]);
   $('rooms').replaceChildren();
   for(const r of catalog){
     const node=btn('',()=>location.hash='room/'+r.id,'roomcard');
     const label=mk('span',undefined,'roomlabel');
     label.append(mk('span','ROOM '+info[r.id].n+(r.provisional?' · 暂名':''),'eyebrow'),mk('strong',r.name),mk('small',info[r.id].caption));
     node.append(art(r.id),label);$('rooms').append(node);
   }
 }catch{
   $('rooms').replaceChildren(mk('p','读不到房间目录。请确认联调服务在运行。','error'),btn('重试目录',listRooms));
 }
}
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
function showLobby(){
 nav++;active=null;chat.resetSeek();$('lobby').hidden=false;$('room-view').hidden=true;
}
function showItem(x){
 const card=mk('article',undefined,'item');
 if(/^[A-Za-z0-9-]+$/.test(x.id)){card.id='archive-'+x.id;card.tabIndex=-1;}
 card.append(mk('small',x.id+' · 演示资料'),mk('p',x.description));
 return card;
}
async function showRoom(id){
 const key=++nav;active=id;chat.resetSeek();
 $('lobby').hidden=true;$('room-view').hidden=false;$('room-title').textContent=catalog.find(r=>r.id===id)?.name||'房间档案';
 $('room-index').textContent='ROOM '+info[id].n;$('room-description').textContent=info[id].description;
 $('room-art').setAttribute('href','#'+id);
 $('seek-panel').hidden=id!=='elephant-slide';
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
function route(){const id=location.hash.match(/^#room\/([a-z-]+)$/)?.[1];if(id&&info[id])showRoom(id);else showLobby()}
document.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',()=>{location.hash='';window.scrollTo(0,0)}));
window.addEventListener('hashchange',route);
listRooms().then(route);
