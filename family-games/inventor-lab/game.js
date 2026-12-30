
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
const TD=[['What do we ring when we enter the temple?','🔔',['🍌','🧦'],'the bell'],['What do we light for the aarti?','🪔',['🥄','🪁'],'a lamp'],['What do we count the Navkar Mantra on?','📿',['🍞','🎈'],'a mala'],
 ['What holds the water for the puja?','🏺',['🔨','🧸'],'a kalash'],['What do we read Jain stories in?','📚',['🛁','⚽'],'a book'],['What tells us when it is time for samayika?','⏰',['🍎','🧤'],'a clock'],
 ['What do we write our pathshala notes with?','✏️',['🥕','🎺'],'a pencil'],['What keeps the rain off on the way to the temple?','☂️',['🍦','🪀'],'an umbrella'],['What helps us read tiny old writing in a manuscript?','🔍',['🧃','🚲'],'a magnifying glass']];
const PAIRS=[['Rishabhdev, the first Tirthankara','Mahavira, the 24th Tirthankara'],['Parshvanath','Mahavira'],['Mahavira','Acharya Hemachandra'],['Palm-leaf Jain manuscripts','Printed Jain books'],['Gyan Chaupar, the Indian game of good and bad deeds','Modern snakes and ladders'],
 ['The Bahubali statue at Shravanabelagola','The Ranakpur temple'],['The Vimal Vasahi temple at Dilwara','The Ranakpur temple'],['The wheel','The bicycle'],['The candle','The electric light bulb']];
const GP=[['The Navkar Mantra','Acharya Hemachandra’s grammar'],['Paper','The printing press'],['The Bahubali statue at Shravanabelagola','The Statue of Ahimsa at Mangi-Tungi'],['The magnetic compass','The telescope'],['The steam engine','The electric light bulb'],['The telescope','The telephone']];
const BK=[['Who made the first powered aeroplane flight, in 1903?','The Wright brothers',['Thomas Edison','Isaac Newton','Marie Curie']],['Who is famous for inventing a printing press with movable metal type, around 1440?','Johannes Gutenberg',['Galileo Galilei','Leonardo da Vinci','Charles Darwin']],
 ['Who is usually credited with inventing the telephone?','Alexander Graham Bell',['Albert Einstein','Louis Pasteur','James Watt']],['What did Alexander Fleming discover in 1928?','Penicillin, the first antibiotic',['Electricity','The telephone','Gravity']],
 ['Who invented the World Wide Web in 1989?','Tim Berners-Lee',['Steve Jobs','Bill Gates','Charles Babbage']]];
const GR=[['About 50 years before Fibonacci, which Jain scholar described the number pattern 1, 2, 3, 5, 8, 13, where each number is the sum of the two before?','Acharya Hemachandra',['Aryabhata','Brahmagupta','Bhaskara']],
 ['What is a gyan bhandar, like the famous ones at Jaisalmer and Patan?','A Jain library that keeps old manuscripts safe',['A temple kitchen','A Jain school for monks','A storeroom for rice']],
 ['The Kalpa Sutra, read during Paryushan, is famous for what in its old manuscripts?','Beautiful miniature paintings',['Pop-up pictures','Maps of Europe','Pressed flowers']],
 ['Which 9th-century Jain mathematician wrote the Ganita Sara Sangraha?','Mahaviracharya',['Hemachandra','Kundakunda','Umasvati']],
['Chess grew from which ancient Indian game?','Chaturanga',['Pachisi','Kabaddi','Kho-kho']],['Snakes and ladders began in India as a game about what?','Good and bad actions, karma, on the way to moksha',['Farming and harvests','Train journeys','Counting money']],
 ['Which ancient Indian surgeon described operations, including rebuilding a nose?','Sushruta',['Aryabhata','Panini','Kalidasa']],['The English word “shampoo” comes from the Hindi word for what?','Pressing or massaging',['Soap','Water','Hair']],
 ['A Filipino inventor, Roberto del Rosario, patented which sing-along machine in 1975?','A karaoke sing-along system',['The radio','The television','The microwave']],['Which Filipino businessman made the yo-yo hugely popular in the USA in the 1920s?','Pedro Flores',['José Rizal','Manny Pacquiao','Andrés Bonifacio']],
 ['Filipino doctor Fe del Mundo designed an incubator for newborn babies made from what?','Bamboo',['Gold','Glass bottles','Stone']],['Where were the first diamonds mined, long before anywhere else?','India',['Brazil','Australia','Canada']],
 ['Jains made their own versions of snakes and ladders. What did the top of the board stand for?','Moksha, freedom of the soul',['A king’s palace','A treasure chest','The ocean']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'inventor-lab-1',name:'Jain inventions and ideas',
  levels:['What do we use?','Which came first?','Jain scholars and inventors'],
  sub:s=>s.prog>=GOAL?'Your family’s invention shelf is full':'Every right answer adds an invention to the family shelf',
  tally:s=>s.prog>=GOAL?`Your family collected ${s.prog} inventions`:s.prog?`${s.prog} of ${GOAL} inventions collected`:'Who’ll add the first invention?',
  learn:`<ul><li><b>Little one</b> picks the thing we use for a job, like the bell we ring at the temple or the mala we count the Navkar on.</li><li><b>Big kid</b> decides which came first, like Rishabhdev or Mahavira, Dilwara or Ranakpur, and matches famous inventors.</li><li><b>Grown-up</b> learns about Jain ideas and inventions: Hemachandra’s number pattern, the gyan bhandar libraries, the paintings of the Kalpa Sutra, Mahaviracharya’s maths and Gyan Chaupar, the game that became snakes and ladders.</li></ul>
<p>Acharya Hemachandra described the pattern 1, 2, 3, 5, 8, 13 around 1150, about 50 years before Fibonacci. Jain gyan bhandars, like those at Jaisalmer and Patan, have kept palm-leaf and paper manuscripts safe for hundreds of years.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200"><rect x="40" y="70" width="220" height="10" fill="#8a6a4a"/><rect x="40" y="140" width="220" height="10" fill="#8a6a4a"/>';
  const I=['💡','⚙️','🔭','📻','🚲','⏰','📱','🔦'];for(let i=0;i<8;i++){const x=70+(i%4)*55,y=i<4?64:134;h+=`<text x="${x}" y="${y}" font-size="30" text-anchor="middle" opacity="${i<k?1:.15}">${I[i]}</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[0]);o=shuffle([f[1],...f[2]]);S.q={ans:f[1],opts:o,f};$('ask').innerHTML=esc(f[0]);$('big').textContent='🤔';say(f[0]);setOpts(o,'three','em');return}
  const r=Math.random();
  if(S.li===1&&r<.55||S.li===2&&r<.35){const f=fresh(S.li===1?PAIRS:GP,f=>f[0]);a=f[0];q='Which came first?';$('big').textContent='⏳';o=shuffle([f[0],f[1]])}
  else{const f=fresh(S.li===1?BK.concat([GR[4],GR[12]]):(Math.random()<.55?GR.slice(0,4).concat([GR[5],GR[12]]):GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);$('big').textContent=S.li===1?'🧑‍🔬':'🌏'}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! We use ${q.f[3]}.`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Clever inventor!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'invention':'inventions'} collected.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
