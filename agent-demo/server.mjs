import {directory, getRoom, guide} from './guide.mjs';
import {createEncounter} from './encounter.mjs';
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {validate, seek, fail, liveDecision, mockDecision} from './seek.mjs';

export function createServer({mode = process.env.SEEK_MODE || 'mock', decide, guideRequest, meetRequest, timeoutMs = 8000} = {}) {
  if (!['mock','live'].includes(mode)) throw Error('Unknown SEEK_MODE');
  const encounter=createEncounter({request:meetRequest,timeoutMs});
  return http.createServer(async (req,res) => {
    if (req.url === '/api/guide') res.setHeader('X-Guide-Mode',process.env.OPENAI_API_KEY ? 'live' : 'mock');
    const send = (status,data) => {
      res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','X-Seek-Mode':mode,'Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    };
    const invalid = message => ({action:'not_found',message});
    if (req.url === '/api/rooms' || req.url.startsWith('/api/rooms/')) {
      if (req.method !== 'GET') return send(405,invalid('请使用 GET。'));
      if (req.url === '/api/rooms') return send(200,{rooms:directory});
      const room = getRoom(req.url.slice('/api/rooms/'.length));
      return room ? send(200,room) : send(404,invalid('房间不存在。'));
    }
    if (req.url !== '/api/meet' && req.url !== '/api/guide' && req.url !== '/api/seek') return send(404,invalid('路径不存在。'));
    if (req.method !== 'POST') return send(405,invalid('请使用 POST。'));
    let input;
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 65536) return send(413,invalid('请求过大。'));
        chunks.push(chunk);
      }
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch { return send(400,invalid('请求需要有效 JSON。')); }
    if (req.url === '/api/meet') {
      res.setHeader('X-Meet-Mode',process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL ? 'live':'mock');
      try {
        const token = req.headers.authorization?.match(/^Bearer ([a-f0-9-]+)$/)?.[1];
        const result = await encounter(input,token);
        return send(result.status,result.body);
      } catch { return send(503,{message:'暂时无法判断细节，请稍后重试。'}); }
    }
    const isGuide = req.url === '/api/guide';
    if (!isGuide) {
      if (!validate(input) || (input.roomId != null && input.roomId !== 'elephant-slide')) return send(400,invalid('请提供非空记忆和最多两轮问答。'));
      input = {memory:input.memory,answers:input.answers.map(({question,answer}) => ({question,answer})),roomId:input.roomId};
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const result = await Promise.race([
        isGuide ? guide(input, controller.signal, guideRequest) : seek(input, decide || (mode === 'mock' ? mockDecision : liveDecision(controller.signal))),
        new Promise((_,reject) => controller.signal.addEventListener('abort', () => reject(Error('Timeout')), {once:true}))
      ]);
      if (!result) return send(400,invalid('请提供非空描述、最多一轮入口问答及有效房间编号。'));
      send(200,result);
    } catch { send(controller.signal.aborted ? 504 : 502,fail()); }
    finally { clearTimeout(timer); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 8787);
  createServer().listen(port,'127.0.0.1', () => console.log('Seek listening on 127.0.0.1:' + port + ' (' + (process.env.SEEK_MODE || 'mock') + ')'));
}
