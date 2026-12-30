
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
// rough weights in grams, only used to decide which is heavier
const W=[['🍉','watermelon',3000],['🎃','pumpkin',2500],['🥥','coconut',700],['🍍','pineapple',1200],['🥭','mango',250],['🍎','apple',150],['🍋','lemon',60],['🍓','strawberry',12],['🌶️','chilli',5],['🍇','grape',5],['🫛','pea pod',4]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function jug(ml,cap){const H=180,top=20,y=top+H*(1-ml/cap);let h=`<svg viewBox="0 0 160 220" aria-label="A measuring jug"><path d="M40 20h80v190a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z" fill="#eef8ff" stroke="#6a8aa0" stroke-width="3"/><path d="M120 50q30 0 30 40t-30 40" fill="none" stroke="#6a8aa0" stroke-width="6"/>`;
  h+=`<rect x="42" y="${y}" width="76" height="${top+H-y+8}" fill="#7ac8f0" opacity=".8"/>`;const step=cap/8;
  for(let v=step;v<=cap;v+=step){const ty=top+H*(1-v/cap),major=v%(cap/4)===0;h+=`<path d="M40 ${ty}h${major?18:10}" stroke="#33200e" stroke-width="2"/>`+(major?`<text x="62" y="${ty+4}" font-size="11" font-weight="800" fill="#33200e">${v}</text>`:'')}
  return h+'<text x="80" y="214" font-size="10" text-anchor="middle" fill="#33200e">ml</text></svg>'}
function scale(a,b){const ha=a[2]>b[2];const tilt=ha?8:-8;return `<svg viewBox="0 0 240 170"><path d="M120 150V60" stroke="#8a6a3a" stroke-width="8"/><rect x="80" y="148" width="80" height="12" rx="4" fill="#8a6a3a"/><g transform="rotate(${tilt} 120 60)"><path d="M30 60h180" stroke="#8a6a3a" stroke-width="6"/><path d="M30 60l-16 40h32zM210 60l-16 40h32z" fill="none" stroke="#8a6a3a" stroke-width="2"/>
<ellipse cx="30" cy="100" rx="26" ry="6" fill="#d9b06a"/><ellipse cx="210" cy="100" rx="26" ry="6" fill="#d9b06a"/><text x="30" y="96" font-size="34" text-anchor="middle">${a[0]}</text><text x="210" y="96" font-size="34" text-anchor="middle">${b[0]}</text></g></svg>`}
const JG=[['What is ayambil?','A day of one plain meal, cooked without oil, spices, milk or sugar',['A sweet made at Diwali','A drink of hot milk','A feast for the whole town']],
 ['During Paryushan, many Jains also stop eating which food?','Green leafy vegetables',['Rice','Lentils','Wheat rotis']],
 ['Jain cooks often use raw banana in place of which vegetable?','Potato',['Tomato','Cucumber','Pumpkin']],
 ['Which spice is often used in Jain cooking to give the flavour that onion and garlic usually add?','Asafoetida (hing)',['Cinnamon','Saffron','Black pepper']],
 ['Why do many Jains not eat food that has been kept overnight?','Tiny living beings can grow in it',['It loses its colour','It is too cold','It costs more']]];
const QS=[['Which of these do many Jains not eat because it grows under the ground?','Potato',['Tomato','Cucumber','Okra']],
 ['Why do many Jains avoid onions, garlic and potatoes?','Digging them up harms many tiny living beings in the soil and kills the whole plant',['They are too spicy','They are hard to cook','They are too expensive']],
 ['Dadi sieves her flour before she uses it. Why?','To check for tiny insects and move them safely away',['To make it heavier','To change its colour','To make it smell sweet']],
 ['Which of these is a Jain-friendly snack made without onion or garlic?','Dhokla',['Onion pakora','Garlic naan','Aloo tikki']],
 ['Which is heavier: 1 kg of rice or 1 kg of cotton?','They weigh the same',['The rice','The cotton','It depends on the bag']],
 ['How many grams are in a kilogram?','1,000',['100','10','10,000']],['How many millilitres are in a litre?','1,000',['100','500','10']],
 ['Which would you measure in millilitres?','Milk for chai',['A sack of flour','The length of a table','A day’s time']],['Which would you weigh in kilograms?','A sack of rice',['A single grain of rice','A cup of tea','A pinch of salt']]];
const G={key:'dadi-kitchen-1',name:'Dadi’s Jain kitchen',
  levels:['Which is heavier?','Jugs, grams and litres','Scale Dadi’s Jain recipes'],
  sub:s=>s.prog>=GOAL?'Dadi says the family meal is ready!':'Every right answer adds a dish to the family meal',
  tally:s=>s.prog>=GOAL?`Your family cooked ${s.prog} dishes`:s.prog?`${s.prog} of ${GOAL} dishes cooked`:'Who’s helping Dadi first?',
  learn:`<ul><li><b>Little one</b> looks at the kitchen scale and picks which food is heavier. The heavier side goes down.</li>
<li><b>Big kid</b> reads a measuring jug, changes between grams and kilograms, and learns the Jain kitchen ways: no root vegetables like potato and onion, and sieving flour to keep tiny insects safe.</li>
<li><b>Grown-up</b> scales Dadi’s recipes, works out costs, plans cooking so the family eats before sunset, and answers questions on ayambil, Paryushan food and Jain swaps like raw banana for potato and hing for onion and garlic.</li></ul>
<p>To scale a recipe, find the amount for one person, then multiply. A recipe for 4 that needs 200 g of dal needs 50 g a person, so 300 g for 6.</p>
<p>Jain food follows ahimsa: harm as few living beings as possible. That is why many Jains avoid root vegetables, eat before sunset and do not keep cooked food overnight.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6),E=['🍛','🫓','🥘','🍚','🥗','🍮'];let h=`<svg viewBox="0 0 300 220"><rect x="20" y="150" width="260" height="14" rx="4" fill="#8a5a2a"/><path d="M40 164v46M260 164v46" stroke="#8a5a2a" stroke-width="8"/>`;
  for(let i=0;i<6;i++){const x=50+i*40;h+=`<ellipse cx="${x}" cy="146" rx="18" ry="5" fill="#ddd"/>`+(i<k?`<text x="${x}" y="142" font-size="28" text-anchor="middle">${E[i]}</text>`:'')}
  h+='<text x="150" y="90" font-size="60" text-anchor="middle">👵</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab){$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
const G1=n=>n.toLocaleString('en-IN');
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let x,y;do{x=pick(W);y=pick(W)}while(x===y||Math.max(x[2],y[2])/Math.min(x[2],y[2])<3);const pair=[x,y];a=x[2]>y[2]?x[1]:y[1];S.q={ans:a,opts:[x[1],y[1]]};
    $('ask').innerHTML='Which is heavier?';$('big').innerHTML=scale(x,y);say(`Which is heavier, the ${x[1]} or the ${y[1]}?`);setOpts([x[1],y[1]],z=>`<b>${W.find(w=>w[1]===z)[0]}</b>${z}`);return}
  if(S.li===1){const r=Math.random();
    if(r<.3){const cap=pick([400,1000,2000]),stp=cap/8,ml=stp*ri(1,7);a=`${ml} ml`;q='How much water is in the jug?';$('big').innerHTML=jug(ml,cap);o=[a,`${ml+stp} ml`,`${Math.max(stp,ml-stp)} ml`,`${ml*2} ml`]}
    else if(r<.42){const cap=1000,ml=125*ri(1,7);a=`${1000-ml} ml`;q='How much more water do we need to make 1 litre?';$('big').innerHTML=jug(ml,cap);o=[a,`${ml} ml`,`${1000-ml+125} ml`,`${Math.abs(500-ml)||250} ml`]}
    else if(r<.56){const g=pick([250,500,750,1500,2000,2500,3000]);if(Math.random()<.5){a=`${g/1000} kg`;q=`How many kilograms is ${G1(g)} g?`;o=[a,`${g/100} kg`,`${g/10} kg`,`${g} kg`]}else{a=`${G1(g)} g`;q=`How many grams is ${g/1000} kg?`;o=[a,`${G1(g/10)} g`,`${G1(g*10)} g`,`${G1(g/100)} g`]}}
    else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}}
  else if(Math.random()<.25){const f=pick(JG.filter(x=>x[0]!==S.lastQ));S.lastQ=f[0];q=f[0];a=f[1];o=[f[1],...f[2]]}
  else{const r=Math.random();
    if(r<.3){const per=pick([25,40,50,60,75]),from=pick([2,4,6]),to=pick([3,5,8,10,12]);if(to===from)return next();const it=pick(['dal','rice','flour for rotis','besan for dhokla']);a=`${per*to} g`;q=`Dadi’s recipe needs ${per*from} g of ${it} for ${from} people. How much for ${to} people?`;o=[a,`${per*from+to} g`,`${per*from*to} g`,`${per*(to+1)} g`]}
    else if(r<.45){const f=pick([[3,4],[1,2],[2,3],[1,3]]),k=pick([2,3]);const num=f[0]*k,den=f[1];const g=(x,y)=>y?g(y,x%y):x,gg=g(num,den),N=num/gg,Dn=den/gg;a=Dn===1?`${N} ${N===1?'cup':'cups'}`:N>Dn?`${Math.floor(N/Dn)} ${N%Dn}/${Dn} cups`:`${N}/${Dn} cup`;
      q=`A recipe needs ${f[0]}/${f[1]} cup of milk. How much for ${k===2?'double':'triple'} the recipe?`;o=[a,`${f[0]+k}/${f[1]} cup`,`${f[0]}/${f[1]*k} cup`,`${k} cups`]}
    else if(r<.6){const pk=pick([80,120,160,200]),g=pick([250,500,750]);a=`₹${pk*g/1000}`;q=`Toor dal costs ₹${pk} a kilogram. How much for ${g} g?`;o=[a,`₹${pk*g/100}`,`₹${pk-g/10}`,`₹${pk/2+10}`]}
    else if(r<.75){const start=pick([4,5,6]),cook=pick([25,35,40,45,50]);const sunset=pick(['6:00','6:15','6:30']);const [sh,sm]=sunset.split(':').map(Number);const tot=sh*60+sm-cook-15;const hh=Math.floor(tot/60),mm=tot%60;a=`${hh}:${String(mm).padStart(2,'0')} pm`;
      q=`Dinner takes ${cook} minutes to cook and 15 minutes to serve, and the family eats before sunset at ${sunset} pm. What is the latest time to start cooking?`;const f=v=>`${Math.floor(v/60)}:${String(v%60).padStart(2,'0')} pm`;o=[a,f(tot+15),f(tot-15),f(sh*60+sm-cook)]}
    else if(r<.88){const n=pick([24,30,36,48,60]),b=pick([4,6]);if(n%b)return next();a=String(n/b);q=`Dadi makes ${n} laddoos and packs ${b} in each box. How many boxes does she fill?`;o=[a,String(n/b+2),String(n-b),String(n*b)]}
    else{const ml=pick([150,200,250]),c=pick([6,8,10]);a=`${ml*c/1000} litres`;q=`Each cup of chai is ${ml} ml. How much milk-and-water mix for ${c} cups?`;o=[a,`${ml*c} litres`,`${ml*c/100} litres`,`${c} litres`]}}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,z=>esc(z))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Look at which side goes down!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${q.ans} is heavier!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super helper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'dish':'dishes'} added to the family meal.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
