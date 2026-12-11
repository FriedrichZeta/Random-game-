/* adaptive quality: lowers render cost when the frame rate stays low */
/* Graphics presets (Settings): High, Medium, Low, or Auto, which starts at High and steps down a level whenever
   the frame rate stays under the target (40 FPS on touch screens, 55 on desktop) for about 3 seconds of play. */
const QL={lv:0,a:[],at:0,skip:90,sh:1,f:0,auto:true,sm0:0,pr:Math.min(devicePixelRatio,TOUCH?1.5:2)},QLN=['High','High-','Medium','Low'],
 QCROWD=()=>[1,1,.7,.5][QL.lv];
function qApply(){const L=QL.lv,pr=[QL.pr,Math.min(QL.pr,1.25),Math.min(QL.pr,1),Math.min(QL.pr,.8)][L];
 renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);PCAP=[TOUCH?90:180,TOUCH?60:110,60,40][L];QL.sh=[1,2,3,4][L];
 if(!TOUCH){renderer.shadowMap.autoUpdate=QL.sh===1;renderer.shadowMap.needsUpdate=true;if(!QL.sm0)QL.sm0=sunL.shadow.mapSize.x;const sm=L>=2?Math.min(1024,QL.sm0):QL.sm0;if(sunL.shadow.mapSize.x!==sm){sunL.shadow.mapSize.set(sm,sm);if(sunL.shadow.map){sunL.shadow.map.dispose();sunL.shadow.map=null}}}
 while(parts.length>PCAP)pDrop(parts.shift())}
function qTick(raw){if(!QL.auto||state!=='play'||document.hidden||raw>.5){QL.a.length=0;QL.at=0;return}
 if(QL.skip>0){QL.skip--;return}QL.a.push(raw);QL.at+=raw;if(QL.at<3||QL.a.length<30)return;
 const a=QL.a.sort((x,y)=>x-y),n=Math.floor(a.length*.85);let m=0;for(let i=0;i<n;i++)m+=a[i];m/=n;QL.a.length=0;QL.at=0;
 if(m>1/(TOUCH?40:55)&&QL.lv<3){QL.lv++;QL.skip=60;qApply()}}
