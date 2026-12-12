/* ---------- realism: post-processing (filmic tone mapping, bloom, sun glare, colour grading) ---------- */
const PP=(()=>{const gl2=renderer.capabilities.isWebGL2,hdr=gl2&&renderer.extensions.has('EXT_color_buffer_float');
 const opt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false};
 let rt=null;try{if(gl2&&!TOUCH&&THREE.WebGLMultisampleRenderTarget){rt=new THREE.WebGLMultisampleRenderTarget(4,4,opt);rt.samples=4}}catch(e){rt=null}if(!rt)rt=new THREE.WebGLRenderTarget(4,4,opt);
 const bo=Object.assign({},opt,{depthBuffer:false}),bA=new THREE.WebGLRenderTarget(4,4,bo),bB=new THREE.WebGLRenderTarget(4,4,bo);
 /* Phase 10c: real ambient occlusion (SAO). On a computer at High the scene is drawn into a multisampled target that also resolves its depth into a texture.
   Right after the world is drawn (and before the gun is) four small passes run on that depth: occlusion at half resolution, two depth-aware blurs,
   and a depth-aware upsample to full size. The composite below multiplies the picture by the result before tone mapping. No normal buffer and no extra
   geometry pass: the normal is rebuilt from the depth. Medium, Low and phones never get here and keep the shader corner shading (aoMat in world.js). */
 const AO={ok:!!(hdr&&!TOUCH&&THREE.DepthTexture&&rt.isWebGLMultisampleRenderTarget),fail:'',on:false,a:null,b:null,f:null,dbg:0,
  rad:1,ints:1.6,bias:.03,cap:80,floor:.25,fade0:70,fade1:130,m0:.6,m1:1.3,gm:1};
 const V='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false}),
  LUM='float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}';
 const bright=mk({t:{value:null},px:{value:new THREE.Vector2()},th:{value:hdr?1.5:.93}},'uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 vUv;'+LUM+
  'vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return c*smoothstep(th*.8,th*1.3,lum(c));}void main(){gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25,1.);}');
 const blur=mk({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.3846).rgb+texture2D(t,vUv-d*1.3846).rgb)*.3162;c+=(texture2D(t,vUv+d*3.2308).rgb+texture2D(t,vUv-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
 const AU={dp:{value:null},pj:{value:new THREE.Vector4()},sz:{value:new THREE.Vector2()},k1:{value:new THREE.Vector4()}},
  ZF='precision highp sampler2D;uniform sampler2D dp;uniform vec4 pj,k1;uniform vec2 sz;varying vec2 vUv;'+
   'float zOf(float d){return -pj.w/(d*2.-1.+pj.z);}'+
   'vec3 posAt(ivec2 p){float z=zOf(texelFetch(dp,p,0).r);vec2 n=(vec2(p)+.5)*k1.xy-1.;return vec3(n*k1.zw*(-z),z);}';
 let aoM=null,aoBl=null,aoUp=null;
 function aoShaders(){
  /* occlusion at half resolution. Output: r = how open the point is (1 = open), g = its distance from the camera in metres.
     The point is the full-size pixel (2x,2y). Normal from the four neighbours, taking the side with the smaller depth step so edges stay clean.
     12 taps on a turning spiral, each pixel spun by interleaved gradient noise; falloff and strength as in "Scalable Ambient Obscurance" (McGuire 2012). */
  aoM=new THREE.ShaderMaterial({uniforms:Object.assign({rad:{value:1},ints:{value:1},bs:{value:.03},sr:{value:700},f0:{value:70},f1:{value:130},cap:{value:80}},AU),vertexShader:V,depthTest:false,depthWrite:false,
   fragmentShader:ZF+'uniform float rad,ints,bs,sr,f0,f1,cap;'+
   'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}'+
   'void main(){ivec2 T=ivec2(gl_FragCoord.xy)*2,S=ivec2(sz)-1;float d=texelFetch(dp,T,0).r;'+
   'if(d>=.99999){gl_FragColor=vec4(1.,1e3,0.,1.);return;}'+
   'vec3 P=posAt(T);float dist=-P.z;if(dist>f1){gl_FragColor=vec4(1.,dist,0.,1.);return;}'+
   'vec3 pl=posAt(max(T-ivec2(1,0),ivec2(0))),pr=posAt(min(T+ivec2(1,0),S)),pd=posAt(max(T-ivec2(0,1),ivec2(0))),pu=posAt(min(T+ivec2(0,1),S));'+
   'vec3 dx=abs(pr.z-P.z)<abs(P.z-pl.z)?pr-P:P-pl,dy=abs(pu.z-P.z)<abs(P.z-pd.z)?pu-P:P-pd,cr=cross(dx,dy);'+
   'vec3 n=cr/max(length(cr),1e-8);if(dot(n,P)>0.)n=-n;'+
   'float ssr=sr*rad/dist,R=rad;if(ssr<2.){gl_FragColor=vec4(1.,dist,0.,1.);return;}if(ssr>cap){R=rad*cap/ssr;ssr=cap;}'+
   'float spin=6.2831853*ign(gl_FragCoord.xy)+1.8325957,r2=R*R,b=max(bs*R/rad,.005),sum=0.;vec2 dr=vec2(cos(spin),sin(spin));'+
   'for(int i=0;i<12;i++){float a=(float(i)+.5)/12.;'+
   'ivec2 q=clamp(T+ivec2(floor(dr*(a*ssr)+.5)),ivec2(0),S);dr=vec2(-.8660254*dr.x+.5*dr.y,-.5*dr.x-.8660254*dr.y);'+
   'vec3 v=posAt(q)-P;float vv=dot(v,v),f=max(r2-vv,0.);sum+=f*f*f*max((dot(v,n)-b)/(.01+vv),0.);}'+
   'float ao=max(0.,1.-sum*ints*5./(12.*r2*r2*r2));ao=mix(ao,1.,smoothstep(f0,f1,dist));gl_FragColor=vec4(ao,dist,0.,1.);}'});
  /* blur, one direction per pass, at half resolution. A neighbour counts less the more its distance from the camera differs from this pixel's,
     so a wall does not bleed into the road behind it and the soft shading stops at the edges of things. */
  aoBl=new THREE.ShaderMaterial({uniforms:{t:{value:null},dir:{value:new THREE.Vector2(1,0)}},vertexShader:V,depthTest:false,depthWrite:false,
   fragmentShader:'precision highp sampler2D;uniform sampler2D t;uniform vec2 dir;varying vec2 vUv;'+
   'void main(){ivec2 p=ivec2(gl_FragCoord.xy),S=textureSize(t,0)-1,dd=ivec2(dir);vec2 c=texelFetch(t,p,0).rg;float it=1./(2.2*(.3+.05*c.y)),s=c.x,ws=1.;'+
   'for(int i=1;i<=3;i++){float k=1.-.22*float(i);vec2 a=texelFetch(t,clamp(p+dd*i,ivec2(0),S),0).rg,b=texelFetch(t,clamp(p-dd*i,ivec2(0),S),0).rg;'+
   'float wa=k*max(1.-abs(a.y-c.y)*it,0.),wb=k*max(1.-abs(b.y-c.y)*it,0.);s+=a.x*wa+b.x*wb;ws+=wa+wb;}'+
   'gl_FragColor=vec4(s/ws,c.y,0.,1.);}'});
  /* back to full size: each pixel takes the four nearest half-size values, weighted by how close their distance is to its own (joint bilateral upsample) */
  aoUp=new THREE.ShaderMaterial({uniforms:Object.assign({ao:{value:null}},AU),vertexShader:V,depthTest:false,depthWrite:false,
   fragmentShader:(AO.sabotage?'#error sabotaged by the test\n':'')+ZF+'uniform sampler2D ao;'+
   'void main(){ivec2 f=ivec2(gl_FragCoord.xy);float d=texelFetch(dp,f,0).r,z=-zOf(d),fw=fwidth(z);if(d>=.99999){gl_FragColor=vec4(1.);return;}'+
   'float tl=.3+.05*z;if(fw<.5*tl){gl_FragColor=vec4(vec3(texture2D(ao,(vec2(f)+.5)/sz).r),1.);return;}'+
   'float it=1./(2.2*tl);ivec2 j=f/2,S=textureSize(ao,0)-1;vec2 w2=vec2(f-j*2)*.5;float s=0.,ws=0.;'+
   'for(int y=0;y<2;y++)for(int x=0;x<2;x++){float bw=(x==0?1.-w2.x:w2.x)*(y==0?1.-w2.y:w2.y);'+
   'if(bw>0.){vec2 o=texelFetch(ao,min(j+ivec2(x,y),S),0).rg;float w=bw*(max(1.-abs(o.y-z)*it,0.)+.001);s+=o.x*w;ws+=w;}}'+
   'gl_FragColor=vec4(vec3(s/ws),1.);}'})}
 const U={t:{value:null},b:{value:null},bs:{value:0},ex:{value:1},tm:{value:1},sat:{value:1},vig:{value:0},gr:{value:0},tt:{value:0},asp:{value:1},ca:{value:0},sv:{value:0},
  sp:{value:new THREE.Vector2(-9,-9)},sc:{value:new THREE.Color(1,.78,.5)},lift:{value:new THREE.Vector3()},gain:{value:new THREE.Vector3(1,1,1)},gam:{value:new THREE.Vector3(1,1,1)}};
 if(AO.ok)Object.assign(U,{ao:{value:null},dp:{value:null},aos:{value:0},gun:{value:0},dbg:{value:0},m0:{value:.7},m1:{value:1.5},aom:{value:.25}});
 /* two composites from one source: the plain one is exactly the shader the game always had (Medium, Low, phones, High with the occlusion off);
    the other multiplies by the occlusion first and is only compiled the first time the occlusion runs */
 const compSrc=ao=>(ao?'uniform sampler2D t,b,ao,dp;uniform float bs,ex,tm,sat,vig,gr,tt,asp,ca,sv,aos,gun,dbg,m0,m1,aom;':'uniform sampler2D t,b;uniform float bs,ex,tm,sat,vig,gr,tt,asp,ca,sv;')+'uniform vec2 sp;uniform vec3 sc,lift,gain,gam;varying vec2 vUv;'+LUM+
  'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}'+
  
  'void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec2 o=d*ca*r2;'+
  'vec3 g=vec3(texture2D(t,vUv-o).r,texture2D(t,vUv).g,texture2D(t,vUv+o).b);'+
  /* occlusion: skipped on the gun (its depth is all that is left in the depth texture once the gun is drawn) and faded out on bright and glowing pixels,
     so lamps and neon do not darken and sunlit walls keep most of their light; in the shade it counts fully */
  (ao?'{float a=texture2D(ao,vUv).r;if(gun>.5&&texture2D(dp,vUv).r<.99999)a=1.;a=mix(1.,mix(aom,1.,a),aos*(1.-smoothstep(m0,m1,lum(g))));if(dbg>.5){gl_FragColor=vec4(vec3(a),1.);return;}g*=a;}':'')+
  'vec3 c=pow(max(g,vec3(0.)),vec3(2.2))+pow(texture2D(b,vUv).rgb,vec3(2.2))*bs;'+
  'if(sv>0.){float v=sv;'+
   'vec2 s=(vUv-sp)*vec2(asp,1.);float r=length(s);vec3 L=sc*v;'+
   'c+=L*(.5*exp(-r*14.)+.05*exp(-r*3.)+.12*exp(-abs(s.y)*110.)*exp(-abs(s.x)*2.6));'+
   'vec2 gv=vec2(.5)-sp;for(int i=1;i<=3;i++){float k=float(i);float q=length((vUv-(sp+gv*(.5+k*.5)))*vec2(asp,1.));c+=L*.035*(1.-smoothstep(.015*k+.015,.03*k+.04,q))*vec3(.7+.15*k,.85,1.2-.2*k);}}'+
  'vec3 f=pow(aces(c*ex),vec3(1./2.2));c=mix(min(g,vec3(1.)),f,tm);'+
  'c=pow(max(c,vec3(0.)),gam);c=c*gain+lift*(1.-c);c=mix(vec3(lum(c)),c,sat);'+
  'c*=1.-vig*smoothstep(.1,.5,r2*(asp>1.?.85:1.2));'+
  'c+=(fract(sin(dot(vUv*vec2(12.9898,78.233)+tt,vec2(1.)))*43758.5453)-.5)*gr;'+
  'gl_FragColor=vec4(c,1.);}';
 const comp=mk(U,compSrc(false)),compA=AO.ok?mk(U,compSrc(true)):null;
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
 function fit(){renderer.getDrawingBufferSize(v2);if(v2.x===w&&v2.y===h)return;w=v2.x;h=v2.y;rt.setSize(w,h);const bw=Math.max(1,w>>2),bh=Math.max(1,h>>2);bA.setSize(bw,bh);bB.setSize(bw,bh);bright.uniforms.px.value.set(1/w,1/h);if(AO.a)aoSize()}
 function pass(m,tg){quad.material=m;renderer.setRenderTarget(tg);renderer.render(ps,oc)}
 const aoOpt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false};
 function aoSize(){const hw=Math.max(1,w+1>>1),hh=Math.max(1,h+1>>1);AO.a.setSize(hw,hh);AO.b.setSize(hw,hh);AO.f.setSize(w,h)}
 function aoFree(){for(const k of['a','b','f'])if(AO[k]){AO[k].dispose();AO[k]=null}}
 /* once per frame, before drawing: does the occlusion run this frame? If it does, or a Phase 10d effect needs the depth (renderer/detail.js),
    the scene target carries a 24-bit depth texture (it is a 16-bit buffer without one); if neither, it goes back to the plain target the game
    always used, so "occlusion off" is exactly the old picture. The old texture is freed before the target lets go of it. */
 function depthSet(on){if(on===!!rt.depthTexture)return;if(on){rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);rt.dispose()}else{rt.dispose();rt.depthTexture=null}}
 function aoSync(pp){const want=!!(pp&&AO.ok&&!AO.fail&&ST.ao!==false&&QL.lv<2&&w>0);depthSet(want||!!(pp&&AO.ok&&w>0&&DET.depth()));if(want===AO.on)return;
  AO.on=want;AOK.value=want?0:1;
  if(want){const hw=Math.max(1,w+1>>1),hh=Math.max(1,h+1>>1),hp=Object.assign({type:THREE.HalfFloatType},aoOpt);
   AO.a=new THREE.WebGLRenderTarget(hw,hh,hp);AO.b=new THREE.WebGLRenderTarget(hw,hh,hp);AO.f=new THREE.WebGLRenderTarget(w,h,Object.assign({type:THREE.UnsignedByteType},aoOpt));AO.n=0;
   if(!aoM)aoShaders()}
  else aoFree()}
 function aoFail(e){AO.fail=String(e&&e.message||e);console.warn('AO off: '+AO.fail);renderer.setRenderTarget(rt)}
 function aoRun(){if(!AO.on)return;
  try{const e=camera.projectionMatrix.elements;AU.pj.value.set(e[0],e[5],e[10],e[14]);AU.sz.value.set(w,h);AU.k1.value.set(2/w,2/h,1/e[0],1/e[5]);AU.dp.value=rt.depthTexture;
   const u=aoM.uniforms;u.rad.value=AO.rad;u.ints.value=AO.ints;u.bs.value=AO.bias;u.sr.value=.5*h*e[5];u.f0.value=AO.fade0;u.f1.value=AO.fade1;u.cap.value=AO.cap;
   pass(aoM,AO.a);aoBl.uniforms.t.value=AO.a.texture;aoBl.uniforms.dir.value.set(1,0);pass(aoBl,AO.b);
   aoBl.uniforms.t.value=AO.b.texture;aoBl.uniforms.dir.value.set(0,1);pass(aoBl,AO.a);
   aoUp.uniforms.ao.value=AO.a.texture;pass(aoUp,AO.f);renderer.setRenderTarget(rt);
   if(AO.n++===0)for(const m of[aoM,aoBl,aoUp]){const q=renderer.properties.get(m).currentProgram;if(!q||q.diagnostics&&q.diagnostics.runnable===false)throw new Error('the occlusion shader did not compile')}
  }catch(e){aoFail(e)}}
 const P_={on(){return (ST.fx==null?100:ST.fx)>0&&QL.lv<3},
  begin(){fit();aoSync(true);renderer.setRenderTarget(rt);renderer.clear()},
  idle(){aoSync(false)},ao:aoRun,aoOk:()=>AO.ok&&!AO.fail,aoLabel:()=>AO.on?'on':AO.fail?'failed':'off',
  /* for Phase 10d (renderer/detail.js): can it run here, is there a depth texture, and the pieces it draws with */
  cap:()=>AO.ok,depthOn:()=>!!rt.depthTexture,x:{rt:()=>rt,size:()=>[w,h],pass,mk},
  end(gp){const k=(ST.fx==null?100:ST.fx)/100,bloom=QL.lv<2;GLOW.set(bloom&&hdr&&k>.05);
   if(bloom){bright.uniforms.t.value=rt.texture;pass(bright,bA);const bw=bA.width,bh=bA.height;for(const s of[1,2]){blur.uniforms.t.value=bA.texture;blur.uniforms.d.value.set(s/bw,0);pass(blur,bB);blur.uniforms.t.value=bB.texture;blur.uniforms.d.value.set(0,s/bh);pass(blur,bA)}}
   const g=GR[inVoid?'void':mapId]||GR.desert;U.t.value=rt.texture;U.b.value=bA.texture;U.bs.value=bloom?.55*k:0;
   const wa=AO.ok&&AO.on&&AO.f&&!AO.fail;
   if(wa){U.aos.value=k;U.ao.value=AO.f.texture;U.dp.value=rt.depthTexture;U.gun.value=gp&&AO.gm?1:0;U.dbg.value=AO.dbg;U.m0.value=AO.m0;U.m1.value=AO.m1;U.aom.value=AO.floor}
   U.ex.value=1+(g.ex-1)*k;U.tm.value=k;
   const hr=state==='play'?clamp((.35-P.hp/(P.mhp||100))/.35,0,1):0;U.sat.value=(1+(g.sat-1)*k)*(1-.55*hr);
   U.vig.value=(.32+.25*hr)*k;U.gr.value=(TOUCH?.01:.014)*k;U.tt.value=T%17;U.asp.value=w/Math.max(1,h);U.ca.value=TOUCH?0:.012*k;
   U.lift.value.set(g.lift[0]*k,g.lift[1]*k,g.lift[2]*k);U.gain.value.set(1+(g.gain[0]-1)*k,1+(g.gain[1]-1)*k,1+(g.gain[2]-1)*k);U.gam.value.set(1+(g.gam[0]-1)*k,1+(g.gam[1]-1)*k,1+(g.gam[2]-1)*k);
   sv3.copy(skyU.sun.value).multiplyScalar(250).add(camera.position).project(camera);let sv=0;
   if(g.sun>0&&sv3.z<1){const x=sv3.x*.5+.5,y=sv3.y*.5+.5,e=Math.min(x,1-x,y,1-y);if(e>0){if(++sunF%4===0)sunT=sunLOS();sv=g.sun*k*Math.min(1,e/.06);U.sp.value.set(x,y)}}sunVis+=(sunT-sunVis)*.25;U.sv.value=sv*sunVis;
   pass(wa?compA:comp,null)}};
 /* for developers (tests/ao.mjs): state, switch, a raw view of the occlusion, live tuning and a read-back of the full-size result */
 window.__duskAO={state:()=>({ok:AO.ok,on:AO.on,fail:AO.fail,lv:QL.lv,setting:ST.ao,fake:AOK.value,depthTexture:!!rt.depthTexture,size:[w,h],half:AO.a?[AO.a.width,AO.a.height]:null,touch:TOUCH}),
  set:v=>{ST.ao=!!v},view:v=>{AO.dbg=v?1:0},tune:o=>Object.assign(AO,o),break:()=>{AO.sabotage=1;aoM=null},
  read(){if(!AO.on||!AO.f)return null;const W=AO.f.width,H=AO.f.height,b=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(AO.f,0,0,W,H,b);
   let s=0,m=255,d=0,k=0;const n=W*H;for(let i=0;i<n;i++){const v=b[i*4];s+=v;if(v<m)m=v;if(v<230)d++;if(b[i*4+3]!==255)k++}return{w:W,h:H,mean:s/n/255,min:m/255,dark:d/n,badAlpha:k}}};
 return P_})();

