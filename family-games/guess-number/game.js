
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
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const JN=[[1,'Rishabhdev was the 1st Tirthankara.'],[2,'Jain dharma has 2 paths: one for monks and nuns, one for householders.'],[3,'The 3 jewels are right faith, right knowledge and right conduct.'],[4,'The samavasarana has 4 gates, one on each side.'],[5,'Jains take 5 great vows, starting with ahimsa.'],[6,'Jains describe 6 substances, the dravyas, that make up the universe.'],[8,'Jains describe 8 kinds of karma.'],[9,'The Navkar Mantra has 9 lines.'],[10,'The 10 virtues, like forgiveness and humility, are honoured at Das Lakshana.'],[11,'Mahavira had 11 chief disciples, the ganadharas.'],[12,'A Jain householder can take 12 vows.'],[14,'Jains describe 14 stages on the path to liberation, the gunasthanas.'],[16,'Shantinath was the 16th Tirthankara.'],[18,'Jains list 18 kinds of wrong action to avoid.'],[22,'Monks learn to bear 22 kinds of hardship calmly.'],[23,'Parshvanath was the 23rd Tirthankara.'],[24,'There are 24 Tirthankaras in our time cycle.'],[30,'Mahavira left home to become a monk at 30.'],[42,'Mahavira reached kevala jnana, perfect knowledge, at about 42.'],[63,'Jain stories tell of 63 great figures, the shalaka purushas.'],[68,'The Navkar Mantra has 68 letters.'],[72,'Mahavira lived to the age of 72.'],[84,'Jains speak of 84 lakh kinds of birth.'],[99,'In the Navvanu yatra, pilgrims climb Shatrunjaya hill 99 times.']];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'guess-number-1',name:'Guess the Jain number',
  levels:['Find the Diwali laddoo','Higher or lower: Jain numbers','Crack the temple library code'],
  sub:s=>s.prog>=GOAL?'Your family has cracked every secret':'Every secret you find opens one more window in the family puzzle house',
  tally:s=>s.prog>=GOAL?`Your family found ${s.prog} secrets`:s.prog?`${s.prog} of ${GOAL} secrets found`:'Who’ll find the first secret?',
  learn:`<ul><li><b>Little one</b> finds the Diwali laddoo hidden under one of five numbered pots. “Higher” and “lower” clues teach which numbers come before and after.</li>
<li><b>Big kid</b> guesses a secret Jain number from 1 to 100 in seven tries, like 3 jewels, 24 Tirthankaras or 99 climbs of Shatrunjaya, and learns what it stands for. The smart way is to guess the middle each time.</li>
<li><b>Grown-up</b> cracks a 3-digit code to open the temple library. 🎯 means a right digit in the right place, and 🔄 means a right digit in the wrong place.</li></ul>
<p>Jainism is full of meaningful numbers: the Navkar Mantra has 9 lines and 68 letters, Mahavira had 11 chief disciples, and a householder can take 12 vows. Halving the range is how computers search huge lists fast, and 7 halvings are always enough for 100 numbers.</p>
<p>Play it out loud too: one person thinks of a Jain number and the others ask “higher or lower?”</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><path d="M70 90 L150 30 L230 90Z" fill="#16a085"/><rect x="80" y="90" width="140" height="95" fill="#fff" stroke="#0f7a65" stroke-width="4"/>';
  for(let i=0;i<6;i++){const x=95+(i%3)*42,y=102+Math.floor(i/3)*40;h+=`<rect x="${x}" y="${y}" width="28" height="28" rx="4" fill="${i<k?'#ffd54f':'#d4efe7'}" stroke="#0f7a65" stroke-width="2"/>`}
  h+=`<text x="150" y="72" font-size="26" text-anchor="middle" fill="#fff" font-family="Lilita One,sans-serif">?</text>`;$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:180,lives:3,max:7},{time:300,lives:3,max:10}];
function show(id,on){$(id).hidden=!on}
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};
  show('cups',i===0);show('bar',i===1);show('log',i>0);show('entry',i>0);show('pad',i>0);if(i>0)buildPad();round();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function buildPad(){const keys=['1','2','3','4','5','6','7','8','9','0','⌫','Guess'];$('pad').innerHTML=keys.map(k=>`<button data-k="${k}" class="${k==='Guess'?'go':''}">${k}</button>`).join('');
  $('pad').querySelectorAll('button').forEach(b=>b.onclick=()=>key(b.dataset.k))}
function key(k){if(!S||S.lock||K.mode!=='play'||S.li===0)return;const L=S.li===1?3:3;
  if(k==='⌫')S.entry=S.entry.slice(0,-1);else if(k==='Guess')return guess();else if(S.entry.length<L){if(S.li===2&&(k==='0'||S.entry.includes(k))){K.toast('Use digits 1 to 9, all different',1200);return}S.entry+=k}
  K.note(2,0,.06,.05);$('entry').textContent=S.entry||' '}
function round(){S.n++;S.lock=0;S.tries=0;S.entry='';$('hint').textContent='';$('log').innerHTML='';
  if(S.li===0){S.fact='';S.secret=ri(1,5);S.lo=1;S.hi=5;$('cups').innerHTML=[1,2,3,4,5].map(n=>`<button class="cup" data-n="${n}"><b>🏺</b>${n}</button>`).join('');
    $('cups').querySelectorAll('.cup').forEach(b=>b.onclick=()=>cup(+b.dataset.n));$('ask').textContent='Dadi hid the Diwali laddoo under one pot. Which one?';say('Dadi hid the Diwali laddoo under one of the pots. Which number?');return}
  $('entry').textContent=' ';
  if(S.li===1){const j=pick(JN);S.secret=j[0];S.fact=j[1];S.lo=1;S.hi=100;$('ask').textContent=`I’m thinking of a Jain number from 1 to 100. You have ${LV[1].max} guesses.`;bar()}
  else{S.fact='';const d=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,3);S.secret=d.join('');$('ask').textContent=`Crack the code to open the temple library. All digits are different, from 1 to 9. You have ${LV[2].max} guesses.`}}
function bar(){const i=$('bar').querySelector('i');i.style.left=(S.lo-1)+'%';i.style.width=(S.hi-S.lo+1)+'%';$('hint').textContent=`It’s between ${S.lo} and ${S.hi}.`}
function cup(n){if(!S||S.lock||K.mode!=='play')return;const b=$('cups').querySelector(`[data-n="${n}"]`);if(b.classList.contains('dim'))return;
  if(n===S.secret){S.lock=1;b.querySelector('b').textContent='🟡';b.classList.add('win');S.right++;S.score++;K.great();say(`Yes! The laddoo was under cup ${n}!`);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else round()},1600);return}
  const up=S.secret>n;if(up)S.lo=Math.max(S.lo,n+1);else S.hi=Math.min(S.hi,n-1);
  $('cups').querySelectorAll('.cup').forEach(c=>{const m=+c.dataset.n;if(m<S.lo||m>S.hi)c.classList.add('dim')});
  $('hint').textContent=up?`Higher than ${n}! ⬆️`:`Lower than ${n}! ⬇️`;K.fx([0,-3],'sine',.07);say(up?`Not ${n}. Try a bigger number!`:`Not ${n}. Try a smaller number!`)}
function line(g,fb){const d=document.createElement('div');d.innerHTML=`<span>${esc(g)}</span><span>${esc(fb)}</span>`;$('log').prepend(d)}
function guess(){const e=S.entry;
  if(S.li===1){const n=+e;if(!e||n<1||n>100){K.toast('Type a number from 1 to 100',1200);return}S.tries++;S.entry='';$('entry').textContent=' ';
    if(n===S.secret)return win(`${n} is right!`);if(n<S.secret){S.lo=Math.max(S.lo,n+1);line(String(n),'Higher ⬆️')}else{S.hi=Math.min(S.hi,n-1);line(String(n),'Lower ⬇️')}bar();K.note(-2,0,.08,.06)}
  else{if(e.length!==3){K.toast('Type 3 different digits',1200);return}S.tries++;S.entry='';$('entry').textContent=' ';
    let bu=0,co=0;[...e].forEach((c,i)=>{if(S.secret[i]===c)bu++;else if(S.secret.includes(c))co++});
    if(bu===3)return win(`${e} is the code!`);line(e,bu||co?`${'🎯'.repeat(bu)}${'🔄'.repeat(co)}`:'none ✖️');$('hint').textContent='🎯 right place   🔄 wrong place';K.note(-2,0,.08,.06)}
  if(S.tries>=LV[S.li].max){S.lock=1;S.lives--;S.streak=0;K.bad();K.toast(`Out of guesses. It was ${S.secret}.${S.fact?' '+S.fact:''}`,S.fact?3600:2600);hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else round()},S.fact?3700:2700)}}
function win(msg){S.lock=1;S.right++;S.streak++;const left=LV[S.li].max-S.tries,m=Math.min(3,1+Math.floor(S.streak/3)),p=(20+left*10)*m;S.score+=p;K.great();
  K.toast(`${msg} ${S.tries} ${S.tries===1?'guess':'guesses'}. +${p}${S.fact?' '+S.fact:''}`,S.fact?3400:1800);hud();setTimeout(()=>{if(!S)return;round()},S.fact?3500:1900)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Laddoo finder!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'secret':'secrets'} found.`});art()}
addEventListener('keydown',e=>{if(!S||S.li===0)return;if(/^[0-9]$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('⌫');else if(e.key==='Enter')key('Guess')});
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
