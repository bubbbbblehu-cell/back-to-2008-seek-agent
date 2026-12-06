import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createDemoServer} from './demo.mjs';
test('same-origin page and three-room flows work through one process',async t=>{
 const server=createDemoServer().listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port;
 const open=p=>fetch(base+p);
 const post=async(p,x)=>(await fetch(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)})).json();
 const html=await open('/');
 assert.equal(html.status,200);
 const welcome=await html.text();
 const dialog=welcome.match(/<dialog[^>]*id="wake-chat"[^>]*>([\s\S]*?)<\/dialog>/)?.[1];
 assert.ok(dialog);
 assert.match(dialog,/class="mc-msg mc-bot">Hi，你醒啦。现在是 2008 年。想先干嘛？<\/p>/);
 for(const id of ['elephant-slide','screen','keepsakes'])assert.ok(dialog.includes('href="#room/'+id+'"'));
 assert.doesNotMatch(welcome,/id="lobby"/);
 assert.doesNotMatch(welcome,/open-guide|你还记得什么/);
 assert.match((await open('/app.js')).headers.get('Content-Type'),/javascript/);
 assert.match((await open('/styles.css')).headers.get('Content-Type'),/text\/css/);
 const {rooms}=await (await open('/api/rooms')).json();
 assert.equal(rooms.length,3);
 for(const {id} of rooms){let r=await (await open('/api/rooms/'+id)).json();assert.ok(r.items.length>0)}
 const memory='记得放学后的那一刻';
 const first=await post('/api/guide',{memory,answers:[],roomId:null});
 assert.equal(first.action,'ask');
 for(const [answer,id] of [['动画片的片尾曲','screen'],['下课玩的滑梯','elephant-slide'],['双层文具盒','keepsakes']]){
   const next=await post('/api/guide',{memory,answers:[{question:first.question,answer}],roomId:null});
   assert.equal(next.action,'recommend');assert.equal(next.roomId,id);
 }
 const slide='小时候玩过灰色水泥大象滑梯';
 const ask=await post('/api/seek',{memory:slide,answers:[]});
 assert.equal(ask.action,'ask');
 const found=await post('/api/seek',{memory:slide,answers:[{question:ask.question,answer:'有湖的公园'}]});
 assert.equal(found.action,'found');
 assert.ok(found.clueIds.includes('DEMO-01'));
});
