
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
const YES='🧲 It sticks',NO='❌ It won’t stick';
const TD=[['📎','a paper clip',1],['🧷','a safety pin',1],['🔩','an iron bolt',1],['🗝️','an old iron key',1],['🔔','a brass temple bell',0],['🏺','a copper kalash',0],['🪔','a clay lamp',0],['🌼','a marigold',0],['📿','a wooden mala',0],['🍚','some rice',0],['🥥','a coconut',0],['🪶','a peacock feather',0]];
const MAG=['an iron nail','a steel paper clip','an iron frying pan','a steel safety pin'];
const NON=['a brass temple bell','a copper kalash','an aluminium drink can','a plastic ruler','a wooden block','a rubber band','a gold ring','a copper wire','a glass marble','a cotton shirt','a silver spoon','aluminium foil'];
const PULL='Pull together',PUSH='Push apart';
const BK=[['Jain teachers say karma sticks to the soul because of passions like anger and greed, the way dust sticks to what?','An oily cloth',['A dry stone','Running water','A glass window']],
 ['In Jain teaching, the inflow of karma towards the soul, like iron drawn to a magnet, is called what?','Asrava',['Samvara','Nirjara','Moksha']],
['Which metal do magnets pull most strongly?','Iron',['Aluminium','Copper','Gold']],['Where is a bar magnet’s pull strongest?','At its two ends, the poles',['In the middle','Everywhere the same','Nowhere']],
 ['Which way does a compass needle point?','North',['East','Down','Wherever you walk']],['Can a magnet pull a paper clip through a sheet of paper?','Yes, magnetism passes through paper',['No, paper blocks it','Only if the paper is wet','Only in the dark']],
 ['What are the two ends of a magnet called?','North pole and south pole',['Top and bottom','Left and right','Plus and minus']]];
const GR=[['In Jain teaching, stopping new karma from flowing in to the soul is called what?','Samvara',['Asrava','Bandha','Ajiva']],
 ['In Jain teaching, shedding karma already stuck to the soul, through fasting and meditation, is called what?','Nirjara',['Asrava','Samvara','Bandha']],
 ['Jain teaching says two feelings pull karma to the soul, like a magnet’s pull and push. What are they?','Raga and dvesha, attachment and aversion',['Hunger and thirst','Heat and cold','Day and night']],
 ['Which of these is the Jain word for the binding of karma to the soul?','Bandha',['Moksha','Samvara','Jiva']],
['Why does a compass point north?','Earth itself acts like a giant magnet',['The sun pulls the needle','The moon pulls the needle','The wind turns it']],
 ['Where were magnetic compasses first used?','China',['Greece','Egypt','Peru']],['What is lodestone?','A rock that is naturally magnetic',['A rock that glows','A stone that floats','A crystal that sings']],
 ['How do you make an electromagnet?','Pass electric current through a coil of wire',['Rub a magnet with wool','Freeze a nail','Paint metal red']],
 ['What makes the colourful auroras, the northern and southern lights?','Particles from the sun hitting Earth’s magnetic field',['Moonlight on ice','Fireworks','Light from cities']],
 ['How do maglev trains float above the track?','Powerful magnets lift and push them',['Air jets','Tiny wheels','Balloons on the roof']],
 ['What happens to a magnet if you heat it a lot?','It loses its magnetism',['It gets stronger','It turns into gold','It splits in two']],
 ['Which animals are thought to use Earth’s magnetic field to find their way?','Sea turtles and homing pigeons',['Cats and dogs','Earthworms and snails','Goldfish and hamsters']],
 ['Is Earth’s magnetic north pole in exactly the same place as the geographic North Pole?','No, and it slowly moves',['Yes, always','It is at the equator','It is in India']],
 ['Which hospital scanner uses very strong magnets to see inside the body?','MRI scanner',['X-ray machine','Thermometer','Stethoscope']],
 ['If you cut a bar magnet in half, what do you get?','Two smaller magnets, each with a north and a south pole',['One north magnet and one south magnet','Two pieces of plain metal','Nothing, it shatters']]];
function bar(x,nLeft){const a=nLeft?['N','#e53935']:['S','#1e66d0'],b=nLeft?['S','#1e66d0']:['N','#e53935'];
  return `<rect x="${x}" y="40" width="80" height="44" rx="6" fill="${a[1]}"/><rect x="${x+80}" y="40" width="80" height="44" rx="6" fill="${b[1]}"/><rect x="${x+74}" y="40" width="12" height="44" fill="${b[1]}"/><text x="${x+40}" y="72" font-size="28" font-weight="800" fill="#fff" text-anchor="middle" font-family="Nunito,sans-serif">${a[0]}</text><text x="${x+120}" y="72" font-size="28" font-weight="800" fill="#fff" text-anchor="middle" font-family="Nunito,sans-serif">${b[0]}</text>`}
function pair(l,r){return `<svg viewBox="0 0 400 124" aria-label="two magnets">${bar(10,l)}${bar(230,r)}<text x="200" y="112" font-size="22" text-anchor="middle">❓</text></svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'magnet-magic-1',name:'Karma magnets',
  levels:['Will it stick?','Poles and metals','The magnetic Earth and karma'],
  sub:s=>s.prog>=GOAL?'Your family’s super magnet is full of paper clips':'Every right answer pulls a paper clip onto the family’s super magnet',
  tally:s=>s.prog>=GOAL?`Your family collected ${s.prog} paper clips`:s.prog?`${s.prog} of ${GOAL} paper clips collected`:'Who’ll pick up the first paper clip?',
  learn:`<p>Jain teachers explain karma with a picture we can test: karma particles are drawn to the soul and stick to it, the way iron is drawn to a magnet or dust sticks to an oily cloth. Anger, pride, deceit and greed make the soul “sticky”.</p>
<ul><li><b>Little one</b> guesses whether a magnet will pick something up, from a paper clip to a brass temple bell, which it won’t.</li><li><b>Big kid</b> learns that opposite poles pull together and matching poles push apart, that magnets pull iron and steel but not brass, copper, wood or rice, and what asrava means.</li>
<li><b>Grown-up</b> learns about Earth’s magnetic field, compasses and electromagnets, and the Jain words for karma flowing in (asrava), binding (bandha), being stopped (samvara) and being shed (nirjara).</li></ul>
<p>Try it at home: a fridge magnet will pick up a steel paper clip, but not a brass bell or a copper pot.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 220"><path d="M90 30h40v90a20 20 0 0 0 40 0V30h40v90a60 60 0 0 1-120 0Z" fill="#e53935"/><rect x="90" y="30" width="40" height="24" fill="#cfd3dc"/><rect x="170" y="30" width="40" height="24" fill="#cfd3dc"/>';
  for(let i=0;i<10;i++){const x=70+(i%5)*40,y=196+(i<5?0:-14);h+=`<text x="${x}" y="${y}" font-size="20" text-anchor="middle" opacity="${i<k?1:.18}">📎</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:100,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?YES:NO;S.q={ans:a,opts:[YES,NO],f};$('ask').innerHTML=`Will the magnet pick up ${esc(f[1])}?<small>Things from the temple and home</small>`;$('big').textContent=f[0];say(`Will the magnet pick up ${f[1]}?`);setOpts([YES,NO],'big');return}
  const r=Math.random();
  if(S.li===1&&r<.4||S.li===2&&r<.15){const l=Math.random()<.5,rr=Math.random()<.5,facing1=l?'S':'N',facing2=rr?'N':'S';a=facing1===facing2?PUSH:PULL;q=`The ${facing1==='N'?'north':'south'} end faces the ${facing2==='N'?'north':'south'} end. What happens?`;$('big').innerHTML=pair(l,rr);o=[PULL,PUSH]}
  else if(S.li===1&&r<.7||S.li===2&&r<.3){a=pick(MAG);q='Which one will a magnet pick up?';o=shuffle([a,...shuffle(NON).slice(0,3)])}
  else{const f=fresh(S.li===1?BK:(Math.random()<.45?GR.slice(0,4):GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Hmm, it is made of metal. Try again!':'Hmm, magnets don’t pull that. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<7?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Click! The magnet picks it up!':'Right! The magnet can’t pick that up.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Magnet master!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'paper clip':'paper clips'} collected.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
