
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
const TD=[['You fell and scraped your knee. What helps?','🩹','a plaster',['🍭','🎈']],['You feel hurt or scared. Who do you tell?','🧑','a grown-up',['🧸','🐟']],
 ['Before we touch a cut, what do we wash with?','🧼','soap',['🍫','🖍️']],['You bumped your head. What can make it feel better?','🧊','a cold pack in a cloth',['🎺','🪁']],
 ['It’s very sunny. What keeps your head safe?','🧢','a sun hat',['🧤','🧣']],['Someone is hurt. Who can help them?','🚑','an ambulance',['🚜','🛸']]];
const BK=[['🩸','You have a small cut. What should you do first?','Tell a grown-up, wash it with clean water and cover it',['Lick it clean','Put mud on it','Ignore it and keep playing']],
 ['👃','Your nose is bleeding. What should you do?','Tell a grown-up, lean forward and pinch the soft part of your nose for 10 minutes',['Tell a grown-up and tilt your head right back','Lie down flat','Blow your nose hard']],
 ['🔥','You touched a hot pan and have a small burn. What helps?','Tell a grown-up and cool it under cool running water for 20 minutes',['Rub butter on it','Tell a grown-up and put ice straight on it','Put toothpaste on it']],
 ['🐝','A bee stung you and the sting is still in your skin. What should you do?','Tell a grown-up, scrape it off sideways with a card, then hold on a wrapped cold pack',['Tell a grown-up and squeeze it out with tweezers','Leave it in','Scratch it until it stops']],
 ['🦶','You twisted your ankle. What helps?','Tell a grown-up, rest it, raise it and hold on a cold pack wrapped in a cloth',['Run on it to test it','Tell a grown-up and put a hot water bottle on it','Jump on it']],
 ['😵','Someone has fallen down and won’t wake up. What do you do?','Shout for a grown-up and call for help',['Leave them to sleep','Pour water on their face','Walk away quietly']],
 ['👕','Your clothes catch fire. What do you do?','Stop, drop to the ground and roll',['Run as fast as you can','Fan the flames','Hide under the bed']],
 ['👁️','Some sand blew into your eye. What should you do?','Tell a grown-up, rinse it gently with clean water and don’t rub',['Tell a grown-up and rub it hard','Poke it out with a finger','Keep your eye open in the wind']],
 ['🐕','A dog bit you and broke the skin. What should you do?','Wash it with soap and water and tell a grown-up straight away',['Hide it so nobody knows','Bite the dog back','Wait to see if it hurts tomorrow']],
 ['🥵','You feel dizzy after playing in the hot sun. What helps?','Tell a grown-up, rest in the shade and drink water',['Play harder','Drink a fizzy drink in the sun','Wear a thick jumper']]];
const GR=[['📞','Which one number calls police, fire and ambulance anywhere in India?','112',['999','117','123']],['📞','Which one number calls police, fire and ambulance in the Philippines?','911',['100','999','123']],
 ['🫁','An adult is choking and can’t cough, speak or breathe. What should you do?','Give up to 5 back blows, then up to 5 abdominal thrusts, and call for help if it doesn’t clear',['Give them a glass of water','Lie them down to rest','Wait for it to pass']],
 ['❤️','In CPR for an adult, about how fast should you press on the chest?','100 to 120 times a minute',['10 to 20 times a minute','About 40 times a minute','As slowly as possible']],
 ['🧠','What do the letters FAST stand for, to spot a stroke?','Face, Arms, Speech, Time to call',['Food, Air, Sleep, Temperature','Fever, Ache, Sneeze, Tiredness','Feet, Ankles, Spine, Toes']],
 ['🩸','Someone is bleeding badly from a cut. What should you do first?','Press firmly on it with a clean cloth and call for help',['Wash it under the tap for a long time','Let it bleed to clean it','Put a plaster on and walk away']],
 ['🛌','Someone is unconscious but breathing normally. How do you help while waiting?','Call for help and put them on their side in the recovery position',['Sit them up in a chair','Give them food and water','Shake them hard']],
 ['🐍','Someone has been bitten by a snake. What should you do?','Call emergency help and keep them still and calm',['Cut the bite and suck out the venom','Make them run to hospital','Tie something tightly round the bite']],
 ['🔥','For a burn, how long should you cool it under running water?','About 20 minutes',['About 10 seconds','About 1 minute','Use ice instead of water']],
 ['🐦','Near the Red Fort in Delhi, Jains run a famous free hospital for whom?','Birds',['Cars','Robots','Only lions']],
 ['🐄','What is a panjrapol, run by many Jain communities?','A shelter that cares for old, sick and injured animals',['A sweet shop','A cricket ground','A dance school']],
 ['🙏','What does jiva daya mean in Jainism?','Compassion and care for all living beings',['A fast for one day','A festival song','A kind of temple bell']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'first-aid-1',name:'First aid',
  levels:['Who can help?','Cuts, burns and stings','Emergencies and jiva daya'],
  sub:s=>s.prog>=GOAL?'Your family’s first-aid kit is full':'Every right answer adds one more thing to the family first-aid kit',
  tally:s=>s.prog>=GOAL?`Your family packed ${s.prog} first-aid lessons`:s.prog?`${s.prog} of ${GOAL} first-aid lessons learned`:'Who’ll start the first-aid kit?',
  learn:`<ul><li><b>Little one</b> learns to tell a grown-up, and what a plaster, soap and a cold pack are for.</li><li><b>Big kid</b> learns what to do for small cuts, nosebleeds, burns, bee stings, twisted ankles and too much sun.</li>
<li><b>Grown-up</b> learns emergency numbers, choking help, CPR speed, the FAST signs of a stroke, and Jain care for injured animals.</li></ul>
<p>Jains call caring for every living being jiva daya. Many Jain communities run panjrapols, shelters for old and sick animals, and in Delhi there is a famous Jain hospital for birds.</p>
<p>Children: always tell a grown-up first. Grown-ups: call 112 in India or 911 in the Philippines when someone is badly hurt. The answers follow St John Ambulance first-aid advice.</p><p><b>This game is not a substitute for proper first-aid training.</b> A first-aid course teaches much more, and it is a great thing for older children and grown-ups to do together.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6),ic=['🩹','🧼','🧊','🧴','✂️','📞'];let h='<svg viewBox="0 0 300 200"><rect x="70" y="50" width="160" height="120" rx="16" fill="#d93c45"/><rect x="125" y="36" width="50" height="22" rx="8" fill="none" stroke="#8e1d24" stroke-width="6"/><rect x="138" y="86" width="24" height="64" fill="#fff"/><rect x="118" y="106" width="64" height="24" fill="#fff"/>';
  ic.forEach((e,i)=>h+=`<text x="${40+i*44}" y="196" font-size="26" text-anchor="middle" opacity="${i<k?1:.25}">${e}</text>`);$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';let o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(S.li===1?BK:GR,f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`That's right, ${q.f[2]} can help!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,3000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):3100)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little helper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} first-aid ${s.right===1?'lesson':'lessons'} learned.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
