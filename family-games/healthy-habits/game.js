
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
const YES='👍 Healthy',NO='👎 Not healthy';
const TD=[['🧼','Washing hands before eating',1],['🛕','Washing hands and feet before the puja',1],['🧘','Sitting calmly and breathing slowly',1],['🪥','Brushing your teeth at bedtime',1],['💧','Drinking water',1],['🏃','Running and playing outside',1],['😴','Going to bed on time',1],['💪','Sneezing into your elbow',1],
 ['🍬','Eating sweets all day long',0],['📱','Watching a screen until very late',0],['🤧','Coughing onto a friend',0],['🥤','Drinking fizzy drinks instead of water',0],['🛋️','Sitting still all day',0],['🖐️','Eating with dirty hands',0]];
const STEPS=['Wet your hands','Add soap','Scrub for 20 seconds','Rinse with water','Dry your hands'];
const BK=[['Before doing puja at the temple, what do Jains do first?','Bathe and put on clean puja clothes',['Eat a big meal','Run around the temple','Put on muddy shoes']],
 ['Why do Jains cover the mouth and nose with a cloth while doing puja near the idol?','To keep breath and germs off the idol and protect tiny beings in the air',['To keep warm','To hide their face','To stop talking for ever']],
 ['A samayika is 48 minutes of sitting calm and still. How is it meant to leave you feeling?','Calm and peaceful',['Angry and upset','Rushed and busy','Bored of everyone']],
['For how long should you scrub your hands with soap?','At least 20 seconds',['1 second','5 minutes','Half an hour']],['How many times a day should you brush your teeth?','Twice: morning and bedtime',['Once a week','Only when they hurt','Ten times']],
 ['For how long should you brush your teeth each time?','About 2 minutes',['About 5 seconds','About 30 minutes','About an hour']],['About how much sleep do children aged 6 to 12 need each night?','9 to 12 hours',['3 to 4 hours','5 to 6 hours','15 to 18 hours']],
 ['How much active play should children get each day?','At least an hour',['5 minutes','None','Only on weekends']],['What is the best way to sneeze if you have no tissue?','Into your elbow',['Into your hands','Onto the table','Into the air']],
 ['Why do we wash our hands after using the toilet?','To wash away germs that can make us ill',['To make them smell of soap only','To warm them up','Because it is a rule for grown-ups only']],['How often should you get a new toothbrush?','About every 3 months',['Every day','Once in your life','Every 10 years']]];
const GR=[['Jain teaching links a calm mind with less karma. Which Jain practice is sitting in calm, peaceful meditation for 48 minutes?','Samayika',['Chaturmas','Ayambil','Vihar']],
 ['Antibiotics can help with infections caused by what?','Bacteria',['Viruses, like a cold','Broken bones','Tiredness']],['Why does washing with soap help remove germs?','Soap loosens dirt and oils and breaks apart some germs so water rinses them away',['Soap is hot','Soap freezes germs','Soap feeds good germs']],
 ['Which doctor showed in 1847 that handwashing by doctors saved mothers’ lives?','Ignaz Semmelweis',['Louis Pasteur','Florence Nightingale','Alexander Fleming']],['Pasteurisation, heating milk to kill germs, is named after whom?','Louis Pasteur',['Isaac Newton','Marie Curie','Charles Darwin']],
 ['Which vitamin does our skin make when it gets sunlight?','Vitamin D',['Vitamin C','Vitamin A','Vitamin B12']],['Why do many Jains filter drinking water through a cloth?','To protect tiny creatures in the water from harm',['To change its taste','To cool it down','To add minerals']],
 ['Many Jains drink water that has been boiled and cooled. What does boiling do?','Kills germs and, in Jain teaching, stops new tiny life growing in it for a while',['Adds vitamins','Makes it heavier','Turns it into milk']],
 ['Why is too much screen time just before bed bad for sleep?','The bright light and excitement make it harder to fall asleep',['Screens use up oxygen','It makes eyes change colour','It has no effect at all']],
 ['What do vaccines do?','Teach the body’s defences to recognise a germ before it makes you ill',['Kill all germs everywhere','Replace food','Make you grow taller']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'healthy-habits-1',name:'Clean and kind habits',
  levels:['Healthy or not?','Clean, rest and move','Germs, good health and Jain habits'],
  sub:s=>s.prog>=GOAL?'Your family’s health stars are all shining':'Every right answer adds a star to the family health chart',
  tally:s=>s.prog>=GOAL?`Your family earned ${s.prog} health stars`:s.prog?`${s.prog} of ${GOAL} health stars`:'Who’ll earn the first star?',
  learn:`<ul><li><b>Little one</b> decides whether everyday habits are healthy or not, like washing hands and feet before the puja.</li><li><b>Big kid</b> learns the handwashing steps, how long to brush, how much sleep and active play children need, and the clean habits of Jain puja: bathing, clean puja clothes and a cloth over the mouth near the idol.</li>
<li><b>Grown-up</b> learns about germs, vaccines and the history of handwashing, and why many Jains filter and boil their drinking water.</li></ul>
<p>Wash hands with soap for at least 20 seconds. Brush teeth twice a day for about 2 minutes. Children aged 6 to 12 need about 9 to 12 hours of sleep and at least an hour of active play a day.</p>
<p>Many Jains filter water through cloth to protect tiny creatures, and drink water that has been boiled and cooled. These habits are kind to living beings and keep water clean too.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 200"><rect x="50" y="20" width="200" height="160" rx="12" fill="#fff" stroke="#11607a" stroke-width="4"/>';
  for(let i=0;i<10;i++){const x=85+(i%5)*33,y=80+Math.floor(i/5)*50;h+=`<text x="${x}" y="${y}" font-size="28" text-anchor="middle" opacity="${i<k?1:.18}">⭐</text>`}
  h+='<text x="150" y="44" font-size="15" font-weight="800" fill="#11607a" text-anchor="middle" font-family="Nunito,sans-serif">health chart</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?YES:NO;S.q={ans:a,opts:[YES,NO],f};$('ask').innerHTML=esc(f[1]);$('big').textContent=f[0];say(f[1]+'. Is that healthy?');setOpts([YES,NO],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.3){const k=Math.floor(Math.random()*4);a=STEPS[k+1];q=`Washing your hands: what comes after “${STEPS[k]}”?`;$('big').textContent='🧼';o=shuffle(STEPS.filter(x=>x!==STEPS[k]))}
  else{const f=fresh(S.li===1?BK:(Math.random()<.45?[GR[0],GR[6],GR[7]]:GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Hmm, think again. That one helps your body!':'Hmm, think again. Is that good for your body?');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Yes! That is a healthy habit.':'Yes! That one is not healthy.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Healthy hero!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} health ${s.right===1?'star':'stars'} earned.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
