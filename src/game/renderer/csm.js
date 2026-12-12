/* ---------- Phase 10b: cascaded shadow maps (CSM) for the big maps, on desktop at High and High-.
   Ported from three.js r128 examples/jsm/csm (CSM.js, Frustum.js and CSMShader.js, MIT License, (c) 2010-2021 three.js authors).
   One sun shadow map stretched over Metro City (200 x 200 m) is about 10 cm per texel, so near shadows are blurry and thin things lose
   theirs. Here the view is cut into 3 slices by distance and each slice gets its own sun shadow map: about 3 cm per texel at your
   feet, and the far slice still reaches 105-170 m so buildings and cars far away keep their shadows.
   While it is on, the game's sun (sunL) stays the light that game code sets (day and night, colour, intensity, direction) but is
   hidden; every frame its colour, strength and direction are copied to the 3 cascade lights. Each lit material in the scene gets
   the USE_CSM define, which makes the shader take the sun from the cascade that covers the pixel (Phong and standard materials,
   so the PBR copies of Phase 10a too) or from all three at a third of the strength each (Lambert, which lights per vertex).
   Medium, Low, phones and the other maps keep the single shadow map: nothing below runs for them. ---------- */
class CSMFrustum{constructor(){this.vertices={near:[new V3(),new V3(),new V3(),new V3()],far:[new V3(),new V3(),new V3(),new V3()]}}
 /* the camera frustum in view space, cut off at maxFar */
 setFromProjectionMatrix(pm,maxFar){const inv=CSM.m4.copy(pm).invert(),N=this.vertices.near,F=this.vertices.far;
  N[0].set(1,1,-1);N[1].set(1,-1,-1);N[2].set(-1,-1,-1);N[3].set(-1,1,-1);for(const v of N)v.applyMatrix4(inv);
  F[0].set(1,1,1);F[1].set(1,-1,1);F[2].set(-1,-1,1);F[3].set(-1,1,1);for(const v of F){v.applyMatrix4(inv);v.multiplyScalar(Math.min(maxFar/Math.abs(v.z),1))}return this.vertices}
 /* one frustum per cascade, between the breaks (fractions of maxFar) */
 split(breaks,target){while(breaks.length>target.length)target.push(new CSMFrustum());target.length=breaks.length;
  for(let i=0;i<breaks.length;i++){const c=target[i];for(let j=0;j<4;j++){
   if(i===0)c.vertices.near[j].copy(this.vertices.near[j]);else c.vertices.near[j].lerpVectors(this.vertices.near[j],this.vertices.far[j],breaks[i-1]);
   c.vertices.far[j].lerpVectors(this.vertices.near[j],this.vertices.far[j],breaks[i])}}}
 toSpace(m,target){for(let i=0;i<4;i++){target.vertices.near[i].copy(this.vertices.near[i]).applyMatrix4(m);target.vertices.far[i].copy(this.vertices.far[i]).applyMatrix4(m)}}}
const CSM={on:false,bad:false,n:3,fade:true,lights:[],main:null,fr:[],br:[],tmp:null,m4:new THREE.Matrix4(),m4b:new THREE.Matrix4(),box:new THREE.Box3(),c:new V3(),dir:new V3(),
 K:new THREE.OrthographicCamera(),U:{c:{value:[]},n:{value:.05},f:{value:160}},mats:new Set(),key:'',size:0,frame:0,chunks:false,far:160};
/* per map: how far the shadows reach (m), where the cascades split (fractions of that), and the light margin behind the view (m) */
const CSMMAP={metro:{far:170,br:[.13,.38,1],mg:90},city:{far:105,br:[.16,.42,1],mg:60},port:{far:118,br:[.15,.4,1],mg:60}};
const csmWant=()=>!CSM.hold&&!TOUCH&&renderer.shadowMap.enabled&&QL.lv<=1&&!inVoid&&!!CSMMAP[mapId];
/* the r128 CSM shader: in lights_fragment_begin the sun loop picks the cascade that covers the pixel (and blends across the seams);
   in the Lambert vertex shader the three cascade lights count a third each, and its shadow mask multiplies the three shadows */
const CSM_FRAG=`#if ( NUM_DIR_LIGHTS > 0) && defined( RE_Direct ) && defined( USE_CSM ) && defined( CSM_CASCADES )
	DirectionalLight directionalLight;
	float linearDepth = (vViewPosition.z) / (shadowFar - cameraNear);
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#if defined( USE_SHADOWMAP ) && defined( CSM_FADE )
	vec2 cascade;
	float cascadeCenter;
	float closestEdge;
	float margin;
	float csmx;
	float csmy;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
		cascade = CSM_cascades[ i ];
		cascadeCenter = ( cascade.x + cascade.y ) / 2.0;
		closestEdge = linearDepth < cascadeCenter ? cascade.x : cascade.y;
		margin = 0.25 * pow( closestEdge, 2.0 );
		csmx = cascade.x - margin / 2.0;
		csmy = cascade.y + margin / 2.0;
		if( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS && linearDepth >= csmx && ( linearDepth < csmy || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 ) ) {
			float dist = min( linearDepth - csmx, csmy - linearDepth );
			float ratio = clamp( dist / margin, 0.0, 1.0 );
			if( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS ) {
				vec3 prevColor = directLight.color;
				directionalLightShadow = directionalLightShadows[ i ];
				directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
				bool shouldFadeLastCascade = UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth > cascadeCenter;
				directLight.color = mix( prevColor, directLight.color, shouldFadeLastCascade ? ratio : 1.0 );
			}
			ReflectedLight prevLight = reflectedLight;
			RE_Direct( directLight, geometry, material, reflectedLight );
			bool shouldBlend = UNROLLED_LOOP_INDEX != CSM_CASCADES - 1 || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth < cascadeCenter;
			float blendRatio = shouldBlend ? ratio : 1.0;
			reflectedLight.directDiffuse = mix( prevLight.directDiffuse, reflectedLight.directDiffuse, blendRatio );
			reflectedLight.directSpecular = mix( prevLight.directSpecular, reflectedLight.directSpecular, blendRatio );
			reflectedLight.indirectDiffuse = mix( prevLight.indirectDiffuse, reflectedLight.indirectDiffuse, blendRatio );
			reflectedLight.indirectSpecular = mix( prevLight.indirectSpecular, reflectedLight.indirectSpecular, blendRatio );
		}
	}
	#pragma unroll_loop_end
	#else
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y) directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && (linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1)) RE_Direct( directLight, geometry, material, reflectedLight );
	}
	#pragma unroll_loop_end
	#endif
#endif
`;
/* patch the three shader chunks once, the first time cascades are wanted (never on phones). Materials without USE_CSM compile to the same shader as before */
function csmChunks(){if(CSM.chunks)return;const S=THREE.ShaderChunk,A='#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',fb=S.lights_fragment_begin,lv=S.lights_lambert_vertex,
  B='#if NUM_DIR_LIGHTS > 0',C='directLightColor_Diffuse = PI * directLight.color;',ib=lv.indexOf(B),ic=ib<0?-1:lv.indexOf(C,ib);
 if(fb.split(A).length!==2||ic<0)throw new Error('CSM: shader chunk anchors not found');
 S.lights_fragment_begin=fb.replace(A,CSM_FRAG+'\n'+A+' && !defined( USE_CSM )');
 S.lights_pars_begin='#if defined( USE_CSM ) && defined( CSM_CASCADES )\nuniform vec2 CSM_cascades[CSM_CASCADES];\nuniform float cameraNear;\nuniform float shadowFar;\n#endif\n'+S.lights_pars_begin;
 S.lights_lambert_vertex=lv.slice(0,ic+C.length)+'\n\t\t#if defined( USE_CSM ) && defined( CSM_CASCADES )\n\t\tdirectLightColor_Diffuse *= ( UNROLLED_LOOP_INDEX < CSM_CASCADES ) ? 1.0 / float( CSM_CASCADES ) : 1.0;\n\t\t#endif'+lv.slice(ic+C.length);
 CSM.chunks=true}
function csmLightsMake(){if(CSM.lights.length)return;CSM.main=new CSMFrustum();CSM.tmp=new CSMFrustum();
 for(let i=0;i<CSM.n;i++){const l=new THREE.DirectionalLight(0xffffff,1);l.castShadow=true;l.visible=false;l.name='csm'+i;
  Object.assign(l.shadow.camera,{near:1,far:420});l.shadow.bias=-.00025;l.shadow.normalBias=[.015,.03,.07][i];
  scene.add(l);scene.add(l.target);CSM.lights.push(l)}}
/* the cascade breaks, frustums and shadow camera sizes: again whenever the map, the field of view or the window shape changes */
function csmFrustums(C){const k=[mapId,camera.fov,camera.aspect,camera.near,camera.far,CSM.size].join();if(k===CSM.key)return;CSM.key=k;
 CSM.far=Math.min(camera.far,C.far);CSM.br.length=0;for(const b of C.br)CSM.br.push(b);
 CSM.main.setFromProjectionMatrix(camera.projectionMatrix,CSM.far);CSM.main.split(CSM.br,CSM.fr);
 for(let i=0;i<CSM.fr.length;i++){const sc=CSM.lights[i].shadow.camera,f=CSM.fr[i],nv=f.vertices.near,fv=f.vertices.far,p1=fv[0],p2=p1.distanceTo(fv[2])>p1.distanceTo(nv[2])?fv[2]:nv[2];
  let w=p1.distanceTo(p2);if(CSM.fade){const ld=fv[0].z/(Math.max(camera.far,CSM.far)-camera.near);w+=.25*ld*ld*(Math.max(camera.far,CSM.far)-camera.near)}
  sc.left=-w/2;sc.right=w/2;sc.top=w/2;sc.bottom=-w/2;sc.far=C.mg+w*1.6+80;sc.updateProjectionMatrix()}
 const v=CSM.U.c.value;while(v.length<CSM.n)v.push(new THREE.Vector2());for(let i=0;i<CSM.n;i++)v[i].set(CSM.br[i-1]||0,CSM.br[i]);
 CSM.U.n.value=camera.near;CSM.U.f.value=CSM.far;renderer.shadowMap.needsUpdate=true}
/* move each cascade light over its slice of the view, snapped to whole shadow texels so the edges do not crawl as you move */
function csmPlace(C){const K=CSM.K;K.position.set(0,0,0);K.lookAt(CSM.dir);K.updateMatrixWorld(true);camera.updateMatrixWorld();
 CSM.m4.multiplyMatrices(K.matrixWorldInverse,camera.matrixWorld);
 for(let i=0;i<CSM.fr.length;i++){const l=CSM.lights[i],sc=l.shadow.camera,tw=(sc.right-sc.left)/CSM.size,th=(sc.top-sc.bottom)/CSM.size,b=CSM.box.makeEmpty();
  CSM.fr[i].toSpace(CSM.m4,CSM.tmp);for(let j=0;j<4;j++){b.expandByPoint(CSM.tmp.vertices.near[j]);b.expandByPoint(CSM.tmp.vertices.far[j])}
  const c=b.getCenter(CSM.c);c.z=b.max.z+C.mg;c.x=Math.floor(c.x/tw)*tw;c.y=Math.floor(c.y/th)*th;c.applyMatrix4(K.matrixWorld);
  l.position.copy(c);l.target.position.copy(c).add(CSM.dir);l.updateMatrixWorld();l.target.updateMatrixWorld()}}
function csmWrap(){const SM=renderer.shadowMap;if(SM.csmW)return;SM.csmW=1;const o=SM.render;
 SM.render=function(L,sc,cam){if(!CSM.on)return o.call(this,L,sc,cam);const nu=this.needsUpdate,m=cam.layers.mask,rest=L.filter(l=>CSM.lights.indexOf(l)<0);
  try{for(let i=0;i<CSM.n;i++){const l=CSM.lights[i];if(L.indexOf(l)<0)continue;this.needsUpdate=nu;cam.layers.mask=i?1<<(5+i):m;o.call(this,i?[l]:[l,...rest],sc,cam)}}
  finally{cam.layers.mask=m}}}
function csmOn(){csmChunks();csmLightsMake();csmWrap();for(const l of CSM.lights)l.visible=true;sunL.visible=false;if(sunL.shadow.map){sunL.shadow.map.dispose();sunL.shadow.map=null}
 CSM.on=true;CSM.key='';renderer.shadowMap.needsUpdate=true}
function csmOff(){for(const l of CSM.lights){l.visible=false;if(l.shadow.map){l.shadow.map.dispose();l.shadow.map=null}}sunL.visible=true;
 for(const m of CSM.mats)csmUnpatch(m);CSM.mats.clear();CSM.on=false;CSM.key='';renderer.shadowMap.needsUpdate=true}
/* before PBR and the render: follow the game's sun */
function csmTick(){if(TOUCH||CSM.bad)return;try{csmStep()}catch(e){CSM.bad=true;console.warn('CSM off:',e);try{csmOff()}catch(e2){}}}
function csmStep(){if(!csmWant()){if(CSM.on)csmOff();return}if(!CSM.on)csmOn();
 const C=CSMMAP[mapId],sz=QL.lv===0?2048:1024;
 if(sz!==CSM.size){CSM.size=sz;CSM.key='';for(const l of CSM.lights){l.shadow.mapSize.set(sz,sz);if(l.shadow.map){l.shadow.map.dispose();l.shadow.map=null}}}
 csmFrustums(C);sunL.updateMatrixWorld();sunL.target.updateMatrixWorld();
 CSM.dir.setFromMatrixPosition(sunL.target.matrixWorld).sub(CSM.c.setFromMatrixPosition(sunL.matrixWorld)).normalize();
 for(const l of CSM.lights){l.color.copy(sunL.color);l.intensity=sunL.intensity}
 /* the near cascade is redrawn every frame (at High), the middle one every second frame and the far one every third:
    they cover more ground and change less, and things in them are small on screen */
 CSM.frame++;for(let i=1;i<CSM.n;i++){const sh=CSM.lights[i].shadow;sh.autoUpdate=false;if(CSM.frame%(i+1)===i-1||!sh.map)sh.needsUpdate=true}
 csmPlace(C)}
/* the far cascades only draw big shadow casters: the middle one things over about 1.5 m across, the far one over 6 m (buildings, cars,
   containers, trees). Small props, debris and people cast only into the near cascade, where their shadow is big enough to see.
   Done with layers 6 and 7. three.js r128 tests a shadow caster's layers against the main camera, so the shadow pass is drawn once per
   cascade with the camera's layer mask set for that cascade, and the mask goes back before anything else is drawn. */
const _csmS=new THREE.Sphere();
function csmSize(o){const g=o.geometry;let r=99;if(g&&!o.isInstancedMesh){if(!g.boundingSphere)g.computeBoundingSphere();o.updateWorldMatrix(true,false);r=g.boundingSphere?_csmS.copy(g.boundingSphere).applyMatrix4(o.matrixWorld).radius:99}
 o.userData.csmR=r;if(r>=.75)o.layers.enable(6);if(r>=3)o.layers.enable(7)}
/* after PBR has swapped materials, just before the render: every lit material in the scene gets the cascade shader */
const csmLit=m=>m&&(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshStandardMaterial||m.isMeshToonMaterial);
function csmPatch(m){const u=m.userData;if(u.csm)return;u.csm=1;
 u.csmOb=Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')?m.onBeforeCompile:null;u.csmCk=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?m.customProgramCacheKey:null;
 const ob=u.csmOb;m.onBeforeCompile=function(s,r){if(ob)ob.call(this,s,r);s.uniforms.CSM_cascades=CSM.U.c;s.uniforms.cameraNear=CSM.U.n;s.uniforms.shadowFar=CSM.U.f};
 if(ob&&!u.csmCk){const k=ob.toString();m.customProgramCacheKey=()=>k}
 u.csmDf=!m.defines;m.defines=m.defines||{};m.defines.USE_CSM=1;m.defines.CSM_CASCADES=CSM.n;if(CSM.fade)m.defines.CSM_FADE='';m.needsUpdate=true;CSM.mats.add(m)}
function csmUnpatch(m){const u=m.userData;if(!u.csm)return;delete u.csm;
 if(u.csmOb)m.onBeforeCompile=u.csmOb;else delete m.onBeforeCompile;if(u.csmCk)m.customProgramCacheKey=u.csmCk;else delete m.customProgramCacheKey;
 if(m.defines){delete m.defines.USE_CSM;delete m.defines.CSM_CASCADES;delete m.defines.CSM_FADE;if(u.csmDf)delete m.defines}delete u.csmOb;delete u.csmCk;delete u.csmDf;m.needsUpdate=true}
function csmMats(){if(!CSM.on)return;const seen=CSM.frame%240===0?new Set():null;
 scene.traverse(o=>{if(!o.isMesh)return;if(o.castShadow&&o.userData.csmR===undefined)csmSize(o);for(const m of Array.isArray(o.material)?o.material:[o.material])if(csmLit(m)){csmPatch(m);if(seen)seen.add(m)}});
 /* now and then let go of materials that left the scene (an old map), so they are not kept alive and come back clean */
 if(seen)for(const m of CSM.mats)if(!seen.has(m)){csmUnpatch(m);CSM.mats.delete(m)}}
window.__duskCSM={hold:b=>{CSM.hold=!!b},level:n=>{QL.auto=false;QL.lv=n;qApply();return QLN[n]},state:()=>({on:CSM.on,bad:!!CSM.bad,size:CSM.size,mats:CSM.mats.size,far:CSM.far,breaks:CSM.U.c.value.map(v=>[+(v.x*CSM.far).toFixed(1),+(v.y*CSM.far).toFixed(1)]),
 widths:CSM.lights.map(l=>+(l.shadow.camera.right*2).toFixed(1)),sun:sunL.visible,sunWidth:+(sunL.shadow.camera.right*2).toFixed(1),sunMap:sunL.shadow.mapSize.x,
 patched:(()=>{let n=0;scene.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))if(m&&m.defines&&m.defines.USE_CSM)n++});return n})()})};
