import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from './server.mjs';

test('three-room HTTP guide and browsing', async t => {
  const server = createServer({mode:'mock'});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:'+server.address().port+'/api/';
  const post = input => fetch(base+'guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  const memory = '记得放学后的那一刻';
  const first = await (await post({memory,answers:[]})).json();
  assert.equal(first.action,'ask');
  for (const [answer,id] of [['下课玩的滑梯','elephant-slide'],['动画片的片尾曲','screen'],['双层文具盒','keepsakes']]) {
    await t.test('same initial memory leads to '+id,async () => {
      const next = await (await post({memory,answers:[{question:first.question,answer}]})).json();
      assert.equal(next.action,'recommend'); assert.equal(next.roomId,id); assert.ok(next.reason);
    });
  }
  await t.test('clear input directly recommends, same room acknowledged',async () => {
    const r = await (await post({memory:'小时候爱看的电视剧',roomId:'screen',answers:[]})).json();
    assert.equal(r.action,'recommend'); assert.equal(r.roomId,'screen'); assert.match(r.reason,/留在这儿/);
  });
  await t.test('unresolved, mixed or tentative reply offers manual selection',async () => {
    for (const answer of ['记不清','可能是电视剧','滑梯和文具盒']) {
      const r = await (await post({memory,answers:[{question:first.question,answer}]})).json();
      assert.equal(r.action,'choose'); assert.equal(r.rooms.length,3);
    }
  });
  await t.test('manual browsing works for every room',async () => {
    const {rooms} = await (await fetch(base+'rooms')).json(); assert.equal(rooms.length,3);
    for (const r of rooms) {
      const detail = await (await fetch(base+'rooms/'+r.id)).json();
      assert.equal(detail.id,r.id); assert.ok(detail.items.length>0);
      assert.ok(detail.items.every(i => i.id && i.demo && i.fictional && i.description));
    }
    assert.equal((await fetch(base+'rooms/unknown')).status,404);
  });
  await t.test('invalid room and excessive guide history rejected',async () => {
    assert.equal((await post({memory,roomId:'unknown',answers:[]})).status,400);
    assert.equal((await post({memory,answers:Array(2).fill({question:'?',answer:''})})).status,400);
  });
});
