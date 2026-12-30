
{
// Shared game kit: menu, levels, pause, sound, saving, the family goal and the "what this teaches" sheet.
const $=i=>document.getElementById(i),T=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

function makeKit(G){
  // G: {key,name,levels:[3 strings],learn:html,sub(save),tally(save),begin(li),pause(),resume(),stop(),onMenu()}
  const K={mode:'menu',li:0};
  let save={best:[0,0,0],prog:0,sound:true};
  try{Object.assign(save,JSON.parse(localStorage.getItem(G.key)||'{}'))}catch(e){}
  K.save=save;
  K.store=()=>{try{localStorage.setItem(G.key,JSON.stringify(save))}catch(e){}};
  document.title=G.name;$('gname').textContent=G.name;
  G.levels.forEach((t,i)=>$('l'+i).querySelector('span').textContent=t);
  $('lbody').innerHTML=G.learn;

  /* sound */
  let ac=null,mg=null;
  K.wake=()=>{try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination)}mg.gain.value=save.sound?1:0;ac.resume().catch(()=>{})}catch(e){}};
  K.note=(n,at,d,vol,type='triangle')=>{if(!ac)return;const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=523.25*2**(n/12);a.gain.setValueAtTime(vol,at);a.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(a);a.connect(mg);o.start(at);o.stop(at+d)};
  K.fx=(ns,type='triangle',v=.13,gap=.07)=>{if(ac)ns.forEach((n,i)=>K.note(n,ac.currentTime+i*gap,.22,v,type))};
  K.good=()=>K.fx([7,12]);K.great=()=>K.fx([7,12,16,19]);K.bad=()=>K.fx([-5,-9],'sawtooth',.06);K.cheer=()=>K.fx([0,4,7,12,16],'triangle',.12,.09);
  K.now=()=>ac?ac.currentTime:0;
  const sndUI=()=>{$('wave').style.display=save.sound?'':'none';$('snd').setAttribute('aria-pressed',save.sound);$('snd').setAttribute('aria-label',save.sound?'Sound on':'Sound off')};
  $('snd').onclick=()=>{save.sound=!save.sound;K.store();K.wake();sndUI()};sndUI();

  /* screens */
  K.show=m=>{K.mode=m;$('menu').hidden=m!=='menu';$('title').hidden=m!=='menu';$('hud').hidden=m!=='play'&&m!=='rest';$('over').hidden=m!=='over';$('rest').hidden=m!=='rest';$('snd').style.display=m==='play'||m==='rest'?'none':'grid';
    if(m==='menu'){$('sub').textContent=G.sub(save);$('tally').textContent=G.tally(save);[0,1,2].forEach(i=>$('l'+i).querySelector('i').textContent=save.best[i]?'Best '+save.best[i]:'');G.onMenu&&G.onMenu()}
    document.body.dataset.mode=m};
  const heart='<path d="M12 21C-3 11 4 1 12 7c8-6 15 4 0 14z"/>';
  K.hud=(score,frac,lives,max)=>{$('score').textContent=score;$('bar').firstElementChild.style.transform=`scaleX(${clamp(frac,0,1)})`;$('bar').style.visibility=frac==null?'hidden':'visible';
    $('lives').innerHTML=Array.from({length:max||0},(_,i)=>`<svg viewBox="0 0 24 24" class="${i<lives?'':'x'}">${heart}</svg>`).join('')};
  let tt=0;K.toast=(s,ms=1100)=>{const e=$('toast');e.textContent=s;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),ms)};
  // End of a round: adds to the family goal and records the best score.
  K.end=({score,added=0,title,lines=''})=>{
    if(K.mode!=='play'&&K.mode!=='rest')return;
    const rec=score>save.best[K.li];if(rec)save.best[K.li]=score;save.prog+=added;K.store();
    $('msg').textContent=rec&&score>0?'New best score!':title;$('pts').textContent=score;
    $('det').textContent=lines+(rec?'':` Best is ${save.best[K.li]}.`);K.cheer();K.show('over')};
  K.begin=i=>{K.li=i;K.wake();$('toast').classList.remove('on');K.show('play');G.begin(i)};
  [0,1,2].forEach(i=>$('l'+i).onclick=()=>K.begin(i));
  const pause=()=>{if(K.mode==='play'){K.show('rest');G.pause&&G.pause()}},go=()=>{K.wake();K.show('play');G.resume&&G.resume()};
  $('pause').onclick=pause;$('resume').onclick=go;$('quit').onclick=()=>G.stop();
  $('again').onclick=()=>K.begin(K.li);$('pass').onclick=()=>{K.wake();K.show('menu')};
  const learnOpen=()=>{$('learn').hidden=false;$('lclose').focus()},learnClose=()=>{$('learn').hidden=true;$('learnbtn').focus()};
  $('learnbtn').onclick=learnOpen;$('lclose').onclick=learnClose;$('learn').onclick=e=>{if(e.target.id==='learn')learnClose()};
  addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('learn').hidden)learnClose();else if(K.mode==='play')pause();else if(K.mode==='rest')go()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  K.boot=fn=>{const start=d=>{if(d&&d.save){Object.assign(save,d.save)}sndUI();fn&&fn();K.show('menu')};
    window.claude?.hot?.snapshot?.(()=>({save}));
    window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{})};
  return K;
}

const cv=$('c'),g=cv.getContext('2d'),GOAL=500;
const UP=[[100,'roof flags'],[250,'festival lights'],[500,'gold stripe']];
const JB=[['3 jewels + 5 vows',8],['24 Tirthankaras − 20',4],['5 vows × 2',10],['8 puja items + 4',12],['14 dreams − 7',7],['4 gatis × 2',8],['6 dravyas + 3',9],['5 senses × 2',10],['3 jewels × 3',9]];
const JG=[['108 beads ÷ 12',9],['24 Tirthankaras × 3',72],['12 vows × 4',48],['72 years ÷ 8',9],['16 dreams × 3',48],['108 − 24',84],['8 karmas × 7',56],['14 dreams × 4',56],['6 dravyas × 9',54],['24 × 5 vows',120]];
const LV=[{time:45,v:[150,185],lives:0},{time:60,v:[150,230],lives:3},{time:75,v:[190,320],lives:3}];
let W=400,H=800,k=1,S=null,now=0,last=0,off=0,bits=[],pops=[],lane=1,lx=1,shake=0;
function size(){const d=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*d;cv.height=innerHeight*d;k=innerHeight/800;W=innerWidth/k;g.setTransform(k*d,0,0,k*d,0,0)}
const road=()=>{const w=Math.min(W-40,420);return{l:(W-w)/2,w,lw:w/3}};
const laneX=i=>{const r=road();return r.l+r.lw*(i+.5)};
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=1;speechSynthesis.speak(u)}catch(e){}}

/* ---------- questions ---------- */
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function makeQ(li,n){let text,ans,dots=0,sayit;
  if(li===0){ans=ri(1,n<4?3:5);dots=ans;text='How many pilgrims?';sayit='How many pilgrims are waiting?'}
  else if(Math.random()<.4){const f=pick(li===1?JB:JG);text=f[0];ans=f[1];sayit=text.replace('×','times').replace('÷','divided by').replace('−','take away')}
  else if(li===1){if(Math.random()<.5){const a=ri(1,10),b=ri(1,10);ans=a+b;text=`${a} + ${b}`}else{const a=pick([2,3,4,5,10]),b=ri(1,10);ans=a*b;text=`${a} × ${b}`}sayit=text.replace('×','times')}
  else{const r=Math.random();if(r<.55){const a=ri(2,12),b=ri(2,12);ans=a*b;text=`${a} × ${b}`}else if(r<.8){const b=ri(2,12),a=ri(2,12);ans=a;text=`${a*b} ÷ ${b}`}else{const a=ri(12,49),b=ri(12,49);ans=a+b;text=`${a} + ${b}`}sayit=text.replace('×','times').replace('÷','divided by')}
  const wrong=new Set();const tries=li===0?[ans-1,ans+1,ans+2,ans-2]:[ans+1,ans-1,ans+2,ans-2,ans+10,ans-10,ans+ri(3,9)];
  for(const w of shuffle(tries))if(w>0&&w!==ans&&wrong.size<2)wrong.add(w);while(wrong.size<2)wrong.add(ans+wrong.size+3);
  const opts=shuffle([ans,...wrong]);return{text,ans,opts,dots,sayit}}

/* ---------- drawing ---------- */
function palm(x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle='#7a5232';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(6,-40,0,-80);g.stroke();
  g.fillStyle='#2f9a48';for(let i=0;i<6;i++){const a=-Math.PI+i*Math.PI/5;g.beginPath();g.moveTo(0,-80);g.quadraticCurveTo(Math.cos(a)*30,-80+Math.sin(a)*30-14,Math.cos(a)*48,-74+Math.sin(a)*24);g.quadraticCurveTo(Math.cos(a)*24,-76+Math.sin(a)*12,0,-80);g.fill()}g.restore()}
function hut(x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#c98a4a';g.fillRect(-26,-30,52,30);g.fillStyle='#8a5a2a';g.beginPath();g.moveTo(-36,-28);g.lineTo(0,-58);g.lineTo(36,-28);g.fill();g.fillStyle='#ffe08a';g.fillRect(-10,-22,20,14);g.restore()}
function world(){
  g.fillStyle='#7fd3ff';g.fillRect(0,0,W,H);const r=road();
  g.fillStyle='#8fd16a';g.fillRect(0,0,r.l,H);g.fillRect(r.l+r.w,0,W-r.l-r.w,H);
  g.strokeStyle='#6fbf55';g.lineWidth=2;for(let y=(off*.9)%24-24;y<H;y+=24){g.beginPath();g.moveTo(0,y);g.lineTo(r.l-8,y);g.moveTo(r.l+r.w+8,y);g.lineTo(W,y);g.stroke()}
  g.fillStyle='#5f6b78';g.fillRect(r.l,0,r.w,H);g.fillStyle='#e8e2d0';g.fillRect(r.l-6,0,6,H);g.fillRect(r.l+r.w,0,6,H);
  g.fillStyle='#fff6e0';for(let i=1;i<3;i++)for(let y=(off%60)-60;y<H;y+=60)g.fillRect(r.l+r.lw*i-3,y,6,32);
  const side=(x,phase)=>{for(let y=((off+phase)%220)-220;y<H+100;y+=220){palm(x,y,.9);hut(x+(x<W/2?-4:4),y+110,.9)}};
  if(r.l>30)side(r.l/2,0);if(W-r.l-r.w>30)side(r.l+r.w+(W-r.l-r.w)/2,110);
}
function person(x,y,s,c,skin){g.fillStyle=c;g.beginPath();g.ellipse(x,y+14*s,11*s,13*s,0,0,T);g.fill();g.fillStyle=skin;g.beginPath();g.arc(x,y-4*s,9*s,0,T);g.fill();g.fillStyle='#2a1a12';g.beginPath();g.arc(x,y-8*s,9*s,Math.PI,0);g.fill()}
const PC=['#e0453a','#2a8fd0','#ffd23f','#3fae6a','#b36ad0'],SK=['#c68a5a','#a8693e','#d9a273','#8d5530'];
function jeep(x,y,t){const p=K.save.prog+(S?S.riders:0),bob=calm?0:Math.sin(t*12)*1.5;g.save();g.translate(x+(shake>0?Math.sin(t*60)*6:0),y+bob);
  g.fillStyle='#0003';g.beginPath();g.ellipse(0,64,64,10,0,0,T);g.fill();
  g.fillStyle='#1d1a14';g.fillRect(-58,38,18,26);g.fillRect(40,38,18,26);
  g.fillStyle='#d8dde4';rr(-56,-60,112,110,12);g.fill();
  g.fillStyle='#e0453a';g.fillRect(-56,2,112,10);g.fillStyle='#ffd23f';g.fillRect(-56,12,112,6);g.fillStyle='#2a8fd0';g.fillRect(-56,18,112,5);
  if(p>=500){g.fillStyle='#e8b83a';g.fillRect(-56,24,112,6)}
  g.fillStyle='#3a3f48';rr(-30,-42,60,62,6);g.fill();
  const n=Math.min(6,S?S.riders:3);for(let i=0;i<n;i++)person(-16+(i%3)*16,-26+Math.floor(i/3)*20,.7,PC[i%5],SK[i%4]);
  g.fillStyle='#c0392b';g.fillRect(-52,-10,12,16);g.fillRect(40,-10,12,16);g.fillStyle='#ffb347';g.fillRect(-52,-10,12,6);g.fillRect(40,-10,12,6);
  g.fillStyle='#b8bec8';g.fillRect(-60,40,120,8);g.fillStyle='#8a8f98';g.fillRect(-20,48,40,6);
  g.fillStyle='#fff6e0';rr(-40,-78,80,18,6);g.fill();g.fillStyle='#c0392b';g.font='800 13px Nunito,sans-serif';g.textAlign='center';g.fillText('YATRA',0,-65);
  g.fillStyle='#6a6f78';g.fillRect(-50,-84,100,6);
  if(p>=100)for(let i=0;i<5;i++){g.fillStyle=PC[i];g.beginPath();g.moveTo(-44+i*22,-84);g.lineTo(-44+i*22,-104);g.lineTo(-30+i*22,-98);g.lineTo(-44+i*22,-92);g.fill()}
  if(p>=250)for(let i=0;i<9;i++){g.fillStyle=PC[(i+Math.floor(t*4))%5];g.beginPath();g.arc(-48+i*12,-60,3.5,0,T);g.fill()}
  g.restore()}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function gate(o){const r=road();for(let i=0;i<3;i++){const x=laneX(i),w=r.lw-14,v=o.q.opts[i],res=o.hit!=null?(v===o.q.ans?'ok':i===o.hit?'no':''):'';
  g.fillStyle='#7a5232';g.fillRect(x-w/2+6,o.y,5,40);g.fillRect(x+w/2-11,o.y,5,40);
  g.fillStyle=res==='ok'?'#7be07b':res==='no'?'#ff8a7a':'#fff6e0';rr(x-w/2,o.y-46,w,52,12);g.fill();g.strokeStyle='#1d1a14';g.lineWidth=3;g.stroke();
  g.fillStyle='#1d1a14';g.textAlign='center';g.font=`800 ${Math.min(40,w*.4)}px Fraunces,Nunito,sans-serif`;g.fillText(v,x,o.y-6)}}
function banner(){if(!S||!S.q)return;const q=S.q,w=Math.min(W-24,420),x=(W-w)/2,y=74,h=q.dots?96:76;
  g.fillStyle='#fff6e0';rr(x,y,w,h,18);g.fill();g.strokeStyle='#c0392b';g.lineWidth=4;g.stroke();g.fillStyle='#1d1a14';g.textAlign='center';
  if(q.dots){g.font='800 18px Nunito,sans-serif';g.fillText(q.text,W/2,y+24);for(let i=0;i<q.dots;i++)person(W/2+(i-(q.dots-1)/2)*34,y+56,1,PC[i%5],SK[i%4])}
  else{g.font=(q.text.length>9?Math.min(34,Math.floor(w/(q.text.length+3)*1.9)):48)+'px Fraunces,Nunito,sans-serif';g.fillText(q.text+' = ?',W/2,y+52)}}

/* ---------- game ---------- */
const G={key:'yatra-bus-1',name:'Yatra bus maths',
  levels:['Count the pilgrims waiting','Adding and easy times tables','Tables to 12 and dividing'],
  sub:s=>s.prog>=GOAL?'Your yatra bus is the finest on the road':'Steer through the right answer to pick up pilgrims',
  tally:s=>{const n=UP.find(u=>s.prog<u[0]);return n?(s.prog?`${s.prog} pilgrims so far. ${n[0]-s.prog} more for ${n[1]}.`:'Who’s driving first?'):`${s.prog} pilgrims picked up by your family`},
  learn:`<p>A <b>yatra</b> is a pilgrimage. Jain families travel together to holy places like Palitana, Shikharji and Shravanabelagola.</p>
<ul><li><b>Little one</b> counts the people waiting and finds that number. Tap the lane you want to drive in.</li>
<li><b>Big kid</b> practises adding to 20 and the 2, 3, 4, 5 and 10 times tables.</li>
<li><b>Grown-up</b> races through times tables to 12, dividing, and adding two-digit numbers in your head.</li></ul>
<p>Some sums use Jain numbers: 3 jewels (right faith, knowledge and conduct), 5 vows, 4 gatis (kinds of birth), 6 dravyas (substances), 8 kinds of karma, 12 vows of lay Jains, 14 or 16 dreams of Queen Trishala, 24 Tirthankaras, 72 years of Mahavira’s life and 108 mala beads.</p><p>Tip: dividing is a times table backwards. If 7 × 8 = 56, then 56 ÷ 8 = 7.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish()};
const K=makeKit(G);
function begin(i){S={li:i,t:0,score:0,riders:0,right:0,lives:LV[i].lives,streak:0,q:null,gate:null,n:0,wait:.6};lane=lx=1;bits=[];pops=[];hud()}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.t/L.time,S.lives,L.lives)}
function burst(x,y,n,cs){for(let i=0;i<(calm?4:n);i++)bits.push({x,y,vx:rnd(-180,180),vy:rnd(-320,-80),a:rnd(.5,1),c:cs[i%cs.length],r:rnd(3,7)})}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const before=K.save.prog,got=UP.filter(u=>before<u[0]&&before+s.riders>=u[0]).map(u=>u[1]);
  K.end({score:s.score,added:s.riders,title:s.li===0?'What a great driver!':s.lives<=0?'Time for a rest stop':'We reached the temple!',lines:`${s.right} right ${s.right===1?'answer':'answers'}, ${s.riders} ${s.riders===1?'pilgrim':'pilgrims'}.`+(got.length?` Your yatra bus got ${got.join(' and ')}!`:'')})}
function step(d){const L=LV[S.li];S.t+=d;const p=clamp(S.t/L.time,0,1),v=L.v[0]+(L.v[1]-L.v[0])*p;off+=v*d;
  lx+=(lane-lx)*Math.min(1,d*12);
  if(!S.gate){S.wait-=d;if(S.wait<=0&&S.t<L.time-1.5){S.n++;S.q=makeQ(S.li,S.n);S.gate={y:-60,q:S.q,hit:null};if(S.li===0)say(S.q.sayit)}}
  else{const o=S.gate;o.y+=v*d;const jy=660;
    if(o.hit==null&&o.y>=jy-60){o.hit=lane;const ok=o.q.opts[lane]===o.q.ans;
      if(ok){S.streak++;S.right++;const got=S.li===0?o.q.ans:1+Math.floor(Math.random()*3);S.riders+=got;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/5)):1,pts=S.li===0?1:10*m;S.score+=pts;K.great();burst(laneX(lane),jy-70,14,PC);
        pops.push({x:laneX(lane),y:jy-120,s:S.li===0?String(o.q.ans):`+${pts}`,a:.9,z:40});if(S.li===0)say(String(o.q.ans)+'!');if(m>1&&S.streak%5===0)pops.push({x:W/2,y:300,s:`${m}× points!`,a:1.3,z:40})}
      else{S.streak=0;shake=.4;K.bad();if(navigator.vibrate)try{navigator.vibrate(100)}catch(e){}
        if(S.li){S.lives--;pops.push({x:W/2,y:300,s:`${o.q.text} = ${o.q.ans}`,a:1.8,z:40})}else{pops.push({x:W/2,y:300,s:`It was ${o.q.ans}`,a:1.6,z:36});say(`It was ${o.q.ans}. Let's count again!`)}}
      hud();if(S.lives<=0&&S.li){return finish()}}
    if(o.y>H+40){S.gate=null;S.q=null;S.wait=S.li===0?.8:.35}}
  if(S.t>=L.time&&!S.gate)finish();else hud()}
function frame(ts){const d=Math.min(.04,(ts-last)/1000||0);last=ts;if(K.mode!=='rest')now+=d;
  if(S&&K.mode==='play')step(d);else if(K.mode==='menu'||K.mode==='over')off+=60*d;
  if(K.mode!=='rest'){shake-=d;for(const b of bits){b.x+=b.vx*d;b.y+=b.vy*d;b.vy+=650*d;b.a-=d}bits=bits.filter(b=>b.a>0);for(const q of pops){q.a-=d;q.y-=26*d}pops=pops.filter(q=>q.a>0)}
  world();
  if(S&&(K.mode==='play'||K.mode==='rest')){if(S.gate)gate(S.gate);jeep(laneX(0)+(laneX(1)-laneX(0))*lx,660,now);banner()}
  else{const top=$('menu').hidden?$('over').getBoundingClientRect().top/k:$('menu').getBoundingClientRect().top/k;jeep(W/2,Math.min(660,(top||700)-80),now)}
  for(const b of bits){g.globalAlpha=Math.min(1,b.a*2);g.fillStyle=b.c;g.fillRect(b.x-b.r/2,b.y-b.r/2,b.r,b.r*1.3)}g.globalAlpha=1;
  g.textAlign='center';g.lineJoin='round';for(const q of pops){g.globalAlpha=Math.min(1,q.a*3);g.font=`800 ${q.z}px Fraunces,Nunito,sans-serif`;g.lineWidth=8;g.strokeStyle='#1d1a14';const tw=q.s.length*q.z*.26,x=clamp(q.x,tw,W-tw);g.strokeText(q.s,x,q.y);g.fillStyle='#ffd23f';g.fillText(q.s,x,q.y)}g.globalAlpha=1;
  requestAnimationFrame(frame)}
cv.addEventListener('pointerdown',e=>{if(!S||K.mode!=='play')return;const r=road(),x=e.clientX/k;lane=clamp(Math.floor((x-r.l)/r.lw),0,2);K.fx([lane*4],'sine',.05)});
addEventListener('keydown',e=>{if(!S||K.mode!=='play')return;if(e.key==='ArrowLeft'||e.key==='a')lane=Math.max(0,lane-1);if(e.key==='ArrowRight'||e.key==='d')lane=Math.min(2,lane+1);if(/^[123]$/.test(e.key))lane=+e.key-1});
addEventListener('resize',size);
K.boot(()=>{size();requestAnimationFrame(frame)});
}
