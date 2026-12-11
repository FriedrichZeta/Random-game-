/* error overlay: an uncaught error shows a message to tap and reload, instead of a frozen game */
(function(){let shown=false;
 function show(msg){if(shown)return;shown=true;try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}
  const d=document.createElement('div');d.id='errBox';d.setAttribute('role','alertdialog');
  d.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;background:rgba(10,8,14,.94);color:#fff;font:16px/1.4 system-ui,sans-serif;text-align:center;cursor:pointer';
  const h=document.createElement('b');h.textContent='Terjadi error, ketuk untuk memuat ulang';h.style.fontSize='20px';
  const p=document.createElement('pre');p.textContent=String(msg).slice(0,600);p.style.cssText='max-width:90vw;max-height:40vh;overflow:auto;white-space:pre-wrap;font:12px/1.4 monospace;opacity:.75;margin:0';
  d.append(h,p);d.addEventListener('click',()=>location.reload());(document.body||document.documentElement).appendChild(d)}
 addEventListener('error',e=>{if(e.target&&e.target!==window)return;const m=e.message||'';
  if(!e.error&&(m==='Script error.'||/ResizeObserver/.test(m)))return;
  const er=e.error;show(er&&er.stack?er.stack:(m+(e.filename?'\n'+e.filename+':'+e.lineno:'')))},true);
 addEventListener('unhandledrejection',e=>{const r=e.reason;if(r instanceof Error&&!(window.DOMException&&r instanceof DOMException))show(r.stack||r.message)});
 window.__showError=show})();
