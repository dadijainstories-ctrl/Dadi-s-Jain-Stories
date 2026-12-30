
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
function plant(stage,hi,bubble){const c=k=>hi?(hi===k?'glow':'dim'):'';let h=`<svg viewBox="0 0 200 260"><rect x="0" y="180" width="200" height="80" fill="#b08858"/>`;
  h+=`<g class="${c('roots')}"><path d="M100 182q-6 20-24 34M100 182q4 24 0 50M100 182q8 18 26 30M100 200q-10 6-14 18M100 205q10 4 14 16" stroke="#e8d8b8" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
  if(stage===0)h+=`<ellipse cx="100" cy="176" rx="9" ry="6" fill="#8a5a2a"/>`;
  if(stage>=1){const top=stage===1?150:stage===2?110:70;h+=`<g class="${c('stem')}"><path d="M100 182V${top}" stroke="#3a9a3a" stroke-width="7" stroke-linecap="round"/></g>`;
    h+=`<g class="${c('leaves')}"><path d="M100 ${top+24}q-30-14-40 6q24 10 40-6zM100 ${top+40}q30-14 40 6q-24 10-40-6z" fill="#5cc05c"/>${stage>=2?`<path d="M100 ${top+60}q-26-12-36 6q22 8 36-6z" fill="#5cc05c"/>`:''}</g>`;
    if(stage>=3){h+=`<g class="${c('flower')}">${[0,72,144,216,288].map(a=>`<ellipse cx="${100+Math.cos(a*Math.PI/180)*14}" cy="${top+Math.sin(a*Math.PI/180)*14}" rx="11" ry="8" transform="rotate(${a} ${100+Math.cos(a*Math.PI/180)*14} ${top+Math.sin(a*Math.PI/180)*14})" fill="#ff7aa8"/>`).join('')}<circle cx="100" cy="${top}" r="8" fill="#ffcc3a"/></g>`}
    if(stage>=4)h+=`<g class="${c('fruit')}"><circle cx="128" cy="${top+64}" r="10" fill="#ff5a3a"/><path d="M128 ${top+54}v-6" stroke="#3a9a3a" stroke-width="3"/></g>`}
  if(bubble)h+=`<g><path d="M140 30h50v34h-30l-10 10v-10h-10z" fill="#fff" stroke="#13280a" stroke-width="2"/><text x="165" y="56" font-size="22" text-anchor="middle">${bubble}</text></g>`;
  return h+'</svg>'}
const JOBS=[['roots','Roots','soak up water from the soil and hold the plant in place'],['stem','Stem','carries water up from the roots and holds the plant up'],['leaves','Leaves','use sunlight to make food for the plant'],['flower','Flower','makes seeds, with help from bees and butterflies'],['fruit','Fruit','protects the seeds and helps them travel']];
const CYCLE=['Seed','Sprout','Young plant','Flowering plant','Fruit with new seeds'];
const NEEDS=[['💧','water'],['☀️','sunshine']];const WRONG=[['🍭','a lollipop'],['🧸','a teddy'],['📺','television'],['👟','a shoe']];
const QS=[['What gas do plants take in from the air to make food?','Carbon dioxide',['Oxygen','Helium','Steam']],['What gas do plants give out that we breathe?','Oxygen',['Carbon dioxide','Smoke','Nitrogen only']],
 ['What makes leaves green and helps them catch sunlight?','Chlorophyll',['Paint','Water','Sugar']],['What is it called when plants make food from sunlight, water and air?','Photosynthesis',['Evaporation','Digestion','Hibernation']],
 ['How do dandelion seeds travel?','Blown by the wind',['Carried by fish','Rolled by ants','Thrown by people']],['How can coconuts travel to new islands?','Floating on the sea',['Flying','Underground','Carried by bees']],
 ['How do many berry seeds travel?','Eaten by birds and dropped somewhere new',['Blown by wind','Floating on rivers','They never move']],['Which plant is one of the fastest-growing in the world?','Bamboo',['Oak','Cactus','Rose']],
 ['In Jain teaching, how many senses does a plant have?','1, touch',['2, touch and taste','5, like people','None at all']],
 ['Many Jains avoid potatoes and other root vegetables. One reason given is that each one holds countless tiny lives. What is this idea called?','Ananta-kaya',['Ahimsa only','Aparigraha','Samvatsari']],
 ['Why do some Jains pick only fruits and leaves that the plant can spare?','To harm the plant as little as possible',['Because roots taste bad','To save money','Because leaves are heavier']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'garden-grower-1',name:'Garden grower',
  levels:['What does the plant need?','Plant parts and life cycle','Photosynthesis and seeds'],
  sub:s=>s.prog>=GOAL?'Your family garden is in full bloom':'Every right answer grows the family garden',
  tally:s=>s.prog>=GOAL?`Your family grew ${s.prog} plants`:s.prog?`${s.prog} of ${GOAL} plants grown`:'Who’ll plant the first seed?',
  learn:`<ul><li><b>Little one</b> gives a little plant what it asks for, water or sunshine, and watches it grow and flower.</li>
<li><b>Big kid</b> learns the parts of a plant and their jobs, and the life cycle: seed, sprout, young plant, flower, fruit with new seeds.</li>
<li><b>Grown-up</b> answers questions on photosynthesis, how seeds travel and growth maths.</li></ul>
<p>Plants make their own food from sunlight, water and carbon dioxide, and give out oxygen. This is <b>photosynthesis</b>.</p>
<p>In Jain teaching, plants are living beings with one sense, touch. Many Jains avoid root vegetables, because digging them up kills the whole plant and the tiny creatures around it, and because root vegetables are said to hold countless lives (<b>ananta-kaya</b>).</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7);let h='<svg viewBox="0 0 300 200"><rect x="0" y="150" width="300" height="50" fill="#b08858"/>';
  for(let i=0;i<7;i++){const x=30+i*40;if(i<k){h+=`<path d="M${x} 150v-40" stroke="#3a9a3a" stroke-width="4"/><path d="M${x} 130q-14-8-18 4q10 6 18-4z" fill="#5cc05c"/><circle cx="${x}" cy="106" r="9" fill="${['#ff7aa8','#ffcc3a','#b07aff'][i%3]}"/><circle cx="${x}" cy="106" r="3" fill="#fff"/>`}else h+=`<ellipse cx="${x}" cy="148" rx="5" ry="3" fill="#8a5a2a"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:10},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],stage:0};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const need=pick(NEEDS),w=pick(WRONG),other=NEEDS.find(x=>x!==need);o=shuffle([need,w,other]);S.q={ans:need[1],opts:o.map(x=>x[1])};
    $('big').innerHTML=plant(Math.min(4,Math.floor(S.stage/2)),'',need[0]);$('ask').innerHTML=`The plant would like some ${need[1]}!`;say(`The little plant would like some ${need[1]}. Can you help?`);setOpts(o,x=>`<b>${x[0]}</b>${x[1]}`,'three');return}
  if(S.li===1){const r=Math.random();
    if(r<.35){const j=pick(JOBS);$('big').innerHTML=plant(4,j[0]);a=j[1];q='What is the glowing part called?';o=JOBS.map(x=>x[1]);o=shuffle(o).slice(0,4);if(!o.includes(a))o[0]=a}
    else if(r<.7){const j=pick(JOBS);$('big').innerHTML=plant(4,'');a=j[1];q=`Which ${/s$/.test(j[1])?'parts':'part'} ${j[2]}?`;o=shuffle(JOBS.map(x=>x[1])).slice(0,4);if(!o.includes(a))o[0]=a}
    else{const k=ri(0,CYCLE.length-2);a=CYCLE[k+1];q=`In a plant’s life cycle, what comes after “${CYCLE[k]}”?`;o=CYCLE.filter(x=>x!==CYCLE[k])}}
  else{const r=Math.random();
    if(r<.2){const g=pick([2,3,4,5]),w=pick([4,6,8,10]);a=`${g*w} cm`;q=`A sunflower grows about ${g} cm a week. How much will it grow in ${w} weeks?`;o=[a,`${g+w} cm`,`${g*w+g} cm`,`${w} cm`]}
    else if(r<.32){const s=pick([20,25,40,50]),gr=pick([0.5,0.75,0.8,0.9]);const n=s*gr;if(n%1)return next();a=`${gr*100}%`;q=`You plant ${s} seeds and ${n} sprout. What percentage sprouted?`;o=[a,`${n}%`,`${100-gr*100}%`,`${Math.round(gr*50)}%`]}
    else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}}
  o=S.li===1?shuffle([...new Set(o)]):shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`The plant doesn’t need ${q.opts[i]} right now!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;S.stage++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();
    if(S.li===0){$('big').innerHTML=plant(Math.min(4,Math.floor(S.stage/2)),'');say(S.stage%2===0?'Look, it’s growing!':'Thank you!')}else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1200:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Your plant is blooming!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'plant':'plants'} grown in the family garden.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
