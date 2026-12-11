/* ---------- reflections: a small procedural day-sky + skyline baked into an environment map (PMREM) that car paint and glass towers reflect ---------- */
const RFL={tex:null,list:[],f:1};
function envBuild(){if(RFL.tex||TOUCH||RFL.bad)return;RFL.bad=true;try{const sc=new THREE.Scene(),K=DN.K.day,sm=sky.material.clone(),U=sm.uniforms;sm.fragmentShader=sm.fragmentShader.replace('gl_FragColor=vec4(c,1.);}','gl_FragColor=linearToOutputTexel(vec4(c,1.));}');sm.needsUpdate=true;U.top.value=new THREE.Color(...K.t);U.mid.value=new THREE.Color(...K.m);U.bot.value=new THREE.Color(...K.b);U.sun.value=new V3(-.42,.8,-.46).normalize();U.nt.value=0;U.cl.value=1;U.tm.value=9;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(90,32,16),sm);dome.renderOrder=-1;sc.add(dome);
  const gr=new THREE.Mesh(new THREE.CircleGeometry(80,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x4b4d53}));gr.position.y=-2;sc.add(gr);
  for(let i=0;i<110;i++){const a=i/110*6.2832+Math.random()*.05,r=62+Math.random()*10,h=7+Math.random()*Math.random()*50,w=5+Math.random()*7,c=new THREE.Color().setHSL(.58,.12+Math.random()*.08,.42+Math.random()*.22),b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshBasicMaterial({color:c}));b.position.set(Math.cos(a)*r,h/2-2,Math.sin(a)*r);sc.add(b)}
  const pm=new THREE.PMREMGenerator(renderer);RFL.tex=pm.fromScene(sc,0,.1,300).texture;pm.dispose();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});RFL.bad=false}catch(e){RFL.tex=null}}
const mm=v=>RFL.tex?v:0;
function envApply(m,k){if(!RFL.tex)return;m.envMap=RFL.tex;if(m.isMeshStandardMaterial)m.envMapIntensity=k*RFL.f;else{m.reflectivity=k*RFL.f;m.combine=THREE.MixOperation}m.needsUpdate=true}
function envReg(m,k){if(TOUCH)return m;RFL.list.push([m,k]);envBuild();envApply(m,k);return m}
function envLevel(f){RFL.f=f;for(const[m,k]of RFL.list){if(m.isMeshStandardMaterial)m.envMapIntensity=k*f;else m.reflectivity=k*f}}
