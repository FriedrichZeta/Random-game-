/* ---------- realism: post-processing (filmic tone mapping, bloom, sun glare, colour grading) ---------- */
const PP=(()=>{const gl2=renderer.capabilities.isWebGL2,hdr=gl2&&renderer.extensions.has('EXT_color_buffer_float');
 const opt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false};
 let rt=null;try{if(gl2&&!TOUCH&&THREE.WebGLMultisampleRenderTarget){rt=new THREE.WebGLMultisampleRenderTarget(4,4,opt);rt.samples=4}}catch(e){rt=null}if(!rt)rt=new THREE.WebGLRenderTarget(4,4,opt);
 const bo=Object.assign({},opt,{depthBuffer:false}),bA=new THREE.WebGLRenderTarget(4,4,bo),bB=new THREE.WebGLRenderTarget(4,4,bo);
 const V='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false}),
  LUM='float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}';
 const bright=mk({t:{value:null},px:{value:new THREE.Vector2()},th:{value:hdr?1.5:.93}},'uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 vUv;'+LUM+
  'vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return c*smoothstep(th*.8,th*1.3,lum(c));}void main(){gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25,1.);}');
 const blur=mk({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.3846).rgb+texture2D(t,vUv-d*1.3846).rgb)*.3162;c+=(texture2D(t,vUv+d*3.2308).rgb+texture2D(t,vUv-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
 const U={t:{value:null},b:{value:null},bs:{value:0},ex:{value:1},tm:{value:1},sat:{value:1},vig:{value:0},gr:{value:0},tt:{value:0},asp:{value:1},ca:{value:0},sv:{value:0},
  sp:{value:new THREE.Vector2(-9,-9)},sc:{value:new THREE.Color(1,.78,.5)},lift:{value:new THREE.Vector3()},gain:{value:new THREE.Vector3(1,1,1)},gam:{value:new THREE.Vector3(1,1,1)}};
 const comp=mk(U,'uniform sampler2D t,b;uniform float bs,ex,tm,sat,vig,gr,tt,asp,ca,sv;uniform vec2 sp;uniform vec3 sc,lift,gain,gam;varying vec2 vUv;'+LUM+
  'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}'+
  
  'void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec2 o=d*ca*r2;'+
  'vec3 g=vec3(texture2D(t,vUv-o).r,texture2D(t,vUv).g,texture2D(t,vUv+o).b);'+
  'vec3 c=pow(max(g,vec3(0.)),vec3(2.2))+pow(texture2D(b,vUv).rgb,vec3(2.2))*bs;'+
  'if(sv>0.){float v=sv;'+
   'vec2 s=(vUv-sp)*vec2(asp,1.);float r=length(s);vec3 L=sc*v;'+
   'c+=L*(.5*exp(-r*14.)+.05*exp(-r*3.)+.12*exp(-abs(s.y)*110.)*exp(-abs(s.x)*2.6));'+
   'vec2 gv=vec2(.5)-sp;for(int i=1;i<=3;i++){float k=float(i);float q=length((vUv-(sp+gv*(.5+k*.5)))*vec2(asp,1.));c+=L*.035*(1.-smoothstep(.015*k+.015,.03*k+.04,q))*vec3(.7+.15*k,.85,1.2-.2*k);}}'+
  'vec3 f=pow(aces(c*ex),vec3(1./2.2));c=mix(min(g,vec3(1.)),f,tm);'+
  'c=pow(max(c,vec3(0.)),gam);c=c*gain+lift*(1.-c);c=mix(vec3(lum(c)),c,sat);'+
  'c*=1.-vig*smoothstep(.1,.5,r2*(asp>1.?.85:1.2));'+
  'c+=(fract(sin(dot(vUv*vec2(12.9898,78.233)+tt,vec2(1.)))*43758.5453)-.5)*gr;'+
  'gl_FragColor=vec4(c,1.);}');
 const oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),comp),ps=new THREE.Scene();quad.frustumCulled=false;ps.add(quad);
 /* per-map grade: exposure, sun-glare strength, lift (shadow tint), gain (highlight tint), gamma, saturation */
 const GR={desert:{ex:.82,sun:1,lift:[.02,.008,.03],gain:[1.03,1,.95],gam:[.97,1,1.03],sat:.98},
  colosseum:{ex:.9,sun:1.1,lift:[.016,.012,.018],gain:[1.05,1.01,.92],gam:[.98,1,1.03],sat:1.04},
  metro:{ex:.95,sun:.9,lift:[.004,.008,.016],gain:[1,1,1.02],gam:[1,1,1],sat:1.03},
  city:{ex:1.2,sun:.75,lift:[0,.014,.026],gain:[1.04,.99,.94],gam:[1,1,1],sat:.93},
  hospital:{ex:1.3,sun:0,lift:[0,.018,.014],gain:[.95,1.03,1],gam:[1,.98,1],sat:.8},
  port:{ex:1.08,sun:.85,lift:[.006,.01,.03],gain:[1.02,1,.98],gam:[1,1,1],sat:.95},
  void:{ex:1.2,sun:0,lift:[.02,0,.03],gain:[1,.98,1.04],gam:[1,1,1],sat:1}};
 const v2=new THREE.Vector2(),sv3=new V3(),sray=new THREE.Raycaster();let w=0,h=0,sunVis=0,sunF=0,sunT=1;sray.far=220;
 function sunLOS(){sray.camera=camera;sray.set(camera.position,skyU.sun.value);for(const hh of sray.intersectObjects(scene.children,true)){const o=hh.object,m=o.material;if(o===sky||o.isSprite||o.isPoints||o.isLine||!o.visible||!m||Array.isArray(m))continue;if(m.side===THREE.BackSide||m.transparent&&m.opacity<.7||m.blending===THREE.AdditiveBlending)continue;const g=o.geometry;if(g&&g.boundingSphere&&g.boundingSphere.radius>240)continue;let v=true;o.traverseAncestors(a=>{if(!a.visible)v=false});if(v)return 0}return 1}
 function fit(){renderer.getDrawingBufferSize(v2);if(v2.x===w&&v2.y===h)return;w=v2.x;h=v2.y;rt.setSize(w,h);const bw=Math.max(1,w>>2),bh=Math.max(1,h>>2);bA.setSize(bw,bh);bB.setSize(bw,bh);bright.uniforms.px.value.set(1/w,1/h)}
 function pass(m,tg){quad.material=m;renderer.setRenderTarget(tg);renderer.render(ps,oc)}
 const P_={on(){return (ST.fx==null?100:ST.fx)>0&&QL.lv<3},
  begin(){fit();renderer.setRenderTarget(rt);renderer.clear()},
  end(){const k=(ST.fx==null?100:ST.fx)/100,bloom=QL.lv<2;GLOW.set(bloom&&hdr&&k>.05);
   if(bloom){bright.uniforms.t.value=rt.texture;pass(bright,bA);const bw=bA.width,bh=bA.height;for(const s of[1,2]){blur.uniforms.t.value=bA.texture;blur.uniforms.d.value.set(s/bw,0);pass(blur,bB);blur.uniforms.t.value=bB.texture;blur.uniforms.d.value.set(0,s/bh);pass(blur,bA)}}
   const g=GR[inVoid?'void':mapId]||GR.desert;U.t.value=rt.texture;U.b.value=bA.texture;U.bs.value=bloom?.55*k:0;U.ex.value=1+(g.ex-1)*k;U.tm.value=k;
   const hr=state==='play'?clamp((.35-P.hp/(P.mhp||100))/.35,0,1):0;U.sat.value=(1+(g.sat-1)*k)*(1-.55*hr);
   U.vig.value=(.32+.25*hr)*k;U.gr.value=(TOUCH?.01:.014)*k;U.tt.value=T%17;U.asp.value=w/Math.max(1,h);U.ca.value=TOUCH?0:.012*k;
   U.lift.value.set(g.lift[0]*k,g.lift[1]*k,g.lift[2]*k);U.gain.value.set(1+(g.gain[0]-1)*k,1+(g.gain[1]-1)*k,1+(g.gain[2]-1)*k);U.gam.value.set(1+(g.gam[0]-1)*k,1+(g.gam[1]-1)*k,1+(g.gam[2]-1)*k);
   sv3.copy(skyU.sun.value).multiplyScalar(250).add(camera.position).project(camera);let sv=0;
   if(g.sun>0&&sv3.z<1){const x=sv3.x*.5+.5,y=sv3.y*.5+.5,e=Math.min(x,1-x,y,1-y);if(e>0){if(++sunF%4===0)sunT=sunLOS();sv=g.sun*k*Math.min(1,e/.06);U.sp.value.set(x,y)}}sunVis+=(sunT-sunVis)*.25;U.sv.value=sv*sunVis;
   pass(comp,null)}};
 return P_})();

