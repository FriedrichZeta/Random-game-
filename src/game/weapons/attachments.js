/* ---------- weapon attachments ---------- */
const ATT={};
const ATTS=[
 {id:'lsr',n:'Laser',d:'−45% hip spread',p:120,ok:w=>true},
 {id:'scp',n:'Scope',d:'+60% zoom · −30% aim spread',p:150,ok:w=>!w.scope},
 {id:'sil',n:'Silencer',d:'Quiet · no flash · −20% recoil',p:180,ok:w=>w.snd!=='l'&&w.snd!=='r'},
 {id:'ext',n:'Ext. Mag',d:'+50% magazine',p:200,ok:w=>true}];
function attSp(id){const a=ATT[id];if(!a)return 1;let k=1;if(a.lsr)k*=1-.45*(1-adsB);if(a.scp)k*=1-.3*adsB;return k}
function attBtns(id){const w=W[id];if(w.melee)return'';const a=ATT[id]||{};return ATTS.filter(x=>x.ok(w)).map(x=>{const own=a[x.id];return `<button class="upb att" type="button" data-g="${id}" data-a="${x.id}" ${own||coins<x.p?'disabled':''}><span>${x.n}</span><i>${x.d}</i><em>${own?'ON':x.p+' coins'}</em></button>`}).join('')}
function attBuy(id,k){const x=ATTS.find(q=>q.id===k),w=W[id];if(!x||w.melee||!x.ok(w))return;const a=ATT[id]||(ATT[id]={});if(a[k]||coins<x.p)return;coins-=x.p;a[k]=1;applyUp(id);
 if(k==='ext'&&ammoOf[id]!=null)ammoOf[id]=Math.min(w.mag,ammoOf[id]);delete gunCache[id];if(cur===id&&G){gunCam.remove(G.g);G=gunCache[id]=buildGun(id);gunCam.add(G.g)}sfx.coin();lastHud='';renderUpg()}
function attBuild(c,sp,id){const a=ATT[id];if(!a||W[id].melee)return;const{g,add,B,C}=c;g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g),mz=sp.mz,zc=(bb.min.z+bb.max.z)/2;
 if(a.sil){C(.022,.17,GM.dark,0,.02,mz-.08,undefined,14);C(.023,.012,GM.metal,0,.02,mz-.005,undefined,14);C(.023,.01,GM.metal,0,.02,mz-.16,undefined,14);sp.silX=.165}
 if(a.lsr){B(.022,.022,.07,GM.dark,0,-.032,mz+.09);const lens=add(new THREE.SphereGeometry(.006,8,6),new THREE.MeshBasicMaterial({color:0xff2a2a}),0,-.032,mz+.054);
  const bm=new THREE.Mesh(new THREE.CylinderGeometry(.0013,.0013,2.4,4),new THREE.MeshBasicMaterial({color:0xff3030,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false}));bm.rotation.x=Math.PI/2;bm.position.set(0,-.032,mz+.054-1.2);g.add(bm)}
 if(a.scp){const k=clamp((bb.max.z-bb.min.z)/.85,.5,1),y=bb.max.y+.02*k;B(.012*k,.022*k,.014*k,GM.dark,0,y-.016*k,zc-.05*k);B(.012*k,.022*k,.014*k,GM.dark,0,y-.016*k,zc+.05*k);C(.017*k,.18*k,GM.dark,0,y,zc);C(.023*k,.045*k,GM.dark,0,y,zc-.1*k,.017*k);C(.021*k,.004,GM.glass,0,y,zc-.124*k);C(.019*k,.035*k,GM.dark,0,y,zc+.1*k,.017*k);
  B(.01*k,.01*k,.01*k,c.acc,0,y+.02*k,zc)}
 if(a.ext){B(.03,.02,.04,c.acc,0,-.16,zc+.02)}}
