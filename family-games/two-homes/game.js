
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
const TD=[['Some Jain monks carry a soft brush made from feathers that peacocks have dropped. Which bird is it?','🦚','the peacock',['🐔','🦆']],['Rishabhdev, the first Tirthankara, has the bull as his sign. Which one is the bull?','🐂','the bull',['🐖','🐑']],['Mahavira’s sign is the lion. Which one is the lion?','🦁','the lion',['🐈','🐕']],
 ['India’s national animal is the tiger. Which one is it?','🐅','the tiger',['🐈','🐕']],
 ['The strong carabao is the national animal of the Philippines. Which one is it?','🐃','the carabao',['🐖','🐑']],['The Philippine eagle soars over the forests. Which one is it?','🦅','the eagle',['🐧','🦉']],
 ['India’s national flower is the lotus. Which one is it?','🪷','the lotus',['🌵','🍄']],['India and the Philippines both love this sweet yellow fruit. Which one is it?','🥭','the mango',['🍋','🥥']]];
const BK=[['🦁','India’s national animal is the tiger. Which animal is Mahavira’s sign?','The lion',['The tiger','The carabao','The eagle']],
 ['🐂','Rishabhdev’s sign looks a bit like a carabao. Which animal is it?','The bull',['The carabao','The goat','The horse']],
 ['🙏','How do Jains greet each other, in Pune or in Manila?','Jai Jinendra',['Mabuhay','Salamat','Magandang umaga']],
 ['🗓️','Mahavir Jayanti, Mahavira’s birthday, is a public holiday in which country?','India',['The Philippines','Both countries','Neither country']],
 ['🪷','India’s national flower, the lotus, often appears in Jain art. Why?','It grows clean and pure out of muddy water',['It is the biggest flower','It grows only in temples','It never closes']],
['🇮🇳','What is the capital city of India?','New Delhi',['Mumbai','Pune','Kolkata']],['🇵🇭','What is the capital city of the Philippines?','Manila',['Cebu','Davao','Baguio']],
 ['💰','What money do people use in India?','Rupees',['Pesos','Dollars','Yen']],['💰','What money do people use in the Philippines?','Pesos',['Rupees','Euros','Pounds']],
 ['🏝️','What are the three main island groups of the Philippines?','Luzon, Visayas and Mindanao',['Goa, Kerala and Assam','Java, Bali and Borneo','Cebu, Bohol and Palawan only']],
 ['🏝️','About how many islands make up the Philippines?','More than 7,000',['About 70','About 700','Just 3']],
 ['🏞️','Which is the longest river in India?','The Ganga',['The Pasig','The Thames','The Nile']],
 ['⛰️','Which is the highest mountain in the Philippines?','Mount Apo',['Mount Everest','Mount Abu','Mayon Volcano']],
 ['🎉','On which date does India celebrate Independence Day?','15 August',['12 June','26 January','4 July']],
 ['🎉','On which date does the Philippines celebrate Independence Day?','12 June',['15 August','30 December','1 January']],
 ['🗣️','What is the national language of the Philippines?','Filipino',['Hindi','Spanish','Marathi']],
 ['🏙️','Pune is a city in which Indian state?','Maharashtra',['Gujarat','Kerala','Punjab']]];
const STATES=[['Maharashtra','Mumbai'],['Gujarat','Gandhinagar'],['Rajasthan','Jaipur'],['Karnataka','Bengaluru'],['Bihar','Patna'],['Tamil Nadu','Chennai'],['Kerala','Thiruvananthapuram'],['West Bengal','Kolkata'],['Madhya Pradesh','Bhopal'],['Uttar Pradesh','Lucknow'],['Jharkhand','Ranchi'],['Odisha','Bhubaneswar']];
const JS=[['Hastinapur, where Rishabhdev broke his fast','Uttar Pradesh'],['Udayagiri and Khandagiri Jain caves','Odisha'],['Moodbidri, the temple of a thousand pillars','Karnataka'],['The Jain temples of Khajuraho','Madhya Pradesh'],['The Jain caves at Ellora','Maharashtra'],['The Jain temples inside Jaisalmer Fort','Rajasthan'],['The Sittanavasal Jain cave paintings','Tamil Nadu'],['The Calcutta Jain Temple','West Bengal']];
const GR=[['🍹','At Hastinapur, Rishabhdev broke his long fast with sugarcane juice. Which festival remembers this?','Akshaya Tritiya',['Diwali','Paryushan','Mahavir Jayanti']],
 ['🏛️','The Jain caves of Udayagiri and Khandagiri in Odisha were carved in the time of which king?','King Kharavela',['Emperor Ashoka','Emperor Akbar','King Shivaji']],
 ['🏛️','Moodbidri in Karnataka has the Saavira Kambada Basadi. What does that name mean?','The temple of a thousand pillars',['The temple of gold','The temple by the sea','The temple of lamps']],
 ['🪨','The Ellora caves in Maharashtra, Pune’s state, were carved for which three faiths?','Hindu, Buddhist and Jain',['Only Jain','Christian and Muslim','Only Buddhist']],
 ['🏰','Jaisalmer Fort in Rajasthan has a group of finely carved temples of which faith inside it?','Jain',['Buddhist','Christian','Sikh']],
['🌋','Which Philippine volcano is famous for its almost perfect cone shape?','Mayon Volcano',['Taal Volcano','Mount Fuji','Mount Pinatubo']],
 ['🍫','The Chocolate Hills are on which Philippine island?','Bohol',['Luzon','Palawan','Mindanao']],
 ['🌋','Taal Volcano sits in a lake in which province?','Batangas',['Cebu','Ilocos Norte','Davao']],
 ['🏝️','The city of Cebu is in which island group?','Visayas',['Luzon','Mindanao','Andaman']],
 ['🏙️','The city of Davao is on which island?','Mindanao',['Luzon','Bohol','Samar']],
 ['⛰️','Which is the highest mountain in India, on its border with Nepal?','Kangchenjunga',['Mount Abu','Mount Apo','Arunachala']],
 ['🏜️','Which large desert is in Rajasthan?','The Thar Desert',['The Sahara','The Gobi','The Kalahari']],
 ['🌊','Which sea lies to the west of India?','The Arabian Sea',['The South China Sea','The Red Sea','The Philippine Sea']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'two-homes-1',name:'Two homes and Jain heritage',
  levels:['Jain animals and national animals','Jain greetings, signs and capitals','Jain heritage sites, states and islands'],
  sub:s=>s.prog>=GOAL?'Your family flew all the way between India and the Philippines':'Every right answer flies the family plane a little further between India and the Philippines',
  tally:s=>s.prog>=GOAL?`Your family flew ${s.prog} hops`:s.prog?`${s.prog} of ${GOAL} hops flown`:'Who’ll take off first?',
  learn:`<ul><li><b>Little one</b> finds the peacock, whose dropped feathers some Jain monks use for a soft brush, the bull and lion, signs of Rishabhdev and Mahavira, and the national animals of India and the Philippines.</li><li><b>Big kid</b> learns the Jain greeting Jai Jinendra, the Tirthankara signs, and the capitals, money and islands of India and the Philippines.</li>
<li><b>Grown-up</b> matches Jain heritage sites to Indian states, learns about Hastinapur and Akshaya Tritiya, King Kharavela’s caves, Moodbidri, Ellora and Jaisalmer, and Philippine islands and volcanoes.</li></ul>
<p>A Jain family can feel at home in both countries. Jai Jinendra works in Pune and in Manila, and the lotus, India’s national flower, is a Jain symbol of staying pure, like a flower rising clean out of muddy water.</p>
<p>Find both countries on a map together, and mark one Jain place in India you would like to visit.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),x=60+n/GOAL*180,y=120-Math.sin(n/GOAL*Math.PI)*60;
  $('art').innerHTML=`<svg viewBox="0 0 300 200"><path d="M60 120 Q150 0 240 120" fill="none" stroke="#86b2e0" stroke-width="3" stroke-dasharray="6 6"/><text x="60" y="160" font-size="34" text-anchor="middle">🇮🇳</text><text x="240" y="160" font-size="34" text-anchor="middle">🇵🇭</text><text x="${x}" y="${y}" font-size="30" text-anchor="middle">✈️</text></svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';let q,a,o;
  if(S.li===0){const f=fresh(Math.random()<.5?TD.slice(0,3):TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  if(S.li===2&&Math.random()<.3){const f=fresh(JS,f=>f[0]);$('big').textContent='🛕';q=`${f[0]}: in which Indian state?`;a=f[1];o=shuffle([a,...shuffle([...new Set(JS.map(x=>x[1]))].filter(x=>x!==a)).slice(0,3)])}
  else if(S.li===2&&Math.random()<.2){const f=fresh(STATES,f=>f[0]);$('big').textContent='🇮🇳';q=`What is the capital of ${f[0]}?`;a=f[1];o=shuffle([a,...shuffle(STATES.filter(x=>x!==f)).slice(0,3).map(x=>x[1])])}
  else{const f=fresh(Math.random()<.55?(S.li===1?BK.slice(0,5):GR.slice(0,5)):(S.li===1?BK:GR),f=>f[1]);$('big').textContent=f[0];q=f[1];a=f[2];o=shuffle([f[2],...f[3]])}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, that's ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little traveller!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'hop':'hops'} flown.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
