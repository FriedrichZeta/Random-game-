/* ---------- save data: all settings and progress live in one localStorage entry, 'dusk.save' ({version, data}).
   The first time, the old separate keys (duskSet, duskMode, arenaSenjaMap, best scores...) are copied in and left untouched.
   Every read and write is guarded, so private browsing (where storage can throw) still plays, just without saving. ---------- */
const SV=(()=>{const KEY='dusk.save',VER=1,isGame=k=>typeof k==='string'&&k!==KEY&&/^(dusk|arenaSenja)/.test(k);
 const ls=(()=>{try{return window.localStorage}catch(e){return null}})();let data={},timer=0,locked=false;
 const migrate=o=>{/* later versions upgrade o.data here, step by step from o.version */o.version=VER;return o};
 function write(){clearTimeout(timer);timer=0;if(!ls)return;try{ls.setItem(KEY,JSON.stringify({version:VER,saved:Date.now(),data}))}catch(e){}}
 let saved=null;try{const raw=ls&&ls.getItem(KEY),o=raw&&JSON.parse(raw);if(o&&o.data&&typeof o.data==='object')saved=o}catch(e){}
 if(saved)data=migrate(saved).data;
 else{try{if(ls)for(let i=0;i<ls.length;i++){const k=ls.key(i);if(isGame(k)){const v=ls.getItem(k);if(v!=null)data[k]=v}}}catch(e){}write()}
 const later=()=>{if(!timer)timer=setTimeout(write,400)},flush=()=>{if(timer)write()};
 addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 const enc=t=>btoa(unescape(encodeURIComponent(t))),dec=t=>decodeURIComponent(escape(atob(String(t).replace(/\s+/g,''))));
 return{get:k=>Object.prototype.hasOwnProperty.call(data,k)?data[k]:null,set:(k,v)=>{if(locked)return;data[k]=String(v);if(document.hidden)write();else later()},flush,
  exportText:()=>enc(JSON.stringify({game:'dusk-arena',version:VER,data})),
  importText:t=>{let j;try{j=JSON.parse(dec(t))}catch(e){throw new Error('That text is not a Dusk Arena save.')}
   if(!j||j.game!=='dusk-arena'||!j.data||typeof j.data!=='object')throw new Error('That text is not a Dusk Arena save.');
   if((j.version|0)>VER)throw new Error('That save comes from a newer version of the game.');
   const d={};for(const k in j.data)if(isGame(k)&&j.data[k]!=null)d[k]=String(j.data[k]);data=migrate({version:j.version|0,data:d}).data;write();locked=true}}})();
const TOUCH=matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch',TOUCH);
const V3=THREE.Vector3,rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
let best=0,selDiff='medium',DF=null;

