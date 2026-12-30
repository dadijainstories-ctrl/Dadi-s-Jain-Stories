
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
const SH={circle:'circle',square:'square',triangle:'triangle',rectangle:'rectangle',semicircle:'semicircle',pentagon:'pentagon',hexagon:'hexagon',octagon:'octagon',oval:'oval',diamond:'diamond'};
const SIDES={triangle:3,square:4,rectangle:4,diamond:4,pentagon:5,hexagon:6,octagon:8,circle:0,oval:0};
const SYM={square:4,rectangle:2,triangle:3,pentagon:5,hexagon:6,octagon:8};
const COL={circle:'#f2c14e',square:'#4a90d9',triangle:'#e8546a',rectangle:'#3fae6a',semicircle:'#b36ad0',pentagon:'#ff9a3c',hexagon:'#2ab0a0',octagon:'#c0392b',oval:'#8a6ad0',diamond:'#e07a3a'};
function poly(n,r,cx,cy,rot=-90){return Array.from({length:n},(_,i)=>{const a=(rot+i*360/n)*Math.PI/180;return`${(cx+Math.cos(a)*r).toFixed(1)},${(cy+Math.sin(a)*r).toFixed(1)}`}).join(' ')}
function shape(id,fill){const f=fill||COL[id],st=`fill="${f}" stroke="#1d2430" stroke-width="3" stroke-linejoin="round"`;
  const m={circle:`<circle cx="50" cy="50" r="38" ${st}/>`,square:`<rect x="14" y="14" width="72" height="72" ${st}/>`,rectangle:`<rect x="6" y="26" width="88" height="48" ${st}/>`,
    triangle:`<polygon points="${poly(3,44,50,58)}" ${st}/>`,semicircle:`<path d="M10 70a40 40 0 0 1 80 0z" ${st}/>`,pentagon:`<polygon points="${poly(5,42,50,54)}" ${st}/>`,
    hexagon:`<polygon points="${poly(6,42,50,50,0)}" ${st}/>`,octagon:`<polygon points="${poly(8,42,50,50,22.5)}" ${st}/>`,oval:`<ellipse cx="50" cy="50" rx="42" ry="28" ${st}/>`,diamond:`<polygon points="50,8 86,50 50,92 14,50" ${st}/>`}[id];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${m}</svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const art=n=>/^[aeiou]/.test(n)?'an':'a';

/* little one: temple outline with slots */
const SLOTS=[{id:'rectangle',el:(c)=>`<rect x="60" y="170" width="180" height="62" class="${c}"/>`,fill:(f)=>`<rect x="60" y="170" width="180" height="62" fill="${f}" stroke="#1d2430" stroke-width="3"/>`},
 {id:'triangle',el:c=>`<polygon points="86,170 150,74 214,170" class="${c}"/>`,fill:f=>`<polygon points="86,170 150,74 214,170" fill="${f}" stroke="#1d2430" stroke-width="3"/>`},
 {id:'circle',el:c=>`<circle cx="150" cy="58" r="15" class="${c}"/>`,fill:f=>`<circle cx="150" cy="58" r="15" fill="${f}" stroke="#1d2430" stroke-width="3"/>`},
 {id:'semicircle',el:c=>`<path d="M126 232a24 24 0 0 1 48 0z" class="${c}"/>`,fill:f=>`<path d="M126 232a24 24 0 0 1 48 0z" fill="${f}" stroke="#1d2430" stroke-width="3"/>`},
 {id:'square',el:c=>`<rect x="78" y="184" width="28" height="28" class="${c}"/><rect x="194" y="184" width="28" height="28" class="${c}"/>`,fill:f=>`<rect x="78" y="184" width="28" height="28" fill="${f}" stroke="#1d2430" stroke-width="3"/><rect x="194" y="184" width="28" height="28" fill="${f}" stroke="#1d2430" stroke-width="3"/>`}];
const TFILL={rectangle:'#fffaf0',triangle:'#fff3e0',circle:'#f2c14e',semicircle:'#c2551a',square:'#7cc8ee'};

const G={key:'temple-shapes-1',name:'Temple of shapes',
  levels:['Find the shape that fits','Sides, corners and symmetry','Areas and perimeters'],
  sub:s=>s.prog>=GOAL?'Your family built a whole temple town':'Every right answer adds to your temple town',
  tally:s=>s.prog>=GOAL?`Your family placed ${s.prog} shapes`:s.prog?`${s.prog} of ${GOAL} shapes placed`:'Who’s building first?',
  learn:`<p>Jain temples, called <b>derasars</b> or <b>basadis</b>, are often built from simple shapes: square halls, triangle-like spires called <b>shikharas</b>, round domes and arched doorways, all arranged with careful symmetry.</p>
<ul><li><b>Little one</b> learns shape names by finding the piece that fits each gap: rectangle, triangle, circle, semicircle and square.</li>
<li><b>Big kid</b> counts sides and corners and finds lines of symmetry, where one half is a mirror of the other.</li>
<li><b>Grown-up</b> works out area (the space inside) and perimeter (the distance around). A triangle’s area is half its base times its height. For circles, π is about 22/7, so a circle 14 m across is 44 m around.</li></ul><p>When Jains visit a temple they often walk around the shrine three times, called pradakshina, once for each of the three jewels: right faith, right knowledge and right conduct.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:town};
const K=makeKit(G);
function temple(scale,x,y,done){return `<g transform="translate(${x} ${y}) scale(${scale})">${SLOTS.map(s=>done?s.fill(TFILL[s.id]):'').join('')}<path d="M150 43v-24" stroke="#7a2a08" stroke-width="3"/><path d="M150 19l20 6-20 6z" fill="#e0453a"/></g>`}
function town(){const n=Math.min(K.save.prog,GOAL),t=Math.min(8,1+Math.floor(n/15));let h='<svg viewBox="0 0 400 300"><path d="M0 250q200-30 400 0v50H0z" fill="#8fd16a"/>';
  const pos=[[110,40,.8],[10,130,.42],[270,130,.42],[60,170,.32],[300,175,.32],[160,200,.28],[0,210,.25],[340,215,.25]];
  for(let i=t-1;i>=0;i--){const [x,y,s]=pos[i];h+=temple(s,x,y,1)}
  $('town').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,temples:2},{time:60,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,built:0};$('tray').hidden=i!==0;$('opts').hidden=i===0;if(i===0)newTemple();else next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-(S.built+(S.slot||0)/5)/L.temples,S.lives,L.lives||0)}
function newTemple(){S.slot=0;S.order=shuffle(SLOTS.map((_,i)=>i));const pieces=shuffle([...SLOTS.map(s=>s.id),S.built?'hexagon':'oval']);
  $('tray').innerHTML=pieces.map(p=>`<button class="pc" data-s="${p}" aria-label="${p}">${shape(p)}</button>`).join('');
  $('tray').querySelectorAll('.pc').forEach(b=>b.onclick=()=>place(b));S.filled=new Set();drawTemple()}
function drawTemple(){const cur=S.order[S.slot];const body=SLOTS.map((s,i)=>S.filled.has(i)?s.fill(TFILL[s.id]):s.el(i===cur?'slot hot':'slot')).join('');
  $('pic').innerHTML=`<svg viewBox="40 0 220 250"><path d="M150 43v-24" stroke="#7a2a08" stroke-width="3"/><path d="M150 19l20 6-20 6z" fill="#e0453a"/>${body}</svg>`;
  if(cur!=null){const id=SLOTS[cur].id;$('ask').innerHTML=`Find the ${id}!<small>Which shape fits the flashing gap?</small>`;say(`Find the ${id}!`)}}
function place(b){if(!S||S.lock||K.mode!=='play'||b.classList.contains('used'))return;const cur=S.order[S.slot],want=SLOTS[cur].id,id=b.dataset.s;
  if(id===want){b.classList.add('used');S.filled.add(cur);S.slot++;S.right++;S.score++;K.great();K.toast(`${id[0].toUpperCase()+id.slice(1)}!`,800);hud();
    if(S.slot>=5){S.built++;S.lock=1;$('ask').innerHTML='Your temple is finished!';drawTemple();say('Your temple is finished!');setTimeout(()=>{if(!S)return;S.lock=0;if(S.built>=LV[0].temples)finish();else newTemple()},1600)}else drawTemple()}
  else{b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);say(`That’s ${art(id)} ${id}. Find the ${want}!`)}}
/* big kid and grown-up questions */
function nums(ans,spread){const s=new Set([ans]);let g=0;while(s.size<4&&g++<60){const v=ans+pick([-1,1,2,-2,3,4,-4,spread,-spread]);if(v>=0)s.add(v)}return shuffle([...s])}
function qBig(){const r=Math.random();
  if(r<.3){const id=pick(['triangle','square','pentagon','hexagon','octagon','rectangle']);return{q:`How many sides does this ${id} have?`,pic:shape(id),ans:SIDES[id],opts:nums(SIDES[id],2),ex:`${art(id)} ${id} has ${SIDES[id]} sides.`}}
  if(r<.5){const id=pick(['triangle','square','pentagon','hexagon','circle']);return{q:`How many corners does this shape have?`,pic:shape(id),ans:SIDES[id],opts:nums(SIDES[id],3),ex:`${art(id)} ${id} has ${SIDES[id]} corners.`}}
  if(r<.7){const id=pick(Object.keys(SYM));const nm=id==='rectangle'?'a rectangle':id==='square'?'a square':id==='triangle'?'an equal-sided triangle':`a regular ${id}`;return{q:`How many lines of symmetry does ${nm} have?`,pic:shape(id),ans:SYM[id],opts:nums(SYM[id],2),ex:`${nm[0].toUpperCase()+nm.slice(1)} has ${SYM[id]} lines of symmetry.`}}
  const facts=[['has 4 equal sides and 4 square corners','square'],['has no corners at all','circle'],['has exactly 3 sides','triangle'],['has 6 sides, one for each of the six dravyas','hexagon'],['has 8 sides, one for each of the eight lucky symbols','octagon'],['is the shape of each of the three dots in the Jain symbol','circle'],['is the shape of the five-coloured Jain flag','rectangle'],['is half of a circle','semicircle'],['has 4 square corners but two long and two short sides','rectangle']];
  const [f,id]=pick(facts),opts=shuffle([id,...shuffle(Object.keys(SH).filter(x=>x!==id)).slice(0,3)]);return{q:`Which shape ${f}?`,pic:'',shapes:true,ans:id,opts,ex:`It’s the ${id}.`}}
function qGrown(){const r=Math.random();
  if(r<.25){const w=ri(4,12),h=ri(3,9),area=Math.random()<.5;return{q:area?`A derasar wall is ${w} m long and ${h} m high. What is its area?`:`A derasar courtyard is ${w} m by ${h} m. How far is one walk around the edge?`,pic:rectPic(w,h),ans:area?w*h:2*(w+h),unit:area?'m²':'m',opts:nums(area?w*h:2*(w+h),area?w:2),ex:area?`${w} × ${h} = ${w*h} m²`:`2 × (${w} + ${h}) = ${2*(w+h)} m`}}
  if(r<.5){const b=2*ri(2,8),h=ri(3,10);return{q:`The roof is a triangle with a base of ${b} m and a height of ${h} m. What is its area?`,pic:triPic(b,h),ans:b*h/2,unit:'m²',opts:nums(b*h/2,b),ex:`½ × ${b} × ${h} = ${b*h/2} m²`}}
  if(r<.7){const w=2*ri(3,6),h=ri(3,6),th=ri(2,6),a=w*h+w*th/2;return{q:`A shrine is a ${w} m × ${h} m rectangle with a triangle roof ${th} m tall on top. What is its total front area?`,pic:housePic(w,h,th),ans:a,unit:'m²',opts:nums(a,w),ex:`${w*h} + ${w*th/2} = ${a} m²`}}
  if(r<.85){const d=7*ri(1,4),c=22*d/7,area=Math.random()<.5,rr=d/2;return area&&rr%7===0?{q:`A round dome base has a radius of ${rr} m. Using π ≈ 22/7, what is its area?`,pic:shape('circle'),ans:22*rr*rr/7,unit:'m²',opts:nums(22*rr*rr/7,22),ex:`22/7 × ${rr} × ${rr} = ${22*rr*rr/7} m²`}:{q:`A round samavasarana, the hall where a Tirthankara teaches, is ${d} m across in a model. Using π ≈ 22/7, how far is it around?`,pic:shape('circle'),ans:c,unit:'m',opts:nums(c,22),ex:`22/7 × ${d} = ${c} m`}}
  const s=ri(4,12);if(Math.random()<.5)return{q:`Pilgrims walk around the shrine 3 times, one round for each of the three jewels. Each side of the square path is ${s} m. How far do they walk?`,pic:shape('square'),ans:12*s,unit:'m',opts:nums(12*s,s),ex:`4 × ${s} = ${4*s} m a round, × 3 = ${12*s} m`};return{q:`A square courtyard has a perimeter of ${4*s} m. What is its area?`,pic:shape('square'),ans:s*s,unit:'m²',opts:nums(s*s,s),ex:`Each side is ${s} m, so ${s} × ${s} = ${s*s} m²`}}
function rectPic(w,h){return `<svg viewBox="0 0 220 160"><rect x="20" y="30" width="180" height="100" fill="#fffaf0" stroke="#1d2430" stroke-width="3"/><text class="dl" x="110" y="150" text-anchor="middle">${w} m</text><text class="dl" x="10" y="85" text-anchor="middle" transform="rotate(-90 10 85)">${h} m</text></svg>`}
function triPic(b,h){return `<svg viewBox="0 0 220 160"><polygon points="20,130 110,20 200,130" fill="#fff3e0" stroke="#1d2430" stroke-width="3"/><path d="M110 20v110" stroke="#c2551a" stroke-dasharray="6 4" stroke-width="2"/><text class="dl" x="110" y="152" text-anchor="middle">${b} m</text><text class="dl" x="128" y="84">${h} m</text></svg>`}
function housePic(w,h,t){return `<svg viewBox="0 0 220 180"><polygon points="30,80 110,20 190,80" fill="#fff3e0" stroke="#1d2430" stroke-width="3"/><rect x="30" y="80" width="160" height="80" fill="#fffaf0" stroke="#1d2430" stroke-width="3"/><text class="dl" x="110" y="176" text-anchor="middle">${w} m</text><text class="dl" x="200" y="124">${h} m</text><text class="dl" x="116" y="62">${t} m</text></svg>`}
function next(){S.n++;S.lock=0;S.t0=S.t;const q=S.q=S.li===1?qBig():qGrown();$('ask').innerHTML=q.q;$('pic').innerHTML=q.pic||'';
  $('opts').innerHTML=q.opts.map((o,i)=>`<button class="ob" data-i="${i}" aria-label="${o}">${q.shapes?shape(o):o+(q.unit?' '+q.unit:'')}</button>`).join('');
  $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=(10+(S.t-S.t0<5?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(q.ex,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?900:2300)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'What a beautiful temple!':s.lives<=0?'Out of hearts':'Time’s up!',lines:s.li===0?`${s.built} ${s.built===1?'temple':'temples'} built.`:`${s.right} right ${s.right===1?'answer':'answers'}.`});town()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{town();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
