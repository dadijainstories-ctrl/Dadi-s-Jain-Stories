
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
const STOP='🛑 Stop',GO='🟢 Go';
function light(c){const on={r:'#e53935',y:'#ffb300',g:'#2ecc71'};const col=k=>c===k?on[k]:'#3a3a3a';
  return `<svg viewBox="0 0 100 230" aria-label="traffic light"><rect x="14" y="6" width="72" height="196" rx="16" fill="#1d1d1d"/><circle cx="50" cy="44" r="24" fill="${col('r')}"/><circle cx="50" cy="104" r="24" fill="${col('y')}"/><circle cx="50" cy="164" r="24" fill="${col('g')}"/><rect x="44" y="202" width="12" height="28" fill="#555"/></svg>`}
function walker(go){const c=go?'#2ecc71':'#e53935';const legs=go?'<line x1="60" y1="92" x2="44" y2="120" stroke="C" stroke-width="10" stroke-linecap="round"/><line x1="60" y1="92" x2="78" y2="120" stroke="C" stroke-width="10" stroke-linecap="round"/><line x1="60" y1="58" x2="40" y2="80" stroke="C" stroke-width="8" stroke-linecap="round"/><line x1="60" y1="58" x2="80" y2="76" stroke="C" stroke-width="8" stroke-linecap="round"/>':'<line x1="54" y1="92" x2="54" y2="122" stroke="C" stroke-width="10" stroke-linecap="round"/><line x1="66" y1="92" x2="66" y2="122" stroke="C" stroke-width="10" stroke-linecap="round"/><line x1="48" y1="58" x2="44" y2="92" stroke="C" stroke-width="8" stroke-linecap="round"/><line x1="72" y1="58" x2="76" y2="92" stroke="C" stroke-width="8" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 120 140" aria-label="${go?'green walking person':'red standing person'}"><rect x="4" y="4" width="112" height="132" rx="14" fill="#1d1d1d"/><circle cx="60" cy="34" r="12" fill="${c}"/><rect x="50" y="50" width="20" height="44" rx="8" fill="${c}"/>${legs.replace(/C/g,c)}</svg>`}
const TD=[['r',0],['g',1],['wr',0],['wg',1]];
const SIGNS={stop:'<svg viewBox="0 0 120 120"><polygon points="35,5 85,5 115,35 115,85 85,115 35,115 5,85 5,35" fill="#d62828" stroke="#fff" stroke-width="4"/><text x="60" y="72" font-size="28" font-weight="800" fill="#fff" text-anchor="middle" font-family="Nunito,sans-serif">STOP</text></svg>',
 noentry:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" fill="#d62828"/><rect x="22" y="50" width="76" height="20" fill="#fff"/></svg>',
 speed:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" fill="#fff" stroke="#d62828" stroke-width="12"/><text x="60" y="74" font-size="38" font-weight="800" fill="#141e14" text-anchor="middle" font-family="Nunito,sans-serif">40</text></svg>',
 giveway:'<svg viewBox="0 0 120 120"><polygon points="8,12 112,12 60,108" fill="#fff" stroke="#d62828" stroke-width="10" stroke-linejoin="round"/></svg>',
 school:'<svg viewBox="0 0 120 120"><polygon points="60,8 114,108 6,108" fill="#fff" stroke="#d62828" stroke-width="10" stroke-linejoin="round"/><text x="60" y="96" font-size="38" text-anchor="middle">🧒</text></svg>',
 hospital:'<svg viewBox="0 0 120 120"><rect x="8" y="8" width="104" height="104" rx="10" fill="#1e5fbf"/><text x="60" y="80" font-size="56" font-weight="800" fill="#fff" text-anchor="middle" font-family="Nunito,sans-serif">H</text></svg>',
 nohorn:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="#fff" stroke="#d62828" stroke-width="10"/><text x="60" y="76" font-size="44" text-anchor="middle">📯</text><line x1="24" y1="24" x2="96" y2="96" stroke="#d62828" stroke-width="10"/></svg>'};
const SG=[['stop','Stop completely'],['noentry','No entry for vehicles'],['speed','Speed limit: 40 km per hour'],['giveway','Give way to other traffic'],['school','Watch out: school or children ahead'],['hospital','Hospital nearby'],['nohorn','No honking']];
const SAFE=[['On the footpath to the temple you see a line of ants. What do you do?','Step around them, while still watching for traffic',['Walk into the road to avoid them','Stamp on them','Stop in the middle of the road']],
 ['Jain monks and nuns are walking along a road. What should a driver do?','Slow down and give them plenty of room',['Honk to hurry them','Drive close to them','Speed past quickly']],
 ['A group of Jain pilgrims walks to a temple on a padyatra. When is it safest to walk on the road?','In daylight, which is also when Jain monks and nuns walk',['Late at night','In thick fog','Whenever there is heavy traffic']],
['Where is the safest place to cross the road?','At a zebra crossing or with the green walking signal',['Between two parked cars','On a bend in the road','Wherever is closest']],
 ['What should you do before you cross the road?','Stop, look both ways and listen',['Run as fast as you can','Look only at your phone','Close your eyes and hope']],
 ['What should you wear when you ride a bicycle?','A helmet',['Flip-flops only','A blindfold','Headphones']],['What should you always do in a car?','Wear a seat belt',['Stand on the seat','Lean out of the window','Sit on the driver’s lap']],
 ['Where should you walk when there is a footpath?','On the footpath, away from the traffic',['In the middle of the road','On the road next to the footpath','Along the kerb edge']],
 ['What does an amber or yellow light mean for drivers?','Get ready to stop',['Speed up','Turn around','Honk loudly']],['Who should little children hold hands with near a busy road?','A grown-up',['Their pet','Nobody','A younger child']]];
const GR=[['What is the walking journey of Jain monks and nuns from place to place called?','Vihar',['Yatra bus','Samayika','Chaturmas']],
 ['A Jain nun walks 12 km each morning on vihar. How far does she walk in 5 mornings?','60 km',['17 km','24 km','120 km']],
 ['On vihar, monks walk at about 4 km per hour. How long does a 10 km walk take?','2½ hours',['4 hours','10 hours','40 minutes']],
['Which side of the road do cars drive on in India?','The left',['The right','The middle','Either side']],['Which side of the road do cars drive on in the Philippines?','The right',['The left','The middle','Either side']],
 ['What do road signs in a red-edged circle usually show?','A rule you must follow, like a limit or a ban',['Directions to a city','A tourist sight','A place to eat']],['What does a red-edged triangle sign usually show?','A warning about danger ahead',['A shop nearby','A place to park','The end of the road']],
 ['Where were the first traffic lights put up, in 1868?','London',['New York','Mumbai','Manila']],['Why is a zebra crossing called that?','It has black and white stripes',['Zebras use it','It was invented in Africa','It is for fast walkers']],
 ['Jain monks and nuns do not ride in vehicles. How do they travel?','On foot, often barefoot, watching the ground ahead',['By bicycle','By horse','By boat only']],
 ['What is the Jain practice of walking carefully so no living being is hurt?','Irya samiti',['Samayika','Pratikraman','Navkarsi']],
 ['Why does a car need more distance to stop when the road is wet?','The tyres grip the road less',['Wet roads are longer','Water makes cars faster','The brakes get hotter']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'safe-streets-1',name:'Safe walk to the temple',
  levels:['Stop or go?','Safe choices and signs','Roads, speed and vihar'],
  sub:s=>s.prog>=GOAL?'Your family got everyone safely to school':'Every right answer walks one more child safely to school',
  tally:s=>s.prog>=GOAL?`Your family walked ${s.prog} children safely`:s.prog?`${s.prog} of ${GOAL} children safe`:'Who’ll lead the first walk?',
  learn:`<ul><li><b>Little one</b> reads traffic lights and walking signals on the way to the temple: red means stop, green means go.</li><li><b>Big kid</b> picks the safe choice on the road, like stepping round ants while watching for traffic, and giving room to Jain monks and nuns walking on the road, and reads road signs.</li>
<li><b>Grown-up</b> works out speeds and stopping distances, and the distances and times of a vihar, the walking journey of Jain monks and nuns.</li></ul>
<p>Jain monks and nuns travel only on foot, often barefoot, and only in daylight, watching the ground ahead so they hurt no living being. Drivers can help keep them safe by slowing down and giving them plenty of room.</p>
<p>Speed in km per hour ÷ 3.6 gives metres per second: at 36 km per hour, a car moves 10 metres every second.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7);let h='<svg viewBox="0 0 300 200"><rect x="0" y="110" width="300" height="70" fill="#555"/>';
  for(let i=0;i<7;i++)h+=`<rect x="${40+i*34}" y="114" width="20" height="62" fill="${i<k?'#fff':'#777'}"/>`;
  h+='<rect x="250" y="40" width="26" height="62" rx="6" fill="#1d1d1d"/><circle cx="263" cy="56" r="8" fill="#3a3a3a"/><circle cx="263" cy="86" r="8" fill="#2ecc71"/><text x="20" y="104" font-size="30">🏫</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let f;do f=pick(TD);while(f[0]===S.last);S.last=f[0];a=f[1]?GO:STOP;S.q={ans:a,opts:[STOP,GO],f};const w=f[0][0]==='w';
    $('ask').innerHTML=(w?'The walking signal shows this. Stop or go?':'The traffic light shows this. Stop or go?')+'<small>On the way to the temple</small>';$('big').innerHTML=w?walker(f[1]):light(f[0]);say(w?'Look at the walking signal. Stop or go?':'Look at the traffic light. Stop or go?');setOpts([STOP,GO],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.45||S.li===2&&r<.15){const f=fresh(SG,f=>f[0]);a=f[1];q='What does this road sign mean?';$('big').innerHTML=SIGNS[f[0]];o=shuffle([a,...shuffle(SG.filter(x=>x!==f)).slice(0,3).map(x=>x[1])])}
  else if(S.li===2&&r<.45){const v=pick([18,36,54,72,90,108]),ms=v/3.6;if(Math.random()<.5){a=`${ms} metres`;q=`A car travels at ${v} km per hour. How far does it go in one second?`;o=fill(a,[`${v} metres`,`${ms*2} metres`,`${ms+5} metres`,`${v/2} metres`])}
    else{const t=pick([2,3]);a=`${ms*t} metres`;q=`A driver at ${v} km per hour looks at a phone for ${t} seconds. How far does the car travel without them watching?`;o=fill(a,[`${ms} metres`,`${v*t} metres`,`${ms*t+10} metres`,`${ms*(t+1)} metres`])}}
  else{const f=fresh(S.li===1?SAFE:(Math.random()<.4?GR.slice(0,3).concat(GR.slice(-3,-1)):GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[1]?'Green means go. Try again!':'Red means stop. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[1]?'Yes! Green means go. Look both ways first!':'Yes! Red means stop and wait.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1600:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Road safety star!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'child':'children'} walked safely.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
