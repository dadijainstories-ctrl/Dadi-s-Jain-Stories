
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
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const rad=d=>d*Math.PI/180;
function ang(d,rot){rot=Math.max(0,Math.min(rot||0,180-d));const L=150,cx=200,cy=170,a1=rad(-rot),a2=rad(-rot-d),p=(a)=>[cx+L*Math.cos(a),cy+L*Math.sin(a)];const [x1,y1]=p(a1),[x2,y2]=p(a2);
  const r=d===90?0:36,ax=(a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];let mark='';
  if(d===90){const s=24,u=[Math.cos(a1),Math.sin(a1)],v=[Math.cos(a2),Math.sin(a2)];mark=`<path d="M${cx+s*u[0]} ${cy+s*u[1]}L${cx+s*u[0]+s*v[0]} ${cy+s*u[1]+s*v[1]}L${cx+s*v[0]} ${cy+s*v[1]}" fill="none" stroke="#e67e22" stroke-width="4"/>`}
  else{const [sx,sy]=ax(a1),[ex,ey]=ax(a2);mark=`<path d="M${sx} ${sy}A${r} ${r} 0 ${d>180?1:0} 0 ${ex} ${ey}" fill="none" stroke="#e67e22" stroke-width="4"/>`}
  return `<svg viewBox="0 0 400 220" aria-label="an angle"><line x1="${cx}" y1="${cy}" x2="${x1}" y2="${y1}" stroke="#2e5a1c" stroke-width="7" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#2e5a1c" stroke-width="7" stroke-linecap="round"/>${mark}<circle cx="${cx}" cy="${cy}" r="6" fill="#16240e"/></svg>`}
function croc(d){const L=100,cx=30,cy=80;const top=[cx+L*Math.cos(rad(-d/2)),cy+L*Math.sin(rad(-d/2))],bot=[cx+L*Math.cos(rad(d/2)),cy+L*Math.sin(rad(d/2))];
  let teeth='';for(let i=1;i<6;i++){const t=i/6;teeth+=`<path d="M${cx+(top[0]-cx)*t} ${cy+(top[1]-cy)*t}l4 8l4-8" fill="#fff"/><path d="M${cx+(bot[0]-cx)*t} ${cy+(bot[1]-cy)*t}l4 -8l4 8" fill="#fff"/>`}
  return `<svg viewBox="0 0 160 160" aria-label="crocodile mouth"><path d="M${cx} ${cy}L${top[0]} ${top[1]}" stroke="#3aa655" stroke-width="16" stroke-linecap="round"/><path d="M${cx} ${cy}L${bot[0]} ${bot[1]}" stroke="#2e8b47" stroke-width="16" stroke-linecap="round"/>${teeth}<circle cx="${cx+20}" cy="${cy-14-d/6}" r="6" fill="#fff"/><circle cx="${cx+21}" cy="${cy-14-d/6}" r="3" fill="#16240e"/></svg>`}
function kind(d){return d<90?'Acute':d===90?'Right angle':d<180?'Obtuse':d===180?'Straight':'Reflex'}
const JQ=[['The wheel in the Jain symbol, the dharma chakra, is often drawn with 24 evenly spaced spokes, one for each Tirthankara. What angle is between neighbouring spokes?','15°',['24°','30°','10°']],
 ['The 8 auspicious symbols are drawn evenly round a circle. What angle is between neighbouring symbols?','45°',['8°','60°','90°']],
 ['You walk 3 pradakshinas, 3 full circles, round the idol. How many degrees do you turn in total?','1,080°',['360°','540°','720°']],
 ['A samavasarana has 4 gates facing north, east, south and west. What angle is between neighbouring gates, seen from the centre?','90°',['45°','120°','180°']],
 ['The arms of a swastika meet at the centre at what kind of angle?','A right angle, 90°',['An acute angle, 45°','An obtuse angle, 120°','A straight angle, 180°']],
 ['Ranakpur’s Chaumukha image faces 4 directions. If you walk from facing one face to facing the next, how far do you turn?','A quarter turn, 90°',['A half turn, 180°','A full turn, 360°','An eighth of a turn, 45°']]];
const QS=[['How many degrees are in a full turn?','360°',['180°','100°','90°']],['How many degrees are in a right angle?','90°',['45°','100°','180°']],['The three angles inside any triangle always add up to what?','180°',['360°','90°','100°']],
 ['Angles on a straight line add up to what?','180°',['90°','360°','100°']],['The angles inside any four-sided shape add up to what?','360°',['180°','400°','90°']],
 ['Many temple domes sit on an eight-sided base. What is each inside angle of a regular octagon?','135°',['120°','108°','90°']],['What is each inside angle of a regular hexagon, like a honeycomb cell?','120°',['90°','135°','60°']],
 ['What is each angle of an equilateral triangle?','60°',['90°','45°','180°']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'angle-archer-1',name:'Temple angles',
  levels:['Crocodile mouths','Name the angle','Measure, solve and Jain symbols'],
  sub:s=>s.prog>=GOAL?'Your family hit the bullseye every time':'Every right answer lands an arrow on the family target',
  tally:s=>s.prog>=GOAL?`Your family landed ${s.prog} arrows`:s.prog?`${s.prog} of ${GOAL} arrows landed`:'Who’ll shoot the first arrow?',
  learn:`<ul><li><b>Little one</b> finds the crocodile with the widest or narrowest open mouth, the first idea of an angle. The crocodile is the sign of Pushpadanta, the 9th Tirthankara.</li>
<li><b>Big kid</b> names angles, acute, right, obtuse and straight, and turns: a pradakshina round the idol is a full turn of 360°, and the arms of a swastika meet at right angles.</li>
<li><b>Grown-up</b> estimates and finds missing angles, then uses angles in Jain symbols: 15° between the 24 spokes of the dharma chakra, 45° between the 8 auspicious symbols, 1,080° for three pradakshinas.</li></ul>
<p>A full turn is 360°. Share it equally and you get the angle between evenly spaced things: 360 ÷ 24 = 15°, and 360 ÷ 8 = 45°.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 220"><circle cx="150" cy="110" r="90" fill="#fff"/><circle cx="150" cy="110" r="70" fill="#e74c3c"/><circle cx="150" cy="110" r="50" fill="#fff"/><circle cx="150" cy="110" r="30" fill="#e74c3c"/><circle cx="150" cy="110" r="12" fill="#ffbf3c"/>';
  for(let i=0;i<8;i++){if(i>=k)continue;const a=i*45*Math.PI/180,r=20+(i%3)*22,x=150+r*Math.cos(a),y=110+r*Math.sin(a);h+=`<line x1="${x}" y1="${y}" x2="${x+26}" y2="${y-26}" stroke="#6b4a1a" stroke-width="4"/><path d="M${x+26} ${y-26}l2 10l8-8z" fill="#2e5a1c"/>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls,html){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}" aria-label="option ${i+1}">${html?html(x):esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const pool=shuffle([12,30,50,72,95]).slice(0,3),wide=Math.random()<.6,t=wide?Math.max(...pool):Math.min(...pool);o=pool;S.q={ans:t,opts:o,wide};
    $('ask').innerHTML=(wide?'Which crocodile has its mouth open the widest?':'Which crocodile has its mouth almost shut?')+'<small>The crocodile is the sign of Pushpadanta, the 9th Tirthankara</small>';say(wide?'Which crocodile has the biggest open mouth?':'Which crocodile has its mouth almost shut?');setOpts(o,'three','pic',croc);return}
  const r=Math.random(),rot=ri(0,3)*15;
  if(S.li===1){
    if(r<.55){const d=pick([20,35,45,60,75,90,90,110,125,140,160,180]);a=kind(d);q='What kind of angle is this?';$('big').innerHTML=ang(d,rot);o=['Acute','Right angle','Obtuse','Straight']}
    else if(r<.8){const T=[['a quarter turn','90°'],['a half turn','180°'],['a three-quarter turn','270°'],['a full turn','360°']],f=pick(T);a=f[1];q=`Walking round the idol in pradakshina, how many degrees is ${f[0]}?`;o=shuffle(T.map(x=>x[1]))}
    else{const f=fresh(Math.random()<.5?[JQ[4],JQ[5]]:QS.slice(0,3),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  else{
    if(r<.3){const d=pick([30,45,60,90,120,135,150]);a=`${d}°`;q='About how many degrees is this angle?';$('big').innerHTML=ang(d,rot);o=fill(a,[d+30,d-30,d+60,180-d].filter(x=>x>0&&x<=180&&x!==d).map(x=>`${x}°`))}
    else if(r<.5){const A=ri(3,12)*5,B=ri(3,Math.min(20,(170-A)/5))*5,C=180-A-B;a=`${C}°`;q=`A triangular temple flag has angles of ${A}° and ${B}°. What is the third angle?`;o=fill(a,[`${C+10}°`,`${C-10}°`,`${360-A-B}°`,`${A+B}°`])}
    else if(r<.6){const A=ri(4,32)*5;a=`${180-A}°`;q=`Two angles sit together on a straight line. One is ${A}°. What is the other?`;o=fill(a,[`${90-A>0?90-A:A+90}°`,`${360-A}°`,`${180-A+10}°`,`${180-A-10}°`])}
    else if(r<.7){const A=ri(10,30)*5,B=ri(10,30)*5,C=360-A-B;a=`${C}°`;q=`Three angles meet at a point. Two are ${A}° and ${B}°. What is the third?`;o=fill(a,[`${180-A-B>0?180-A-B:C+20}°`,`${C+10}°`,`${C-10}°`,`${A+B}°`])}
    else{const f=fresh(Math.random()<.7?JQ:QS,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.wide?'Look for the biggest gap between the jaws!':'Look for the smallest gap between the jaws!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.wide?'Yes! Snap! That one is open widest.':'Yes! That mouth is almost shut.');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Snappy work!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'arrow':'arrows'} on target.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
