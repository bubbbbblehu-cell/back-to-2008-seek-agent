import test from 'node:test';
import assert from 'node:assert/strict';
import {guide} from './guide.mjs';
test('a sunlit nap is acknowledged rather than classified, and a vague reply can browse',async()=>{
 const prior=process.env.OPENAI_API_KEY;delete process.env.OPENAI_API_KEY;
 try{
   const memory='小时候午觉起来，看见太阳照在房间里';
   const first=await guide({memory,answers:[]});
   assert.equal(first.action,'ask');
   assert.match(first.question,/午睡.*光照在哪儿/);
   assert.doesNotMatch(first.question,/影视|文具盒|滑梯|还是/);
   const next=await guide({memory,answers:[{question:first.question,answer:'只记得阳光'}]});
   assert.equal(next.action,'choose');
   const skip=await guide({memory:'我只是分享一下，想自己逛逛',answers:[]});
   assert.equal(skip.action,'choose');
 }finally{if(prior!==undefined)process.env.OPENAI_API_KEY=prior}
});
