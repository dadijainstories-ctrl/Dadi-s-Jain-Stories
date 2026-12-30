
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

const GOAL=100;
const TD=[['Which one flies up to space?','🚀','the rocket',['🚲','🚜']],['Who travels to space?','🧑‍🚀','the astronaut',['🧑‍🍳','🧑‍🌾']],['Count down: 3, 2, 1… which number comes next?','0','zero, blast off',['4','7']],
 ['Which one goes round the Earth and helps phones and maps work?','🛰️','the satellite',['🎈','🪁']],['Count down: 5, 4, 3… which number comes next?','2','two',['6','9']],['Where do rockets fly to?','✨','space, with the stars',['🏊','🏖️']]];
const BK=[['🚀','How does a rocket push itself up into the sky?','It pushes hot gas down hard, so it shoots up',['It flaps wings','Big balloons pull it up','It jumps off a trampoline']],
 ['🧑‍🚀','Why do astronauts float inside the space station?','They and the station are falling around the Earth together',['There is no Earth up there','Their suits are full of helium','They hold on to invisible strings']],
 ['🪐','What is a satellite?','Something that goes round and round a planet',['A kind of rocket fuel','A star that has gone out','A space sandwich']],
 ['🌕','What is the Earth’s natural satellite?','The Moon',['The Sun','Mars','A comet']],
 ['👨‍🚀','Who was the first person to walk on the Moon, in 1969?','Neil Armstrong',['Yuri Gagarin','Isaac Newton','Albert Einstein']],
 ['🌍','Who was the first person to travel into space, in 1961?','Yuri Gagarin',['Neil Armstrong','Galileo','Kalpana Chawla']],
 ['🥽','Why do astronauts need spacesuits outside the station?','There is no air to breathe, and it is very hot or very cold',['To look smart in photos','To swim faster','To keep the rocket clean']],
 ['🛰️','About how long does the International Space Station take to go once around the Earth?','About an hour and a half',['About a day','About a week','About a year']]];
const GR=[['🌖','In 2023, India’s Chandrayaan-3 became the first mission to land near which part of the Moon?','The south pole',['The north pole','The far side’s centre','The Sea of Tranquillity']],
 ['🔴','India’s Mangalyaan reached the orbit of which planet on its very first try, in 2014?','Mars',['Venus','Jupiter','Mercury']],
 ['🇮🇳','Who became the first Indian in space, in 1984?','Rakesh Sharma',['Kalpana Chawla','Vikram Sarabhai','A. P. J. Abdul Kalam']],
 ['👩‍🚀','Kalpana Chawla is remembered as the first woman of Indian origin to do what?','Go into space',['Climb Mount Everest','Swim the English Channel','Fly round the world alone']],
 ['🏢','What is the name of India’s space agency?','ISRO',['NASA','PhilSA','ESA']],
 ['🇵🇭','What was the name of the first microsatellite made by the Philippines, launched in 2016?','Diwata-1',['Sputnik','Chandrayaan','Hubble']],
 ['⚡','About how fast must a rocket go to escape Earth’s pull completely?','About 11 km every second',['About 11 km every hour','About 1 km every minute','About 100 m every second']],
 ['🛰️','In 2025, Shubhanshu Shukla became the first Indian to visit which place?','The International Space Station',['The Moon','Mars','The Sun']],
 ['☀️','In Jain cosmology, how many suns and moons light the continent of Jambudvipa?','Two suns and two moons',['One sun and one moon','Seven suns and no moon','Twelve suns and twelve moons']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'rocket-launch-1',name:'Rocket launch',
  levels:['Countdown and rockets','How space travel works','Space missions and Jain cosmology'],
  sub:s=>s.prog>=GOAL?'Your family’s rocket has reached the Moon':'Every right answer lifts the family rocket a little higher',
  tally:s=>s.prog>=GOAL?`Your family flew ${s.prog} space kilometres`:s.prog?`${s.prog} of ${GOAL} steps to the Moon`:'Who’ll start the countdown?',
  learn:`<ul><li><b>Little one</b> counts down to blast off and finds the rocket, the astronaut and the satellite.</li><li><b>Big kid</b> learns how rockets fly, why astronauts float, what a satellite is, and who went to space and the Moon first.</li>
<li><b>Grown-up</b> learns about Chandrayaan-3, Mangalyaan, Rakesh Sharma, Kalpana Chawla, Shubhanshu Shukla and the Philippine Space Agency, and how Jain cosmology pictures the sky.</li></ul>
<p>India’s space agency, ISRO, landed Chandrayaan-3 near the Moon’s south pole in 2023, and reached Mars with Mangalyaan on its first try. The Philippines launched its first microsatellite, Diwata-1, in 2016.</p>
<p>On a clear night, look for the International Space Station. It looks like a bright, steady star moving quickly across the sky.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),y=170-n/GOAL*130;let h='<svg viewBox="0 0 300 200">';for(let i=0;i<30;i++)h+=`<circle cx="${(i*67)%300}" cy="${(i*41)%200}" r="1.3" fill="#fff" opacity=".6"/>`;
  h+=`<text x="240" y="45" font-size="34" text-anchor="middle">🌕</text><rect x="0" y="185" width="300" height="15" fill="#3a2a6b"/><text x="120" y="${y}" font-size="40" text-anchor="middle">🚀</text></svg>`;$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').className='';$('big').textContent='';let o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(S.li===1?BK:GR,f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0){say(`Yes! ${q.f[2]}!`);$('big').textContent='🚀';void $('big').offsetWidth;$('big').classList.add('up')}else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Blast off!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} right ${s.right===1?'answer':'answers'} on the way to the Moon.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
