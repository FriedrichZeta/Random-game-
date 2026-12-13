/* ---------- weapons ---------- */
const RAR=[{n:'Starter',c:'#c9c2b6'},{n:'Common',c:'#8fd16a'},{n:'Rare',c:'#4fa3ff'},{n:'Epic',c:'#c06bff'},{n:'Legendary',c:'#ffb21f'},{n:'Mythic',c:'#ff3d2e'},{n:'Secret',c:'#b35bff'}];
const W={
 pistol:{n:'Pistol',r:0,bs:260,mx:60,zoom:1.3,dmg:26,rate:.22,mag:12,rt:1,spr:.004,kick:.016,snd:'p'},
 smg:{n:'Lightning SMG',r:1,bs:280,mx:175,zoom:1.4,dmg:15,rate:.07,mag:35,rt:1.2,spr:.014,kick:.007,snd:'s'},
 ar:{n:'Assault Rifle',r:1,bs:380,mx:150,zoom:1.7,scope:2,dmg:24,rate:.1,mag:30,rt:1.4,spr:.006,kick:.011,snd:'a'},
 shotgun:{n:'Storm Shotgun',r:2,bs:220,mx:36,zoom:1.25,dmg:15,pel:9,rate:.8,mag:6,rt:1.7,spr:.065,kick:.05,snd:'g',off:[0,0,-.06]},
 sniper:{n:'Eagle Sniper',r:2,bs:700,mx:25,scope:1,dmg:150,pierce:3,rate:1.1,mag:5,rt:1.8,spr:.0004,kick:.06,snd:'n',off:[0,0,-.14]},
 minigun:{n:'Dragon Minigun',r:3,bs:320,mx:300,zoom:1.2,dmg:14,rate:.045,mag:150,rt:2.6,spr:.02,kick:.004,slow:.7,snd:'m',glow:0xc06bff,off:[.02,-.02,0]},
 plasma:{n:'Plasma Ray',r:3,bs:120,bg:0,mx:120,zoom:1.6,dmg:34,pierce:5,rate:.09,mag:40,rt:1.5,spr:.003,kick:.006,glow:0x5ff0ff,tr:0x5ff0ff,snd:'l'},
 dragon:{n:'Dragon Rifle',r:5,bs:240,bg:3,mx:180,zoom:1.6,dmg:44,pierce:2,rate:.11,mag:36,rt:1.9,spr:.005,kick:.013,glow:0xff6a1a,tr:0xff7a2a,snd:'d',burn:16,breath:6,off:[.01,-.012,-.11]},
 storm:{n:'Storm Wyrm',r:5,mx:160,zoom:1.5,dmg:80,rate:.2,mag:20,rt:1.8,spr:.003,kick:.032,glow:0x7fe6ff,tr:0x9fe8ff,snd:'z',zap:1,chain:3,wyrm:6,off:[.01,-.012,-.12],tip2:'Lightning bolts chain to 3 more zombies (+1 per Piercing perk) and shock them · +25% overcharge on a lone target · every 6th shot unleashes a Thunder Wyrm · Y: Eye of the Storm'},
 void:{n:'Void Sword',r:6,melee:1,cut:1,nh:'Next: triple void wave',dmg:340,rate:.34,swf:.9,rch:1.5,mag:1,mx:0,rt:1,spr:0,kick:0,zoom:1,glow:0xb35bff,snd:'v',tip:'Damage 340 · Longest reach · Cuts buildings · Every swing fires a void wave · Every 3rd swing fires 3 big waves · Hits heal 1 HP, kills heal 8 HP'},
 great:{n:'Titan Greatsword',r:5,cls:1,melee:1,cut:1,dmg:230,rate:.5,swf:1.4,rch:1.3,ps:.64,mag:1,mx:0,rt:1,spr:0,kick:0,zoom:1,glow:0xffa83a,tc:0xffa050,snd:'v',nh:'Next: ground slam',tip:'Damage 230 · Huge cleave · Cuts buildings · Every 3rd swing slams the ground · Kills heal 4 HP'},
 twin:{n:'Shadow Twin Blades',r:5,cls:1,melee:1,dmg:110,rate:.17,swf:.5,rch:1.05,ps:.85,mag:1,mx:0,rt:1,spr:0,kick:0,zoom:1,glow:0xb06bff,snd:'v',nh:'Next: shadow dash',tip:'Damage 110 · Very fast strikes · 25% chance of a double-damage critical · Every 3rd swing dashes forward through zombies for double damage while untouchable · Kills heal 6 HP'},
 revolver:{n:'Thunder Revolver',r:3,bs:420,mx:36,zoom:1.45,dmg:95,pierce:2,rate:.42,mag:6,rt:2,spr:.0025,kick:.075,glow:0x7fd8ff,tr:0xfff0c0,snd:'k',off:[-.035,.035,-.09],tip2:'Last bullet is a Thunder round: 2× damage, +2 pierce'},
 rocket:{n:'Rocket Launcher',r:4,mx:12,zoom:1.4,dmg:240,boom:4.8,rate:1,mag:4,rt:2.2,spr:.002,kick:.05,glow:0xff4a2a,snd:'r',off:[.04,-.05,.06]}
};
/* feel per weapon: hs = headshot damage multiplier, adsS = how fast it aims down sights (higher is faster; `ads` is the aim offset [x,y,z] in the view),
   rx = sideways recoil drift (positive pulls right). Weapons without an entry keep the old values (head ×2). */
for(const[k,v]of Object.entries({pistol:{hs:2.2,adsS:16},smg:{hs:1.6,adsS:15},ar:{hs:1.8,adsS:11,rx:.12},shotgun:{hs:1.4,adsS:13},
 sniper:{hs:3,adsS:7},minigun:{hs:1.5,adsS:6,rx:.18},plasma:{hs:1.8,adsS:11},dragon:{hs:1.9,adsS:10,rx:-.1},storm:{hs:2,adsS:10},
 revolver:{hs:2.5,adsS:13,rx:.08},rocket:{hs:1,adsS:8}}))Object.assign(W[k],v);
const std=(c,m,r,o)=>{const col=new THREE.Color(c),sp=col.clone().lerp(new THREE.Color(0xffffff),.55).multiplyScalar(.08+m*.75);return new THREE.MeshPhongMaterial(Object.assign({color:col.multiplyScalar(1-m*.35),specular:sp,shininess:6+(1-r)*(1-r)*140},o))};
const woodT=tex(128,(g,s)=>{g.fillStyle='#7a4a28';g.fillRect(0,0,s,s);for(let i=0;i<46;i++){g.strokeStyle=`rgba(${Math.random()<.5?'40,20,8':'160,100,60'},${rand(.15,.35)})`;g.lineWidth=rand(1,3);g.beginPath();let y=rand(0,s);g.moveTo(0,y);for(let x=0;x<=s;x+=16){y+=rand(-3,3);g.lineTo(x,y)}g.stroke()}});
