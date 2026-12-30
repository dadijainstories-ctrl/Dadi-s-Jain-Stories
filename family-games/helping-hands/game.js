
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
const H={fire:['🧑‍🚒','firefighter'],doc:['🧑‍⚕️','doctor'],farm:['🧑‍🌾','farmer'],teach:['🧑‍🏫','teacher'],pilot:['🧑‍✈️','pilot'],mech:['🧑‍🔧','mechanic'],police:['👮','police officer'],cook:['🧑‍🍳','cook'],post:['📮','post office worker'],vet:['🩺','vet']};
const TD=[['Who puts out fires?','fire'],['Who helps you when you are ill?','doc'],['Who grows our rice and vegetables?','farm'],['Who teaches us at school?','teach'],['Who flies an aeroplane?','pilot'],['Who fixes cars?','mech'],['Who helps keep our streets safe?','police'],['Who cooks food in a restaurant?','cook'],['Who looks after injured birds and animals at the shelter?','vet']];
const TOOLS=[['a stethoscope','Doctor'],['a long ladder and a hose','Firefighter'],['a tractor and a plough','Farmer'],['a whiteboard and markers','Teacher'],['a spanner and a jack','Mechanic'],['a microscope','Scientist'],['a telescope','Astronomer'],['a paintbrush and an easel','Artist'],['scissors, a comb and a mirror','Hairdresser'],['a blueprint and a ruler','Architect'],['a cockpit full of controls','Pilot'],['a trowel and bricks','Builder']];
const JOBS=[...new Set(TOOLS.map(t=>t[1]))];
const BK=[['Jains speak of four kinds of giving, or dana. Giving food to someone hungry is which one?','Ahar dana, the gift of food',['Gyan dana, the gift of knowledge','Abhay dana, the gift of safety','Aushadh dana, the gift of medicine']],
 ['Teaching a friend to read, or sharing a good book, is which kind of Jain giving?','Gyan dana, the gift of knowledge',['Ahar dana, the gift of food','Abhay dana, the gift of safety','Aushadh dana, the gift of medicine']],
 ['Saving a frightened animal from harm is which kind of Jain giving?','Abhay dana, the gift of safety',['Gyan dana, the gift of knowledge','Ahar dana, the gift of food','Aushadh dana, the gift of medicine']],
['Which number do you call for any emergency in India?','112',['100','999','555']],['Which number do you call for emergencies in the Philippines?','911',['112','100','143']],
 ['What should you tell the person who answers an emergency call?','What happened and where you are',['Your favourite colour','A joke','Nothing, just hang up']],['Who delivers letters and parcels?','A postal worker',['A pilot','A dentist','A chef']],
 ['Who looks after your teeth?','A dentist',['A vet','A plumber','A tailor']],['Who looks after sick animals?','A vet',['A dentist','A pilot','A judge']]];
const GR=[['Jaipur Foot, which gives free artificial legs to people in need, is run by a society named after which Tirthankara?','Mahavira',['Rishabhdev','Parshvanath','Neminath']],
 ['Paying for medicine for someone who is ill is which of the four kinds of Jain giving?','Aushadh dana, the gift of medicine',['Ahar dana, the gift of food','Gyan dana, the gift of knowledge','Abhay dana, the gift of safety']],
 ['Jain communities run panjrapoles. Who are they for?','Old, sick and rescued animals',['Travelling monks','School children','Lost pilgrims']],
['Who makes the laws for the whole of India?','Parliament',['The Supreme Court alone','The police','Each school']],['What is the law-making body of the Philippines called?','Congress',['Parliament','The Supreme Court','The barangay']],
 ['In the Philippines, what is the smallest unit of local government, led by a captain?','The barangay',['The province','The region','The city council']],
 ['What is bayanihan in the Philippines?','Neighbours working together to help, like carrying a whole house',['A rice dish','A dance','A type of boat']],
 ['What is shramdaan in India?','Giving your labour freely for the community',['A tax on salt','A festival sweet','A type of song']],
 ['What do Jain monks and nuns call collecting a little food from many homes, like a cow grazing?','Gochari',['Pratikraman','Samayika','Paryushan']],
 ['Why do Jain monks and nuns take only a little from each home?','So no family has to cook extra for them or go without',['Because they dislike food','Because it is faster','To try every recipe']],
 ['Who is India’s head of government, leading the Union Cabinet?','The Prime Minister',['The President','The Chief Justice','The Speaker']],
 ['In the Philippines, who is both head of state and head of government?','The President',['The Prime Minister','The Senate President','The Chief Justice']],
 ['Who is India’s head of state?','The President',['The Prime Minister','The Governor','The Mayor']],
 ['Public schools, roads and hospitals are mostly paid for with what?','Taxes',['Lottery tickets','Donations only','Fines from parking']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'helping-hands-1',name:'Helping hands and Jain giving',
  levels:['Who helps us?','Tools of the job','Communities and Jain seva'],
  sub:s=>s.prog>=GOAL?'Your family’s town is full of happy helpers':'Every right answer welcomes a helper to the family town',
  tally:s=>s.prog>=GOAL?`Your family welcomed ${s.prog} helpers`:s.prog?`${s.prog} of ${GOAL} helpers welcomed`:'Who’ll welcome the first helper?',
  learn:`<ul><li><b>Little one</b> picks who helps us: who puts out fires, who helps when we are ill, who looks after injured birds at the animal shelter.</li><li><b>Big kid</b> matches tools to jobs, learns the emergency numbers, 112 in India and 911 in the Philippines, and the four kinds of Jain giving.</li>
<li><b>Grown-up</b> learns how communities work and about Jain seva: panjrapoles, gochari, and Jaipur Foot, run by a society named after Mahavira.</li></ul>
<p>Jains speak of four kinds of dana, giving: <b>ahar</b> (food), <b>aushadh</b> (medicine), <b>gyan</b> (knowledge) and <b>abhay</b> (safety from fear). Every one of them can be given by a child too.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200"><rect x="0" y="150" width="300" height="50" fill="#a5d6a7"/>';
  const B=[[20,90,50,'#e57373'],[80,70,60,'#64b5f6'],[150,100,40,'#ffd54f'],[200,60,70,'#81c784']];B.forEach(b=>h+=`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${150-b[1]}" fill="${b[3]}"/>`);
  const P=['🧑‍🚒','🧑‍⚕️','🧑‍🌾','🧑‍🏫','👮','🧑‍🍳','🧑‍🔧','🧑‍✈️'];for(let i=0;i<8;i++)h+=`<text x="${24+i*36}" y="182" font-size="24" text-anchor="middle" opacity="${i<k?1:.15}">${P[i]}</text>`;
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls,html){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${html?html(x):esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...shuffle(Object.keys(H).filter(k=>k!==f[1])).slice(0,2)]);S.q={ans:f[1],opts:o};$('ask').innerHTML=esc(f[0]);say(f[0]);setOpts(o,'three','em',k=>`<b>${H[k][0]}</b>${H[k][1]}`);return}
  const r=Math.random();
  if(S.li===1&&r<.6||S.li===2&&r<.25){const f=fresh(TOOLS,f=>f[0]);a=f[1];q=`Who works with ${f[0]}?`;$('big').textContent='🧰';o=shuffle([a,...shuffle(JOBS.filter(x=>x!==a)).slice(0,3)])}
  else{const f=fresh(S.li===1?BK:(Math.random()<.55?GR.slice(0,3).concat(GR.slice(8,10)):GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);$('big').textContent=S.li===1?'☎️':'🏘️'}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That is a ${H[q.opts[i]][1]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  const show=S.li===0?H[q.ans][1]:q.ans;
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${show}! Thank you, ${show}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${show}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1600:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super helper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'helper':'helpers'} welcomed.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
