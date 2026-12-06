import test from 'node:test';
import assert from 'node:assert/strict';
import {createEncounter} from './encounter.mjs';

test('opt-in, thin evidence, explicit conflicts and withdrawal',async()=>{
  const api=createEncounter();
  const join=async memory=>(await api({action:'join',memory,optIn:true})).body;
  assert.equal((await api({action:'join',memory:'湖边',optIn:false})).status,400);
  const a=await join('湖边的小亭子'), b=await join('童年滑梯');
  assert.equal(b.state,'unmatched');
  const c=await join('湖边，没有小亭子'); assert.equal(c.state,'unmatched');
  await api({action:'leave'},c.token);
  const d=await join('湖边'); assert.equal(d.state,'ask');
  assert.equal((await api({action:'answer',answer:'no'},d.token)).body.state,'unmatched');
  assert.equal((await api({action:'search'},d.token)).body.state,'unmatched');
  await api({action:'leave'},d.token);
  const e=await join('湖边小亭子'); assert.equal(e.state,'suggest');
  assert.equal((await api({action:'agree',proposal:e.proposal},b.token)).status,409);
  assert.equal((await api({action:'agree',proposal:e.proposal},e.token)).body.activity,undefined);
  await api({action:'leave'},a.token);
  assert.equal((await api({action:'agree',proposal:e.proposal},e.token)).status,409);
  assert.equal((await api({action:'status'},e.token)).body.state,'unmatched');
  assert.equal((await api({action:'status'},a.token)).status,401);
});

test('shared play is explicitly an experience',async()=>{
  const api=createEncounter();
  for (const memory of ['小时候倒着滑','我也倒着滑']) {
    const {body}=await api({action:'join',optIn:true,memory});
    if (memory.includes('也')) {assert.equal(body.state,'suggest');assert.match(body.message,/玩法/);}
  }
});

test('live adapter can remove evidence and cannot invent evidence or agreement',async t=>{
  const saved={...process.env};t.after(()=>{process.env=saved});
  process.env.OPENAI_API_KEY='stub';process.env.OPENAI_MODEL='stub';
  const api=createEncounter({request:async()=>({ok:true,json:async()=>({choices:[{message:{content:'{"confirmed":["湖边","石桥"],"agreed":true}'}}]})})});
  for (let i=0;i<2;i++) {
    const {body}=await api({action:'join',memory:'湖边小亭子',optIn:true});
    assert.equal(body.state,'unmatched');assert.equal(body.activity,undefined);
  }
});

test('fictional demos are isolated from real participation and consent', async () => {
  const api = createEncounter();
  const {body:real} = await api({action:'join',memory:'滑梯在湖边的小亭子旁',optIn:true});
  const {body:lake} = await api({action:'start_demo',example:'lake'},real.token);
  assert.equal(lake.demo,true);
  assert.match(lake.question,/小亭子/);
  assert.equal((await api({action:'search'},real.token)).body.state,'unmatched');
  assert.equal((await api({action:'answer',answer:'no'},lake.token)).body.state,'unmatched');

  const {body:retry} = await api({action:'start_demo',example:'lake'},lake.token);
  assert.equal((await api({action:'status'},lake.token)).status,401);
  const {body:match} = await api({action:'answer',answer:'yes'},retry.token);
  assert.equal(match.state,'suggest');
  assert.equal(match.activity,undefined);
  assert.equal((await api({action:'agree',proposal:match.proposal},retry.token)).status,409);
  assert.equal((await api({action:'complete_demo',proposal:match.proposal},real.token)).status,409);
  const {body:completed} = await api({action:'complete_demo',proposal:match.proposal},retry.token);
  assert.equal(completed.state,'demo_complete');
  assert.match(completed.activity,/旧照片/);
  await api({action:'leave'},retry.token);
  assert.equal((await api({action:'status'},real.token)).body.state,'unmatched');

  for (const example of ['courtyard','backwards']) {
    const {body} = await api({action:'start_demo',example});
    assert.equal(body.state,'suggest');
    assert.equal(body.demo,true);
    assert.ok(body.icebreaker);
  }
  assert.equal((await api({action:'start_demo',example:'unknown'})).status,400);
});
