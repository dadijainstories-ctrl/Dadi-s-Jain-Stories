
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
const FV=[['🍎','apple','Fruit'],['🍌','banana','Fruit'],['🍇','grapes','Fruit'],['🍉','watermelon','Fruit'],['🍊','orange','Fruit'],['🥭','mango','Fruit'],['🍍','pineapple','Fruit'],['🍓','strawberry','Fruit'],
 ['🥦','broccoli','Vegetable'],['🥬','spinach','Vegetable'],['🫑','capsicum','Vegetable'],['🥒','cucumber','Vegetable'],['🫛','peas','Vegetable']];
const GRP={g:['🌾','Grains'],p:['🫘','Pulses and nuts'],d:['🥛','Dairy'],f:['🥗','Fruit and veg']};
const FOOD=[['🫓','Roti','g'],['🍚','Rice','g'],['🥣','Poha','g'],['🥘','Dal','p'],['🫘','Rajma','p'],['🥜','Peanuts','p'],['🥛','Milk','d'],['🧀','Paneer','d'],['🥛','Chaas','d'],
 ['🥬','Spinach','f'],['🥒','Cucumber','f'],['🫑','Capsicum','f'],['🍎','Apple','f'],['🥭','Mango','f'],['🍌','Banana','f']];
const JUNK=[['🍭','Lollipop'],['🍩','Doughnut'],['🍟','Chips'],['🍬','Toffee']];
const QS=[['Many Jains avoid root vegetables like potatoes, onions and carrots. Why?','Digging them up kills the whole plant and many tiny creatures in the soil',['They are too expensive','They taste bitter','They grow too slowly']],
 ['Why do many Jains finish eating before sunset?','To avoid harming tiny creatures that come out at night, and to rest the body',['Because shops close','Because food is cold at night','To save electricity']],
 ['Why do Jains avoid honey?','Collecting it harms bees',['It is too sweet','It is too sticky','It comes from flowers']],
 ['What is the Jain practice of not eating after sunset often called?','Chauvihar',['Ekasana','Upvas','Samayik']],
 ['Which food is a good source of protein in a vegetarian thali?','Dal',['White rice','Cucumber','Sugar']],
 ['Which of these is rich in calcium for strong bones?','Milk',['Apple','Rice','Cucumber']],
 ['Which Indian fruit is famous for being very rich in vitamin C?','Amla, the Indian gooseberry',['Banana','Chikoo','Coconut']],
 ['What does fibre in whole grains and vegetables help with?','Digestion, keeping the gut healthy',['Growing taller overnight','Seeing in the dark','Making hair curly']],
 ['Which vitamin does our skin make in sunlight?','Vitamin D',['Vitamin A','Vitamin C','Vitamin K']],
 ['Why do many Jain families drink filtered or boiled water?','To avoid harming tiny living things in water, and for health',['Because it tastes sweeter','To make it colder','Because it is cheaper']],
 ['Which drink is the healthiest choice when you’re thirsty?','Water',['Fizzy drink','Packaged juice with added sugar','Energy drink']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'thali-time-1',name:'Thali time',
  levels:['Fruit or vegetable?','Build a balanced thali','Food facts and Jain food'],
  sub:s=>s.prog>=GOAL?'Your family feast is ready. Time to eat!':'Every right answer adds a bowl to the family feast',
  tally:s=>s.prog>=GOAL?`Your family served ${s.prog} bowls`:s.prog?`${s.prog} of ${GOAL} bowls served`:'Who’s cooking first?',
  learn:`<ul><li><b>Little one</b> sorts fruits from vegetables.</li><li><b>Big kid</b> builds a balanced thali with one food from each group: grains, pulses and nuts, dairy, and fruit and vegetables. Junk food costs a heart.</li>
<li><b>Grown-up</b> answers questions on what foods give us and on Jain food habits.</li></ul>
<p>Jain food habits come from <b>ahimsa</b>, causing as little harm as possible. Many Jains are vegetarian, avoid root vegetables like potatoes, onions and garlic because digging them up harms the whole plant and the creatures in the soil, avoid honey, drink filtered or boiled water, and finish eating before sunset (<b>chauvihar</b>). Families follow these in different ways.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8),E=['🫓','🍚','🥘','🧀','🥬','🥛','🥭','🍌'];let h=`<svg viewBox="0 0 300 220"><ellipse cx="150" cy="116" rx="132" ry="96" fill="#c9c9c9"/><ellipse cx="150" cy="112" rx="120" ry="86" fill="#e4e4e4"/>`;
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=150+Math.cos(a)*84,y=112+Math.sin(a)*56;h+=`<circle cx="${x}" cy="${y}" r="22" fill="#fff"/>`+(i<k?`<text x="${x}" y="${y+10}" font-size="26" text-anchor="middle">${E[i]}</text>`:'')}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:120,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['item','thali','foods','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o){$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;['item','thali','foods','opts'].forEach(k=>$(k).innerHTML='');
  if(S.li===0){let f;do f=pick(FV);while(f[1]===S.last);S.last=f[1];S.q={ans:f[2],opts:['Fruit','Vegetable'],it:f};$('ask').innerHTML='Is it a fruit or a vegetable?';$('item').innerHTML=`${f[0]}<span>${f[1]}</span>`;setOpts(['Fruit','Vegetable']);say(`${f[1]}. Fruit or vegetable?`);return}
  if(S.li===1){const pickG=g=>shuffle(FOOD.filter(x=>x[2]===g)).slice(0,2);const foods=shuffle([...pickG('g'),...pickG('p'),...pickG('d'),...pickG('f').slice(0,1),...shuffle(JUNK).slice(0,S.right>2?3:2).map(j=>[j[0],j[1],'j'])]);
    S.th={};S.foods=foods;$('ask').innerHTML='Build a balanced thali<small>One food from each group. Skip the junk!</small>';
    $('thali').innerHTML=Object.keys(GRP).map(g=>`<div class="bowl" data-g="${g}"><span><b>${GRP[g][0]}</b>${GRP[g][1]}</span></div>`).join('');
    $('foods').innerHTML=foods.map((f,i)=>`<button class="fd" data-i="${i}"><b>${f[0]}</b>${esc(f[1])}</button>`).join('');$('foods').querySelectorAll('.fd').forEach(b=>b.onclick=()=>pickF(+b.dataset.i,b));return}
  const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);S.q={ans:f[1],opts:shuffle([f[1],...f[2]])};$('ask').innerHTML=f[0];setOpts(S.q.opts)}
function pickF(i,b){if(!S||S.lock||K.mode!=='play'||S.li!==1)return;const f=S.foods[i];
  const nope=m=>{b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.toast(m,1300)};
  if(f[2]==='j'){S.lives--;S.streak=0;K.bad();nope(`${f[1]} is a treat, not a meal`);b.classList.add('used');hud();if(S.lives<=0){S.lock=1;setTimeout(finish,900)}return}
  if(S.th[f[2]]){K.fx([0,-3],'sine',.07);nope(`You already have ${GRP[f[2]][1].toLowerCase()}. Pick another group`);return}
  S.th[f[2]]=f;b.classList.add('used');const bw=$('thali').querySelector(`[data-g="${f[2]}"]`);bw.classList.add('full');bw.innerHTML=`<span><b>${f[0]}</b>${esc(f[1])}</span>`;K.fx([7],'sine',.07);
  if(Object.keys(S.th).length===4){S.lock=1;S.right++;S.streak++;const p=20+(S.t-S.t0<10?10:0)+Math.min(15,S.streak*3);S.score+=p;K.great();K.toast(`Balanced thali! +${p}`,1100);hud();setTimeout(()=>{if(S)next()},1300)}}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li===1)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Not quite. A ${q.it[1]} is a ${q.ans.toLowerCase()}.`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! A ${q.it[1]} is a ${q.ans.toLowerCase()}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1200:2600)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super sorting!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'bowl':'bowls'} added to the family feast.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
