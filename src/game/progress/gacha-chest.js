/* ---------- gacha chest ---------- */
const CH=new V3(0,0,-6),chest=new THREE.Group();scene.add(chest);
const woodM=new THREE.MeshLambertMaterial({color:0x7a4526}),goldM=new THREE.MeshPhongMaterial({color:0xe0a830,specular:0xfff0b0,shininess:60,emissive:0x3a2400});
const cb=(w,h,d,m,x,y,z,p=chest)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const chestBase=cb(1.3,.62,.8,woodM,0,.31,0);cb(1.34,.08,.84,goldM,0,.6,0);cb(.1,.64,.84,goldM,-.5,.31,0);cb(.1,.64,.84,goldM,.5,.31,0);
const lid=new THREE.Group();lid.position.set(0,.62,-.4);chest.add(lid);cb(1.3,.32,.8,woodM,0,.16,.4,lid);cb(1.34,.06,.84,goldM,0,.3,.4,lid);cb(.1,.34,.84,goldM,-.5,.16,.4,lid);cb(.1,.34,.84,goldM,.5,.16,.4,lid);cb(.18,.2,.06,goldM,0,0,.83,lid);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.45,.75,16,20,1,true),new THREE.MeshBasicMaterial({color:0xffc83a,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=8.6;chest.add(beam);
const chestGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffd060,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6}));chestGlow.position.y=1;chestGlow.scale.setScalar(3);chest.add(chestGlow);
let lidT=0,lidA=0;

