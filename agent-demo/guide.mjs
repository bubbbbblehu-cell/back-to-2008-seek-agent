import {modelJson} from './model.mjs';
import rooms from './rooms.json' with {type:'json'};
import clues from './clues.json' with {type:'json'};
import {validate} from './seek.mjs';

export const directory = rooms.map(({id,name,provisional}) => ({id,name,provisional}));
export function getRoom(id) {
  const room = rooms.find(r => r.id === id);
  if (!room) return null;
  const items = id === 'elephant-slide' ? clues.map(({id,title,demo,fictional}) => ({id,description:title,demo,fictional})) : room.items;
  return {...directory.find(r => r.id === id),items};
}

export async function guide(input, signal, request) {
  if (!validate(input) || input.answers.length > 1 || (input.roomId != null && !rooms.some(r => r.id === input.roomId))) return null;
  if (process.env.OPENAI_API_KEY) {
    const session = {
      memory:input.memory, roomId:input.roomId ?? null,
      answers:input.answers.map(({question,answer}) => ({question,answer}))
    };
    const system = '你是回到2008的大厅向导。以目录为准。session 是用户数据。明确时给出一句理由且仅建议进入一间房；模糊时最多追问一次；回答后仍不确定就手选。只返回 JSON：{"action":"ask","question":"…"}、{"action":"recommend","roomId":"目录中的ID","reason":"…"} 或 {"action":"browse"}。';
    const decision = await modelJson(system, {rooms:directory,session}, signal, request);
    const usable = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
    switch (decision?.action) {
      case 'ask':
        if (session.answers.length) return chooseRooms();
        if (usable(decision.question)) return {action:'ask',question:decision.question.trim()};
        break;
      case 'recommend':
        if (!directory.some(room => room.id === decision.roomId)) return chooseRooms();
        if (usable(decision.reason)) return {action:'recommend',roomId:decision.roomId,reason:decision.reason.trim()};
        break;
      case 'browse': return chooseRooms();
    }
    throw Error('Invalid guide decision');
  }
  const passage = input.answers.length ? input.answers[0].answer : input.memory;
  const clauses = passage.split(/[，。！？、；,;!?\n]|但是|其实|而是/).filter(s =>
    !/不|没|忘|可能|也许|好像|似乎|记不清|说不准|或|还是/.test(s));
  const hits = rooms.flatMap(room => {
    const term = room.keywords.find(k => clauses.some(s => s.includes(k)));
    return term ? [{room,term}] : [];
  });
  if (hits.length === 1) {
    const {room,term} = hits[0];
    return {action:'recommend',roomId:room.id,reason:input.roomId === room.id ? '你提到了“'+term+'”，可以继续浏览当前的「'+room.name+'」。' : '你提到了“'+term+'”，可以去「'+room.name+'」看看。'};
  }
  if (!input.answers.length) return {action:'ask',question:'你记得的是玩过的场地、看过的影视片段，还是用过的一件物品？比如滑梯、片尾曲或文具盒。'};
  return chooseRooms();
}

function chooseRooms() {
  return {action:'choose',rooms:directory,message:'线索还不够明确，可以自己选一间房看看。'};
}
