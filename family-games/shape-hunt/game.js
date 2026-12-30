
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
const F='#8fb0ff',F2='#6a8ef0',F3='#b8ccff',E='#24366e';
const SH={
 cube:`<path d="M40 70h80v80H40z" fill="${F}"/><path d="M40 70l30-30h80l-30 30z" fill="${F3}"/><path d="M120 70l30-30v80l-30 30z" fill="${F2}"/><path d="M40 70h80v80H40zM40 70l30-30h80l-30 30M120 150l30-30V40" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round"/>`,
 cuboid:`<path d="M20 80h110v60H20z" fill="${F}"/><path d="M20 80l30-30h110l-30 30z" fill="${F3}"/><path d="M130 80l30-30v60l-30 30z" fill="${F2}"/><path d="M20 80h110v60H20zM20 80l30-30h110l-30 30M130 140l30-30V50" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round"/>`,
 cylinder:`<path d="M50 50v100a40 14 0 0 0 80 0V50" fill="${F}" stroke="${E}" stroke-width="3"/><ellipse cx="90" cy="50" rx="40" ry="14" fill="${F3}" stroke="${E}" stroke-width="3"/>`,
 cone:`<path d="M90 20L45 145a45 14 0 0 0 90 0z" fill="${F}" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M45 145a45 14 0 0 1 90 0" fill="none" stroke="${E}" stroke-width="2" stroke-dasharray="5 5"/>`,
 sphere:`<circle cx="90" cy="90" r="60" fill="${F}" stroke="${E}" stroke-width="3"/><path d="M30 90a60 18 0 0 0 120 0" fill="none" stroke="${E}" stroke-width="2"/><path d="M30 90a60 18 0 0 1 120 0" fill="none" stroke="${E}" stroke-width="2" stroke-dasharray="5 5"/><circle cx="68" cy="66" r="12" fill="#fff" opacity=".5"/>`,
 pyramid:`<path d="M30 140h100l30-30H60z" fill="${F3}"/><path d="M95 25L30 140h100z" fill="${F}"/><path d="M95 25L130 140l30-30z" fill="${F2}"/><path d="M95 25L30 140h100l30-30L95 25M95 25l35 115" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M30 140l30-30h100M95 25L60 110" fill="none" stroke="${E}" stroke-width="2" stroke-dasharray="5 5"/>`,
 prism:`<path d="M30 140l40-70 40 70z" fill="${F}"/><path d="M70 70l60-30 40 70-60 30z" fill="${F2}"/><path d="M30 140l40-70 40 70zM70 70l60-30 40 70-60 30" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M30 140l60-30h80M90 110l40-70" fill="none" stroke="${E}" stroke-width="2" stroke-dasharray="5 5"/>`,
 tetra:`<path d="M90 25L30 140h120z" fill="${F}"/><path d="M90 25L150 140l-20-40z" fill="${F2}"/><path d="M90 25L30 140h120L90 25" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M30 140l100-40 20 40M90 25l40 75" fill="none" stroke="${E}" stroke-width="2" stroke-dasharray="5 5"/>`};
const svg=k=>`<svg viewBox="0 0 180 170" aria-label="${INFO[k][0]}">${SH[k]}</svg>`;
// name, faces, edges, vertices, kid word
const INFO={cube:['Cube',6,12,8,'box'],cuboid:['Cuboid',6,12,8,'box'],cylinder:['Cylinder',3,2,0,'can'],cone:['Cone',2,1,1,'cone'],sphere:['Sphere',1,0,0,'ball'],pyramid:['Square-based pyramid',5,8,5,'pyramid'],prism:['Triangular prism',5,9,6,'tent'],tetra:['Triangular pyramid',4,6,4,'pyramid']};
const THINGS={sphere:[['🟠','laddoo'],['🍊','orange for the puja'],['🥥','coconut']],cube:[['🎲','Gyan Chaupar dice'],['🎁','gift box']],cylinder:[['🥁','temple drum'],['🥫','tin of ghee'],['🪵','log']],cone:[['🍦','ice-cream cone'],['🎉','festival hat']],cuboid:[['📦','box of sweets'],['🧱','temple brick'],['📚','holy book']]};
const TK=Object.keys(THINGS);
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const QS=[['Which 3D shape has no edges and no corners, like a laddoo?','Sphere',['Cube','Cone','Cylinder']],
 ['A heap of rice offered in the puja is roughly which 3D shape?','Cone',['Cube','Cylinder','Sphere']],
 ['The round body of a temple kalash pot is closest to which 3D shape?','Sphere',['Cuboid','Cone','Triangular prism']],
 ['Many Jain temple towers have a square base and rise to a point. Which simple 3D shape is the closest match?','Square-based pyramid',['Cylinder','Sphere','Cuboid']],
 ['The Bahubali statue at Shravanabelagola, about 17 m tall, was carved from a single block of stone. What is such a statue called?','A monolith',['A mosaic','A fresco','A collage']],
 ['A samavasarana model is built from round tiers stacked one on another. Which 3D shape is each tier?','A cylinder',['A cone','A cube','A pyramid']],
 ['For most solids with flat faces, faces + vertices − edges equals what? (Euler’s rule)','2',['0','1','12']],['A cylinder rolled on its side moves in a straight line. Why can a cone only roll in a circle?','One end is a point and the other is a wide circle',['It has no curved surface','It is too heavy','It has too many edges']],
 ['Which of these shapes can stack neatly with no gaps, filling space?','Cubes',['Spheres','Cones','Cylinders lying flat']]];

const G={key:'shape-hunt-1',name:'Temple 3D shape hunt',
  levels:['Ball, box, cone or can?','Faces, edges and corners','Volume and Euler’s rule'],
  sub:s=>s.prog>=GOAL?'Your family built a whole city of shapes':'Every right answer adds a block to the family tower',
  tally:s=>s.prog>=GOAL?`Your family stacked ${s.prog} blocks`:s.prog?`${s.prog} of ${GOAL} blocks stacked`:'Who’s building first?',
  learn:`<ul><li><b>Little one</b> matches a shape to a real thing from Jain life: a laddoo, a Gyan Chaupar dice, a temple drum, a box of sweets.</li><li><b>Big kid</b> names solid shapes and counts their <b>faces</b> (flat or curved surfaces), <b>edges</b> (where faces meet) and <b>vertices</b> (corners).</li>
<li><b>Grown-up</b> works out volumes of offering boxes and ghee tins, uses Euler’s rule, and spots the shapes in Jain art: the rice heap, the kalash, the temple tower and the monolith of Bahubali.</li></ul>
<p>A cube has 6 faces, 12 edges and 8 vertices. For shapes with flat faces, faces + vertices − edges = 2: for a cube, 6 + 8 − 12 = 2.</p>
<p>Volume of a cuboid = length × width × height. Volume of a cylinder = π × radius × radius × height, and π is about 22/7.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 230"><path d="M20 216h260" stroke="#8a9ac0" stroke-width="4"/>';
  for(let i=0;i<10;i++){const row=i<4?0:i<7?1:i<9?2:3,col=i<4?i:i<7?i-4:i<9?i-7:0,w=44,x=150-(4-row)*w/2+col*w,y=212-(row+1)*40;h+=`<rect x="${x+2}" y="${y}" width="${w-4}" height="38" rx="5" fill="${i<k?['#8fb0ff','#ffcd3a','#ff9ab8','#9fe0b8'][i%4]:'none'}" stroke="${i<k?'#24366e':'#b8c4e0'}" stroke-width="2" stroke-dasharray="${i<k?'':'5 5'}"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:'',used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let k;do k=pick(TK);while(k===S.last);S.last=k;const right=pick(THINGS[k]);const others=shuffle(TK.filter(x=>x!==k&&!(k==='cube'&&x==='cuboid')&&!(k==='cuboid'&&x==='cube'))).slice(0,2).map(x=>pick(THINGS[x]));
    o=shuffle([right,...others]);S.q={ans:right[1],opts:o.map(x=>x[1])};$('big').innerHTML=svg(k);$('ask').innerHTML=`Which thing is shaped like this ${INFO[k][4]}?`;say(`Which thing is shaped like this ${INFO[k][4]}?`);setOpts(o,x=>`<b>${x[0]}</b>${x[1]}`,'three');return}
  if(S.li===1){const k=pick(Object.keys(INFO)),inf=INFO[k],r=Math.random();$('big').innerHTML=svg(k);
    if(r<.3){a=inf[0];q='What is this shape called?';const os=new Set([a]);while(os.size<4)os.add(INFO[pick(Object.keys(INFO))][0]);o=[...os]}
    else{const w=r<.55?['faces',1]:r<.8?['edges',2]:['vertices (corners)',3];a=String(inf[w[1]]);q=`How many ${w[0]} does a ${inf[0].toLowerCase()} have?`;const os=new Set([a]);[inf[1],inf[2],inf[3],+a+1,+a+2,Math.max(0,+a-1)].forEach(v=>{if(os.size<4)os.add(String(v))});o=[...os]}}
  else{const r=Math.random();
    if(r<.14){const s=ri(2,9);a=`${s**3} cm³`;q=`A cube-shaped box for the rice offering has sides of ${s} cm. What is its volume?`;$('big').innerHTML=svg('cube');o=[a,`${s*s} cm³`,`${s*6} cm³`,`${s*12} cm³`]}
    else if(r<.28){const l=ri(3,8),w=ri(2,6),h=ri(2,5);a=String(l*w*h);q=`How many 1 cm cubes of mishri fit exactly inside a box ${l} cm long, ${w} cm wide and ${h} cm tall?`;$('big').innerHTML=svg('cuboid');o=[a,String(l+w+h),String(l*w),String(2*(l*w+w*h+l*h))]}
    else if(r<.4){const rr=7,h=pick([2,5,10]);a=`${154*h} cm³`;q=`A tin of ghee for the temple lamps has a radius of 7 cm and is ${h} cm tall. Using π = 22/7, what is its volume?`;$('big').innerHTML=svg('cylinder');o=[a,`${44*h} cm³`,`${154+h} cm³`,`${22*h} cm³`]}
    else if(r<.52){const f=pick([[8,12],[7,10],[6,8],[10,16]]);a=String(f[0]+f[1]-2);q=`A solid has ${f[0]} faces and ${f[1]} vertices. Using faces + vertices − edges = 2, how many edges does it have?`;o=[a,String(f[0]+f[1]),String(f[0]+f[1]+2),String(f[1]-f[0]+2)]}
    else if(r<.62){const s=ri(2,6);a=`${6*s*s} cm²`;q=`How much paper is needed to wrap a cube-shaped Diwali gift with sides of ${s} cm exactly, with no overlap?`;$('big').innerHTML=svg('cube');o=[a,`${s**3} cm²`,`${4*s*s} cm²`,`${6*s} cm²`]}
    else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q+(S.li===1?'<small>Find these shapes at the temple: the kalash pot, the drum, the rice heap, the tower</small>':'');setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`The ${q.opts[i]} is a different shape. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! The ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Shape spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'block':'blocks'} stacked on the family tower.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
