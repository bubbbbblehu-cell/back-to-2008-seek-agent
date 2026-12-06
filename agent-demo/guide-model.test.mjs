import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from './server.mjs';

test('credentialed lobby uses model transport', async t => {
  // node --test isolates each test file in its own process.
  process.env.OPENAI_API_KEY = 'stub-key';
  process.env.OPENAI_MODEL = 'stub-model';
  let output;
  let sent;
  const server = createServer({mode:'mock',guideRequest:async (url,options) => {
    assert.equal(url,'https://api.openai.com/v1/chat/completions');
    const body = JSON.parse(options.body);
    assert.equal(body.model,'stub-model');
    sent = JSON.parse(body.messages[1].content);
    return {ok:true,json:async () => ({choices:[{message:{content:output}}]})};
  }});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const memory = '放学后的那一刻';
  const answers = [{question:'记得什么？',answer:'片尾曲'}];
  async function post(history = []) {
    const res = await fetch('http://127.0.0.1:'+server.address().port+'/api/guide',{
      method:'POST',body:JSON.stringify({memory,answers:history,roomId:'keepsakes',extra:'ignored'})
    });
    assert.equal(res.headers.get('x-guide-mode'),'live');
    return {status:res.status,...await res.json()};
  }
  await t.test('ask on first turn only',async () => {
    output = JSON.stringify({action:'ask',question:'当时看到什么？'});
    assert.equal((await post()).question,'当时看到什么？');
    assert.equal((await post(answers)).action,'choose');
  });
  await t.test('recommend using catalog and whitelisted session fields',async () => {
    output = JSON.stringify({action:'recommend',roomId:'screen',reason:'你记得的是片尾曲。'});
    const r = await post(answers);
    assert.equal(r.action,'recommend'); assert.equal(r.roomId,'screen');
    assert.deepEqual(sent.session,{memory,answers,roomId:'keepsakes'});
    assert.deepEqual(sent.rooms.map(r=>r.id),['elephant-slide','screen','keepsakes']);
  });
  await t.test('unknown ID and browse return local room choices',async () => {
    for (const decision of [{action:'recommend',roomId:'outside',reason:'test'},{action:'browse',rooms:['outside']}]) {
      output = JSON.stringify(decision);
      const r = await post();
      assert.equal(r.action,'choose'); assert.deepEqual(r.rooms,sent.rooms);
    }
  });
  await t.test('malformed model decisions fail without mock fallback',async () => {
    for (output of ['{','{"action":"redirect"}','{"action":"recommend","roomId":"screen"}']) {
      assert.equal((await post()).status,502);
    }
  });
});
