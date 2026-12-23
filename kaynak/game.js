import * as G3 from './world.js';
const THREE=G3.THREE,PI=Math.PI,sin=Math.sin,abs=Math.abs,max=Math.max;
const cv=document.getElementById('gl');
/* ================= KELİMELER ================= */
const W=s=>s.split(',').map(x=>{const[en,tr,alt]=x.split(':');return{en,tr,alt:alt?alt.split('|'):[]}});
const WORLDS=[
 {id:'ev',name:'Evim',icon:'🏠',cls:'orange',floor:0xc99a63,words:W('bed:yatak,chair:sandalye,table:masa,lamp:lamba,door:kapı,window:pencere,clock:saat,television:televizyon:tv|t v,cup:fincan,sofa:koltuk')},
 {id:'okul',name:'Okulum',icon:'🎒',cls:'purple',floor:0xd9b98a,words:W('book:kitap,pencil:kurşun kalem,bag:çanta:bags,ruler:cetvel,eraser:silgi,board:yazı tahtası:bored,scissors:makas,globe:dünya küresi,crayon:pastel boya,notebook:defter:note book')},
 {id:'hareket',name:'Hareketler',icon:'🤸',cls:'pink',floor:0x8fd18a,words:W('run:koşmak,jump:zıplamak,sit:oturmak,walk:yürümek,sleep:uyumak,clap:alkışlamak,wave:el sallamak:waive,dance:dans etmek,eat:yemek yemek,drink:içmek')},
 {id:'temel',name:'Doğa ve Temel',icon:'🌳',cls:'green',floor:0x86c96f,words:W('apple:elma,banana:muz,ball:top:bawl,cat:kedi,dog:köpek,fish:balık,tree:ağaç,car:araba,sun:güneş:son,house:ev')}
];
const ALL=WORLDS.flatMap(w=>w.words);


/* ================= SES ================= */
let ac;
function beep(notes,type='triangle'){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+i*.12;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.16,s);g.gain.exponentialRampToValueAtTime(.001,s+.22);o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+.24)})}catch(e){}}
const synth=window.speechSynthesis;
function say(text,lang='en-US',rate=.85){
 if(!synth)return false;synth.cancel();
 const u=new SpeechSynthesisUtterance(text),v=synth.getVoices(),p=lang.slice(0,2);
 u.lang=lang;u.rate=rate;u.voice=v.find(x=>x.lang.replace('_','-')===lang)||v.find(x=>x.lang.startsWith(p))||null;
 synth.speak(u);return true}
if(synth)synth.getVoices();

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,recTimer=0;
function stopRec(){clearTimeout(recTimer);if(rec){rec.onresult=rec.onerror=rec.onend=null;try{rec.abort()}catch(e){}rec=null}}
const norm=s=>s.toLowerCase().replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
function matches(word,heard){
 if(word.keys)return heard.some(h=>{const s=' '+norm(h)+' ';return word.keys.every(g=>g.some(o=>s.includes(' '+o+' ')))});
 const ok=[word.en,word.en+'s',...word.alt];
 return heard.some(h=>{const s=' '+norm(h)+' ';return ok.some(o=>s.includes(' '+o+' '))})}


/* ================= DÜNYA ================= */
const $=i=>document.getElementById(i);
const RAD=14;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const AREAS=[
 {id:'ev',name:'Ev Mahallesi',icon:'🏠',x:-27,z:22,floor:0xcda873,pass:'door',part:'Roket motoru',words:['bed','chair','table','lamp','clock','television','cup','sofa','window']},
 {id:'okul',name:'Okul',icon:'🎒',x:27,z:22,floor:0xd8c29a,pass:'bag',part:'Roket gövdesi',words:['book','pencil','ruler','eraser','board','scissors','globe','crayon','notebook']},
 {id:'park',name:'Oyun Parkı',icon:'🤸',x:28,z:-25,floor:0xe2b98c,pass:'ball',part:'Roket penceresi',words:['run','jump','sit','walk','sleep','clap','wave','dance','eat','drink']},
 {id:'ciftlik',name:'Çiftlik',icon:'🌳',x:-28,z:-25,floor:0x9ccc62,pass:'tree',part:'Roket burnu',words:['apple','banana','cat','dog','fish','sun','house']}
];
const word=en=>ALL.find(w=>w.en===en);
for(const a of AREAS){a.gate=Math.atan2(-a.x,-a.z);a.gx=a.x+sin(a.gate)*RAD;a.gz=a.z+Math.cos(a.gate)*RAD}
const CHEST=[[-44,2],[13,-40],[45,38],[-14,42]];
const solids=[{x:0,z:9,r:2.2}],trees=[],flowers=[],stars=[];
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const dist=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
function nearRoad(x,z){return AREAS.some(a=>{const L=a.gx*a.gx+a.gz*a.gz,u=max(0,Math.min(1,(x*a.gx+z*a.gz)/L));return dist(x,z,a.gx*u,a.gz*u)<4})}
const open=(x,z,m)=>dist(x,z,0,0)>18&&!(abs(x)<13&&z>9&&z<43)&&!(abs(x)<9&&z<-23)&&![[-30,6],[24,18],[33,-1],[40,-1],[43,-1],[2,-30],...CHEST].some(([a,b])=>dist(x,z,a,b)<4)&&AREAS.every(a=>dist(x,z,a.x,a.z)>RAD+m)&&!nearRoad(x,z);
while(trees.length<74){const x=rnd()*110-55,z=rnd()*104-52;if(open(x,z,2)){trees.push({x,z,s:.8+rnd()*.7,k:trees.length%3});solids.push({x,z,r:.45})}}
while(flowers.length<420){const x=rnd()*100-50,z=rnd()*96-48;if(open(x,z,1))flowers.push({x,z,c:[0xffd23f,0xe8548b,0xffffff,0x8b5cf6][flowers.length%4]})}
while(stars.length<20){const x=rnd()*80-40,z=rnd()*76-38;if(AREAS.every(a=>dist(x,z,a.x,a.z)>RAD+1)&&dist(x,z,0,9)>5&&!(abs(x)<11&&z>24)&&!solids.some(s=>dist(x,z,s.x,s.z)<2))stars.push({x,z,i:stars.length})}
/* bina engelleri (alanın arka tarafında) */
for(const a of AREAS){const b=a.gate+PI;a.bx=a.x+sin(b)*9;a.bz=a.z+Math.cos(b)*9;if(a.id!=='park')solids.push({x:a.bx,z:a.bz,r:3.5});if(a.id==='okul')for(const s of[-1,1])solids.push({x:a.bx+Math.cos(a.gate)*3.7*s,z:a.bz-sin(a.gate)*3.7*s,r:2.6})}
const POND={x:40,z:-1,r:5};solids.push({x:POND.x,z:POND.z,r:4.7});

/* ================= DURUM ================= */
let player='kucuk',save=null,stations=[],playing=false,busy=false;
const hero={x:0,z:0,h:0,y:0,vy:0,v:0,car:false,horse:false,act:null,actT:0};
const car={x:6,z:3,h:-.5,v:0,spin:0};
let camYaw=0,camDist=11,joy={x:0,y:0},running=false,party=0,launch=0,now=0,T0=0,petMode='',petT=0,lvSetup=()=>{};
const store={get(){try{return JSON.parse(localStorage.getItem('roketKasifi_'+player))}catch(e){return null}},set(){try{localStorage.setItem('roketKasifi_'+player,JSON.stringify(save))}catch(e){}}};
const fresh=()=>{const n=player==='kucuk'?3:5;return{area:0,open:false,done:[],phase:'gate',score:0,got:[],keys:false,words:AREAS.map(a=>shuffle([...a.words]).slice(0,n))}};
function buildStations(){
 stations=[];AREAS.forEach((a,i)=>save.words[i].forEach((en,k,l)=>{
  const ang=a.gate+PI+(k-(l.length-1)/2)*(l.length>3?.95:1.4),r=l.length>3?(k%2?3.2:7):5;
  stations.push({area:i,w:word(en),x:a.x+sin(ang)*r,z:a.z+Math.cos(ang)*r,h:a.gate})}));
}
const solved=s=>save.done.includes(s.w.en);
const areaLeft=i=>stations.filter(s=>s.area===i&&!solved(s)).length;

/* ================= HAREKET ================= */
const keys={};
function blocked(x,z,px,pz,rad){
 if(abs(x)>50||abs(z)>47)return true;
 if(wallHit(x,z,px,pz,rad))return true;
 if(solids.some(s=>dist(x,z,s.x,s.z)<s.r+rad&&dist(x,z,s.x,s.z)<dist(px,pz,s.x,s.z)))return true;
 return save.level==='roket'&&AREAS.some((a,i)=>{const d=dist(x,z,a.x,a.z),p=dist(px,pz,a.x,a.z);
  if(abs(d-RAD)>rad&&(d<RAD)===(p<RAD))return false;
  const g=Math.atan2(x-a.x,z-a.z),inGap=Math.cos(g-a.gate)>.96,isOpen=save.level!=='roket'||i<save.area||(i===save.area&&save.open);
  return!(inGap&&isOpen)&&abs(d-RAD)<abs(p-RAD)+.001});
}
function update(dt){
 let jx=joy.x+((keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)),jy=joy.y+((keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0));
 const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
 if(busy||launch){jx=jy=0}
 const fast=running||keys.Shift;
 const mx=sin(camYaw)*jy-Math.cos(camYaw)*jx,mz=Math.cos(camYaw)*jy+sin(camYaw)*jx,mm=Math.hypot(mx,mz);
 const turnTo=(h,want,k)=>h+Math.atan2(sin(want-h),Math.cos(want-h))*Math.min(1,k*dt);
 const who=hero.car?car:hero.horse?horse:hero;
 const max_=hero.car?(fast?17:11):hero.horse?(fast?14:8):(fast?8:4);
 who.v+=((mm>.12?max_*Math.min(1,mm):0)-who.v)*Math.min(1,dt*(hero.car?2.5:hero.horse?4:9));
 if(mm>.12){who.h=turnTo(who.h,Math.atan2(mx,mz),hero.car?3.5:hero.horse?5:11);hero.act=null;if(jy>-.3)camYaw=turnTo(camYaw,who.h,hero.car?1.6:.7)}
 if(who.v>.05){const nx=who.x+sin(who.h)*who.v*dt,nz=who.z+Math.cos(who.h)*who.v*dt,r=hero.car?1.4:hero.horse?.9:.55;
  const step=who.v*dt;let moved=false;
  for(const o of[0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4]){const k=o?Math.max(.55,Math.cos(o)):1,x=who.x+sin(who.h+o)*step*k,z=who.z+Math.cos(who.h+o)*step*k;
   if(!blocked(x,z,who.x,who.z,r)){who.x=x;who.z=z;moved=true;break}}
  /* ev kapısının yanına çarpınca kapıya doğru yönlendir */
  if(doorOpen()&&!hero.car&&abs(who.z-26)<1.6&&abs(who.x)>.55&&abs(who.x)<4.5&&abs(Math.cos(who.h))>.5){const x=who.x-Math.sign(who.x)*3*dt;if(!blocked(x,who.z,who.x,who.z,r))who.x=x}
  if(!moved)who.v*=.5}
 if(hero.car){car.spin+=car.v*dt*2;hero.x=car.x;hero.z=car.z;hero.h=car.h;hero.v=car.v}
 if(hero.horse){hero.x=horse.x;hero.z=horse.z;hero.h=horse.h;hero.v=horse.v}
 hero.vy-=18*dt;hero.y=max(0,hero.y+hero.vy*dt);if(hero.y===0)hero.vy=0;
 if(!busy&&!launch){
  for(const s of stars)if(!save.got.includes(s.i)&&dist(hero.x,hero.z,s.x,s.z)<(hero.car?2.2:1.2)){save.got.push(s.i);save.score++;store.set();const n=save.got.length;beep([880,1320]);say(NUMS[n-1]||'star');sfx('coin');burst(s.x,1.2,s.z,0xffd21a);toast(`⭐ ${NUMS[n-1]||'star'} = ${n}`);hud()}
  if(save.level==='roket'&&save.phase==='carry'&&dist(hero.x,hero.z,0,9)<(hero.car?6:4.6))deliver();
  context();
 }
 levelUpdate(dt);
}
const NUMS='one,two,three,four,five,six,seven,eight,nine,ten,eleven,twelve,thirteen,fourteen,fifteen,sixteen,seventeen,eighteen,nineteen,twenty'.split(',');

/* ================= GÖREVLER ================= */
function target(){
 if(save.level!=='roket')return save.st===99?null:levelTarget();
 const a=AREAS[save.area];
 if(!a)return{x:0,z:9};
 if(save.phase==='gate')return{x:a.gx,z:a.gz};
 if(save.phase==='words'){const l=stations.filter(s=>s.area===save.area&&!solved(s));l.sort((p,q)=>dist(hero.x,hero.z,p.x,p.z)-dist(hero.x,hero.z,q.x,q.z));return l[0]}
 if(save.phase==='part')return{x:a.x+sin(a.gate)*4,z:a.z+Math.cos(a.gate)*4};
 return{x:0,z:9};
}
function goalText(){
 if(save.level!=='roket')return save.st===99?'🏆 Bölüm tamam!':levelGoal();
 const a=AREAS[save.area];
 if(!a)return'🚀 Roket hazır! Rokete git ve fırlat.';
 if(save.phase==='gate')return`${a.icon} ${a.name} kapısına git ve aç.`;
 if(save.phase==='words')return`${a.icon} Yıldızlı eşyaları bul: ${areaLeft(save.area)} tane kaldı.`;
 if(save.phase==='part')return`📦 ${a.part} ortaya çıktı. Git ve al!`;
 return`🚀 ${a.part} parçasını rokete götür!`;
}
function hud(){$('goal').textContent=goalText();$('score').textContent=save.score-(save.spent||0)}
let toastT;function toast(t,ms=2600){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('show'),ms)}
let action=null,actionLabel='';
function context(){
 let l='',f=null;const a=AREAS[save.area];
 const near=(p,r)=>dist(hero.x,hero.z,p.x,p.z)<r;
 const rk=save.level==='roket';
 const lv=!rk&&(!hero.car||save.level==='balon')&&save.st!==99&&levelContext(near);
 const fr=freeContext(near);
 if(lv)[l,f]=lv;
 else if(hero.horse&&!(rk&&a&&save.phase==='gate'&&near({x:a.gx,z:a.gz},4))){l='🐴 Attan in';f=()=>dismount(horse,'horse')}
 else if(rk&&a&&save.phase==='gate'&&near({x:a.gx,z:a.gz},hero.car?6:4)){l='🔑 Kapıyı aç';f=()=>quiz(word(a.pass),()=>{save.open=true;save.phase='words';store.set();hud();toast('🎉 Kapı açıldı! İçeri gir.')})}
 else if(rk&&a&&save.phase==='part'&&!hero.car&&near(target(),2.8)){l='✋ Al';f=()=>{save.phase='carry';store.set();hud();beep([500,700,900]);toast('💪 Aldın! Şimdi rokete götür.')}}
 else if(hero.car){l='🚪 Arabadan in';f=exitCar}
 else if(near(car,3.4)){l='🚗 Arabaya bin';f=()=>{if(save.keys)enterCar();else quiz(word('car'),()=>{save.keys=true;store.set();toast('🔑 Anahtar senin! Bas gaza.');enterCar()})}}
 else if(rk&&!a&&near({x:0,z:9},5)){l='🚀 Fırlat';f=()=>quiz({en:'rocket',tr:'roket',alt:[]},startLaunch,['araba','uçak'])}
 else if(fr)[l,f]=fr;
 else if(rk){const s=stations.find(s=>near(s,2.8));
  if(s){const i=s.area,cur=i===save.area&&save.phase==='words';
   if(!solved(s)&&cur){l='🔍 İncele';f=()=>quiz(s.w,()=>{save.done.push(s.w.en);if(i===2){hero.act=s.w.en;hero.actT=now+4;hero.h=camYaw+PI}
      if(!areaLeft(i)){save.phase='part';toast(`🎁 Hepsini bildin! ${AREAS[i].part} ortaya çıktı.`,3500)}store.set();hud()})}
   else if(solved(s)){l='🔊 '+s.w.en;f=()=>{say(s.w.en);toast(`${s.w.en} = ${s.w.tr}`);if(i===2){hero.act=s.w.en;hero.actT=now+4}}}}}
 action=f;if(l!==actionLabel){actionLabel=l;$('act').textContent=l;$('act').style.display=l?'block':'none';if(l)layout()}
}
function enterCar(){hero.car=true;hero.act=null;car.v=0;camYaw=car.h;beep([200,300,400],'square')}
function exitCar(){dismount(car,'car')}
function dismount(m,k){
 for(const o of[PI/2,-PI/2,PI,0]){const x=m.x+sin(m.h+o)*2.3,z=m.z+Math.cos(m.h+o)*2.3;
  if(!blocked(x,z,m.x,m.z,.55)){hero[k]=false;hero.x=x;hero.z=z;hero.v=0;m.v=0;return}}
 toast('Burada inemezsin, biraz ilerle.')}
function deliver(){
 const a=AREAS[save.area];save.area++;save.open=false;save.phase=save.area<4?'gate':'launch';save.score+=5;store.set();hud();party=now+2;beep([523,659,784,1047,1319]);
 toast(`🚀 ${a.part} takıldı! +5 ⭐`+(save.area<4?` Sıradaki: ${AREAS[save.area].name}`:' Roket hazır!'),4000);
}
function startLaunch(){launch=now+.01;camYaw=0;hero.car=hero.horse=false;document.body.classList.remove('play');$('act').style.display='none';beep([200,250,300,350,400,500,600],'sawtooth');
 say('three, two, one, go!');
 setTimeout(()=>{if(!playing)return;launch=0;Object.assign(save,{area:0,open:false,done:[],phase:'gate',keys:save.keys,words:fresh().words});win()},6000)}

/* ================= SORU PANELİ ================= */
function quiz(cur,done,others){
 busy=true;actionLabel='';$('act').style.display='none';joy={x:0,y:0};$('knob').style.transform='';hero.v=car.v=0;
 let tries=0,locked=false;const kn=(save.know=save.know||{})[cur.en]||0;window.CUR=cur;
 const show=h=>{ui(`<button class="x gray" id="x">✕</button>`+h);$('sheet').classList.add('show');$('x').onclick=end};
 const end=()=>{stopRec();if(synth)synth.cancel();busy=false;$('sheet').classList.remove('show');close()};
 function reverse(){const n=player==='kucuk'?1:2,opts=shuffle([cur.en,...shuffle(ALL.filter(x=>x.tr!==cur.tr).map(x=>x.en)).slice(0,n)]);
  show(`<div class="q">İngilizcesi hangisi?</div><div class="word">${cur.tr}</div>${opts.map(o=>`<div class="opt"><button class="a" data-e="${o}">${o}</button><button class="gray" data-s="${o}">🔊</button></div>`).join('')}<div id="msg"></div>`);
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>say(b.dataset.s));
  document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{if(locked)return;if(b.dataset.e===cur.en){locked=true;b.classList.add('yes');beep([660,880,1100]);setTimeout(()=>{if(busy&&b.isConnected){locked=false;speak()}},700)}else{b.classList.add('no');b.disabled=true;beep([220,180],'sine');$('msg').textContent='🤔 Bir daha düşün!'}})}
 function meaning(){
  const n=player==='kucuk'?1:2,wrong=shuffle(others||ALL.filter(x=>x.tr!==cur.tr).map(x=>x.tr)).slice(0,n),opts=shuffle([cur.tr,...wrong]);
  show(`<div class="word" ${cur.en.length>12?'style="font-size:28px"':''}>${cur.en}</div><div class="q">Bunun Türkçesi ne?</div>${opts.map(o=>`<div class="opt"><button class="a" data-a="${o}">${o}</button><button class="gray" data-s="${o}">🔊</button></div>`).join('')}<div id="msg"></div>`);
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>say(b.dataset.s,'tr-TR',.9));
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(locked)return;
   if(b.dataset.a===cur.tr.replace(/&#39;/g,"'")){locked=true;b.classList.add('yes');beep([660,880,1100]);$('msg').textContent='👏 Doğru!';setTimeout(()=>{if(busy&&b.isConnected){locked=false;speak()}},800)}
   else{b.classList.add('no');b.disabled=true;beep([220,180],'sine');$('msg').textContent='🤔 Bir daha düşün!'}});
 }
 function speak(){
  const dots=()=>'💛'.repeat(3-tries)+'🤍'.repeat(tries);
  show(`<div class="word" ${cur.en.length>12?'style="font-size:28px"':''}>${cur.en}</div><div class="q">= ${cur.tr}. Şimdi İngilizce söyle!</div><button id="mic">🎤</button><div class="dots" id="dots">${dots()}</div><div id="msg">Mikrofona dokun ve söyle</div><button class="small gray" id="hold">👨‍👩‍👧 Büyük onayı (basılı tut)<i></i></button>`);
  holdButton(()=>{stopRec();success()});
  const mic=$('mic'),msg=t=>$('msg')&&($('msg').textContent=t);
  if(!SR){mic.disabled=true;msg('Bu tarayıcı dinleyemiyor. Bir büyük onaylasın.');return}
  mic.onclick=()=>{
   if(rec){try{rec.stop()}catch(e){}return}
   if(synth)synth.cancel();duck=now+7;
   let heard=[],err='',judged=false;const idle=()=>{clearTimeout(recTimer);rec=null;mic.classList.remove('on')};
   const judge=()=>{if(judged)return;judged=true;idle();
    if(!heard.length)return msg(micError(err));
    if(matches(cur,heard))return success();
    tries++;$('dots').textContent=dots();beep([250,200],'sine');msg(`Ben "${norm(heard[0])||'?'}" duydum. Tekrar dene!`);if(tries>=3)help()};
   rec=new SR();rec.lang='en-US';rec.interimResults=true;rec.maxAlternatives=8;
   rec.onresult=e=>{const r=e.results[e.results.length-1];heard=Array.from(r).map(a=>a.transcript);
    if(matches(cur,heard)||r.isFinal!==false){const x=rec;judge();try{x.abort()}catch(_){}}};
   rec.onerror=e=>{err=e.error};
   rec.onend=judge;
   try{rec.start();mic.classList.add('on');msg('👂 Dinliyorum...');recTimer=setTimeout(()=>{try{rec&&rec.stop()}catch(e){}},6000)}catch(e){idle();msg(micError(e.name))}
  };
 }
 function help(){
  stopRec();
  modal(`<div style="font-size:54px">🦜</div><p class="q">Hadi birlikte dinleyelim!</p><div class="word">${cur.en}</div><button class="green" id="l1">🔊 Dinle</button><button class="purple" id="l2">🐢 Yavaş dinle</button><br><button id="again" disabled>🎤 Tekrar dene (3 hak)</button>`);
  const listen=r=>{if(!say(cur.en,'en-US',r))$('card').querySelector('p').textContent='Sesli okuma yok. Bir büyük okusun.';$('again').disabled=false};
  $('l1').onclick=()=>listen(.85);$('l2').onclick=()=>listen(.45);$('again').onclick=()=>{close();tries=0;speak()};
 }
 function success(){end();save.know[cur.en]=kn+1;save.score+=3;burst(hero.x,1.6,hero.z);party=now+2;beep([523,659,784,1047]);say(cur.en);toast(`🎉 ${cur.en} = ${cur.tr}  +3 ⭐`);done();store.set();hud()}
 if(!others&&kn>=4&&kn%2===0)speak();else if(!others&&kn>=1&&kn%2===1)reverse();else{meaning();if(player==='kucuk')say(cur.en)}
}
function holdButton(ok){const b=$('hold');let h=0;const off=()=>{clearTimeout(h);b.classList.remove('h')};
 b.onpointerdown=()=>{b.classList.add('h');h=setTimeout(()=>{off();ok()},1500)};b.onpointerup=b.onpointerleave=b.onpointercancel=off;b.oncontextmenu=e=>e.preventDefault()}

/* ================= YENİ SÖZLÜK ================= */
const P_=(en,tr,keys,alt)=>({en,tr,keys,alt:alt||[]});
const PH={
 name:P_('What is your name?','Adın ne?',[['your'],['name']]),
 from:P_('Where are you from?','Nerelisin?',[['where'],['from']]),
 key:P_('Can I have the key, please?','Anahtarı alabilir miyim, lütfen?',[['can','may'],['key']]),
 open:P_('Open the door','Kapıyı aç',[['open'],['door']]),
 here:P_('Here you are','Buyur, al',[['here'],['you','ya']]),
 follow:P_('Follow me','Beni takip et',[['follow','fallow'],['me']]),
 stop:P_('Stop','Dur',[['stop']]),
 bday:P_('Happy birthday','Doğum günün kutlu olsun',[['happy'],['birthday']]),
 key1:P_('key','anahtar'),teddy:P_('teddy bear','oyuncak ayı',[['teddy','daddy','bear']]),
 horse:P_('horse','at'),capy:P_('capybara','kapibara',[['capybara','capibara','copy bara','cappy','capy']])
};
const PHR=['Kaç yaşındasın?','Nasılsın?','Hoşça kal','Teşekkür ederim','Günaydın','Kapıyı kapat','Buraya gel','Otur'];
const mk=(en,tr,alt)=>({en,tr,alt:alt||[]});
const CLOTHES=[mk('hat','şapka'),mk('T-shirt','tişört',['t shirt','tee shirt','tshirt']),mk('trousers','pantolon',['trouser','pants']),mk('shoes','ayakkabı',['shoe','shoos']),mk('jacket','ceket'),mk('glasses','gözlük',['glass']),mk('scarf','atkı'),mk('socks','çorap',['sock','sox'])];
const BEASTS=[mk('duck','ördek'),mk('sheep','koyun',['ship']),mk('cow','inek'),mk('rabbit','tavşan'),mk('chicken','tavuk')];
const PEOPLE=[
 {n:'Tom',c:'England',ct:'İngiltere',ab:"'den",cp:"'denim",x:-16,z:4,shirt:0xd9342b,hair:0xe0b050},
 {n:'Yuki',c:'Japan',ct:'Japonya',ab:"'dan",cp:"'danım",x:16,z:6,shirt:0x2563eb,hair:0x151515},
 {n:'Maria',c:'Spain',ct:'İspanya',ab:"'dan",cp:"'danım",x:10,z:-14,shirt:0xe8548b,hair:0x3a2415},
 {n:'Ali',c:'Turkey',ct:'Türkiye',ab:"'den",cp:"'denim",x:-10,z:-16,shirt:0x22a95b,hair:0x2a1a10},
 {n:'Anna',c:'Italy',ct:'İtalya',ab:"'dan",cp:"'danım",x:14,z:16,shirt:0x8b5cf6,hair:0xa0522d}];
const LILY={x:-5,z:5},MUM={x:-4,z:29},PARTY={x:0,z:-31},BARN={x:-28,z:-25};
const LEVELS=[
 {id:'roket',icon:'🚀',name:'Roket Kaşifi',d:'Parçaları topla, uzaya uç'},
 {id:'dedektif',icon:'🕵️',name:'Dedektif',d:'Sor, bul, kayıp ayıcığı kurtar'},
 {id:'parti',icon:'👕',name:'Partiye Hazırlan',d:'Kıyafetlerini giy, partiye git'},
 {id:'hayvan',icon:'🐾',name:'Hayvan Kurtarma',d:'Ata bin, hayvanları topla'},
 {id:'balon',icon:'🎈',name:'Balon Avı',d:'Rengi dinle, doğru balonu patlat'},
 {id:'yaris',icon:'🏁',name:'Harf Yarışı',d:'Arabayla harfleri topla, kelimeyi yaz'},
 {id:'kapi',icon:'🐹',name:'Kapibara Okulu',d:'Kapibaraya İngilizce komut öğret'}];
const COL=[['red','kırmızı',0xd8261c],['blue','mavi',0x1f5fe0,['blew']],['green','yeşil',0x23a23c],['yellow','sarı',0xf6c514],['orange','turuncu',0xf07a14],['pink','pembe',0xf277ae],['purple','mor',0x7d3cc4],['white','beyaz',0xf5f5f5],['black','siyah',0x1a1a1c]].map(c=>({en:c[0],tr:c[1],c:c[2],alt:c[3]||[]}));
const CMD=[{id:'jump',...P_('Jump','Zıpla',[['jump','jumped']])},{id:'sit',...P_('Sit down','Otur',[['sit','set'],['down']])},{id:'dance',...P_('Dance','Dans et',[['dance','dances']])},{id:'spin',...P_('Turn around','Etrafında dön',[['turn'],['around','round']])},{id:'sleep',...P_('Go to sleep','Uyu',[['sleep','asleep']])}];
const RACE=['car','cat','dog','sun','bed','bag','cup','fish','book','ball','tree','lamp','door','apple'];

/* ================= EV ================= */
const H={x:0,z:32};
const WALLS=[ /* x,z,genişlik,derinlik,yükseklik,renk */
 [0,38,18.4,.4,3,0xf2d8a8],[-9,32,.4,12,1.5,0xf2d8a8],[9,32,.4,12,1.5,0xf2d8a8],
 [-5.2,26,7.8,.4,.8,0],[5.2,26,7.8,.4,.8,0],[-3,35.2,.3,5.6,1.3,0x9fd3c7],[3,35.2,.3,5.6,1.3,0x9fd3c7]];
const FURN=[['bed',-6.6,36,0,.9],['wardrobe',-8.1,30.5,PI/2,1],['sofa',0,36.7,0,.85],['television',-2,32.2,PI/2+PI,.6],['table',6,35.8,0,.75],['chair',7.6,35.8,-PI/2,.7],['lamp',2.3,37.2,0,.8],['cup',5,33,0,.45],['clock',8.2,30,-PI/2,.55],['bath',7.6,28.2,0,1]];
const HOUSEWORDS=['bed','sofa','television','table','chair','lamp','cup','clock'];
for(const f of FURN)solids.push({x:f[1],z:f[2],r:f[0]==='cup'?.5:f[0]==='bed'?1.4:.95});
const inHouse=(x,z)=>abs(x-H.x)<9&&abs(z-H.z)<6;
const doorOpen=()=>!(save.level==='dedektif'&&save.st<3);
function wallHit(x,z,px,pz,r){
 const list=doorOpen()?WALLS:[...WALLS,[0,26,2.6,.4]];
 return list.some(([wx,wz,w,d])=>abs(x-wx)<w/2+r&&abs(z-wz)<d/2+r&&!(abs(px-wx)<w/2+r&&abs(pz-wz)<d/2+r));
}

/* ================= BÖLÜM DURUMU ================= */
const pet={x:11,z:-1,h:-1},horse={x:-12,z:-2,h:1,v:0};
let followers=[];
const small=()=>player==='kucuk';
function initLevel(id){
 save.level=id;save.st=0;const d=save.d={};
 if(id==='dedektif'){d.who=Math.random()*PEOPLE.length|0;d.known={}}
 if(id==='parti'){d.list=shuffle(CLOTHES.map(c=>c.en)).slice(0,small()?4:7);d.wear=[]}
 if(id==='hayvan'){d.list=shuffle(BEASTS.map(c=>c.en)).slice(0,small()?3:5);d.got=[]}
 if(id==='balon'){d.n=0;d.pop=[];d.say=0}
 if(id==='yaris'){d.w=shuffle([...RACE]).filter(w=>small()?w.length<4:w.length>3).slice(0,3);d.wi=0;d.li=0;d.t=0}
 if(id==='kapi'){d.list=shuffle(CMD.map((_,i)=>i)).slice(0,small()?3:5);d.i=0}
 if(id==='roket'){const s=save.score,f=fresh();Object.assign(save,f,{score:s,level:id,st:0,d})}
}
const SPOT={'hat':[-5,28],'T-shirt':[-6.5,33],'trousers':[1,29.5],'shoes':[-1.8,27.8],'jacket':[0,34],'glasses':[5,30.5],'scarf':[3.8,33.2],'socks':[-4.4,34.8]};
const HIDE={duck:[33.5,-1],sheep:[-30,6],cow:[2,-30],rabbit:[24,18],chicken:[-4,-14]};
function levelGoal(){
 const d=save.d,s=save.st,L=save.level;
 if(L==='dedektif'){const p=PEOPLE[d.who];return[
  '🧒 Lily ağlıyor. Yanına git ve ne olduğunu sor.',
  `🕵️ ${p.ct}${p.ab} (${p.c}) olan kişiyi bul. İnsanlara ad ve ülke sor.`,
  `🔑 ${p.n}'dan anahtarı kibarca iste.`,
  '🚪 Büyük eve git ve kapıyı aç.',
  '🧸 Evde oyuncak ayıyı ara. İpucu: yatak odası.',
  '🧒 Ayıcığı Lily\'ye götür.'][s]}
 if(L==='parti'){if(s===0)return'👩 Büyük evde annenin yanına git.';if(s===1)return`👕 Annen diyor ki: "Put on your ${d.list[d.wear.length]}." Onu bul!`;return'🎂 Hazırsın! Partiye git.'}
 if(L==='balon')return s===0?`🎈 ${d.n}/${BN()} · Bul: ${d.c!=null?COL[d.c].en.toUpperCase():''}`:'🎤 Şimdi patlattığın renkleri söyle!';
 if(L==='yaris'){const w=d.w[Math.min(d.wi,2)];return`🏁 ${word(w).tr}: ${[...w].map((c,i)=>i<d.li?c.toUpperCase():i===d.li?'['+c.toUpperCase()+']':'_').join(' ')} · ${Math.floor(d.t)} sn`}
 if(L==='kapi')return`🐹 Kapibaraya İngilizce "${CMD[d.list[Math.min(d.i,d.list.length-1)]].tr}" de. (${d.i}/${d.list.length})`;
 if(s===0)return'🐹 Kapibaranın yanına git, "Follow me" de.';
 if(s===1)return'🐴 Atın yanına git ve bin.';
 if(s===2)return`🐾 Kayıp hayvanları bul: ${d.got.length} / ${d.list.length}`;
 return'🏡 Hayvanları Çiftliğe götür!';
}
function levelTarget(){
 const d=save.d,s=save.st,L=save.level;
 if(L==='dedektif'){const p=PEOPLE[d.who];
  if(s===1){const l=PEOPLE.filter(q=>!(d.known[q.n]>1)).sort((a,b)=>dist(hero.x,hero.z,a.x,a.z)-dist(hero.x,hero.z,b.x,b.z));return l[0]}
  return[LILY,null,p,{x:0,z:25},{x:-6.6,z:34},LILY][s]}
 if(L==='parti'){if(s===0)return MUM;if(s===1){const[x,z]=SPOT[d.list[d.wear.length]];return{x,z}}return PARTY}
 if(L==='balon')return null;
 if(L==='yaris')return letters.find(l=>l.on&&l.c===d.w[d.wi]?.[d.li])||null;
 if(L==='kapi')return pet;
 if(s===0)return pet;if(s===1)return horse;
 if(s===2){const l=d.list.filter(n=>!d.got.includes(n)).map(n=>({x:HIDE[n][0],z:HIDE[n][1]})).sort((a,b)=>dist(hero.x,hero.z,a.x,a.z)-dist(hero.x,hero.z,b.x,b.z));return l[0]}
 return BARN;
}
const step=()=>{save.st++;store.set();hud()};
/* karşı tarafın İngilizce cevabı */
function reply(en,tr,then){
 busy=true;say(en);
 modal(`<div style="font-size:46px">💬</div><div class="word" style="font-size:28px">${en}</div><p class="q">${tr}</p><button class="purple" id="r1">🔊 Tekrar dinle</button><button class="green" id="r2">Tamam ➡</button>`);
 $('r1').onclick=()=>say(en,'en-US',.65);$('r2').onclick=()=>{close();busy=false;if(then)then();store.set();hud()};
}
const ask=(k,then)=>quiz(PH[k],then,PHR);
function talk(p){
 const d=save.d,k=d.known[p.n]||0;
 if(k===0)return ask('name',()=>reply(`My name is ${p.n}.`,`Benim adım ${p.n}.`,()=>d.known[p.n]=1));
 if(k===1)return ask('from',()=>reply(`I am from ${p.c}.`,`Ben ${p.ct}${p.cp}.`,()=>{d.known[p.n]=2;if(PEOPLE[d.who]===p){save.st=2;toast(`🎯 Buldun! ${p.n} ${p.ct}${p.ab}. Anahtarı iste.`,4000)}else toast(`📒 Not alındı. ${p.n}: ${p.ct}. Aradığın bu değil.`,3500)}));
 reply(`I am ${p.n}. I am from ${p.c}.`,`Ben ${p.n}. ${p.ct}${p.cp}.`);
}
function levelContext(near){
 const d=save.d,s=save.st,L=save.level;
 if(L==='dedektif'){
  if(s===0&&near(LILY,2.8))return['💬 Konuş',()=>reply('My teddy bear is lost! Can you help me?','Oyuncak ayım kayboldu! Bana yardım eder misin?',()=>{save.st=1;const p=PEOPLE[d.who];toast(`Lily: "Anahtar ${p.ct}${p.ab} gelen birinde."`,4500)})];
  if(s===2&&near(PEOPLE[d.who],2.8))return['🔑 Anahtarı iste',()=>ask('key',()=>reply('Here you are! The teddy is in the bedroom.','Buyur! Ayıcık yatak odasında.',()=>save.st=3))];
  if(s===3&&near({x:0,z:26},3))return['🚪 Kapıyı aç',()=>ask('open',()=>{save.st=4;toast('🚪 Kapı açıldı!')})];
  if(s===4&&near({x:-6.6,z:36},3.6))return['🧸 Al',()=>quiz(PH.teddy,()=>{save.st=5},['top','yastık','bebek'])];
  if(s===5&&near(LILY,2.8))return['🧸 Ver',()=>ask('here',()=>reply('Thank you! You are a great detective!','Teşekkürler! Sen harika bir dedektifsin!',win))];
  const p=PEOPLE.find(q=>near(q,2.6));if(p&&s>0)return[(d.known[p.n]?'💬 '+p.n:'💬 Konuş'),()=>talk(p)];
 }
 if(L==='parti'){
  if(s===0&&near(MUM,2.8))return['💬 Konuş',()=>reply("It is party time! Let's get dressed.",'Parti zamanı! Hadi giyinelim.',()=>save.st=1)];
  if(s===1){const gap=c=>dist(hero.x,hero.z,...SPOT[c.en]),n=CLOTHES.filter(c=>d.list.includes(c.en)&&!d.wear.includes(c.en)&&gap(c)<1.8).sort((a,b)=>gap(a)-gap(b))[0];
   if(n)return['👕 İncele',()=>{if(n.en!==d.list[d.wear.length])return reply(`This is not it. This is ${/s$/.test(n.en)?'':'a '}${n.en}.`,`Bu değil. Bu: ${n.tr}.`);
    quiz(n,()=>{d.wear.push(n.en);if(d.wear.length===d.list.length){save.st=2;toast('✨ Çok şık oldun! Partiye git.',3500)}},CLOTHES.filter(c=>c!==n).map(c=>c.tr))}]}
  if(s===2&&near(PARTY,4.5))return['🎂 Kutla',()=>ask('bday',()=>reply('Thank you! You look great!','Teşekkür ederim! Harika görünüyorsun!',win))];
 }
 if(L==='balon'&&s===0)return['🔊 Tekrar dinle',()=>callBalloon()];
 if(L==='balon'&&s===1&&d.say<Math.min(3,new Set(d.pop).size))return['🎤 Söyle',()=>{const q=[...new Set(d.pop)].slice(0,3)[d.say],n=Math.min(3,new Set(d.pop).size);quiz(COL[q],()=>{if(++d.say>=n)setTimeout(win,900)},COL.filter((_,i)=>i!==q).map(c=>c.tr))}];
 if(L==='kapi'&&near(pet,4)&&now>petT&&s===0)return['🎤 Komut ver',()=>{const c=CMD[d.list[d.i]];quiz(c,()=>{petDo(c.id);save.cmds=true;d.i++;if(d.i>=d.list.length){save.st=1;setTimeout(win,3200)}},CMD.filter(x=>x!==c).map(x=>x.tr))}];
 if(L==='hayvan'){
  if(s===2){const n=d.list.find(n=>!d.got.includes(n)&&near({x:HIDE[n][0],z:HIDE[n][1]},3));
   if(n){const w=BEASTS.find(b=>b.en===n);return['🔍 İncele',()=>quiz(w,()=>{d.got.push(n);followers.push({n,x:HIDE[n][0],z:HIDE[n][1],h:0});if(d.got.length===d.list.length){save.st=3;toast('🎉 Hepsi peşinde! Çiftliğe götür.',3500)}},BEASTS.filter(b=>b!==w).map(b=>b.tr))]}}
  if(s===3&&near(BARN,9))return['🏡 Teslim et',()=>reply('Great job! All the animals are home.','Aferin! Bütün hayvanlar evinde.',win)];
 }
 return null;
}
/* her bölümde: at, kapibara, ev eşyaları */
function freeContext(near){
 if(!hero.horse&&!hero.car&&near(horse,3))return['🐴 Ata bin',()=>{const go=()=>{hero.horse=true;hero.y=0;camYaw=horse.h;if(save.level==='hayvan'&&save.st===1)step()};
  if(save.horseOk)go();else quiz(PH.horse,()=>{save.horseOk=true;go()},['köpek','inek','kedi'])}];
 if(!save.follow&&near(pet,2.6))return['🐹 Takip et de',()=>{const go=()=>{save.follow=true;if(save.level==='hayvan'&&save.st===0)step();toast('🐹 Kapibara artık seninle!')};
  if(save.followOk)go();else ask('follow',()=>{save.followOk=true;go()})}];
 if(inHouse(hero.x,hero.z)&&!(save.level==='parti'&&save.st===1)){const f=FURN.find(f=>HOUSEWORDS.includes(f[0])&&near({x:f[1],z:f[2]},2.1));
  if(f){const w=word(f[0]);return['🔊 '+w.en,()=>{say(w.en);toast(`${w.en} = ${w.tr}`)}]}}
 return null;
}
function follow(a,t,gap,dt){const d=dist(a.x,a.z,t.x,t.z);a.v=0;
 if(d>16){a.x=t.x-sin(t.h||0)*gap;a.z=t.z-Math.cos(t.h||0)*gap}
 else if(d>gap){const sp=Math.min(16,(d-gap)*3);a.h=Math.atan2(t.x-a.x,t.z-a.z);a.x+=sin(a.h)*sp*dt;a.z+=Math.cos(a.h)*sp*dt;a.v=sp}}
const BN=()=>small()?6:10;
let balloons=[],letters=[];
const RINGS=Array.from({length:18},(_,i)=>{const a=i/18*2*PI;return{x:sin(a)*15,z:Math.cos(a)*15}}).filter(p=>!solids.some(s=>dist(p.x,p.z,s.x,s.z)<s.r+2.2));
function callBalloon(){const d=save.d;if(d.c==null||!balloons.some(b=>b.k===d.c&&!b.t))d.c=balloons[Math.random()*balloons.length|0].k;say(`Find the ${COL[d.c].en} balloon!`);hud()}
function spawnBalloon(b){for(let i=0;i<40;i++){const a=Math.random()*6.28,r=4+Math.random()*10;b.x=sin(a)*r;b.z=Math.cos(a)*r;if(!solids.some(s=>dist(b.x,b.z,s.x,s.z)<s.r+1.2)&&!balloons.some(o=>o!==b&&dist(o.x,o.z,b.x,b.z)<2.4)&&dist(b.x,b.z,hero.x,hero.z)>3)break}b.k=Math.random()*COL.length|0;b.t=0;b.ph=Math.random()*6;b.dirty=1}
function setLetters(){const d=save.d,w=d.w[d.wi],ex='abcdefghijklmnoprstuvyz';const p=shuffle([...RINGS]);letters=[...w].map((c,i)=>({c,...p[i],on:i>=d.li}));for(let i=0;i<(small()?1:3);i++)letters.push({c:ex[Math.random()*ex.length|0],...p[w.length+i],on:true});lvSetup()}
function petDo(m){petMode=m;petT=now+4;beep([500,700,900]);burst(pet.x,1.3,pet.z)}
function levelUpdate(dt){
 const dd=save.d;
 if(save.level==='balon'&&save.st===0&&!busy)for(const b of balloons){if(b.t){if(now>b.t)spawnBalloon(b);continue}if(dist(hero.x,hero.z,b.x,b.z)<(hero.car||hero.horse?1.9:1.15)){
   if(b.k===dd.c){burst(b.x,1.7,b.z,COL[b.k].c);sfx('pop');b.t=now+1.2;dd.pop.push(b.k);dd.n++;save.score++;dd.c=null;if(dd.n>=BN()){save.st=1;toast('🎉 Harika! Şimdi renkleri söyleme zamanı.')}else{toast(`👏 ${COL[b.k].en} = ${COL[b.k].tr}  +1 ⭐`,1400);setTimeout(()=>{if(playing&&save.level==='balon'&&save.st===0)callBalloon()},900)}store.set();hud()}
   else if(now>(b.no||0)){b.no=now+1.5;beep([250,200],'sine');say(`This is ${COL[b.k].en}.`);toast(`Bu ${COL[b.k].en} = ${COL[b.k].tr}. Aradığın: ${COL[dd.c].en.toUpperCase()}`,2200)}}}
 if(save.level==='yaris'&&save.st===0&&!busy&&!launch){if(hero.car||dd.li||dd.wi)dd.t+=dt;if((dd.t*2|0)!==dd.tt){dd.tt=dd.t*2|0;hud()}
  for(const l of letters)if(l.on&&dist(hero.x,hero.z,l.x,l.z)<(hero.car?2.6:1.8)){if(l.c===dd.w[dd.wi][dd.li]){l.on=false;dd.li++;sfx('coin');burst(l.x,1.6,l.z);say(l.c.toUpperCase());hud();
     if(dd.li>=dd.w[dd.wi].length){const w=word(dd.w[dd.wi]);setTimeout(()=>quiz(w,()=>{dd.wi++;dd.li=0;if(dd.wi>=3){save.st=1;const b=save.best=save.best||{},k='yaris',t=Math.floor(dd.t);if(!b[k]||t<b[k]){b[k]=t;toast(`🏅 Yeni rekor: ${t} saniye!`,3500)}setTimeout(win,1200)}else setLetters()}),500);break}}
    else if(now>(l.no||0)){l.no=now+2;beep([250,200],'sine');toast(`${l.c.toUpperCase()} değil, sıradaki harf: ${dd.w[dd.wi][dd.li].toUpperCase()}`,1500)}}}
 if(!busy)CHEST.forEach(([x,z],i)=>{if(!(save.ch=save.ch||[]).includes(i)&&dist(hero.x,hero.z,x,z)<(hero.car?3:1.9)){save.ch.push(i);save.score+=10;store.set();hud();party=now+2;burst(x,1,z);sfx('level');say('You found a treasure chest!');toast('🎁 treasure chest = hazine sandığı  +10 ⭐',3500);lvSetup()}});
 if(save.follow)follow(pet,hero,hero.horse||hero.car?4:2.2,dt);else pet.v=0;
 let lead=save.follow?pet:hero;for(const f of followers){follow(f,lead,2.3,dt);lead=f}
 $('stop').style.display=save.follow&&!busy?'block':'none';$('cmd').style.display=save.cmds&&!busy&&save.level!=='kapi'&&dist(hero.x,hero.z,pet.x,pet.z)<9?'block':'none';if(petMode&&now>petT)petMode='';const bk=$('stop').style.display+$('cmd').style.display;if(bk!==levelUpdate.k){levelUpdate.k=bk;layout()}
}
function win(){
 if(!playing)return;
 const L=LEVELS.find(l=>l.id===save.level);if(!save.tro.includes(L.id))save.tro.push(L.id);save.score+=10;save.st=99;store.set();party=now+3;beep([523,659,784,659,784,1047]);hud();busy=true;
 modal(`<div style="font-size:70px">🏆</div><div class="word" style="font-size:30px">${L.name} tamam!</div><p class="q">+10 ⭐ Toplam: ${save.score}</p><p class="q">Kupaların: ${save.tro.map(t=>LEVELS.find(l=>l.id===t).icon).join(' ')}</p><button class="green" id="w1">🗺️ Yeni bölüm seç</button>`);
 $('w1').onclick=levelMenu;
}
function levelMenu(){
 playing=false;busy=true;stopRec();document.body.classList.remove('play');$('sheet').classList.remove('show');$('stop').style.display='none';$('act').style.display='none';
 const cur=save.level&&save.st!==99&&(save.st>0||save.done.length||save.open)?save.level:null;
 $('cmd').style.display='none';
 modal(`<div class="word" style="font-size:26px">Bugün ne oynayalım?</div><div class="q">⭐ ${save.score-(save.spent||0)} · 🏆 ${save.tro.length}/${LEVELS.length}</div><div class="lv">${LEVELS.map(l=>`<button class="lb ${save.tro.includes(l.id)?'won':''}" data-l="${l.id}"><b>${l.icon}</b><span>${l.name}${save.tro.includes(l.id)?' 🏆':''}<small>${cur===l.id?'▶️ Devam et':l.id==='yaris'&&save.best?.yaris?'🏅 Rekor '+save.best.yaris+' sn':l.d}</small></span></button>`).join('')}</div><button class="orange" id="shop">🛍️ Dükkân</button><button class="purple" id="album">📖 Albüm</button><br><button class="gray small" id="av">${save.girl?'👧':'👦'} Karakter</button><button class="gray small" id="ph">👤 Oyuncu</button>`);
 document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{if(b.dataset.l!==cur)initLevel(b.dataset.l);store.set();start(true)});$('ph').onclick=home;$('shop').onclick=shop;$('album').onclick=album;$('av').onclick=()=>avatar(levelMenu);
}

/* ================= MİKROFON TANISI ================= */
function micError(c){return{
 'not-allowed':'🔒 Mikrofon izni kapalı. Adres çubuğundaki kilit/ayar simgesinden mikrofona izin verin, sayfayı yenileyin.',
 'service-not-allowed':'🔒 Ses tanıma kapalı. iPhone/iPad: Ayarlar > Siri ve Klavye Dikte açık olmalı.',
 'audio-capture':'🎙️ Mikrofon bulunamadı ya da başka uygulama kullanıyor.',
 'network':'📶 Ses tanıma sunucusuna ulaşılamadı. İnterneti kontrol edin.',
 'language-not-supported':'🌐 Bu cihazda İngilizce ses tanıma yok.',
 'no-speech':'Seni duyamadım, daha yüksek söyle! (Hak gitmedi)'}[c]||`Seni duyamadım, tekrar dene! (Hak gitmedi)${c?' ['+c+']':''}`}
async function micTest(){
 const out=$('mt'),line=t=>out.innerHTML+=`<div>${t}</div>`;out.innerHTML='';
 if(location.protocol!=='https:'&&location.hostname!=='localhost')line('⚠️ Sayfa https ile açılmamış (dosyadan açılmış olabilir). GitHub Pages linkiyle açın.');
 if(/; wv\)|FBAN|Instagram|WhatsApp/i.test(navigator.userAgent))line('⚠️ Uygulama içi tarayıcıdasınız. Linki Chrome veya Safari\'de açın.');
 if(!SR)return line('❌ Bu tarayıcıda ses tanıma yok. Android: Chrome, iPhone/iPad: Safari.');
 try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop());line('✅ Mikrofon izni var.')}
 catch(e){return line('❌ Mikrofon izni alınamadı ('+e.name+'). Tarayıcı ayarlarından bu siteye mikrofon izni verin.')}
 line('👂 Şimdi "hello" de...');stopRec();let got='',err='';
 rec=new SR();rec.lang='en-US';rec.interimResults=true;
 rec.onresult=e=>{got=e.results[e.results.length-1][0].transcript};rec.onerror=e=>{err=e.error};
 rec.onend=()=>{clearTimeout(recTimer);rec=null;line(got?`✅ Duydum: "${got}". Mikrofon çalışıyor!`:'❌ '+micError(err))};
 try{rec.start();recTimer=setTimeout(()=>{try{rec&&rec.stop()}catch(e){}},6000)}catch(e){line('❌ '+micError(e.name))}
}

/* ================= HARİTA ================= */
const mc=$('map').getContext('2d');
function drawMap(){
 const P=(x,z)=>[200-x*3.6,200-z*3.6],dot=(x,z,r,c)=>{mc.beginPath();mc.arc(...P(x,z),r,0,7);mc.fillStyle=c;mc.fill()};
 mc.fillStyle='#6dbb4f';mc.fillRect(0,0,400,400);
 mc.strokeStyle='#9a958c';mc.lineWidth=12;for(const a of AREAS){mc.beginPath();mc.moveTo(200,200);mc.lineTo(...P(a.gx,a.gz));mc.stroke()}
 mc.textAlign='center';mc.textBaseline='middle';
 AREAS.forEach((a,i)=>{dot(a.x,a.z,RAD*3.4,save.level!=='roket'?'#d9c79a':i<save.area?'#bfe8a8':i===save.area?'#ffe08a':'#b9bfca');mc.font='38px sans-serif';mc.fillText(save.level==='roket'&&i>save.area?'🔒':a.icon,...P(a.x,a.z))});
 mc.font='34px sans-serif';mc.fillText(save.level==='roket'?'🚀':'⛲',...P(0,9));mc.fillText('🏠',...P(0,32));mc.fillText('🚗',...P(car.x,car.z));mc.fillText('🐴',...P(horse.x,horse.z));dot(POND.x,POND.z,18,'#5bb4e5');
 const g=target();if(g)dot(g.x,g.z,9+sin(now*5)*3,'#ff3d7f');
 const[x,y]=P(hero.x,hero.z);mc.save();mc.translate(x,y);mc.rotate(hero.h);mc.beginPath();mc.moveTo(0,-20);mc.lineTo(13,13);mc.lineTo(-13,13);mc.closePath();mc.fillStyle='#1d4ed8';mc.fill();mc.strokeStyle='#fff';mc.lineWidth=4;mc.stroke();mc.restore();
}

/* ================= KONTROLLER ================= */
const $id=i=>document.getElementById(i);
const stick=$id('stick');let sid=null;
function stickMove(e){const r=stick.getBoundingClientRect();const q=r.width/132;let x=(e.clientX-r.left-r.width/2)/(48*q),y=(e.clientY-r.top-r.height/2)/(48*q);const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}joy={x,y:-y};$id('knob').style.transform=`translate(${x*40}px,${y*40}px)`}
stick.addEventListener('pointerdown',e=>{sid=e.pointerId;stick.setPointerCapture(sid);stickMove(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===sid)stickMove(e)});
for(const n of['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(n,()=>{sid=null;joy={x:0,y:0};$id('knob').style.transform=''});
let look=null;
cv.addEventListener('pointerdown',e=>{look={id:e.pointerId,x:e.clientX};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.008;look.x=e.clientX}});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>look=null);
cv.addEventListener('wheel',e=>{camDist=Math.max(7,Math.min(18,camDist+e.deltaY*.01))},{passive:true});
$id('stop').onclick=()=>{if(busy)return;const go=()=>{save.follow=false;store.set();toast('✋ Kapibara bekliyor.')};if(save.stopOk)go();else ask('stop',()=>{save.stopOk=true;go()})};
const jump=()=>{if(!busy&&!hero.car&&hero.y===0){hero.vy=7;hero.act=null;sfx('jump');beep([300,600])}};
$id('jump').onpointerdown=jump;
$id('run').onpointerdown=()=>{running=!running;$id('run').style.background=running?'#dc2626':''};
$id('act').onclick=()=>!editing&&!busy&&action&&action();
$id('map').onclick=()=>$id('map').classList.toggle('big');
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=1;if(!playing)return;if(k===' ')jump();if(k==='e'&&action&&!busy)action();if(k==='m')$id('map').click()});
addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0});

/* ================= BUTON BOYUTU VE YERİ ================= */
const UIKEY='roketKasifi_ui';
let cfg={};try{cfg=JSON.parse(localStorage.getItem(UIKEY))||{}}catch(e){}
const saveCfg=()=>{try{localStorage.setItem(UIKEY,JSON.stringify(cfg))}catch(e){}};
let editing=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function layout(){
 const W=innerWidth,H=innerHeight,m=Math.min(W,H),port=H>=W;
 const auto=clamp(m/360*1.15,1,2.1),txt=clamp(m/380,1,1.6);
 const k={stick:auto*(cfg.stick||1),btns:auto*(cfg.btns||1),act:auto*(cfg.btns||1)};
 document.documentElement.style.setProperty('--t',(txt*(cfg.text||1)).toFixed(2));
 const g=16,def={stick:[g+66*k.stick,H-g-66*k.stick],btns:[W-g-40*k.btns,H-g-90*k.btns],
  act:port?[W-g-90*k.act,H-g-222*k.act]:[W-g-106*k.btns-($('act').offsetWidth||150)*k.act/2,H-g-40*k.act]};
 const pos=cfg[port?'p':'l']||{};
 setTimeout(()=>{const r=$('stick').getBoundingClientRect(),z=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t'))||1,s=$('petbar').style;s.flexDirection=port?'column':'row';s.alignItems='flex-start';s.left=(port?r.left:r.right+12)/z+'px';s.bottom=(port?H-r.top+12:14)/z+'px'},0);
 for(const id of['stick','btns','act']){const el=$(id);el.style.setProperty('--k',k[id].toFixed(3));
  const c=pos[id]?[pos[id][0]*W,pos[id][1]*H]:def[id],hw=(el.offsetWidth||70)*k[id]/2,hh=(el.offsetHeight||70)*k[id]/2;
  el.style.left=clamp(c[0],hw+4,Math.max(hw+4,W-hw-4))+'px';el.style.top=clamp(c[1],hh+4,Math.max(hh+4,H-hh-4))+'px'}
}
addEventListener('resize',layout);
for(const id of['stick','btns','act']){const el=$(id);let d=null;
 el.addEventListener('pointerdown',e=>{if(!editing)return;e.stopImmediatePropagation();e.preventDefault();d={x:e.clientX-parseFloat(el.style.left),y:e.clientY-parseFloat(el.style.top),id:e.pointerId};el.setPointerCapture(e.pointerId)},true);
 el.addEventListener('pointermove',e=>{if(!editing||!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();const o=innerHeight>=innerWidth?'p':'l';(cfg[o]=cfg[o]||{})[id]=[(e.clientX-d.x)/innerWidth,(e.clientY-d.y)/innerHeight];layout()},true);
 for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>{if(d){d=null;saveCfg()}},true);
}
function editControls(){
 close();editing=true;busy=true;document.body.classList.add('edit');$('act').textContent='🔍 İncele';$('act').style.display='block';actionLabel='';
 const row=(k,n)=>`<label><span>${n}</span><input type="range" min="0.6" max="1.6" step="0.05" value="${cfg[k]||1}" data-k="${k}"></label>`;
 $('editbar').innerHTML=`Butonları sürükleyerek taşı${row('stick','Yürüme çubuğu')}${row('btns','Butonlar')}${row('text','Yazılar')}<button class="gray" id="e0">↺ Otomatik</button><button class="green" id="e1">✔ Tamam</button>`;
 $('editbar').querySelectorAll('input').forEach(i=>i.oninput=()=>{cfg[i.dataset.k]=+i.value;saveCfg();layout()});
 $('e0').onclick=()=>{cfg={q:cfg.q,m:cfg.m};saveCfg();layout();editControls()};
 $('e1').onclick=()=>{editing=false;busy=false;document.body.classList.remove('edit');$('act').style.display='none';actionLabel=''};
 layout();
}

/* ================= MENÜ ================= */

const ui=h=>{$('ui').innerHTML=h};
const close=()=>$('cover').classList.remove('show');
const modal=h=>{$('card').innerHTML=h;$('cover').classList.add('show')};
function home(){
 playing=false;busy=true;document.body.classList.remove('play');$('sheet').classList.remove('show');stopRec();
 modal(`<div style="font-size:56px">🏝️</div><div class="word">Kelime Adası</div><p class="q">Adayı gez, İngilizce konuş, görevleri çöz ve kupaları topla!</p>
 <button class="orange" data-p="kucuk">🐣 Küçük Kaşif</button><button class="purple" data-p="buyuk">🦉 Büyük Kaşif</button><br><button class="gray small" id="test">🎤 Mikrofon testi</button><button class="green small" id="inst" style="display:none">📲 Uygulamayı yükle</button><div id="mt" class="q"></div>${SR?'':'<p class="q">⚠️ Bu tarayıcıda ses tanıma yok. Chrome veya Safari ile açın.</p>'}`);
 $('test').onclick=micTest;installUi();
 document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{stopRec();player=b.dataset.p;const s=store.get();save=s&&s.words?s:fresh();save.tro=save.tro||[];save.level=save.level||'roket';save.d=save.d||{};save.st=save.st||0;beep([520,780]);music();save.girl===undefined?avatar(levelMenu):levelMenu()});
}
function start(greet){
 if(!LEVELS.some(l=>l.id===save.level))initLevel('roket');close();playing=true;busy=false;launch=0;party=0;running=false;$('run').style.background='';actionLabel='';
 Object.assign(hero,{x:0,z:0,h:0,y:0,vy:0,v:0,car:false,act:null});Object.assign(car,{x:6,z:3,h:-.5,v:0});Object.assign(horse,{x:-12,z:-2,h:1,v:0});Object.assign(pet,{x:11,z:-1,h:-1,v:0});hero.horse=false;
 if(save.follow&&!(save.level==='hayvan'&&save.st===0))Object.assign(pet,{x:2,z:-1});else save.follow=false;
 followers=save.level==='hayvan'?save.d.got.map((n,i)=>({n,x:-2-i*1.5,z:-3,h:0})):[];
 const a=save.level==='roket'?AREAS[save.area]:null,g0=save.level==='roket'?null:levelTarget();camYaw=a?Math.atan2(a.gx,a.gz):g0?Math.atan2(g0.x,g0.z):0;hero.h=camYaw;
 buildStations();document.body.classList.add('play');hud();layout();
 petMode='';levelUpdate.k='';letters=[];balloons=[];const L=save.level;
 if(L==='balon'&&save.st===0){save.d.c=null;for(let i=0;i<11;i++){const b={};balloons.push(b);spawnBalloon(b)}setTimeout(callBalloon,1200)}
 if(L==='yaris'&&save.st===0){hero.car=true;setLetters()}
 if(L==='kapi'){pet.x=1.6;pet.z=3.2;save.follow=false;camYaw=.25;hero.h=.46}
 buildScene();if(greet)toast({balon:'Söylenen renkteki balona koş!',yaris:'Harfleri sırayla topla! Araba hazır.',kapi:'Kapibaranın yanında "Komut ver"e bas.'}[L]||'Pembe oku takip et! Sol çubukla yürü.',4000);
}
$('menu').onclick=()=>{busy=true;modal(`<div class="word">⏸️</div><p class="q">${goalText()}</p><button class="green" id="c1">▶️ Devam</button><button id="c2">🔊 Görevi dinle</button><button class="orange" id="c3">📍 Takıldım, merkeze dön</button><button class="orange" id="c6">⚙️ Buton ayarları</button><button class="gray" id="c7">🎨 Görüntü: ${QN[Q.set]}</button><button class="gray" id="c8">🎵 Müzik: ${mus.on?'Açık':'Kapalı'}</button><button class="purple" id="c4">🗺️ Bölümler</button><button class="gray" id="c5">🔁 Bölümü baştan başlat</button>`);
 $('c1').onclick=()=>{close();busy=false};$('c2').onclick=()=>say(goalText().replace(/[^\p{L}\p{N} .,!:]/gu,''),'tr-TR',.9);
 $('c3').onclick=()=>{close();busy=false;Object.assign(hero,{x:0,z:0,v:0,car:false,horse:false});Object.assign(horse,{x:-12,z:-2,v:0});Object.assign(car,{x:6,z:3,v:0})};$('c4').onclick=levelMenu;$('c6').onclick=editControls;$('c7').onclick=()=>{Q.set=(Q.set+1)%4;setQ(Q.set?Q.set-1:1);cfg.q=Q.set;saveCfg();$('c7').textContent='🎨 Görüntü: '+QN[Q.set]};$('c8').onclick=()=>{mus.on=!mus.on;cfg.m=mus.on;saveCfg();$('c8').textContent='🎵 Müzik: '+(mus.on?'Açık':'Kapalı')};
 $('c5').onclick=()=>{$('c5').textContent='Emin misin? Tekrar dokun';$('c5').onclick=()=>{initLevel(save.level);store.set();start(true)}}};
/* ================= SES EFEKTİ + MÜZİK ================= */
let duck=0;const mus={on:cfg.m!==false,t:0,i:0};
function sfx(k){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const t=ac.currentTime,g=ac.createGain();g.connect(ac.destination);
 if(k==='step'){const n=ac.createBufferSource(),b=ac.createBuffer(1,1800,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<1800;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/1800,3);n.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700+Math.random()*300;g.gain.value=.10;n.connect(f);f.connect(g);n.start();return}
 const o=ac.createOscillator();o.connect(g);o.type='sine';const e=(a,d)=>{g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d)};
 if(k==='pop'){o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(140,t+.09);e(.35,.1)}else if(k==='jump'){o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(620,t+.16);e(.12,.18)}else if(k==='coin'){o.type='triangle';o.frequency.setValueAtTime(988,t);o.frequency.setValueAtTime(1319,t+.07);e(.14,.35)}else beep([523,659,784,1047,1319])}catch(e){}}
const MEL=[0,4,7,12,7,4,9,7,5,9,12,9,7,4,2,-1,0,4,7,11,12,7,4,7,5,2,9,5,7,4,0,-1];
function music(){if(mus.run)return;mus.run=1;setInterval(()=>{if(!mus.on||!playing||!ac||document.hidden||now<duck||rec||synth?.speaking)return;const t=ac.currentTime+.05,n=(f,v,d)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)};const i=mus.i++,hz=s=>330*Math.pow(2,s/12);if(i%8!==5)n(hz(MEL[i%32]),.028,.9);if(i%4===0)n(hz([0,-7,-3,-5][(i>>3)%4]-12),.035,1.6)},300)}

/* ================= SAHNE ================= */
const S3={};let hero3,dyn,fxI=0;const people=[],beasts=[],wild=[],ticks=[];
const M4=new THREE.Matrix4(),Q4=new THREE.Quaternion(),E4=new THREE.Euler(),V=(x,y,z)=>new THREE.Vector3(x,y,z),HID=new THREE.Matrix4().makeScale(0,0,0);
const put=(o,x,z,h=0,s=1,y=0)=>{o.position.set(x,y,z);o.rotation.y=h;o.scale.multiplyScalar(s);return o};
const glb=(k,s=1)=>{const g=new THREE.Group(),c=G3.A[k].scene.clone();c.scale.multiplyScalar(s);g.add(c);return g};
/* parçacıklar */
const FX=[];function initFx(){S3.fx=new THREE.InstancedMesh(new THREE.PlaneGeometry(.13,.09),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.5}),220);S3.fx.frustumCulled=false;for(let i=0;i<220;i++){S3.fx.setMatrixAt(i,HID);S3.fx.setColorAt(i,new THREE.Color(1,1,1));FX.push({l:0})}G3.scene.add(S3.fx)}
function burst(x,y,z,c,n=22,sp=1){if(!S3.fx)return;for(let i=0;i<n;i++){const p=FX[fxI=(fxI+1)%220],a=Math.random()*6.28,r=(1+Math.random()*2.6)*sp;Object.assign(p,{x,y,z,vx:Math.cos(a)*r,vz:sin(a)*r,vy:(2+Math.random()*4)*sp,l:1.1+Math.random()*.5,s:.8+Math.random()*.8,r:Math.random()*9,g:9});S3.fx.setColorAt(fxI,new THREE.Color(c??[0xffd23f,0xe8405e,0x2f7ff0,0x22b455,0x8b5cf6][i%5]))}S3.fx.instanceColor.needsUpdate=true}
function dust(x,z){const p=FX[fxI=(fxI+1)%220];Object.assign(p,{x:x+(Math.random()-.5)*.3,y:.08,z:z+(Math.random()-.5)*.3,vx:0,vz:0,vy:.5,l:.45,s:.9,r:Math.random()*9,g:.6});S3.fx.setColorAt(fxI,new THREE.Color(0xcbb893));S3.fx.instanceColor.needsUpdate=true}
/* yazı/simge etiketi */
function tag(txt,w=1.6,bg='#22345ae6',fg='#fff'){const c=document.createElement('canvas');c.width=320;c.height=96;const g=c.getContext('2d');g.font='900 56px "Arial Rounded MT Bold",Arial,sans-serif';const tw=Math.min(300,g.measureText(txt).width+44);g.fillStyle=bg;g.beginPath();g.roundRect(160-tw/2,6,tw,84,40);g.fill();g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,160,51,280);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false}));s.scale.set(w,w*.3,1);return s}

/* --- eşya modelleri --- */
const tint=(o,c)=>{o.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.color.set(c)}});return o};
function banana(){const g=new THREE.Group();for(let k=0;k<3;k++){const cu=new THREE.CatmullRomCurve3([V(-.95,.55,0),V(-.62,.12,0),V(0,-.08,0),V(.62,.12,0),V(.92,.52,0)]);const ge=new THREE.TubeGeometry(cu,30,.2,12);const p=ge.attributes.position,q=V(0,0,0);for(let i=0;i<=30;i++){const c=cu.getPointAt(i/30),s=Math.pow(Math.max(0,sin(PI*(.04+.92*i/30))),.42);for(let j=0;j<=12;j++){const n=i*13+j;q.fromBufferAttribute(p,n).sub(c).multiplyScalar(s).add(c);p.setXYZ(n,q.x,q.y,q.z)}}ge.computeVertexNormals();const o=G3.mesh(ge,G3.flat(0xf7c91d,{roughness:.5}),0,1,k*.24-.24,g);o.rotation.x=(k-1)*.35;G3.mesh(new THREE.CylinderGeometry(.05,.07,.22,10),G3.flat(0x6b5a1e),.95,1.62,(k-1)*.08,g)}return g}
function apple(){const pts=[];for(let i=0;i<=26;i++){const a=i/26*PI,r=sin(a)*(1+.14*Math.cos(a*2+.3))*.62;pts.push(new THREE.Vector2(Math.max(0,r),-Math.cos(a)*.58-.17*Math.exp(-r*r*16)*Math.sign(-Math.cos(a))))}const g=new THREE.Group();G3.mesh(new THREE.LatheGeometry(pts,36),new THREE.MeshPhysicalMaterial({color:0xc4161c,roughness:.3,clearcoat:.8,clearcoatRoughness:.15}),0,1,0,g);G3.mesh(new THREE.CylinderGeometry(.025,.035,.34,8),G3.flat(0x5a3a1e),0,1.52,0,g).rotation.z=-.2;const l=G3.mesh(new THREE.SphereGeometry(.2,16,8).scale(1,.08,.5),G3.flat(0x3f8f2e),.22,1.6,0,g);l.rotation.z=.4;return g}
function bed(){const g=new THREE.Group(),w=G3.pbr('planks',{tint:0xc08a5c,rep:.8,rough:.6}),l=G3.pbr('linen',{rep:1.5}),b=G3.pbr('linen',{rep:1.5,tint:0x3f77c8}),m=G3.mesh;m(G3.boxG(1.5,.3,2.3,.04),w,0,.32,0,g);for(const x of[-.68,.68])for(const z of[-1.08,1.08])m(G3.boxG(.1,.4,.1,.02),w,x,.18,z,g);m(G3.boxG(1.6,1.15,.1,.05),w,0,.62,-1.18,g);m(G3.boxG(1.6,.62,.1,.05),w,0,.4,1.18,g);m(G3.boxG(1.4,.26,2.18,.1),l,0,.56,0,g);m(G3.boxG(1.5,.16,1.45,.07),b,0,.68,.36,g);m(G3.boxG(1.5,.05,.34,.02),l,0,.77,-.28,g);for(const x of[-.34,.34]){const p=m(new THREE.SphereGeometry(.34,20,14).scale(1,.32,.62),l,x,.76,-.8,g);p.rotation.x=.15}return G3.bake(g)}
const PR={bed,chair:()=>glb('chair',1.35),table:()=>{const g=glb('table',1);g.add(put(G3.old('cup'),.3,0,.4,.16,.82));return g},sofa:()=>tint(glb('sofa',1.15),0x9db4d6),banana,apple,
 television:()=>{const o=put(G3.old('television'),0,0,0,.62);return o},window:()=>{const g=new THREE.Group();G3.mesh(G3.boxG(2,2,.18,.01),G3.pbr('clay',{rep:.5}),0,1.1,-.1,g);const w=G3.windowG(1.15,1.2);w.position.y=1.15;g.add(w);return G3.bake(g)},
 book:()=>put(G3.old('book'),0,0,0,.8),cat:()=>creature('cat',.62),dog:()=>creature('shibainu',.85),fish:()=>{const g=new THREE.Group(),f=new G3.Beast('fish',.42);f.g.rotation.y=PI/2;f.g.position.set(0,.9,0);g.add(f.g);const w=G3.mesh(new THREE.SphereGeometry(.75,32,22),new THREE.MeshStandardMaterial({color:0x9fd8f5,roughness:.02,metalness:.3,transparent:true,opacity:.32,depthWrite:false}),0,1.05,0,g);w.castShadow=false;G3.mesh(new THREE.CylinderGeometry(.5,.6,.32,30),G3.pbr('planks',{tint:0xc08a5c}),0,.16,0,g);dynTicks.push((t,dt)=>{f.update(dt,t);f.g.position.x=sin(t)*.22;f.g.position.y=.92+sin(t*2)*.08;f.g.rotation.y=PI/2+Math.cos(t)*.4});return g},
 house:()=>put(G3.building('ev'),0,0,0,.36),sun:()=>{const o=put(G3.old('sun'),0,0,0,.62);const g=new THREE.Group();g.add(o);return g},bag:()=>put(G3.old('bag'),0,0,0,.6)};
let dynTicks=[];
function creature(k,h){const b=new G3.Beast(k,h);dynTicks.push((t,dt)=>b.update(dt,t));return b.g}
const KIDS=[['tom',{colors:{Purple:0xd23a34,LightBlue:0x2c4a7c}}],['anna',{colors:{White:0xf2c230,Orange:0x3a5f9c},hair:0x2a1a10}],['tom',{colors:{Purple:0x2f9e58},hair:0x111111,skin:0xc98a5e}],['maria',{colors:{LimeGreen:0xe25a8c},hair:0x8a5a2a}]];
function station(s,i){const en=s.w.en,g=new THREE.Group();let y=2.1;
 if(s.area===2){const a=KIDS[i%4],p=new G3.Person(a[0],{h:1.35,...a[1]});p.pose=en==='run'||en==='walk'?null:en;p.play(en==='run'?'Run':en==='walk'?'Walk':'Idle_Neutral',en==='walk'?1.1:1);g.add(p.g);dynTicks.push((t,dt)=>{if(g.visible){if(en==='walk'||en==='run'){const v=en==='run'?1.9:.8;p.g.position.set(sin(t*v)*1.3,0,Math.cos(t*v)*1.3);p.g.rotation.y=t*v+PI/2}p.update(dt,t+i)}});
  if(en==='sit')g.add(put(glb('bench',1),0,-.12));if(en==='sleep'){g.add(bed())}if(en==='eat')hold(p,put(apple(),0,0,0,.13));if(en==='drink')hold(p,put(G3.old('cup'),0,0,0,.09));y=en==='jump'?2.5:1.95}
 else{const o=PR[en]?PR[en]():put(G3.old(en),0,0,0,.55);g.add(o);const bb=new THREE.Box3().setFromObject(o);y=bb.max.y+.55;if(o.children.length&&!['bed','chair','table','sofa','television','lamp','window','board','house','cat','dog','fish','door','clock'].includes(en))dynTicks.push(t=>{o.rotation.y=t*.7})}
 const ok=solved(s),m=G3.mesh(ok?new THREE.SphereGeometry(.16,18,12):S3.starG,ok?G3.flat(0x22c55e,{emissive:0x0f8a3a,emissiveIntensity:.5}):S3.gold,0,y,0,g);m.scale.multiplyScalar(ok?1:.62);dynTicks.push(t=>{m.position.y=y+sin(t*3+i)*.08;m.rotation.y=t*2});return g}
function hold(p,o){const h=p.B.HandR;o.position.set(0,0,0);const g=new THREE.Group();const inv=new THREE.Matrix4().copy(h.matrixWorld).invert(),wp=h.getWorldPosition(V(0,0,0));g.position.copy(wp).add(V(-.05,-.1,.03));g.applyMatrix4(inv);g.add(o);h.add(g);return g}

/* --- giysiler ve süsler (kafa birimi: boy) --- */
const ACC={hat:()=>G3.sculpt(a=>{a.cyl(0xc8322b,0,0,0,2.1,.09);a.cyl(0xc8322b,0,.34,0,1.25,.66);a.ball(0xc8322b,0,.66,0,1.25,.3,1.25);a.cyl(0xffd23f,0,.13,0,1.28,.18)}),
 cap:()=>G3.sculpt(a=>{a.ball(0x2563eb,0,.12,0,1.42,1.0,1.46);a.ball(0x2563eb,0,.08,.75,.95,.09,.95);a.ball(0xffffff,0,.62,0,.14)}),crown:()=>G3.sculpt(a=>{a.cyl(0xffd25c,0,.2,0,1.3,.4);for(let i=0;i<7;i++){const t=i*2*PI/7;a.cone(0xffd25c,Math.cos(t)*.56,.58,sin(t)*.56,.32,.46);a.ball([0xd8261c,0x1f5fe0,0x23a23c][i%3],Math.cos(t)*.64,.22,sin(t)*.64,.17)}}),
 party:()=>G3.sculpt(a=>{a.cone(0xe8408a,0,.72,0,1.15,1.6);a.ball(0xffd23f,0,1.55,0,.3);for(let i=0;i<9;i++)a.ball(0xffffff,Math.cos(i*2.3)*(.5-i*.045),.12+i*.14,sin(i*2.3)*(.5-i*.045),.13)}),straw:()=>G3.sculpt(a=>{a.cyl(0xe2c078,0,0,0,2.7,.07);a.ball(0xe2c078,0,.16,0,1.4,1.0,1.4);a.cyl(0xc8322b,0,.12,0,1.44,.16)}),
 glasses:()=>G3.sculpt(a=>{for(const s of[-1,1]){a.ring(0x16181d,s*.47,0,0,.92);a.box(0x16181d,s*.92,.05,-.45,.07,.07,.95)}a.box(0x16181d,0,.06,0,.22,.07,.07)}),scarf:()=>G3.sculpt(a=>{a.ring(0xe8408a,0,0,0,1.7,PI/2);a.ring(0xd0306e,0,.14,0,1.62,PI/2);a.box(0xe8408a,.3,-.5,.72,.34,1.0,.13)})};
const CC={};const acc=k=>(CC[k]=CC[k]||ACC[k]()).clone();
const OUT={tom:{top:['Purple'],bot:['LightBlue'],shoe:['White']},anna:{top:['White'],bot:['Orange'],shoe:['Brown','Grey']}};
let lookKey='';
function dress(){const b=save.buy||{},w=save.level==='parti'?save.d.wear||[]:null,L=save.d.list||[],miss=n=>w&&L.includes(n)&&!w.includes(n),h=n=>w&&w.includes(n);const key=JSON.stringify([save.girl,b.use,w,save.level]);if(key===lookKey)return;lookKey=key;
 const k=save.girl?'anna':'tom';if(!hero3||hero3.k!==k){if(hero3)G3.scene.remove(hero3.g);hero3=new G3.Person(k,save.girl?{h:1.36,hair:0x6b3a1c,skin:0xefbb95,eye:0x3f6b3a,colors:{Orange:0x3a5f9c,White:0xe8508c,Brown:0xf4f4f4}}:{h:1.36,colors:{Purple:0xe8942a,LightBlue:0x2f4f86}});hero3.k=k;hero3.acc=[];G3.scene.add(hero3.g);hero3.def={};for(const n in hero3.mats)hero3.def[n]=hero3.mats[n].map(m=>m.color.getHex())}
 for(const n in hero3.mats)hero3.mats[n].forEach((m,i)=>m.color.set(hero3.def[n][i]));const set=(p,c)=>OUT[k][p].forEach(n=>(hero3.mats[n]||[]).forEach(m=>m.color.set(c)));const u=b.use||{};if(u.shirt)set('top',SHOP.find(s=>s.id===u.shirt).c);
 if(miss('T-shirt'))set('top',0xbcdcf5);else if(h('T-shirt'))set('top',0x23a455);if(h('jacket'))set('top',0x7a3fd0);if(miss('trousers'))set('bot',0xbcdcf5);if(miss('shoes'))set('shoe',h('socks')?0xf0753a:0xe9b18c);else if(h('shoes'))set('shoe',0x7a4a22);
 for(const o of hero3.acc)o.removeFromParent();hero3.acc=[];const add=(n,y,z,s,r=0)=>{const o=acc(n);o.position.set(0,y,z);o.scale.setScalar(s);o.rotation.x=r;hero3.fg.add(o);hero3.acc.push(o)};
 const hat=w?(h('hat')?'hat':null):u.hat;if(hat)add(hat,hat==='cap'?.093:hat==='straw'||hat==='hat'?.112:.125,-.004,.056,-.1);if(h('glasses'))add('glasses',.056,.064,.046);if(h('scarf'))add('scarf',-.022,.0,.040);
 if(car3){car3.userData.paint.color.set(u.car?SHOP.find(s=>s.id===u.car).c:0xc81e16)}
 if(pet3){for(const o of pet3.acc||[])o.removeFromParent();pet3.acc=[];const pa=(n,x,y,z,s,r=0)=>{const o=acc(n);o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.x=r;pet3.m.add(o);pet3.acc.push(o)};if(u.pet==='p_hat')pa('party',0,1.28,.55,.22);if(u.pet==='p_scarf')pa('scarf',0,.88,.42,.42,.5);if(u.pet==='p_glasses')pa('glasses',0,1.13,.86,.24);if(u.pet==='p_crown')pa('crown',0,1.27,.55,.26)}
}
let car3,horse3,pet3,arrow3,beam3;const beasts3={};

/* --- sabit dünya --- */
function buildWorld(){const S=G3.scene;
 S3.gold=G3.flat(0xffc21a,{metalness:.75,roughness:.28,emissive:0xb87800,emissiveIntensity:.35});S3.starG=G3.starG();
 G3.ground(g=>{const P=(c,x,z,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,7);g.fill()};
  g.lineWidth=3.4;g.lineCap='round';g.strokeStyle='#f00';for(const a of AREAS){g.beginPath();g.moveTo(0,0);g.lineTo(a.gx*.97,a.gz*.97);g.stroke()}g.beginPath();g.moveTo(0,0);g.lineTo(0,26);g.stroke();P('#f00',0,0,10.5);
  P('#0f0',AREAS[0].x,AREAS[0].z,RAD-.6);P('#0f0',AREAS[1].x,AREAS[1].z,RAD-.6);P('#00f',AREAS[2].x,AREAS[2].z,RAD-.6);P('#00f',AREAS[3].x,AREAS[3].z,8);P('#00f',POND.x,POND.z,POND.r+1.1);P('#00f',PARTY.x,PARTY.z,5);
  g.fillStyle='#0f0';g.fillRect(H.x-9.6,H.z-6.6,19.2,13.2)});
 const far=[];for(let i=0;i<330;i++){const a=G3.rnd()*6.283,r=63+G3.rnd()*52;far.push({x:Math.cos(a)*r,z:sin(a)*r,s:1.5+G3.rnd()*1.4,k:i%3})}
 G3.makeTrees(trees.map(t=>({...t,s:t.s*1.12})),far);G3.makeFlowers(flowers);G3.makeGrass();
 for(const a of AREAS){const b=a.id==='park'?G3.playground():G3.building(a.id);put(b,a.bx,a.bz,a.gate);S.add(b);if(b.userData.sw)ticks.push(t=>b.userData.sw.forEach((s,i)=>s.rotation.x=sin(t*2+i*1.7)*.42))}
 /* çeşme (roket yokken) */{const g=new THREE.Group(),st=G3.pbr('slab',{rep:.6,tint:0xe8e4dc});const L=(p,m,y)=>G3.mesh(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),44),m,0,y,0,g);L([[1.75,0],[2,0],[2.05,.55],[1.8,.6],[1.75,.2],[0,.2]],st,0);L([[.32,.1],[.2,.5],[.2,1.2],[.75,1.45],[.85,1.6],[.7,1.55],[0,1.5]],st,0);L([[.12,1.5],[.1,2],[.36,2.12],[.4,2.22],[0,2.15]],st,0);const w=G3.flat(0x5fb7dd,{roughness:.05,metalness:.3,transparent:true,opacity:.85});const o=G3.mesh(new THREE.CircleGeometry(1.78,40).rotateX(-PI/2),w,0,.5,0);o.receiveShadow=true;o.castShadow=false;S3.fount=new THREE.Group();S3.fount.add(G3.bake(g),o);
  const n=60,dr=new THREE.InstancedMesh(new THREE.SphereGeometry(.035,6,5),G3.flat(0xd8f2ff,{roughness:.05,transparent:true,opacity:.8}),n);S3.fount.add(dr);ticks.push(t=>{if(!S3.fount.visible)return;for(let i=0;i<n;i++){const u=(t*.9+i*.618)%1,a=i*2.4,r=u*1.35;M4.makeTranslation(Math.cos(a)*r,2.2+1.5*u-3.3*u*u,sin(a)*r);dr.setMatrixAt(i,M4)}dr.instanceMatrix.needsUpdate=true});put(S3.fount,0,9);S.add(S3.fount)}
 const rk=G3.rocketG();S3.rk=new THREE.Group();S3.rk.position.set(0,0,9);S3.rkUp=new THREE.Group();S3.rkUp.add(...rk.parts);S3.rkp=rk.parts;S3.rk.add(rk.pad,S3.rkUp);S.add(S3.rk);S3.flame=new THREE.Group();for(let i=0;i<14;i++){const f=G3.mesh(new THREE.SphereGeometry(.5,12,8),new THREE.MeshBasicMaterial({color:i%2?0xffa030:0xffe890,transparent:true,opacity:.75,depthWrite:false}),0,0,0,S3.flame);f.castShadow=false}S3.rkUp.add(S3.flame);
 /* göl */{const nm=document.createElement('canvas');nm.width=nm.height=128;const g=nm.getContext('2d'),im=g.createImageData(128,128);const f=(x,y)=>sin(x*.098+sin(y*.147)*1.2)*.5+sin(y*.196+sin(x*.147))*.4+sin((x+y)*.245)*.25;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;im.data[i]=128+(f(x+1,y)-f(x-1,y))*260;im.data[i+1]=128+(f(x,y+1)-f(x,y-1))*260;im.data[i+2]=255;im.data[i+3]=255}g.putImageData(im,0,0);const t=new THREE.CanvasTexture(nm);t.wrapS=t.wrapT=1000;t.repeat.set(2.2,2.2);
  const w=new THREE.Mesh(new THREE.CircleGeometry(POND.r,60).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x2f7f96,roughness:.04,metalness:.35,normalMap:t,normalScale:new THREE.Vector2(.13,.13),transparent:true,opacity:.9}));w.position.set(POND.x,.05,POND.z);w.receiveShadow=true;S.add(w);ticks.push(k=>{t.offset.set(k*.025,k*.017)});const rg=new THREE.Group(),rm=G3.pbr('slab',{rep:.7,tint:0xd8d4cc});for(let i=0;i<30;i++){const a=i/30*2*PI,s=.28+G3.rnd()*.3;const o=G3.mesh(new THREE.IcosahedronGeometry(s,1).scale(1.2,.7,1),rm,Math.cos(a)*(POND.r+.1),.05,sin(a)*(POND.r+.1),rg);o.rotation.y=i*2}G3.triUV;const o=G3.bake(rg);o.position.set(POND.x,0,POND.z);S.add(o);
  for(let i=0;i<3;i++){const d=new G3.Beast('duck',.62);S.add(d.g);ticks.push((k,dt)=>{const a=k*.16+i*2.1,r=2.1+i*.5;d.g.position.set(POND.x+Math.cos(a)*r,-.13+sin(k*2+i)*.015,POND.z+sin(a)*r);d.g.rotation.y=-a;d.update(dt,k,0)})}}
 buildHouse();
 /* sokak eşyaları */{const g=new THREE.Group(),K=G3.flat(0x24282e,{metalness:.7,roughness:.45}),lm=G3.flat(0xfff3cc,{emissive:0xffdf90,emissiveIntensity:.8});for(let i=0;i<8;i++){const a=i*PI/4+.39,x=sin(a)*10.6,z=Math.cos(a)*10.6;if(abs(x)<3)continue;G3.mesh(new THREE.CylinderGeometry(.05,.09,3,12),K,x,1.5,z,g);G3.mesh(new THREE.CylinderGeometry(.16,.2,.25,12),K,x,.12,z,g);G3.mesh(new THREE.SphereGeometry(.2,18,14),lm,x,3.12,z,g);G3.mesh(new THREE.ConeGeometry(.26,.16,14),K,x,3.36,z,g);solids.push({x,z,r:.15})}S.add(G3.bake(g))}
 for(const[x,z]of[[9.5,-1.4],[-9.5,1.4],[-2.9,-9.2],[2.9,-9.2]]){const b=glb('bench',1.1);put(b,x,z,Math.atan2(-x,-z));S.add(b);solids.push({x,z,r:.8})}
 for(const[k,x,z,h,s]of[['picnic',36,-9.5,.4,1],['plant',-2.1,25.2,0,.9],['plant',2.1,25.2,1,.9]]){S.add(put(glb(k,s),x,z,h));if(k==='picnic')solids.push({x,z,r:1.4})}
 /* tabelalar: çocuk okuyarak yön bulur */
 for(const[a,t]of AREAS.map((a,i)=>[a,['HOME','SCHOOL','PARK','FARM'][i]])){const g=new THREE.Group(),w=G3.pbr('planks',{tint:0xb98a5c,rep:.8});for(const s of[-1,1])G3.mesh(G3.boxG(.22,3.2,.22,.03),w,s*2.6,1.6,0,g);G3.mesh(G3.boxG(5.8,.16,.3,.03),w,0,3.25,0,g);G3.mesh(G3.boxG(3.1,.82,.12,.03),w,0,2.75,0,g);const o=new THREE.Group();o.add(G3.bake(g));for(const s of[1,-1]){const q=G3.sign(t,2.9,.66);q.position.set(0,2.75,s*.07);if(s<0)q.rotation.y=PI;o.add(q)}put(o,a.gx,a.gz,a.gate);S.add(o);a.o=o;
  const gt=new THREE.Group();for(let x=-2.2;x<=2.3;x+=.4)G3.mesh(G3.boxG(.16,1.5,.07,.02),G3.pbr('planks',{tint:0xf4ead8,rep:.9}),x,.8,0,gt);for(const y of[.45,1.2])G3.mesh(G3.boxG(4.9,.13,.06,.02),w,0,y,.06,gt);a.gd=G3.bake(gt);put(a.gd,a.gx,a.gz,a.gate);S.add(a.gd);a.f=G3.fenceG(56,RAD,.955);put(a.f,a.x,a.z,a.gate);S.add(a.f)}
 car3=G3.carG();car3.scale.setScalar(1.02);S.add(car3);horse3=new G3.Beast('horse',2.15);const sd=G3.sculpt(a=>{a.box(0xa02a22,0,0,0,.72,.09,.8);a.box(0x7a4a28,0,.08,0,.46,.12,.6);a.box(0x7a4a28,0,.2,-.28,.42,.18,.09);a.ball(0x7a4a28,0,.2,.28,.12)});sd.position.set(0,1.43,-.05);S3.saddle=sd;horse3.g.add(sd);S.add(horse3.g);pet3=new G3.Beast('capybara',.92);S.add(pet3.g);
 for(const[k,h]of[['deer',1.55],['deer',1.3],['fox',.7],['donkey',1.5]]){const b=new G3.Beast(k,h);S.add(b.g);const w={b,x:(G3.rnd()-.5)*70,z:-44+G3.rnd()*6,h:0,v:0,t:0,k};wild.push(w)}
 arrow3=new THREE.Group();const am=G3.flat(0xff2f72,{emissive:0xff2f72,emissiveIntensity:.45,roughness:.3});{const h=new THREE.Shape();[[0,.42],[.34,.04],[.13,.04],[.13,-.36],[-.13,-.36],[-.13,.04],[-.34,.04]].forEach((q,i)=>h[i?'lineTo':'moveTo'](...q));G3.mesh(new THREE.ExtrudeGeometry(h,{depth:.07,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3}).rotateX(PI/2),am,0,0,0,arrow3);arrow3.rotation.order='YXZ';arrow3.rotation.x=-.62}arrow3.children.forEach(c=>c.castShadow=false);S.add(arrow3);
 beam3=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,9,32,1,true).translate(0,4.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{T:G3.uTime},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float T;void main(){float a=pow(1.-u.y,2.2)*(.34+.1*sin(T*3.));gl_FragColor=vec4(vec3(1.,.82,.35)*a,a);}'}));S.add(beam3);
 /* kelebekler */const bw=new THREE.CircleGeometry(.09,8).translate(.08,0,0).rotateX(-PI/2);for(let i=0;i<12;i++){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:[0xf2a51c,0x4a8ff0,0xf4f4f4,0xe85a9a][i%4],side:THREE.DoubleSide,roughness:.8}),a=new THREE.Mesh(bw,m),b=new THREE.Mesh(bw,m);b.scale.x=-1;g.add(a,b);S.add(g);const bx=G3.rnd()*70-35,bz=G3.rnd()*60-34;ticks.push(t=>{const k=t*.5+i*7;g.position.set(bx+sin(k)*4+sin(k*2.3),.9+sin(k*3)*.35,bz+Math.cos(k*.8)*4);g.rotation.y=k*1.3;a.rotation.z=sin(t*17+i)*1.1;b.rotation.z=-a.rotation.z})}
 /* kuşlar */for(let i=0;i<7;i++){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x2c3440,side:THREE.DoubleSide}),w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,0,0,.14,.75,0,-.05],3));const a=new THREE.Mesh(w,m),b=new THREE.Mesh(w,m);b.scale.x=-1;g.add(a,b);S.add(g);ticks.push(t=>{const k=t*.12+i*.09;g.position.set(sin(k)*(38+i*2),21+i%3*1.5,Math.cos(k)*(38+i*2));g.rotation.y=k+PI/2;a.rotation.z=sin(t*7+i)*.55;b.rotation.z=-a.rotation.z})}
 initFx();
}
/* içine girilen ev: dışarıdan kapalı, girince çatı açılır */
function buildHouse(){const S=G3.scene,shell=new THREE.Group(),inn=new THREE.Group(),pw=G3.pbr('plaster',{rep:.4,tint:0xfff0d6,ns:.5}),st=G3.pbr('slab',{rep:.45}),M=G3.mesh;
 const wall=(w,h,d,x,y,z,m=pw)=>M(G3.boxG(w,h,d,0),m,x,y,z,shell);
 wall(18.4,3.2,.35,0,1.6,38);for(const s of[-1,1]){wall(.35,3.2,12,s*9.05,1.6,32);wall(7.9,3.2,.35,s*5.25,1.6,26)}wall(2.6,.7,.35,0,2.85,26);for(const s of[-1,1])wall(7.9,.6,.42,s*5.25,.3,25.97,st);
 const r=new THREE.Group(),rise=3.4,L=Math.hypot(6.9,rise*6.9/6.2),an=Math.atan2(rise,6.2),rm=G3.pbr('roof',{rep:.42,rough:.8,ns:1.5,tint:0xffd9c8});for(const s of[-1,1]){const b=G3.boxG(19.8,.16,L,.02),o=M(b,rm,0,rise-(rise*6.9/6.2)/2+.08,s*3.45,r);o.rotation.x=s*an}M(new THREE.CylinderGeometry(.15,.15,19.8,10).rotateZ(PI/2),G3.flat(0xa04a2c,{roughness:.85}),0,rise+.13,0,r);r.position.set(0,3.2,32);shell.add(r);
 for(const s of[-1,1]){const sh=new THREE.Shape();sh.moveTo(-6.1,0);sh.lineTo(6.1,0);sh.lineTo(0,rise);const m=pw.clone();m.side=THREE.DoubleSide;const o=M(new THREE.ShapeGeometry(sh),m,s*9.2,3.2,32,shell);o.rotation.y=s*PI/2}
 for(const x of[-7,-3.6,3.6,7]){const w=G3.windowG(1.5,1.4);w.position.set(x,1.75,25.8);w.rotation.y=PI;shell.add(w);for(let i=0;i<8;i++)M(new THREE.SphereGeometry(.1,8,6),G3.flat([0xd8405e,0xf2c21c,0xffffff][i%3],{roughness:.8}),x-.55+i*.155,1.04,25.6,shell)}for(const s of[-1,1])for(const z of[29,35]){const w=G3.windowG(1.5,1.4);w.position.set(s*9.25,1.75,z);w.rotation.y=s*PI/2;shell.add(w)}
 M(G3.boxG(1,3.2,1,0),G3.pbr('brick',{rep:1.1}),5.5,6.3,33.5,shell);for(const s of[-1,1])M(new THREE.CylinderGeometry(.11,.13,2.7,16),G3.flat(0xf6f3ea),s*1.75,1.35,24.4,shell);M(G3.boxG(4.4,.16,2.1,.03),rm,0,2.8,24.9,shell).rotation.x=.16;
 S3.shell=G3.bake(shell);S.add(S3.shell);
 const iw=G3.pbr('plaster',{rep:.4,tint:0xf6e3c0,ns:.4}),blue=G3.pbr('plaster',{rep:.4,tint:0xb9d8d2,ns:.4}),fl=G3.pbr('oak',{rep:.45,rough:.55}),cap=G3.flat(0xf6f3ea);M(new THREE.PlaneGeometry(18,12).rotateX(-PI/2),fl,0,.045,32,inn);{const u=inn.children[0].geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*18,u.getY(i)*12)}
 for(const[x,z,w,d,h]of WALLS){const hh=z===38?3.1:h;const mw=abs(x)===3?blue:iw;M(G3.boxG(w-.06,hh,d-.04,0),mw,x,hh/2,z,inn);M(G3.boxG(w,.07,d+.05,.01),cap,x,hh+.03,z,inn)}
 const rug=(x,z,w,d,c)=>M(G3.boxG(w,.03,d,.01),G3.pbr('carpet',{rep:.6,tint:c}),x,.06,z,inn);rug(-6,32,4,3,0x6f9fd8);rug(0,33.6,3.6,3.2,0xd8707c);{const t=M(new THREE.PlaneGeometry(5.8,11.6).rotateX(-PI/2),G3.pbr('tile',{rep:.5,rough:.3}),6,.055,32,inn);const u=t.geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*5.8,u.getY(i)*11.6)}
 for(const x of[-6,0,6]){const w=G3.windowG(1.5,1.2);w.position.set(x,1.95,37.75);w.rotation.y=PI;inn.add(w)}
 S3.inn=new THREE.Group();S3.inn.add(G3.bake(inn));const F=(o,x,z,h=0,s=1,y=0)=>{S3.inn.add(put(o,x,z,h,s,y));return o};
 for(const[n,x,z,h]of FURN){if(n==='bed')F(bed(),x,z,PI,1.05).rotation.y=PI;else if(n==='wardrobe')F(glb('wardrobe',1.5),x,z,PI/2);else if(n==='sofa')F(PR.sofa(),x,z,PI);else if(n==='television')F(G3.old('television'),x,z,h,.55);else if(n==='table')F(PR.table(),x,z);else if(n==='chair')F(PR.chair(),x,z,-PI/2);else if(n==='lamp')F(G3.old('lamp'),x,z,0,.62);else if(n==='cup'){F(G3.old('cup'),x,z,0,.3,.55);F(put(G3.sculpt(a=>{a.cyl(0xb97a45,0,.52,0,.95,.06);a.cyl(0xb97a45,0,.26,0,.12,.5);a.cyl(0xb97a45,0,.03,0,.6,.06)}),0,0),x,z)}else if(n==='clock')F(G3.old('clock'),x,z,h,.42,.5);else if(n==='bath')F(G3.sculpt(a=>{a.box(0xffffff,0,.42,0,1.5,.75,.95);a.box(0x9fdcf2,0,.79,0,1.25,.03,.7);a.cyl(0xaab4c2,.62,1.0,0,.06,.4);a.ball(0xffd21a,-.2,.9,.1,.2);a.ball(0xffd21a,-.12,1.0,.1,.12)}),x,z,PI/2)}
 F(glb('shelf',1),-3.35,36.6,PI/2);F(glb('plant2',1.6),3.4,33.4);F(glb('books',1),-3.3,31.8,.4);const fr=glb('frame',1.5);F(fr,-3.1,37.75,PI,1,1.7);
 S3.door=G3.doorG(2.4,2.5,0x9a5a30);S3.door.position.set(0,0,26);S3.door.rotation.y=PI;S.add(S3.door);S.add(S3.inn)}

/* --- bölüme özel sahne --- */
function buildScene(){if(!S3.shell)return;if(dyn){G3.scene.remove(dyn);dyn.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose()}})}dyn=new THREE.Group();dynTicks=[];G3.scene.add(dyn);const L=save.level,d=save.d;const add=o=>{dyn.add(o);return o};
 const sk=L==='dedektif'||L==='parti'?'sunset':'day';if(S3.sky!==sk){G3.setSky(sk);S3.sky=sk}
 S3.fount.visible=L!=='roket';S3.rk.visible=L==='roket';for(const a of AREAS)a.f.visible=L==='roket';
 if(L==='roket')stations.forEach((s,i)=>{const o=station(s,i);put(o,s.x,s.z,s.h);add(o);dynTicks.push(()=>{o.visible=dist(s.x,s.z,G3.camera.position.x,G3.camera.position.z)<58})});
 S3.starI=[];for(const s of stars)if(!(save.got||[]).includes(s.i)){const m=G3.mesh(S3.starG,S3.gold,s.x,1.1,s.z);add(m);dynTicks.push(t=>{m.visible=!save.got.includes(s.i);m.position.y=1.1+sin(t*3+s.i)*.14;m.rotation.y=t*2.2})}
 CHEST.forEach(([x,z],i)=>{const op=(save.ch||[]).includes(i),o=G3.sculpt(a=>{a.box(0x7a4a28,0,.32,0,1.1,.6,.75);for(const s of[-.42,.42])a.box(0xffd25c,s,.33,0,.1,.64,.79);a.push();a.move(0,.62,-.37);if(op)a.rot('x',-1.2);a.cyl(0xb97a45,0,.02,.37,.76,1.1,0,0,PI/2);for(const s of[-.42,.42])a.cyl(0xffd25c,s,.02,.37,.8,.1,0,0,PI/2);a.pop();a.ball(0xffd25c,0,.55,.4,.18);if(op)for(let k=0;k<9;k++)a.cyl(0xffd25c,(k%5-2)*.18,.63,(k%3-1)*.16,.2,.04,.2*k)});put(o,x,z,Math.atan2(-x,-z));add(o)});
 const npc=(k,x,z,o,f)=>{const p=new G3.Person(k,o);p.g.position.set(x,0,z);add(p.g);dynTicks.push((t,dt)=>{const D=dist(hero.x,hero.z,x,z);p.g.visible=dist(x,z,G3.camera.position.x,G3.camera.position.z)<62;if(!p.g.visible)return;const w=D<9?Math.atan2(hero.x-x,hero.z-z):p.h0||0;p.g.rotation.y+=Math.atan2(sin(w-p.g.rotation.y),Math.cos(w-p.g.rotation.y))*Math.min(1,dt*4);f&&f(p,D,t);p.update(dt,t+x)});return p};
 if(L==='dedektif'){const LK={Tom:['tom',{hair:0xd9a441,colors:{Purple:0xc8322b,LightBlue:0x33507e},eye:0x2f6fb0}],Yuki:['anna',{hair:0x0e0e12,colors:{White:0x2f6fe0,Orange:0x2a2d36},skin:0xf2cba6}],Maria:['maria',{hair:0x2a1710,colors:{LimeGreen:0xe2407c},skin:0xdfa27a}],Ali:['ali',{hair:0x1c120c,colors:{LightBrown:0x2a9c56},skin:0xd99e72}],Anna:['anna',{hair:0xb5481f,colors:{White:0x8b5cf6,Orange:0x7a5a3a},eye:0x3f7a4a}]};
  for(const p of PEOPLE){const a=LK[p.n];let nm;npc(a[0],p.x,p.z,{h:1.38,...a[1]},(q,D)=>{q.pose=busy&&D<3?'talk':D<6.5&&!busy?'wave':null;const k=d.known[p.n]||0;if(k!==q.nk){q.nk=k;if(nm)dyn.remove(nm);nm=k?tag(k>1?p.n+' · '+p.c:p.n,k>1?2:1.3):tag('?',1.1,'#ffc21a','#5a3a00');nm.position.set(p.x,1.95,p.z);dyn.add(nm)}})}
  npc('maria',LILY.x,LILY.z,{h:1.15,hair:0xd9a441,eye:0x2f6fb0,colors:{LimeGreen:0xf6c838}},(q,D)=>{q.pose=save.st>=5&&D<4?'cheer':busy&&D<3?'talk':null});
  const td=G3.sculpt(({ball:b})=>{const C=0xa8703a;b(C,0,.6,0,.9,1,.8);b(C,0,1.35,0,.75);b(0xe8c79a,0,1.27,.33,.38,.3,.2);b(0x111111,0,1.33,.45,.1);for(const s of[-1,1]){b(C,s*.3,1.72,0,.3);b(0x111111,s*.16,1.48,.33,.09);b(C,s*.52,.75,.1,.3,.55,.3,0,0,s*.6);b(C,s*.3,.15,.25,.35,.3,.55)}b(0xd9342b,0,1,.35,.4,.14,.15)});add(td);td.scale.setScalar(.42);dynTicks.push(()=>{td.visible=save.st===4||save.st===5;if(save.st===4){td.position.set(-6.6,.84,36);td.rotation.y=PI}else{td.position.set(hero.x+sin(hero.h)*.42,hero.y+.62+(hero.horse?1.2:0),hero.z+Math.cos(hero.h)*.42);td.rotation.y=hero.h}})}
 if(L==='parti'){npc('mum',MUM.x,MUM.z,{h:1.72,child:false,head:1.12,colors:{Black:0x3f6fae}},(q,D)=>q.pose=busy&&D<4?'talk':null);
  for(const n of d.list||[]){const[x,z]=SPOT[n],o=put(G3.sculpt(a=>cloth(a,n)),x,z,0,.5,.12);add(o);const t2=tag('👀',.7,'#0000');add(t2);dynTicks.push(t=>{o.visible=t2.visible=save.st===1&&!d.wear.includes(n);o.rotation.y=t;t2.position.set(x,1.35+sin(t*3+x)*.06,z)})}
  add(put(glb('picnic',1.15),PARTY.x,PARTY.z));add(put(G3.sculpt(a=>{a.cyl(0xffffff,0,.03,0,1.2,.05);a.cyl(0xf7b8c8,0,.28,0,1,.45);a.cyl(0xffffff,0,.5,0,1.03,.07);a.cyl(0xffffff,0,.68,0,.62,.32);for(let i=0;i<10;i++)a.ball(0xd8261c,Math.cos(i*.628)*.42,.58,sin(i*.628)*.42,.11);for(let i=-1;i<2;i++){a.cyl(0x3b82f6,i*.16,.98,0,.05,.28);a.ball(0xffa51a,i*.16,1.18,0,.08,.14,.08)}}),PARTY.x,PARTY.z,0,.75,.86));
  for(let i=0;i<10;i++){const c=COL[i%7].c,o=new THREE.Group();G3.mesh(S3.balG=S3.balG||G3.balloonG(),new THREE.MeshPhysicalMaterial({color:c,roughness:.2,clearcoat:1}),0,3,0,o);G3.mesh(new THREE.CylinderGeometry(.006,.006,2.6,4),G3.flat(0xffffff),0,1.3,0,o);put(o,PARTY.x-4.4+i*.98,PARTY.z-2.8);add(o);dynTicks.push(t=>o.rotation.z=sin(t+i)*.06)}
  [[-2.6,1.6,0],[2.6,1.6,1],[-2.9,-1.2,2],[2.9,-1.2,3]].forEach(([x,z,i])=>{const a=KIDS[i],p=npc(a[0],PARTY.x+x,PARTY.z+z,{h:1.35,...a[1]},(q,D,t)=>q.pose=D<12?['dance','clap','cheer','dance'][i]:'dance');p.h0=Math.atan2(-x,-z)})}
 if(L==='hayvan')for(const n of d.list||[]){const b=new G3.Beast(n,{duck:.62,sheep:1.05,cow:1.55,rabbit:.62,chicken:.62}[n]);add(b.g);const[x,z]=HIDE[n];let h=0;dynTicks.push((t,dt)=>{const f=followers.find(f=>f.n===n);b.g.position.set(f?f.x:x,0,f?f.z:z);b.g.rotation.y=f?f.h:sin(t*.3)*1.5;b.update(dt,t,f?f.v:0)})}
 if(L==='balon'){for(const b of balloons){const o=new THREE.Group(),m=new THREE.MeshPhysicalMaterial({roughness:.18,clearcoat:1,clearcoatRoughness:.05});G3.mesh(S3.balG=S3.balG||G3.balloonG(),m,0,1.75,0,o).scale.setScalar(1.15);G3.mesh(new THREE.CylinderGeometry(.007,.007,1.1,4),G3.flat(0xffffff),0,.62,0,o);add(o);dynTicks.push(t=>{o.visible=!b.t&&save.st===0;m.color.set(COL[b.k].c);o.position.set(b.x,sin(t*1.8+b.ph)*.12,b.z);o.rotation.z=sin(t*1.3+b.ph)*.09;o.rotation.y=t*.4})}}
 if(L==='yaris')for(const l of letters){const o=new THREE.Group();const need=()=>l.c===save.d.w[save.d.wi]?.[save.d.li];const r=G3.mesh(new THREE.TorusGeometry(.95,.09,14,40),G3.flat(0xffffff).clone(),0,1.35,0,o);const s=tag(l.c.toUpperCase(),2.9,'#0000','#fff');s.material.map.image.getContext('2d');s.position.y=1.35;o.add(s);add(o);dynTicks.push(t=>{o.visible=l.on;const n=need();r.material.color.set(n?0x22c55e:0xf28c28);r.rotation.y=t*1.2;o.position.set(l.x,sin(t*2+l.x)*.1,l.z);o.scale.setScalar(n?1.12+sin(t*5)*.05:.9)})}
 if(L==='roket'){const pt=G3.rocketG().parts.map((p,i)=>{const g=new THREE.Group(),bb=new THREE.Box3().setFromObject(p),c=bb.getCenter(V(0,0,0)),s=.62/Math.max(...bb.getSize(V(0,0,0)).toArray());p.position.copy(c).multiplyScalar(-1);const q=new THREE.Group();q.add(p);q.scale.setScalar(s);g.add(q);add(g);return g});const bx=G3.sculpt(a=>{a.box(0xb97a45,0,.35,0,1,.7,1)});add(bx);
  dynTicks.push(t=>{const a=AREAS[save.area];pt.forEach((g,i)=>{const on=i===save.area&&(save.phase==='part'||save.phase==='carry');g.visible=on;if(!on)return;if(save.phase==='part'){g.position.set(a.x+sin(a.gate)*4,1.25+sin(t*3)*.12,a.z+Math.cos(a.gate)*4);g.rotation.y=t;g.scale.setScalar(1.3)}else{const H=hero.horse?1.95:hero.car?1.5:.92,k=hero.car?-1.25:.5;g.position.set(hero.x+sin(hero.h)*k,hero.y+H,hero.z+Math.cos(hero.h)*k);g.rotation.y=hero.h;g.scale.setScalar(1)}});bx.visible=!!a&&save.phase==='part';if(a)bx.position.set(a.x+sin(a.gate)*4,0,a.z+Math.cos(a.gate)*4)})}
 lookKey='';dress()}
lvSetup=buildScene;
function cloth(a,n){const{box,ball,cyl,ring}=a;
 if(n==='hat'){cyl(0xc8322b,0,.9,0,2,.1);cyl(0xc8322b,0,1.25,0,1.2,.65);cyl(0xffd23f,0,1.03,0,1.23,.16)}else if(n==='T-shirt'){box(0x23a455,0,1.2,0,1,1.2,.35);for(const s of[-1,1])box(0x23a455,s*.68,1.55,0,.6,.44,.32,0,0,-s*.5)}else if(n==='trousers'){box(0x2f5aa8,0,1.7,0,1,.4,.38);for(const s of[-1,1])box(0x2f5aa8,s*.27,.95,0,.44,1.3,.36)}else if(n==='shoes')for(const s of[-1,1]){ball(0x7a4a22,s*.4,.75,.1,.6,.5,1.15);ball(0xffffff,s*.4,.55,.1,.64,.16,1.18)}
 else if(n==='jacket'){box(0x7a3fd0,0,1.2,0,1.05,1.25,.42);for(const s of[-1,1])box(0x7a3fd0,s*.7,1.2,0,.34,1.2,.36,0,0,s*.2);box(0xffd23f,0,1.2,.22,.07,1.2,.04)}else if(n==='glasses'){for(const s of[-1,1]){ring(0x16181d,s*.47,1.3,0,.9);box(0x16181d,s*.92,1.35,-.4,.08,.08,.85)}box(0x16181d,0,1.36,0,.24,.08,.08)}else if(n==='scarf'){ring(0xe8408a,0,1.5,0,1.3,PI/2);box(0xe8408a,.3,.95,.5,.34,1.1,.13)}else for(const s of[-1,1]){box(0xf0753a,s*.35,1.1,0,.38,1,.36);ball(0xf0753a,s*.35,.62,.2,.42,.36,.8);box(0xffffff,s*.35,1.52,0,.4,.16,.38)}}

/* ================= HER KARE ================= */
let camP=V(0,5,-9),stepT=0,shut=0;
function sync(dt){const t=now,S=G3.scene;G3.uTime.value=t;dress();const inside=inHouse(hero.x,hero.z);
 S3.li=S3.li===undefined?0:S3.li+((inside?1:0)-S3.li)*Math.min(1,dt*4);S.environmentIntensity=(S3.sky==='day'?.75:.8)*(1+S3.li*1.1);S3.shell.visible=!inside;S3.inn.visible=inside||dist(hero.x,hero.z,0,26)<16;S3.door.visible=!doorOpen();
 for(const a of AREAS){const i=AREAS.indexOf(a);a.gd.visible=save.level==='roket'&&!(i<save.area||(i===save.area&&save.open))}
 if(S3.rk.visible){S3.rkp.forEach((p,i)=>p.visible=i<save.area||!!launch);const u=launch?now-launch:0;S3.rkUp.position.y=launch?Math.pow(Math.max(0,u-1.2),2.2)*1.6:0;S3.rkUp.position.x=launch&&u<1.6?sin(t*60)*.03:0;S3.flame.visible=!!launch;S3.flame.children.forEach((f,i)=>{const k=(t*2.6+i/14)%1;f.position.set(sin(i*7)*.4*k,.35-k*3.4,Math.cos(i*5)*.4*k);f.scale.setScalar(1.15*(1-k)+.35);f.material.opacity=.8*(1-k)});if(launch&&u<4)burst(0,.4,9,0xe9e4dc,3,1.3)}
 for(const f of ticks)f(t,dt);for(const f of dynTicks)f(t,dt);
 /* karakter */const p=hero3,v=abs(hero.v),carry=save.level==='roket'&&save.phase==='carry';p.g.visible=!launch;p.g.position.set(hero.x,hero.y,hero.z);p.g.rotation.y=hero.h;
 if(hero.car){p.pose='drive';const c=Math.cos(car.h),s=sin(car.h),x=-.4,z=-.22;p.g.position.set(car.x+c*x+s*z,.52,car.z-s*x+c*z);p.g.rotation.y=car.h}
 else if(hero.horse){p.pose='ride';const b=horse.v>.3?abs(sin(t*(horse.v>5?11:6)))*.07:0;p.g.position.set(horse.x-sin(horse.h)*.05,hero.y+.98+b,horse.z-Math.cos(horse.h)*.05);p.g.rotation.y=horse.h}
 else if(hero.act&&t<hero.actT&&(G3.POSE[hero.act]||1)){p.pose=G3.POSE[hero.act]?hero.act:null;if(hero.act==='run'||hero.act==='walk')p.play(hero.act==='run'?'Run':'Walk')}
 else{p.pose=hero.y>.08?'air':carry?'carry':(party>t&&v<.3?'cheer':null);if(v>4.6)p.play('Run',v/8*1.15);else if(v>.25)p.play('Walk',Math.max(.8,v/4*1.75));else p.play('Idle_Neutral');if(v>.6&&hero.y===0){stepT+=dt*v;if(stepT>1.9){stepT=0;sfx('step');if(v>5)dust(hero.x,hero.z)}}}
 p.update(dt,t);
 car3.position.set(car.x,0,car.z);car3.rotation.y=car.h;for(const w of car3.userData.wheels)w.rotation.z=car.spin;if(hero.car&&car.v>9&&Math.random()<.4)dust(car.x-sin(car.h)*2,car.z-Math.cos(car.h)*2);
 horse3.g.position.set(horse.x,hero.horse?hero.y:0,horse.z);horse3.g.rotation.y=horse.h;horse3.update(dt,t,hero.horse?horse.v:0);
 pet3.g.position.set(pet.x,0,pet.z);pet3.g.rotation.y=pet.h;pet3.mode=petMode;pet3.update(dt,t,petMode?0:pet.v||0);if(!save.follow&&dist(pet.x,pet.z,hero.x,hero.z)<6)pet.h+=Math.atan2(sin(Math.atan2(hero.x-pet.x,hero.z-pet.z)-pet.h),Math.cos(Math.atan2(hero.x-pet.x,hero.z-pet.z)-pet.h))*Math.min(1,dt*3);
 for(const w of wild){const D=dist(hero.x,hero.z,w.x,w.z);if(w.t<t||(D<7&&w.v<3)){w.t=t+3+Math.random()*7;if(D<7){w.h=Math.atan2(w.x-hero.x,w.z-hero.z)+(Math.random()-.5);w.v=8}else{w.v=Math.random()<.5?1.1:0;w.h+=(Math.random()-.5)*2.4}}const nx=w.x+sin(w.h)*w.v*dt,nz=w.z+Math.cos(w.h)*w.v*dt;if(w.v&&(blocked(nx,nz,w.x,w.z,.8)||dist(nx,nz,0,0)<20||inHouse(nx,nz)||(abs(nx)<12&&nz>20))){w.h+=1.3;if(w.v>5)w.v=3}else{w.x=nx;w.z=nz}w.b.g.position.set(w.x,0,w.z);const g=w.b.g;g.rotation.y+=Math.atan2(sin(w.h-g.rotation.y),Math.cos(w.h-g.rotation.y))*Math.min(1,dt*5);g.visible=dist(w.x,w.z,G3.camera.position.x,G3.camera.position.z)<75;if(g.visible)w.b.update(dt,t,w.v)}
 const g=playing&&!launch&&!editing&&target();arrow3.visible=!!g&&!busy&&dist(hero.x,hero.z,g.x,g.z)>3.5;if(arrow3.visible){arrow3.position.set(hero.x,(hero.horse?3.2:hero.car?2.4:1.95)+hero.y+sin(t*4)*.06,hero.z);arrow3.rotation.y=Math.atan2(g.x-hero.x,g.z-hero.z)}beam3.visible=!!g&&!busy&&save.level!=='yaris';if(g)beam3.position.set(g.x,.05,g.z);
 for(let i=0;i<220;i++){const q=FX[i];if(q.l>0){q.l-=dt;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y=Math.max(.04,q.y+q.vy*dt);q.z+=q.vz*dt;q.r+=dt*7;E4.set(q.r,q.r*.7,0);Q4.setFromEuler(E4);M4.compose(V(q.x,q.y,q.z),Q4,V(1,1,1).multiplyScalar(q.s*Math.min(1,q.l*3)));S3.fx.setMatrixAt(i,M4)}else if(q.l>-9){q.l=-10;S3.fx.setMatrixAt(i,HID)}}S3.fx.instanceMatrix.needsUpdate=true;
 if(party>t&&(shut+=dt)>.12){shut=0;burst(hero.x+(Math.random()-.5)*3,2.6,hero.z+(Math.random()-.5)*3,undefined,10)}
 /* kamera */const C=G3.camera,asp=innerWidth/innerHeight,port=asp<1;let fx=hero.x,fz=hero.z,fy=hero.y*.4+(hero.horse?1.7:1.15),D=hero.car?8.2:hero.horse?7.6:5.6,pt=.30;if(inside){D=6.6;pt=.86}if(busy&&playing){D*=.86;pt+=.06}if(port)D*=1.22;D*=camDist/11;let yaw=camYaw;
 if(!playing){yaw=t*.07;fx=0;fz=2;fy=1.2;D=port?11.5:9.5;pt=.42}if(launch){fx=0;fz=9;const u=now-launch;fy=3+Math.min(26,Math.pow(Math.max(0,u-1.2),2.2)*1.4);D=17;pt=.05}
 let k=1;if(!inside&&playing&&!launch){for(let i=2;i<=10;i++){const q=i/10*D*Math.cos(pt),x=fx-sin(yaw)*q,z=fz-Math.cos(yaw)*q,y=fy+i/10*D*sin(pt);if((y<4.5&&abs(x-H.x)<9.6&&abs(z-H.z)<6.6)||solids.some(s=>s.r>2.3&&y<4.6&&dist(x,z,s.x,s.z)<s.r+.3&&s.x!==POND.x)){k=Math.max(.34,(i-1)/10);break}}}S3.ck=S3.ck===undefined?k:S3.ck+(k-S3.ck)*Math.min(1,dt*(k<S3.ck?12:3));D*=S3.ck;
 const tp=V(fx-sin(yaw)*D*Math.cos(pt),fy+D*sin(pt),fz-Math.cos(yaw)*D*Math.cos(pt));C.position.copy(tp);const lookY=fy+(port&&playing&&!launch?(busy?-1.25:-.42):.15);let sx=0;if(busy&&playing&&!port)sx=-D*.24;C.lookAt(fx+Math.cos(yaw)*sx,lookY,fz-sin(yaw)*sx);const sp=max(0,(hero.car?car.v-8:hero.horse?horse.v-7:v-6))*.9;const fv=(port?58:47)+Math.min(9,sp);C.fov+=(fv-C.fov)*Math.min(1,dt*4);C.aspect=asp;C.updateProjectionMatrix();
 G3.grassAt(playing?fx+sin(camYaw)*9:0,playing?fz+Math.cos(camYaw)*9:0);G3.aimSun(playing?fx+sin(yaw)*8:0,playing?fz+Math.cos(yaw)*8:0);
}

/* ================= GÖRÜNTÜ KALİTESİ ================= */
const QN=['Otomatik','Hızlı','Dengeli','En güzel'],Q={set:cfg.q||0,cur:1,n:0,t:0,down:0};
function setQ(q){Q.cur=q;const R=G3.renderer,p=devicePixelRatio||1;R.setPixelRatio(Math.min(p,[.9,1.3,2][q]));R.setSize(innerWidth,innerHeight,false);const s=G3.sun.shadow,z=[1024,1536,2048][q];if(s.mapSize.x!==z){s.mapSize.set(z,z);if(s.map){s.map.dispose();s.map=null}}if(G3.grass)G3.grass.geometry.instanceCount=G3.grass.userData.n*[.3,.6,1][q]|0;Q.n=Q.t=0}
function autoQ(dt){if(Q.set||!playing||document.hidden)return;Q.t+=dt;if(++Q.n<80)return;const f=Q.n/Q.t;Q.n=Q.t=0;if(f<27&&Q.cur>0){Q.down=1;setQ(Q.cur-1)}else if(f<20&&Q.cur===0&&!Q.low){Q.low=1;G3.renderer.setPixelRatio(.65);G3.renderer.setSize(innerWidth,innerHeight,false);G3.grass.geometry.instanceCount=3500}else if(f>55&&Q.cur<2&&!Q.down)setQ(Q.cur+1)}
addEventListener('resize',()=>{if(G3.renderer)G3.renderer.setSize(innerWidth,innerHeight,false)});

/* ================= DÜKKÂN, ALBÜM, KARAKTER ================= */
const SHOP=[['s_red','shirt','red T-shirt','kırmızı tişört',10,0xc8261c],['s_blue','shirt','blue T-shirt','mavi tişört',10,0x1f5fe0],['s_green','shirt','green T-shirt','yeşil tişört',10,0x23a23c],['s_pink','shirt','pink T-shirt','pembe tişört',10,0xf277ae],['s_purple','shirt','purple T-shirt','mor tişört',10,0x7d3cc4],
 ['cap','hat','blue cap','mavi kep',20],['straw','hat','straw hat','hasır şapka',25],['party','hat','party hat','parti şapkası',30],['crown','hat','golden crown','altın taç',60],
 ['c_blue','car','blue car','mavi araba',25,0x1248c8],['c_yellow','car','yellow car','sarı araba',25,0xf0b400],['c_green','car','green car','yeşil araba',25,0x128a3a],['c_pink','car','pink car','pembe araba',25,0xe85a9c],['c_black','car','black car','siyah araba',40,0x15161a],
 ['p_scarf','pet','capybara scarf','kapibara atkısı',20],['p_glasses','pet','capybara glasses','kapibara gözlüğü',25],['p_hat','pet','capybara party hat','kapibara şapkası',25],['p_crown','pet','capybara crown','kapibara tacı',50]].map(a=>({id:a[0],k:a[1],en:a[2],tr:a[3],p:a[4],c:a[5]}));
const KI={shirt:'👕',hat:'🎩',car:'🚗',pet:'🐹'};
function shop(){const b=save.buy=save.buy||{own:[],use:{}},cash=save.score-(save.spent||0);const y=$('card').scrollTop;modal(`<div class="word" style="font-size:26px">🛍️ Shop</div><div class="q">⭐ ${cash}</div><div class="lv">${SHOP.map(s=>{const o=b.own.includes(s.id),u=b.use[s.k]===s.id;return`<button class="lb ${u?'won':''}" data-b="${s.id}" ${!o&&s.p>cash?'style="opacity:.55"':''}><b ${s.c!=null?`style="background:#${s.c.toString(16).padStart(6,'0')};border-radius:50%;width:38px;height:38px;line-height:38px;font-size:20px"`:''}>${KI[s.k]}</b><span>${s.en}<small>${s.tr}<br>${u?'✔ Takılı':o?'Tak':'⭐ '+s.p}</small></span></button>`}).join('')}</div><div id="smsg" class="q"></div><button class="green" id="sb">⬅ Geri</button>`);$('card').scrollTop=y;$('sb').onclick=levelMenu;
 document.querySelectorAll('[data-b]').forEach(e=>e.onclick=()=>{const s=SHOP.find(x=>x.id===e.dataset.b);say(s.en);if(b.own.includes(s.id))b.use[s.k]=b.use[s.k]===s.id?null:s.id;else if(s.p<=cash){save.spent=(save.spent||0)+s.p;b.own.push(s.id);b.use[s.k]=s.id;sfx('level')}else{$('smsg').textContent=`${s.p-cash} ⭐ daha topla!`;return}store.set();shop()})}
function album(){const K=save.know||{},all=[...ALL,...COL,...CLOTHES,...BEASTS,...CMD,PH.name,PH.from,PH.key,PH.open,PH.here,PH.follow,PH.stop,PH.bday].filter((w,i,a)=>a.findIndex(x=>x.en===w.en)===i),n=all.filter(w=>K[w.en]).length;modal(`<div class="word" style="font-size:26px">📖 Kelime Albümü</div><div class="q">${n} / ${all.length} kelime</div><div class="al">${all.map((w,i)=>K[w.en]?`<button class="chip" data-i="${i}">${w.en}<small>${w.tr}</small>${'⭐'.repeat(Math.min(3,K[w.en]))}</button>`:'<span class="chip off">?</span>').join('')}</div><button class="green" id="ab">⬅ Geri</button>`);$('ab').onclick=levelMenu;document.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>say(all[b.dataset.i].en))}
function avatar(next){modal(`<div class="word" style="font-size:26px">Karakterini seç</div><div class="grid"><button class="orange" id="a0" style="font-size:22px"><span style="font-size:60px">👦</span><br>boy</button><button class="purple" id="a1" style="font-size:22px"><span style="font-size:60px">👧</span><br>girl</button></div>`);for(const i of[0,1])$('a'+i).onclick=()=>{save.girl=!!i;store.set();say(i?'girl':'boy');dress();next()}}
/* serbest komut */
function command(){if(busy)return;busy=true;modal(`<div class="word" style="font-size:24px">🐹 Kapibaraya söyle</div><div class="al">${CMD.map((c,i)=>`<button class="chip" data-c="${i}">🔊 ${c.en}<small>${c.tr}</small></button>`).join('')}</div>${SR?'<button id="mic">🎤</button>':''}<div id="msg">${SR?'Mikrofona dokun ve bir komut söyle':'Bir komuta dokun'}</div><button class="gray" id="cx">Kapat</button>`);const end=()=>{stopRec();close();busy=false};$('cx').onclick=end;
 document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=CMD[b.dataset.c];say(c.en);if(!SR){end();petDo(c.id)}});if(!SR)return;
 $('mic').onclick=()=>{if(rec){try{rec.stop()}catch(e){}return}if(synth)synth.cancel();let heard=[],er='';rec=new SR();rec.lang='en-US';rec.maxAlternatives=8;rec.interimResults=false;rec.onresult=e=>{heard=Array.from(e.results[0]).map(a=>a.transcript);const c=CMD.find(c=>matches(c,heard));if(c){end();petDo(c.id);toast(`🐹 ${c.en}!`)}};rec.onerror=e=>er=e.error;rec.onend=()=>{rec=null;if($('mic'))$('mic').classList.remove('on');if($('msg'))$('msg').textContent=heard.length?`"${norm(heard[0])}" duydum. Tekrar dene!`:micError(er)};try{rec.start();$('mic').classList.add('on');$('msg').textContent='👂 Dinliyorum...'}catch(e){rec=null}}}
$('cmd').onclick=command;

/* ================= UYGULAMA OLARAK YÜKLEME ================= */
let instEv=null;const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),APP=()=>matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone;
function goFull(){if(APP()||document.fullscreenElement||document.webkitFullscreenElement)return;const e=document.documentElement,f=e.requestFullscreen||e.webkitRequestFullscreen;try{const r=f&&f.call(e,{navigationUI:'hide'});r&&r.catch&&r.catch(()=>{})}catch(_){}}
addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-p],[data-l],#c1'))goFull()},true);
function installUi(){const b=$('inst');if(!b)return;b.style.display=APP()||window.ASSETS?'none':'';b.onclick=async()=>{if(instEv){const e=instEv;instEv=null;e.prompt();const r=await e.userChoice.catch(()=>0);if(r&&r.outcome==='accepted')b.style.display='none';return}
 $('mt').innerHTML=IOS?'Safari\'de alttaki <b>Paylaş</b> simgesine (⬆️) dokun, sonra <b>Ana Ekrana Ekle</b>\'yi seç.':'Chrome\'da sağ üstteki <b>⋮</b> menüsünden <b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b>\'yi seç.'}}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;installUi()});addEventListener('appinstalled',()=>{instEv=null;const b=$('inst');if(b)b.style.display='none'});
if('serviceWorker'in navigator&&location.protocol==='https:'||location.hostname==='localhost'){const had=navigator.serviceWorker?.controller;navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(!had)return;if(!playing)location.reload();else toast('✨ Yeni sürüm hazır, oyunu kapatıp açınca gelir.',3500)})}

/* ================= BAŞLAT ================= */
const TEST=/test/.test(location.search);let mapT=0;
function tick(dt){T0+=0;now+=dt;if(playing)update(dt);sync(dt);if(playing&&(mapT+=dt)>.12){mapT=0;drawMap()}}
let last=0;function frame(ms){const dt=Math.min(.05,(ms-last)/1000||0);const real=(ms-last)/1000;last=ms;tick(dt);G3.renderer.render(G3.scene,G3.camera);autoQ(real);requestAnimationFrame(frame)}
(async()=>{try{G3.init(cv);await G3.load(p=>{$('bar').style.width=(p*100|0)+'%'});player='kucuk';save=Object.assign(fresh(),{tro:[],level:'balon',st:9,d:{pop:[]}});G3.setSky('day');S3.sky='day';buildWorld();buildStations();buildScene();setQ(Q.set?Q.set-1:(matchMedia('(pointer:coarse)').matches?1:2));
 now=.1;$('load').remove();home();if(TEST){window.T={tick,G3,S3,hero,car,horse,pet,CMD,COL,ALL,PH,CLOTHES,BEASTS,AREAS,word,target,blocked,RAD,get save(){return save},get busy(){return busy},get action(){return actionLabel},get balloons(){return balloons},get letters(){return letters},set yaw(v){camYaw=v},set joy(v){joy=v},initLevel,start,render(){G3.renderer.render(G3.scene,G3.camera)}}}else requestAnimationFrame(frame)}
 catch(e){console.error(e);$('load').innerHTML='<p style="padding:24px">Oyun açılamadı. Tarayıcıyı güncelleyip internet bağlantısını kontrol edin.<br><small>'+String(e&&e.message||e).slice(0,120)+'</small></p>'}})();
