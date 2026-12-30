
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

const GOAL=120;
const ARAS=['Very happy','Happy','Happy with some sorrow','Sorrow with some happiness','Unhappy','Very unhappy'];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const p2=n=>String(n).padStart(2,'0');
const fmt=(h,m)=>`${h}:${p2(m)}`;
function words(h,m){const nh=h%12+1;if(m===0)return`${h} o’clock`;if(m===30)return`half past ${h}`;if(m===15)return`quarter past ${h}`;if(m===45)return`quarter to ${nh}`;return m<30?`${m} past ${h}`:`${60-m} to ${nh}`}
function clock(h,m){const ha=((h%12)+m/60)*30,ma=m*6;let ticks='',nums='';
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180,r1=i%5?88:82;ticks+=`<line x1="${(Math.sin(a)*r1).toFixed(1)}" y1="${(-Math.cos(a)*r1).toFixed(1)}" x2="${(Math.sin(a)*92).toFixed(1)}" y2="${(-Math.cos(a)*92).toFixed(1)}" stroke="#2a1606" stroke-width="${i%5?1.5:3}"/>`}
  for(let i=1;i<=12;i++){const a=i*30*Math.PI/180;nums+=`<text class="cn" x="${(Math.sin(a)*68).toFixed(1)}" y="${(-Math.cos(a)*68+8).toFixed(1)}" text-anchor="middle">${i}</text>`}
  return `<svg viewBox="-110 -110 220 220" role="img" aria-label="A clock"><circle r="104" fill="#f2c14e"/><circle r="96" fill="#fffaf0"/>${ticks}${nums}
   <line x1="0" y1="0" x2="${(Math.sin(ha*Math.PI/180)*46).toFixed(1)}" y2="${(-Math.cos(ha*Math.PI/180)*46).toFixed(1)}" stroke="#c0392b" stroke-width="8" stroke-linecap="round"/>
   <line x1="0" y1="0" x2="${(Math.sin(ma*Math.PI/180)*74).toFixed(1)}" y2="${(-Math.cos(ma*Math.PI/180)*74).toFixed(1)}" stroke="#2a1606" stroke-width="5" stroke-linecap="round"/><circle r="7" fill="#2a1606"/></svg>`}

const G={key:'wheel-of-time-1',name:'Wheel of time',
  levels:['Read o’clock times','Half past, quarter to and more','Sunsets, meditation and minutes'],
  sub:s=>s.prog>=GOAL?'Your family turned the great wheel all the way round':'Every clock you read turns the great wheel',
  tally:s=>s.prog>=GOAL?`Your family read ${s.prog} clocks`:s.prog?`${s.prog} of ${GOAL} clocks read`:'Who’s reading the first clock?',
  learn:`<p>Jain teaching describes time as a great <b>wheel</b> that turns forever. Each turn has two halves. In the rising half, life slowly gets happier; in the falling half, it slowly gets harder. Each half has six spokes, called <b>aras</b>:</p>
<ol>${ARAS.map(a=>`<li>${a}</li>`).join('')}</ol>
<p>We live in the 5th ara of the falling half. Rishabhdev, the first Tirthankara, lived near the end of the 3rd ara, and Mahavir near the end of the 4th.</p>
<ul><li><b>Little one</b> reads o’clock times: the short red hand shows the hour.</li><li><b>Big kid</b> reads half past, quarter past, quarter to and five-minute times. The long hand moves 5 minutes for each number.</li><li><b>Grown-up</b> works out how much time is left, and when things end. A <b>samayik</b>, the Jain practice of quiet meditation, lasts 48 minutes. Many Jains also finish their last meal before sunset.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:wheel};
const K=makeKit(G);
function wheel(){const n=Math.min(K.save.prog,GOAL),turn=n/GOAL*360;let h=`<svg viewBox="-170 -170 340 340"><g transform="rotate(${turn.toFixed(1)})">`;
  h+=`<circle r="150" fill="none" stroke="#f2c14e" stroke-width="10"/><circle r="128" fill="#0b383e" stroke="#f2c14e" stroke-width="2"/>`;
  for(let i=0;i<12;i++){const a=i*30*Math.PI/180;h+=`<line x1="0" y1="0" x2="${(Math.sin(a)*128).toFixed(1)}" y2="${(-Math.cos(a)*128).toFixed(1)}" stroke="#f2c14e" stroke-width="4"/>`;
    const b=(i*30+15)*Math.PI/180;h+=`<circle cx="${(Math.sin(b)*104).toFixed(1)}" cy="${(-Math.cos(b)*104).toFixed(1)}" r="${i<6?14-i*1.6:4.4+(i-6)*1.6}" fill="${i<6?'#f2c14e':'#9fd8d0'}" opacity=".85"/>`}
  h+=`</g><circle r="30" fill="#f2c14e"/><circle r="18" fill="#0b383e"/><text class="wn" y="6" text-anchor="middle" fill="#f3fbf8">${n}</text><path d="M0-172l10 18h-20z" fill="#ff9a6e"/></svg>`;
  $('wheel').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:60,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function uniq(ans,gen){const s=new Set([ans]);let g=0;while(s.size<4&&g++<50)s.add(gen());return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;let q,ans,opts,cl,spoken;
  if(S.li===0){const h=ri(1,12);cl=[h,0];ans=`${h} o’clock`;opts=uniq(ans,()=>`${ri(1,12)} o’clock`);q='What time is it?';spoken='What time is it?'}
  else if(S.li===1){const h=ri(1,12),m=S.n<4?pick([0,30]):S.n<8?pick([0,15,30,45]):5*ri(0,11);cl=[h,m];ans=fmt(h,m);
    opts=uniq(ans,()=>{const r=Math.random();return r<.4?fmt(h,(m+pick([5,10,15,30]))%60):r<.7?fmt(h%12+1,m):fmt(ri(1,12),5*ri(0,11))});q='What time does the clock show?';S.w=words(h,m)}
  else{const r=Math.random();
    if(r<.4){const h=ri(5,7),m=5*ri(0,11);const sh=h,sm=m;const left=ri(2,9)*5,ah=sh,am=sm-left;let H=ah,M=am;if(M<0){M+=60;H-=1}cl=[H,M];
      ans=`${left} minutes`;opts=uniq(ans,()=>`${Math.max(5,left+pick([-10,-5,5,10,15]))} minutes`);q=`Sunset is at ${fmt(sh,sm)}. How long until sunset?`}
    else if(r<.75){const h=ri(6,10),m=5*ri(0,11);let H=h,M=m+48;if(M>=60){M-=60;H=H%12+1}cl=[h,m];ans=fmt(H,M);
      opts=uniq(ans,()=>{let x=m+pick([40,45,50,58,38]),y=h;if(x>=60){x-=60;y=y%12+1}return fmt(y,x)});q='A 48-minute samayik starts now. When does it end?'}
    else{const h=ri(1,11),m=5*ri(0,11),pm=Math.random()<.6;cl=[h,m];ans=`${p2(pm?h+12:h)}:${p2(m)}`;opts=uniq(ans,()=>{const r=Math.random();return r<.5?`${p2(pm?h:h+12)}:${p2(m)}`:`${p2(((pm?h+12:h)+pick([-1,1])+24)%24)}:${p2(m)}`});
      q=`It’s ${pm?'afternoon or evening':'morning'}. What is this time on a 24-hour clock?`}}
  S.ans=ans;$('ask').innerHTML=q;$('clock').innerHTML=clock(...cl);
  $('opts').innerHTML=opts.map((o,i)=>`<button class="ob" data-i="${i}">${o}</button>`).join('');S.opts=opts;
  $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i));if(S.li===0)say(spoken)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const ok=S.opts[i]===S.ans,bs=[...$('opts').children];bs.forEach((b,j)=>{if(S.opts[j]===S.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<4?5:0))*m;S.score+=p;K.great();
    if(S.li===0)say(S.ans.replace('’',''));else if(S.li===1)K.toast(S.w,1100);else K.toast(`+${p}`,800)}
  else{S.streak=0;K.bad();if(S.li){S.lives--;K.toast(`It was ${S.ans}`,1600)}else{say(`It’s ${S.ans.replace('’','')}. Look where the short hand points.`)}}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.lives<=0&&S.li)finish();else next()},ok?1100:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Tick tock, well done!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'clock':'clocks'} read right.`});wheel()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{wheel();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
