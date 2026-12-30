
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
const HI='🤗 Hello!',BYE='👋 Goodbye!';
const TD=[['🛕','You arrive at the temple and see Dadi’s friends',1],['🏫','Pathshala is over and you are going home',0],['🧒','You meet a new friend at the temple',1],['🚗','Your cousins are driving away after Paryushan',0],['🙏','You see the nuns arrive at the upashraya',1],['🛬','Dada has just landed at the airport',1],['🌙','Your friend is going home after playing',0],['📞','You answer a call from Nana',1]];
const GREET=[['Kumusta','Filipino'],['Kem cho','Gujarati'],['Vanakkam','Tamil'],['Sat Sri Akal','Punjabi'],['Bonjour','French'],['Hola','Spanish'],['Konnichiwa','Japanese'],['Ni hao','Mandarin Chinese'],['Jambo','Swahili']];
const THANKS=[['Salamat','Filipino'],['Nandri','Tamil'],['Arigato','Japanese'],['Gracias','Spanish'],['Merci','French'],['Xie xie','Mandarin Chinese']];
const LANGS=[...new Set([...GREET,...THANKS].map(x=>x[1]))];
const MEAN=[['Micchami Dukkadam','May my wrongs be forgiven',['Happy new year','Good morning','Well done']],['Dharmalabh','A blessing from a monk: may you gain dharma',['Good night','Please sit down','See you soon']],
 ['Matthaena vandami','I bow my head to you, said to a monk or nun',['Where is the temple?','I am hungry','Let us play']],['Pranam','A respectful greeting with folded hands',['Goodbye for ever','Thank you for the food','Happy birthday']],
['Salamat','Thank you',['Good morning','Goodbye','Please']],['Magandang umaga','Good morning',['Thank you','Good night','How are you?']],['Kem cho','How are you?',['Goodbye','Thank you','Good night']],
 ['Jai Jinendra','A Jain greeting honouring the Jinas',['Happy birthday','Good night','See you tomorrow']],['Shubh ratri','Good night',['Good morning','Thank you','Hello']],['Paalam','Goodbye',['Hello','Thank you','Please']]];
const GR=[['The Svetambara Jain scriptures, the Agamas, were written in which ancient language?','Ardhamagadhi Prakrit',['Latin','Classical Chinese','Old English']],
 ['The Tattvartha Sutra, accepted by all Jains, was written in Sanskrit by which teacher?','Umasvati',['Hemachandra','Manatunga','Kundakunda']],
 ['The Tamil epic Silappatikaram is traditionally said to be written by Ilango Adigal. What was he?','A Jain monk, once a prince',['A sea captain','A Mughal emperor','A British officer']],
 ['Pampa, who wrote an Adipurana about Rishabhdev in 941 CE, is called the first great poet of which language?','Kannada',['Marathi','Bengali','Punjabi']],
['How many languages are listed in India’s Constitution as scheduled languages?','22',['2','10','100']],['What are the two official languages of the Philippines?','Filipino and English',['Spanish and English','Cebuano and Tagalog','Filipino and Spanish']],
 ['About how many languages are spoken across the Philippines?','More than 100',['Exactly 2','About 10','About 1,000']],['Which language is widely spoken in the Visayas and Mindanao?','Cebuano (Bisaya)',['Marathi','Tamil','Japanese']],
 ['The Filipino word “kutsara” (spoon) comes from which language?','Spanish',['Hindi','Chinese','English']],['Which English word comes from Hindi?','Jungle',['Castle','Window','Garden']],
 ['Which language has the most native speakers in the world?','Mandarin Chinese',['English','Spanish','French']],['What is the official language of Maharashtra, where Pune is?','Marathi',['Gujarati','Bengali','Tamil']],
 ['At the end of Paryushan, Jains say “Micchami Dukkadam” to everyone. What does it ask?','That any harm they have done be forgiven',['For a gift','For good weather','For a holiday']],
 ['The English word “bungalow” comes from an Indian word meaning what?','A house in the Bengal style',['A boat','A garden','A temple']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'hello-world-1',name:'Jai Jinendra: greetings and languages',
  levels:['Hello or goodbye?','Greetings around the world','Jain languages and words'],
  sub:s=>s.prog>=GOAL?'Your family has said hello all around the world':'Every right answer sends a hello to a new friend somewhere in the world',
  tally:s=>s.prog>=GOAL?`Your family sent ${s.prog} hellos`:s.prog?`${s.prog} of ${GOAL} hellos sent`:'Who’ll send the first hello?',
  learn:`<ul><li><b>Little one</b> decides whether to say hello or goodbye, at the temple, after pathshala or when the nuns arrive.</li><li><b>Big kid</b> matches greetings to their languages and learns Jain greetings: Jai Jinendra, Micchami Dukkadam, Matthaena vandami to a monk or nun, and the monk’s blessing, Dharmalabh.</li>
<li><b>Grown-up</b> learns about the languages of India and the Philippines and of Jain writing: the Ardhamagadhi Prakrit of the Agamas, Umasvati’s Sanskrit Tattvartha Sutra, and Jain poets in Tamil and Kannada.</li></ul>
<p>Jains greet each other with “Jai Jinendra”, honouring the Jinas. At the end of Paryushan they say “Micchami Dukkadam”, asking forgiveness for any harm they may have done.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 220"><circle cx="150" cy="115" r="80" fill="#64b5f6"/><path d="M110 70q30-10 40 20t-20 40q-30 0-20-60zM170 110q30-10 40 10t-20 50q-30-10-20-60z" fill="#81c784"/>';
  const W=['Namaste','Kumusta','Hola','Salamat','Bonjour','Vanakkam','Jai Jinendra','Kem cho'];for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=150+112*Math.cos(a),y=115+92*Math.sin(a);h+=`<text x="${x}" y="${y}" font-size="12" font-weight="800" text-anchor="middle" fill="${i<k?'#1d6b45':'#c7ddd1'}" font-family="Nunito,sans-serif">${W[i]}</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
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
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?HI:BYE;S.q={ans:a,opts:[HI,BYE],f};$('ask').innerHTML=esc(f[1])+'. What do you say?';$('big').textContent=f[0];say(f[1]+'. Do you say hello or goodbye?');setOpts([HI,BYE],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.4||S.li===2&&r<.2){const g=Math.random()<.6,f=fresh(g?GREET:THANKS,f=>f[0]);a=f[1];q=g?'This greeting comes from which language?':'This way of saying “thank you” comes from which language?';$('big').innerHTML=`<div class="word">${esc(f[0])}</div>`;say(f[0]);
    o=shuffle([a,...shuffle(LANGS.filter(x=>x!==a)).slice(0,3)])}
  else if(S.li===1&&r<.75){const f=fresh(MEAN,f=>f[0]);a=f[1];q='What does this mean?';$('big').innerHTML=`<div class="word">${esc(f[0])}</div>`;say(f[0]);o=shuffle([a,...f[2]])}
  else{const f=fresh(S.li===1?MEAN:(Math.random()<.5?GR.slice(0,4).concat([GR[12]]):GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);if(S.li===1){q='What does this mean?';$('big').innerHTML=`<div class="word">${esc(f[0])}</div>`}}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Someone is arriving. Try again!':'Someone is leaving. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Hello! Jai Jinendra!':'Goodbye! See you soon!');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Friendly greeter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'hello':'hellos'} sent.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
