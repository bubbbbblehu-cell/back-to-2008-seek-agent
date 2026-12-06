import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createServer} from './server.mjs';

const staticFiles = {
  '/':['index.html','text/html; charset=utf-8'],
  '/styles.css':['styles.css','text/css; charset=utf-8'],
  '/chat-popup.js':['chat-popup.js','application/javascript; charset=utf-8'],
  '/chat-popup.css':['chat-popup.css','text/css; charset=utf-8'],
  '/meet.js':['meet.js','application/javascript; charset=utf-8'],
  '/app.js':['app.js','application/javascript; charset=utf-8'],
};
export function createDemoServer(options) {
  const app = createServer(options);
  const route = app.listeners('request')[0];
  app.removeAllListeners('request');
  app.on('request',async (req,res) => {
    const path = req.url.split('?')[0];
    const file = Object.hasOwn(staticFiles,path) ? staticFiles[path] : null;
    if (!file || !['GET','HEAD'].includes(req.method)) return route(req,res);
    try {
      const body = await readFile(new URL('./ui/' + file[0],import.meta.url));
      res.writeHead(200,{'Content-Type':file[1],'Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch { res.writeHead(500).end('页面未找到，请重新解压完整文件夹。'); }
  });
  return app;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const flag=process.argv.indexOf('--port');
  const port=Number((flag>=0&&process.argv[flag+1]) || process.env.DEMO_PORT || process.env.PORT || 8790);
  createDemoServer().listen(port,'127.0.0.1',()=>console.log('打开浏览器：http://127.0.0.1:' + port));
}
