/* ---------- Metro City: huge, clean, intact city · free roam, no zombies ---------- */
const LSget=(k,d)=>{try{const v=JSON.parse(SV.get(k));return v==null?d:v}catch(e){return d}},LSput=(k,v)=>{try{SV.set(k,JSON.stringify(v))}catch(e){}};
/* Key bindings (Settings > Controls). Stored on their own under duskKeys, so older saves simply use the defaults.
   Arrow keys and right Shift keep working as second keys for moving and sprinting. Skill keys stay fixed. */
const KBD_DEF={fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',sprint:'ShiftLeft',slide:'KeyC',reload:'KeyR',use:'KeyE',prev:'KeyQ',bag:'KeyU',pause:'KeyP'},
 KBN={fwd:'Move forward',back:'Move back',left:'Move left',right:'Move right',jump:'Jump',sprint:'Sprint (hold)',slide:'Slide',reload:'Reload',use:'Interact',prev:'Last weapon',bag:'Upgrades and bag',pause:'Pause'},
 KB_RES=new Set(['Escape','F3','Tab','Enter','Backspace','KeyM','KeyN','KeyB','KeyF','KeyG','KeyH','KeyI','KeyJ','KeyK','KeyL','KeyO','KeyT','KeyV','KeyX','KeyY','KeyZ','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftRight','MetaLeft','MetaRight']),
 KB=Object.assign({},KBD_DEF);
{const o=LSget('duskKeys',{})||{};for(const a in KBD_DEF)if(typeof o[a]==='string'&&/^[A-Za-z0-9]{2,20}$/.test(o[a])&&!KB_RES.has(o[a]))KB[a]=o[a];
 const seen=new Set();for(const a in KB){if(seen.has(KB[a]))KB[a]=KBD_DEF[a];seen.add(KB[a])}}
const TAPI='<svg class="tapi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="6" r="4" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".55"/><path fill="currentColor" d="M9 11.5V6a1.5 1.5 0 0 1 3 0v4.4l4.4.9c1 .2 1.7 1.2 1.5 2.2l-.7 4.9a2.6 2.6 0 0 1-2.6 2.2H11a2.6 2.6 0 0 1-2-1l-3.3-4.4a1.4 1.4 0 0 1 2.1-1.8z"/></svg>',
 hEsc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const keyName=c=>!c?'?':c==='Space'?'Space':c==='ShiftLeft'?'Shift':c==='ControlLeft'?'Ctrl':c==='ControlRight'?'Right Ctrl':c==='AltLeft'?'Alt':c==='AltRight'?'Right Alt':c==='CapsLock'?'Caps Lock':
 c.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ').replace(/^Bracket(Left|Right)$/,(m,x)=>x==='Left'?'[':']').replace(/^Semicolon$/,';').replace(/^Quote$/,"'").replace(/^Comma$/,',').replace(/^Period$/,'.').replace(/^Slash$/,'/').replace(/^Backslash$/,'\\').replace(/^Minus$/,'-').replace(/^Equal$/,'=').replace(/^Backquote$/,'`'),
 KN=a=>keyName(KB[a]);
let MC=null;const MSUN=new V3(-.42,.8,-.46).normalize(),PEACE=()=>!!(MAPS[mapId]&&MAPS[mapId].peace),ZN={on:false,arm:false,pend:false,lh:10,miss:1,k0:0,spT:0,scT:0,best:0},ARM=()=>!PEACE()||ZN.arm||GARM;let GARM=false;
