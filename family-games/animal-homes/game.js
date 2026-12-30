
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
const A={bird:['bird','<ellipse cx="46" cy="56" rx="24" ry="18" fill="#3a8ad8"/><circle cx="68" cy="40" r="13" fill="#3a8ad8"/><path d="M80 40l12 4-12 4z" fill="#ffb02e"/><circle cx="70" cy="37" r="3" fill="#1a1a1a"/><path d="M30 52q-14-6-18 6 12 4 18 0z" fill="#2a6ab0"/>'],
 bee:['bee','<ellipse cx="38" cy="34" rx="14" ry="9" fill="#dff3ff"/><ellipse cx="60" cy="32" rx="14" ry="9" fill="#dff3ff"/><ellipse cx="50" cy="56" rx="28" ry="18" fill="#ffc928"/><path d="M40 39v34M56 38v36" stroke="#2a1a10" stroke-width="7"/>'],
 fish:['fish','<path d="M22 50L6 34v32z" fill="#ff8a3d"/><ellipse cx="52" cy="50" rx="32" ry="20" fill="#ff8a3d"/><circle cx="70" cy="45" r="4" fill="#1a1a1a"/>'],
 spider:['spider','<circle cx="50" cy="56" r="16" fill="#3a2a2a"/><circle cx="50" cy="34" r="10" fill="#3a2a2a"/><path d="M36 50l-18-10M36 58l-20 2M36 64l-16 12M64 50l18-10M64 58l20 2M64 64l16 12" stroke="#3a2a2a" stroke-width="4"/>'],
 rabbit:['rabbit','<ellipse cx="50" cy="62" rx="24" ry="20" fill="#e8e2d8"/><circle cx="50" cy="38" r="14" fill="#e8e2d8"/><ellipse cx="42" cy="16" rx="5" ry="14" fill="#e8e2d8"/><ellipse cx="58" cy="16" rx="5" ry="14" fill="#e8e2d8"/><circle cx="45" cy="36" r="2.5" fill="#1a1a1a"/><circle cx="55" cy="36" r="2.5" fill="#1a1a1a"/>'],
 lion:['lion','<circle cx="50" cy="50" r="32" fill="#c86a1e"/><circle cx="50" cy="52" r="21" fill="#f0c060"/><circle cx="43" cy="47" r="3" fill="#1a1a1a"/><circle cx="57" cy="47" r="3" fill="#1a1a1a"/>'],
 cow:['cow','<ellipse cx="44" cy="58" rx="30" ry="18" fill="#fff" stroke="#5a3a2a" stroke-width="2"/><ellipse cx="38" cy="52" rx="9" ry="7" fill="#5a3a2a"/><circle cx="76" cy="40" r="14" fill="#fff" stroke="#5a3a2a" stroke-width="2"/><ellipse cx="82" cy="48" rx="8" ry="6" fill="#f2b9a6"/>'],
 ant:['ant','<g fill="#3a2318"><ellipse cx="26" cy="56" rx="16" ry="12"/><ellipse cx="50" cy="56" rx="10" ry="8"/><circle cx="72" cy="50" r="13"/></g>'],
 frog:['frog','<ellipse cx="50" cy="60" rx="32" ry="20" fill="#5cc24a"/><circle cx="34" cy="40" r="11" fill="#5cc24a"/><circle cx="66" cy="40" r="11" fill="#5cc24a"/><circle cx="34" cy="40" r="4" fill="#1a1a1a"/><circle cx="66" cy="40" r="4" fill="#1a1a1a"/>'],
 monkey:['monkey','<ellipse cx="50" cy="64" rx="18" ry="20" fill="#9c6a3a"/><circle cx="50" cy="36" r="16" fill="#9c6a3a"/><ellipse cx="50" cy="40" rx="11" ry="9" fill="#e0b88a"/><circle cx="34" cy="34" r="6" fill="#e0b88a"/><circle cx="66" cy="34" r="6" fill="#e0b88a"/>']};
const H={nest:['nest','<path d="M14 54q36 30 72 0-6 26-36 26T14 54z" fill="#9c6a3a"/><path d="M18 56q32 12 64 0" stroke="#c98a4a" stroke-width="4" fill="none"/><ellipse cx="42" cy="54" rx="7" ry="5" fill="#dff3ff"/><ellipse cx="56" cy="54" rx="7" ry="5" fill="#dff3ff"/>'],
 hive:['hive','<path d="M50 14q30 10 30 40v20q-30 10-60 0V54q0-30 30-40z" fill="#e8b83a" stroke="#a47a1c" stroke-width="3"/><path d="M24 44h52M22 58h56M24 72h52" stroke="#a47a1c" stroke-width="3"/><ellipse cx="50" cy="80" rx="8" ry="5" fill="#5a3a10"/>'],
 pond:['pond','<ellipse cx="50" cy="60" rx="40" ry="22" fill="#4aa8e0"/><path d="M22 60q14-6 28 0t28 0" stroke="#bfe6ff" stroke-width="3" fill="none"/><ellipse cx="70" cy="52" rx="8" ry="4" fill="#3c9a4a"/>'],
 web:['web','<g stroke="#888" stroke-width="2" fill="none"><path d="M50 10v80M10 50h80M22 22l56 56M78 22L22 78"/><circle cx="50" cy="50" r="12"/><circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="36"/></g>'],
 burrow:['burrow','<path d="M6 70q44-40 88 0z" fill="#8a5a2a"/><ellipse cx="50" cy="66" rx="16" ry="12" fill="#3a2010"/><path d="M10 72h80" stroke="#4fae5a" stroke-width="5"/>'],
 den:['den','<path d="M6 80Q14 20 50 20t44 60z" fill="#8a8f98"/><path d="M34 80q0-30 16-30t16 30z" fill="#2a2420"/>'],
 shed:['barn','<path d="M14 44L50 18l36 26v40H14z" fill="#c0392b"/><rect x="38" y="52" width="24" height="32" fill="#fff"/><path d="M38 52l24 32M62 52L38 84" stroke="#c0392b" stroke-width="3"/>'],
 anthill:['anthill','<path d="M10 84q20-60 40-60t40 60z" fill="#b8803a"/><ellipse cx="50" cy="40" rx="5" ry="3" fill="#3a2010"/><ellipse cx="38" cy="62" rx="4" ry="3" fill="#3a2010"/>'],
 lily:['lily pad','<ellipse cx="50" cy="62" rx="36" ry="16" fill="#4aa8e0"/><path d="M50 62L22 54a28 14 0 1 0 28-6z" fill="#3c9a4a"/><circle cx="62" cy="52" r="6" fill="#ff8aa0"/>'],
 trees:['treetops','<rect x="44" y="56" width="12" height="34" fill="#8a5a2a"/><circle cx="50" cy="40" r="28" fill="#3c9a4a"/><circle cx="28" cy="50" r="16" fill="#4fae5a"/><circle cx="72" cy="50" r="16" fill="#4fae5a"/>']};
const PAIRS=[['bird','nest'],['bee','hive'],['fish','pond'],['spider','web'],['rabbit','burrow'],['lion','den'],['cow','shed'],['ant','anthill'],['frog','lily'],['monkey','trees']];
const svg=b=>`<svg viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
const BIGQ=[['You find a bird’s nest in a bush. What is the kind thing to do?','Leave it alone so the birds stay safe',['Take the eggs home','Shake the bush to look inside','Move the nest somewhere sunny']],
 ['A line of ants crosses your path. What would a careful Jain child do?','Step around them gently',['Walk straight through','Spray them with water','Sweep them away fast']],
 ['Why do Jain monks and nuns carry a soft brush or broom?','To gently move tiny creatures out of the way',['To clean their shoes','To keep flies off food','To paint the temple']],
 ['Why do Jain monks and nuns stay in one place for the four rainy months?','So they don’t step on the many tiny creatures that come out in the rain',['Because the roads are closed','To rest after a long year','To watch the rain fall']],
 ['Why do many Jains eat before sunset?','So tiny insects drawn to lights at night are not harmed',['Food tastes better in daylight','To save money','To go to bed early']],
 ['What does a cow eat?','Grass and plants',['Fish','Insects','Meat']],['Where does a whale live?','In the ocean',['In a river','Under the ground','In the forest']],
 ['What does a caterpillar turn into?','A butterfly',['A bee','A spider','A beetle']],['An animal that eats only plants is called a…','Herbivore',['Carnivore','Omnivore','Insectivore']],
 ['Which of these animals can live both in water and on land?','A frog',['A goldfish','A camel','An eagle']],['What helps a fish breathe underwater?','Gills',['Lungs','A trunk','Feathers']],
 ['A spider has built a web in a corner of your room. What would a kind Jain family do?','Leave it, or gently move the spider outside',['Squash it','Spray it','Pull the web down with the spider in it']]];
const GROWNQ=[['What do Jains call a shelter that cares for old, sick and rescued animals?','A panjrapole',['A derasar','An upashraya','A dharamshala']],
 ['Which hospital, run by a Jain temple in Old Delhi, cares for injured birds?','The Charity Birds Hospital at Lal Mandir',['The Sky Home at Jama Masjid','The Feather Clinic at India Gate','The Bird Palace at Qutub Minar']],
 ['Why do many Jains not eat honey?','Collecting it harms bees and destroys their home',['It is too sweet','It is too expensive','It spoils quickly']],
 ['Mahavira’s sign is the lion. Where do the last wild Asiatic lions live?','The Gir Forest in Gujarat',['The Sundarbans','Kaziranga in Assam','Corbett in Uttarakhand']],
 ['Which Tirthankara gave up his wedding when he heard the cries of animals kept for the feast?','Neminatha',['Parshvanatha','Shantinatha','Mahavira']],
 ['In his past life Meghkumar was an elephant. What kind thing did he do in a forest fire?','Kept his foot raised so a hare could shelter beneath it',['Carried water to put out the fire','Led the lions to safety','Built a wall of mud']],
 ['Why do Jain monks and nuns walk barefoot and not ride in vehicles?','To avoid harming small creatures and to live simply',['Because shoes are too hot','To get exercise','Because vehicles are noisy']],
 ['What is India’s national bird, whose dropped feathers some Jain monks use for their soft brush?','The peacock',['The parrot','The mynah','The eagle']],
 ['What do you call animals that are active at night?','Nocturnal',['Diurnal','Migratory','Dormant']],['How many hearts does an octopus have?','Three',['One','Two','Eight']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'animal-homes-1',name:'Safe homes for every jiva',
  levels:['Help each animal home','Caring for animals the Jain way','Jain care for living beings'],
  sub:s=>s.prog>=GOAL?'Your family grew a whole forest':'Every animal you help plants a tree',
  tally:s=>s.prog>=GOAL?`Your family helped ${s.prog} animals`:s.prog?`${s.prog} of ${GOAL} trees planted`:'Who’s helping the animals first?',
  learn:`<p>Every animal needs a safe home, called its <b>habitat</b>, with the food, water and shelter it needs. Jain teaching of <b>ahimsa</b> asks us not to harm any living being, a jiva, or its home.</p>
<ul><li><b>Little one</b> matches animals to their homes: a nest, a hive, a pond, a web, a burrow.</li><li><b>Big kid</b> learns how Jains care for small creatures: stepping around ants, leaving nests alone, and why monks and nuns carry a soft brush and stay in one place in the rainy season.</li>
<li><b>Grown-up</b> learns about Jain animal shelters called panjrapoles, the bird hospital at Delhi’s Lal Mandir, why many Jains do not eat honey, and the stories of Neminatha and Meghkumar.</li></ul>
<p>Try it: next time you walk outside, see how many tiny homes you can spot, and walk around them.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:forest};
const K=makeKit(G);
function forest(){const n=Math.min(K.save.prog,GOAL),t=Math.ceil(n/GOAL*30);let h='<svg viewBox="0 0 400 260"><path d="M0 200q200-40 400 0v60H0z" fill="#7cc06a"/>';
  for(let i=0;i<30;i++){const x=14+(i*67)%372,y=170+(i*23)%60,on=i<t,s=on?1:.4;h+=`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-4" width="6" height="18" fill="#8a5a2a"/><circle cy="-14" r="13" fill="${on?['#3c9a4a','#4fae5a','#2f8a3a'][i%3]:'#5cae4a55'}"/></g>`}
  h+=`<g transform="translate(160 40)"><svg width="80" height="80" viewBox="0 0 100 100">${A.bird[1]}</svg></g></svg>`;$('forest').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:75,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===0){const [a,h]=pick(PAIRS.filter(p=>p[0]!==S.a));S.a=a;const near={pond:'lily',lily:'pond',trees:'nest',nest:'trees'},others=shuffle(PAIRS.filter(p=>p[1]!==h&&p[1]!==near[h]).map(p=>p[1])).slice(0,3),opts=shuffle([h,...others]);S.q={ans:h,opts};
    $('ask').innerHTML=`Where does the ${A[a][0]} live?`;say(`Where does the ${A[a][0]} live?`);$('pic').innerHTML=svg(A[a][1]);
    $('opts').innerHTML=opts.map((o,i)=>`<button class="ob" data-i="${i}">${svg(H[o][1])}<span>${H[o][0]}</span></button>`).join('')}
  else{const bank=S.li===1?BIGQ:GROWNQ.concat(BIGQ.slice(7)),left=bank.filter(q=>!S.used.includes(q[0])),q=pick(left.length?left:bank);S.used.push(q[0]);const opts=shuffle([q[1],...q[2]]);S.q={ans:q[1],opts};
    $('ask').innerHTML=q[0];$('pic').innerHTML='';$('opts').innerHTML=opts.map((o,i)=>`<button class="ob" data-i="${i}">${esc(o)}</button>`).join('')}
  $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`The ${A[S.a][0]} doesn’t live in a ${H[q.opts[i]][0]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<4?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${A[S.a][0]} lives in a ${H[q.ans][0]}. Let’s keep its home safe.`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1700:900):2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Every animal is home!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'animal':'animals'} helped, ${s.right} new ${s.right===1?'tree':'trees'}.`});forest()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{forest();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
