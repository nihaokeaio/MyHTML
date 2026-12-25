// Local-only browser checks. Fault injection never enters the built page.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const injection = `
const nativeContext = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function(type, ...args) {
  if (type === 'webgl' || type === 'webgl2') return null;
  return nativeContext.call(this, type, ...args);
};
const nativeMatch = window.matchMedia.bind(window);
window.matchMedia = query => query === '(prefers-reduced-motion:reduce)'
  ? {matches:true} : nativeMatch(query);
document.documentElement.dataset.cameraRequests = '0';
Object.defineProperty(navigator, 'mediaDevices', {value:{
  getUserMedia: async () => {
    document.documentElement.dataset.cameraRequests = String(
      Number(document.documentElement.dataset.cameraRequests) + 1);
    throw new DOMException('Simulated denial', 'NotAllowedError');
  }
}});
`;
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:8766');
  if (url.pathname !== '/MyHTML/christmas/' && url.pathname !== '/MyHTML/christmas/index.html') {
    res.writeHead(404);res.end('Not found');return;
  }
  let prelude=url.searchParams.has('checks')?injection:'';
  if(url.searchParams.has('motion'))prelude=prelude.replace('{matches:true}','{matches:false}');
  // Freeze an accelerated opening at a visual checkpoint. Only this test server
  // understands the parameter; production has no debugging controls.
  const frame=Number(url.searchParams.get('frame'));
  if(url.searchParams.has('frame')&&Number.isFinite(frame)&&frame>=0&&frame<=14){
    prelude+=`\nconst nativeRAF=window.requestAnimationFrame.bind(window);let testFrame=0;
window.requestAnimationFrame=callback=>nativeRAF(()=>{
  callback(1000+Math.min(testFrame,Math.floor(${frame}*10))*100);testFrame++;
});\n`;
  }
  const html=prelude?page.replace('<script>', '<script>\n'+prelude+'\n'):page;
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(html);
}).listen(8766, '127.0.0.1', () => console.log(
  'Local checks: http://127.0.0.1:8766/MyHTML/christmas/?checks=1'));
