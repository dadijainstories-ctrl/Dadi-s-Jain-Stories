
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
const COL=[['red','#e53935'],['orange','#fb8c00'],['yellow','#fdd835'],['green','#43a047'],['blue','#1e88e5'],['purple','#8e24aa'],['pink','#ec6fa8']];
const balloon=c=>`<svg viewBox="0 0 60 90" aria-label="${c[0]} balloon"><ellipse cx="30" cy="30" rx="24" ry="28" fill="${c[1]}"/><path d="M14 18q16-12 32 0" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/><path d="M18 52l8 18M42 52l-8 18" stroke="#8a5a2a" stroke-width="2"/><rect x="24" y="70" width="12" height="10" rx="2" fill="#8a5a2a"/></svg>`;
// flag, country, continent, capital
const C=[['🇮🇳','India','Asia','New Delhi'],['🇵🇭','the Philippines','Asia','Manila'],['🇯🇵','Japan','Asia','Tokyo'],['🇨🇳','China','Asia','Beijing'],['🇳🇵','Nepal','Asia','Kathmandu'],['🇸🇬','Singapore','Asia','Singapore'],['🇦🇪','the United Arab Emirates','Asia','Abu Dhabi'],
 ['🇬🇧','the United Kingdom','Europe','London'],['🇧🇪','Belgium','Europe','Brussels'],['🇫🇷','France','Europe','Paris'],['🇩🇪','Germany','Europe','Berlin'],['🇮🇹','Italy','Europe','Rome'],['🇺🇸','the United States','North America','Washington, D.C.'],['🇨🇦','Canada','North America','Ottawa'],['🇲🇽','Mexico','North America','Mexico City'],
 ['🇧🇷','Brazil','South America','Brasília'],['🇦🇷','Argentina','South America','Buenos Aires'],['🇰🇪','Kenya','Africa','Nairobi'],['🇪🇬','Egypt','Africa','Cairo'],['🇦🇺','Australia','Oceania','Canberra'],['🇳🇿','New Zealand','Oceania','Wellington']];
const cap=s=>s.replace(/^the /,'The ');
const JN={'India':'Most of the world’s Jains live in India.','the United Kingdom':'Leicester has a Jain Centre, opened in 1988.','Belgium':'Antwerp has a large Jain temple.','Kenya':'Kenya has Jain temples in Nairobi and Mombasa.',
 'the United States':'Jain centres stand in many US cities.','Canada':'Toronto has a large Jain temple.','Japan':'Kobe has a Jain temple.','Singapore':'Singapore has a Jain temple.'};
const QS=[['Which continent is home to almost all of the world’s Jains?','Asia',['Africa','Europe','Oceania']],
 ['Which English city has a famous Jain Centre, opened in 1988 in a former church?','Leicester',['Liverpool','Oxford','Bristol']],
 ['Which Belgian city, famous for its diamond trade, has a large Jain temple?','Antwerp',['Brussels','Bruges','Ghent']],
 ['In which African country did many Jain families settle and build temples in Nairobi and Mombasa?','Kenya',['Egypt','Nigeria','Morocco']],
 ['Which Japanese port city has a Jain temple?','Kobe',['Sapporo','Nagoya','Hiroshima']],
 ['What is JAINA, which links Jain groups across the USA and Canada?','The Federation of Jain Associations in North America',['A Jain airline','A temple in New York','A Jain school in Toronto']],
 ['About how many Jains live in India, according to the 2011 census?','About 4.5 million',['About 45,000','About 45 million','About 450 million']],
 ['Which is the largest ocean?','The Pacific Ocean',['The Atlantic Ocean','The Indian Ocean','The Arctic Ocean']],
 ['Which country has the most people in the world today?','India',['China','The United States','Indonesia']],
 ['Which line divides the Earth into the northern and southern halves?','The equator',['The Tropic of Cancer','The Prime Meridian','The Arctic Circle']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'world-tour-1',name:'Jains around the world',
  levels:['Balloon colours','Flags and continents','Capitals and Jains around the world'],
  sub:s=>s.prog>=GOAL?'Your family passport is full of stamps':'Every right answer adds a stamp to the family passport',
  tally:s=>s.prog>=GOAL?`Your family collected ${s.prog} stamps`:s.prog?`${s.prog} of ${GOAL} stamps`:'Who’s flying first?',
  learn:`<ul><li><b>Little one</b> taps the balloon of the colour asked for. Red, yellow, green and blue are all colours of the Jain flag, along with white.</li><li><b>Big kid</b> names countries from their flags and finds which continent each is in, and learns where Jain communities live, from Leicester to Mombasa.</li>
<li><b>Grown-up</b> answers questions on capital cities and on Jains around the world: the Jain Centre in Leicester, the temple in Antwerp, Kenya’s Jain families, the temple in Kobe and JAINA in North America.</li></ul>
<p>The five colours of the Jain flag stand for the five supreme beings of the Navkar Mantra: white for the Arihantas, red for the Siddhas, yellow for the Acharyas, green for the Upadhyayas and dark blue for the monks and nuns.</p>
<p>Most Jains live in India, but Jain families have built temples in Europe, Africa, North America and across Asia.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*12);let h='<svg viewBox="0 0 300 220"><rect x="40" y="20" width="220" height="180" rx="12" fill="#1e3a6a"/><rect x="52" y="32" width="196" height="156" rx="8" fill="#f6f0e0"/>';
  for(let i=0;i<12;i++){const x=72+(i%4)*48,y=56+Math.floor(i/4)*48;h+=i<k?`<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="${['#c0392b','#1e88e5','#43a047'][i%3]}" stroke-width="3"/><text x="${x}" y="${y+7}" font-size="18" text-anchor="middle">${C[i][0]}</text>`:`<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#ddd" stroke-width="2" stroke-dasharray="4 4"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let c;do c=pick(COL);while(c[0]===S.last);S.last=c[0];const os=new Set([c[0]]);while(os.size<(S.n<4?3:6))os.add(pick(COL)[0]);o=shuffle([...os]);S.q={ans:c[0],opts:o};
    $('ask').innerHTML=`Tap the ${c[0]} balloon!${['red','yellow','green','blue'].includes(c[0])?'<small>It is one of the colours of the Jain flag</small>':''}`;say(`Can you tap the ${c[0]} balloon?`);setOpts(o,x=>balloon(COL.find(y=>y[0]===x)),'balloons','bl');return}
  if(S.li===1){const x=pick(C);$('big').innerHTML=x[0];if(Math.random()<.6){a=cap(x[1]);q='Which country’s flag is this?';const os=new Set([a]);while(os.size<4)os.add(cap(pick(C)[1]));o=[...os]}
    else{a=x[2];q=`${cap(x[1])} is in which continent?${JN[x[1]]?`<small>${JN[x[1]]}</small>`:''}`;$('big').innerHTML=x[0];o=['Asia','Europe','Africa','North America','South America','Oceania'].filter(v=>v!==a);o=[a,...shuffle(o).slice(0,3)]}}
  else{if(Math.random()<.3){const x=pick(C.filter(c=>c[1]!=='Singapore'));a=x[3];q=`What is the capital of ${x[1]}?`;$('big').innerHTML=x[0];const os=new Set([a]);if(x[1]==='Australia')os.add('Sydney');if(x[1]==='Canada')os.add('Toronto');while(os.size<4)os.add(pick(C)[3]);o=[...os]}
    else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That one is ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${q.ans} balloon!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Colour champion!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'stamp':'stamps'} in the family passport.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
