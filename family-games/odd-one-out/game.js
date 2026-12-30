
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
const TC={fruit:['🍌','🍇','🍓','🍊','🍉','🥭','🍍'],vehicles:['🚗','🚌','🚲','✈️','🚂','⛵','🚜','🚁'],signs:['🦁','🐂','🐘','🐎','🐒','🐍','🐢','🦌'],temple:['🔔','🚩','🛕','📿','🏺'],puja:['🌼','🍚','🪔','🍬','🪷'],sky:['☀️','⭐','☁️','🌈','⚡']};
const NAMES={fruit:'fruit',vehicles:'things that move people',signs:'animal signs of the Tirthankaras',temple:'things at the temple',puja:'puja offerings',sky:'things in the sky'};
const BW={colours:['red','blue','green','yellow','purple','orange'],instruments:['tabla','flute','sitar','drum','violin','harmonium'],shapes:['circle','square','triangle','hexagon','oval','rectangle'],months:['January','March','June','August','October','December'],
 'Jain festivals':['Paryushan','Diwali','Mahavir Jayanti','Akshaya Tritiya','Gyan Panchami','Kartik Purnima'],'great vows':['ahimsa','satya','asteya','brahmacharya','aparigraha'],'puja offerings':['water','sandalwood','flowers','incense','rice','sweets','fruit'],
 Tirthankaras:['Rishabhadeva','Neminath','Parshvanath','Mahavira','Shantinath','Mallinath']};
const GQ=[['Bharat',['Rishabhadeva','Ajitnath','Sambhavnath'],'Bharat was Rishabhdev’s son, an emperor; the others are the first three Tirthankaras.'],
 ['Honey',['Rice','Lentils','Wheat'],'Many Jains do not eat honey, because collecting it harms bees; the others are everyday Jain foods.'],
 ['Samayika',['Ahimsa','Satya','Asteya'],'Samayika is a practice of meditation; the others are vows.'],
 ['Ganges',['Shatrunjaya','Girnar','Parasnath'],'The Ganges is a river; the others are Jain pilgrimage hills.'],
['Shark',['Whale','Bat','Dolphin'],'The shark is a fish; the others are mammals.'],['Greenland',['Asia','Africa','Europe'],'Greenland is an island; the others are continents.'],['Pluto',['Mars','Venus','Saturn'],'Pluto is a dwarf planet; the others are planets.'],
 ['Gautam Swami',['Neminath','Shantinath','Parshvanath'],'Gautam Swami was Mahavira’s chief disciple; the others are Tirthankaras.'],['Wealth',['Right faith','Right knowledge','Right conduct'],'The other three are the three jewels of Jainism.'],
 ['Penguin',['Eagle','Sparrow','Parrot'],'The penguin cannot fly; the others can.'],['Potato',['Tomato','Okra','Cucumber'],'The potato grows under the ground, so many Jains avoid it; the others grow above it.'],['Spider',['Ant','Bee','Beetle'],'The spider has 8 legs; the others are insects with 6.'],
 ['Sydney',['Manila','New Delhi','Tokyo'],'Sydney is not a capital city; the others are capitals.'],['Glass',['Iron','Steel','Nickel'],'Glass is not magnetic; the others are.']];
function isPrime(n){if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'odd-one-out-1',name:'Jain odd one out',
  levels:['Which doesn’t belong?','Odd word or number','Think it through'],
  sub:s=>s.prog>=GOAL?'Your family sorted everything into its place':'Every right answer sorts one more box in the family store room',
  tally:s=>s.prog>=GOAL?`Your family sorted ${s.prog} boxes`:s.prog?`${s.prog} of ${GOAL} boxes sorted`:'Who’ll sort the first box?',
  learn:`<ul><li><b>Little one</b> spots the picture that doesn’t belong, like a car among the animal signs of the Tirthankaras, or a banana among the temple things.</li><li><b>Big kid</b> finds the odd word or number among Jain festivals, the great vows, puja offerings, Tirthankaras, colours and even numbers.</li>
<li><b>Grown-up</b> finds the odd one out among primes, square numbers and Jain ideas, like Bharat among the first Tirthankaras or samayika among the vows, and reads the reason.</li></ul>
<p>Sorting things into groups, and spotting what doesn’t fit, is how scientists classify living things and how good detectives think. Ask each other: why doesn’t it belong?</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*9);let h='<svg viewBox="0 0 300 200">';
  for(let i=0;i<9;i++){const x=60+(i%3)*70,y=30+Math.floor(i/3)*55;h+=`<rect x="${x}" y="${y}" width="56" height="44" rx="6" fill="${i<k?'#ff9f43':'#dbe8f5'}" stroke="${i<k?'#c86f1a':'#c6d6e8'}" stroke-width="3"/><line x1="${x}" y1="${y+14}" x2="${x+56}" y2="${y+14}" stroke="${i<k?'#c86f1a':'#c6d6e8'}" stroke-width="3"/>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};$('opts').innerHTML='';$('why').textContent='';next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('why').textContent='';let a,o,why='';
  if(S.li===0){const ks=Object.keys(TC),[c1,c2]=shuffle(ks);const three=shuffle(TC[c1]).slice(0,3);a=pick(TC[c2]);o=shuffle([...three,a]);S.q={ans:a,opts:o,why:`The others are all ${NAMES[c1]}.`};
    $('ask').innerHTML='Which one doesn’t belong?';say('Which one does not belong?');setOpts(o,'em');return}
  const r=Math.random();
  if(S.li===1){
    if(r<.65){const ks=Object.keys(BW),[c1,c2]=shuffle(ks);const three=shuffle(BW[c1]).slice(0,3);a=pick(BW[c2]);o=shuffle([...three,a]);why=`The others are all ${c1}.`}
    else{const ev=Math.random()<.5;const set=new Set();while(set.size<3){const v=ri(1,25)*2-(ev?0:1);set.add(v)}let odd;do odd=ri(2,50);while((odd%2===0)===ev);a=String(odd);o=shuffle([...[...set].map(String),a]);why=`The others are all ${ev?'even':'odd'} numbers.`}}
  else{
    if(r<.25){const pr=shuffle([3,5,7,11,13,17,19,23,29,31,37,41,43,47]).slice(0,3);let c;do c=ri(4,50);while(isPrime(c)||c%2===0&&Math.random()<.5);a=String(c);o=shuffle([...pr.map(String),a]);why=`The others are prime numbers; ${c} = ${(()=>{for(let i=2;i<c;i++)if(c%i===0)return i+' × '+c/i})()}.`}
    else if(r<.42){const sq=shuffle([4,9,16,25,36,49,64,81,100,121,144]).slice(0,3);let c;do c=ri(10,120);while(Number.isInteger(Math.sqrt(c)));a=String(c);o=shuffle([...sq.map(String),a]);why='The others are square numbers.'}
    else{const f=fresh(Math.random()<.6?GQ.filter(g=>/Jain|Tirthankara|jewels|vows|disciple/.test(g[2])):GQ,f=>f[0]);a=f[0];o=shuffle([f[0],...f[1]]);why=f[2]}}
  S.q={ans:a,opts:o,why};$('ask').innerHTML='Which is the odd one out?';setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('That one belongs with the others. Look again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});$('why').textContent=q.why;
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<7?5:0))*m;S.score+=p;K.great();if(S.li===0)say('Yes! '+q.why);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad()}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?2000:1700):3000)}
function finish(){if(!S)return;const s=S;S=null;$('why').textContent='';try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super sorter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'box':'boxes'} sorted.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
