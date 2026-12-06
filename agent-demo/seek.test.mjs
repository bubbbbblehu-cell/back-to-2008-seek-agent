import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from './server.mjs';
import {liveDecision} from './seek.mjs';
const memory = '小时候玩过灰色水泥大象滑梯';
async function fixture(t, options = {}) {
  const server = createServer({mode:'mock', ...options});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return async (input) => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + '/api/seek', {
      method:'POST',headers:{'Content-Type':'application/json'},body:typeof input === 'string' ? input : JSON.stringify(input)
    });
    return {status:r.status,mode:r.headers.get('x-seek-mode'),...await r.json()};
  };
}
test('ambiguous slide → question → lakeside demo',async t => {
  const post = await fixture(t);
  const first = await post({memory,answers:[]});
  assert.equal(first.mode,'mock'); assert.equal(first.action,'ask');
  const next = await post({memory,answers:[{question:first.question,answer:'有湖的公园'}]});
  assert.equal(next.status,200); assert.equal(next.action,'found'); assert.deepEqual(next.clueIds,['DEMO-01']);
});
test('two inconclusive replies stop',async t => {
  const post = await fixture(t); const answers = [];
  for (const answer of ['不记得','不知道']) {
    const r = await post({memory,answers}); assert.equal(r.action,'ask'); answers.push({question:r.question,answer});
  }
  assert.equal((await post({memory,answers})).action,'not_found');
});
test('distinctive courtyard directly matches',async t => {
  const post = await fixture(t);
  assert.deepEqual((await post({memory:memory+'，在家属院晾衣场',answers:[]})).clueIds,['DEMO-02']);
});
test('blank, malformed and excessive history',async t => {
  const post = await fixture(t);
  for (const input of ['{',{memory:' ',answers:[]},{memory,answers:Array(3).fill({question:'?',answer:''})}])
    assert.equal((await post(input)).status,400);
});
test('invented ID after retrieval rejected',async t => {
  const post = await fixture(t,{decide:({hits}) => hits ? {action:'found',clueIds:['foreign']} : {action:'search_clues'}});
  assert.equal((await post({memory:memory+'，湖边',answers:[]})).action,'not_found');
});
test('found without retrieval rejected',async t => {
  const post = await fixture(t,{decide:() => ({action:'found',clueIds:['DEMO-01']})});
  assert.equal((await post({memory,answers:[]})).action,'not_found');
});
test('live adapter rejects malformed assistant JSON',async t => {
  t.mock.method(globalThis,'fetch',async () => ({ok:true,json:async () => ({choices:[{message:{content:'{'}}]})}));
  // credentials are dummy and used only with the stub
  const env = {...process.env}; t.after(() => {process.env=env});
  process.env.OPENAI_API_KEY='unit-test'; process.env.OPENAI_MODEL='stub';
  await assert.rejects(liveDecision(new AbortController().signal)({input:{memory,answers:[]}}),SyntaxError);
});
test('upstream failure returns 502',async t => {
  const post = await fixture(t,{decide:() => {throw Error('unavailable')}});
  const r = await post({memory,answers:[]}); assert.equal(r.status,502); assert.equal(r.action,'not_found');
});
test('deadline returns 504',async t => {
  const post = await fixture(t,{timeoutMs:15,decide:() => new Promise(() => {})});
  assert.equal((await post({memory,answers:[]})).status,504);
});

test('in the slide room a location-only recollection can return a clue immediately',async t => {
  const post = await fixture(t);
  const input = {memory:'好像在一个有湖的公园',answers:[],roomId:'elephant-slide'};
  assert.deepEqual((await post(input)).clueIds,['DEMO-01']);
  assert.equal((await post({...input,roomId:null})).action,'ask');
  assert.equal((await post({...input,roomId:'screen'})).status,400);
  assert.notEqual((await post({...input,memory:'不是大象滑梯，在有湖的公园'})).action,'found');
  assert.notEqual((await post({...input,memory:'找喷泉，在有湖的公园'})).action,'found');
});
