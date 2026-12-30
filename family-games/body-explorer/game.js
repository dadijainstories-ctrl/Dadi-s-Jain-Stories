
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
const SKIN='#f2c29b',EDGE='#b97a50';
// Little one: outside of the body. Later entries sit on top, so small parts come last.
const ASK0=['head','hair','ear','eye','nose','mouth','neck','shoulder','arm','hand','tummy','leg','knee','foot'];
function outside(){return `<svg viewBox="0 0 200 340" aria-label="A child's body">
<g data-part="arm"><rect x="44" y="108" width="18" height="84" rx="9" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/><rect x="138" y="108" width="18" height="84" rx="9" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/></g>
<g data-part="leg"><rect x="73" y="190" width="22" height="118" rx="10" fill="#3d6fb0" stroke="#2a4e80" stroke-width="2"/><rect x="105" y="190" width="22" height="118" rx="10" fill="#3d6fb0" stroke="#2a4e80" stroke-width="2"/></g>
<g data-part="tummy"><rect x="64" y="96" width="72" height="104" rx="22" fill="#ff8a5c" stroke="#c9603a" stroke-width="2"/><circle cx="100" cy="166" r="3" fill="#c9603a"/><rect class="hit" x="70" y="140" width="60" height="56"/></g>
<g data-part="shoulder"><circle cx="72" cy="106" r="12" fill="#ff8a5c" stroke="#c9603a" stroke-width="2"/><circle cx="128" cy="106" r="12" fill="#ff8a5c" stroke="#c9603a" stroke-width="2"/></g>
<g data-part="knee"><circle cx="84" cy="250" r="11" fill="#5a8bd0" stroke="#2a4e80" stroke-width="2"/><circle cx="116" cy="250" r="11" fill="#5a8bd0" stroke="#2a4e80" stroke-width="2"/></g>
<g data-part="hand"><circle cx="53" cy="200" r="12" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/><circle cx="147" cy="200" r="12" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/></g>
<g data-part="foot"><ellipse cx="80" cy="314" rx="18" ry="9" fill="#7a4a2a"/><ellipse cx="120" cy="314" rx="18" ry="9" fill="#7a4a2a"/></g>
<g data-part="neck"><rect x="91" y="80" width="18" height="18" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/></g>
<g data-part="ear"><ellipse cx="64" cy="54" rx="8" ry="12" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/><ellipse cx="136" cy="54" rx="8" ry="12" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/></g>
<g data-part="head"><circle cx="100" cy="52" r="34" fill="${SKIN}" stroke="${EDGE}" stroke-width="2"/><circle cx="80" cy="64" r="5" fill="#ff9e9e" opacity=".6"/><circle cx="120" cy="64" r="5" fill="#ff9e9e" opacity=".6"/></g>
<g data-part="hair"><path d="M66 46c0-24 16-34 34-34s34 10 34 34c-8-10-20-14-34-14s-26 4-34 14z" fill="#3a2414"/></g>
<g data-part="eye"><circle cx="88" cy="48" r="5" fill="#14263a"/><circle cx="112" cy="48" r="5" fill="#14263a"/><circle class="hit" cx="88" cy="48" r="10"/><circle class="hit" cx="112" cy="48" r="10"/></g>
<g data-part="nose"><path d="M100 52l-5 11h10z" fill="#d99470"/><circle class="hit" cx="100" cy="59" r="8"/></g>
<g data-part="mouth"><path d="M89 70q11 10 22 0" fill="none" stroke="#a0302e" stroke-width="3" stroke-linecap="round"/><rect class="hit" x="86" y="66" width="28" height="12"/></g>
</svg>`}
// Big kid and grown-up: inside the body.
const ORG={brain:'Brain',lungs:'Lungs',heart:'Heart',stomach:'Stomach',liver:'Liver',intestines:'Intestines',kidneys:'Kidneys'};
function inside(hi){const c=k=>hi?(hi===k?'glow':'dim'):'';
  return `<svg viewBox="0 0 200 340" aria-label="Organs inside the body">
<path d="M100 14c-20 0-34 14-34 36 0 14 6 24 16 30v12c-18 4-28 12-30 30l-8 70h18l6-50v150h26v-80h12v80h26v-150l6 50h18l-8-70c-2-18-12-26-30-30v-12c10-6 16-16 16-30 0-22-14-36-34-36z" fill="#fbe3d0" stroke="${EDGE}" stroke-width="2"/>
<g data-part="brain" class="${c('brain')}"><path d="M76 44c0-14 10-22 24-22s24 8 24 22c0 10-8 14-24 14s-24-4-24-14z" fill="#f4a6b8" stroke="#c46a82" stroke-width="2"/><path d="M90 30q4 8-2 14M104 28q-4 10 4 16M114 36q-6 4-2 12" fill="none" stroke="#c46a82" stroke-width="2"/></g>
<g data-part="lungs" class="${c('lungs')}"><path d="M94 104c-14-2-24 10-24 30 0 14 4 22 12 24 8 2 12-6 12-16z" fill="#f78f9b" stroke="#c0505e" stroke-width="2"/><path d="M106 104c14-2 24 10 24 30 0 14-4 22-12 24-8 2-12-6-12-16z" fill="#f78f9b" stroke="#c0505e" stroke-width="2"/></g>
<g data-part="heart" class="${c('heart')}"><path d="M108 128c0-8 12-8 12 0 0 8-10 14-12 18-2-4-12-10-12-18 0-8 12-8 12 0z" fill="#d62839" stroke="#8e1020" stroke-width="2"/></g>
<g data-part="liver" class="${c('liver')}"><path d="M72 164c0-6 6-8 20-8h12c4 0 4 6-2 10-10 6-22 10-28 6-2-2-2-4-2-8z" fill="#8c3b2a" stroke="#5a2216" stroke-width="2"/></g>
<g data-part="stomach" class="${c('stomach')}"><path d="M112 160c10-4 18 2 16 14-2 10-12 14-20 10-4-2-2-8 2-10 4-2 4-8 2-14z" fill="#f2b880" stroke="#b87a40" stroke-width="2"/></g>
<g data-part="kidneys" class="${c('kidneys')}"><ellipse cx="76" cy="188" rx="6" ry="10" fill="#a8456a" stroke="#6e2a44" stroke-width="2"/><ellipse cx="124" cy="188" rx="6" ry="10" fill="#a8456a" stroke="#6e2a44" stroke-width="2"/></g>
<g data-part="intestines" class="${c('intestines')}"><path d="M86 190c0-5 28-5 28 0s-28 5-28 9 28 5 28 9-28 5-28 9" fill="none" stroke="#f0a070" stroke-width="7" stroke-linecap="round"/><path d="M86 190c0-5 28-5 28 0s-28 5-28 9 28 5 28 9-28 5-28 9" fill="none" stroke="#b86a3a" stroke-width="1.5"/></g>
</svg>`}
const JOBS=[['heart','pumps blood all around your body'],['lungs','breathe in air, so your blood can take in oxygen'],['brain','thinks, remembers and tells your body what to do'],['stomach','mashes and churns the food you swallow'],
 ['intestines','soak up the goodness from your food'],['kidneys','clean your blood and make urine'],['liver','cleans harmful things out of your blood']];
const SENSE=[['see','Eyes'],['hear','Ears'],['smell','Nose'],['taste','Tongue'],['feel hot and cold','Skin']];
const QS2=[['How many bones does an adult body have?','206',['106','306','2,000'],''],
 ['Babies are born with more bones than adults, because some join together as they grow. About how many?','270 to 300',['About 100','About 50','About 1,000'],''],
 ['How many chambers does the human heart have?','4',['2','3','6'],'heart'],
 ['What is the largest organ of the human body?','Skin',['Liver','Brain','Lungs'],''],
 ['Where is the smallest bone in your body?','In the ear',['In a finger','In a toe','In the nose'],''],
 ['Which is the longest bone in the body?','Thigh bone (femur)',['Shin bone','Spine','Upper arm bone'],''],
 ['Which blood cells carry oxygen around the body?','Red blood cells',['White blood cells','Platelets','Plasma'],'heart'],
 ['Which blood cells fight germs?','White blood cells',['Red blood cells','Platelets','Plasma'],''],
 ['When you cut yourself, which part of the blood helps make a scab?','Platelets',['Red blood cells','White blood cells','Plasma'],''],
 ['How many teeth are in a full adult set, wisdom teeth included?','32',['20','24','40'],''],
 ['How many milk teeth does a child have?','20',['10','32','26'],''],
 ['About how much of an adult’s body is water?','About 60%',['About 10%','About 30%','About 90%'],''],
 ['Which of these is one of the five basic tastes?','Umami (savoury)',['Spicy','Crunchy','Cold'],''],
 ['Which organ can grow back after part of it is removed?','Liver',['Heart','Brain','Lungs'],'liver'],
 ['Why is the left lung a little smaller than the right?','To make room for the heart',['It is used less','It holds food','It is newer'],'lungs'],
 ['About how long is the small intestine in an adult?','About 6 metres',['About 60 cm','About 1 metre','About 60 metres'],'intestines'],
 ['Which waste gas do your lungs breathe out?','Carbon dioxide',['Oxygen','Helium','Hydrogen'],'lungs'],
 ['In Jain teaching, how many senses do humans have?','5',['1','3','7'],''],
 ['In Jain teaching, plants and trees have just one sense. Which one?','Touch',['Sight','Hearing','Taste'],''],
 ['An earthworm has two senses in Jain teaching: touch and which other?','Taste',['Sight','Hearing','Smell'],''],
 ['Your brain is about 2% of your body’s weight. About how much of your energy does it use?','About 20%',['About 2%','About 50%','About 80%'],'brain']];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'body-explorer-1',name:'Body explorer',
  levels:['Tap the body part','Organs and their jobs','Bones, blood and senses'],
  sub:s=>s.prog>=GOAL?'Your family heart is full':'Every right answer adds a beat to the family heart',
  tally:s=>s.prog>=GOAL?`Your family has ${s.prog} beats`:s.prog?`${s.prog} of ${GOAL} beats`:'Who wants to explore first?',
  learn:`<ul><li><b>Little one</b> taps body parts on a friendly figure: head, eyes, nose, knees and more.</li><li><b>Big kid</b> finds the organs inside and learns what each one does, and which body part goes with each of the five senses.</li>
<li><b>Grown-up</b> answers questions about bones, blood, teeth and taste, with some heartbeat maths.</li></ul>
<p>What the organs do:</p><ul><li>The <b>heart</b> pumps blood. The <b>lungs</b> bring in oxygen and breathe out carbon dioxide.</li><li>The <b>brain</b> thinks and controls the body. The <b>stomach</b> churns food, and the <b>intestines</b> soak up its goodness.</li>
<li>The <b>liver</b> and <b>kidneys</b> clean the blood. The kidneys also make urine.</li></ul>
<p>A few facts: an adult has 206 bones, and the hands and feet hold more than half of them. The heart has four chambers. The skin is the largest organ, and the smallest bone is in the ear.</p>
<p>Jain teaching sorts living beings by how many senses they have, from one (touch, like plants) to five. Humans have all five: touch, taste, smell, sight and hearing. Knowing that every being feels is the root of <b>ahimsa</b>, not hurting any living thing.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),f=n/GOAL,y=40+150*(1-f);
  $('art').innerHTML=`<svg viewBox="0 0 300 240"><defs><clipPath id="hc"><path d="M150 210C90 168 46 130 46 88c0-28 22-48 48-48 24 0 40 14 56 34 16-20 32-34 56-34 26 0 48 20 48 48 0 42-44 80-104 122z"/></clipPath></defs>
<path d="M150 210C90 168 46 130 46 88c0-28 22-48 48-48 24 0 40 14 56 34 16-20 32-34 56-34 26 0 48 20 48 48 0 42-44 80-104 122z" fill="#fff" stroke="#c2354a" stroke-width="5"/>
<rect x="40" y="${y}" width="220" height="200" fill="#e0405a" clip-path="url(#hc)"/>
<path d="M60 120h50l12-26 18 52 16-40 10 14h74" fill="none" stroke="${f>.55?'#fff':'#c2354a'}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:80,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function opts4(ans,pool){const o=new Set([ans]);while(o.size<4)o.add(pick(pool));return shuffle([...o])}
function fresh(list,key){const left=list.filter(x=>!S.used.includes(key(x))),x=pick(left.length?left:list);S.used.push(key(x));return x}
function next(){S.n++;S.lock=0;S.t0=S.t;let q,a,o=[],fig='',hi='';
  if(S.li===0){let k;do k=pick(ASK0);while(k===S.last);S.last=k;a=k;q=`Tap the ${k}!`;fig=outside();say(`Can you tap the ${k}?`)}
  else if(S.li===1){const r=Math.random(),names=Object.values(ORG);
    if(r<.35){const k=pick(Object.keys(ORG));hi=k;a=ORG[k];q='What is the glowing part called?';o=opts4(a,names);fig=inside(k)}
    else if(r<.7){const j=fresh(JOBS,x=>x[0]);a=ORG[j[0]];q=`Which ${/s$/.test(j[0])?'parts':'part'} ${j[1]}?`;o=opts4(a,names);fig=inside('');S.show=j[0]}
    else if(r<.88){const s=pick(SENSE);a=s[1];q=`Which part of your body helps you ${s[0]}?`;o=shuffle(SENSE.map(x=>x[1])).filter(x=>x!==a).slice(0,3).concat(a);o=shuffle(o)}
    else{const T=[['fingers',10,'two hands'],['toes',10,'two feet'],['eyes',2,'one face']],x=pick(T),p=ri(2,5);a=String(x[1]*p);q=`You have ${x[1]} ${x[0]} on ${x[2]}. How many ${x[0]} do ${p} people have altogether?`;
      o=shuffle([...new Set([a,String(x[1]*p+x[1]),String(Math.max(1,x[1]*p-x[1])),String(x[1]+p)])]);while(o.length<4)o.push(String(x[1]*p+2*x[1]))}}
  else{const r=Math.random();
    if(r<.2){const b=pick([60,70,72,80]),m=pick([2,5,10]);a=String(b*m);q=`A grown-up’s heart beats about ${b} times a minute. How many beats in ${m} minutes?`;o=shuffle([...new Set([a,String(b*m+b),String(b*(m-1)||b+10),String(b+m)])]);fig=inside('heart')}
    else if(r<.3){const b=pick([12,15,18]);a=String(b*60);q=`If you take ${b} breaths a minute, how many breaths is that in an hour?`;o=shuffle([a,String(b*100),String(b*6),String(b*24)]);fig=inside('lungs')}
    else if(r<.38){a='106';q='Each hand has 27 bones and each foot has 26. How many bones are in both hands and both feet together?';o=shuffle(['106','53','96','116'])}
    else{const x=fresh(QS2,y=>y[0]);q=x[0];a=x[1];o=shuffle([x[1],...x[2]]);if(x[3])fig=inside(x[3])}}
  S.q={ans:a,opts:o};S.hi=hi;$('ask').innerHTML=q;$('fig').innerHTML=fig;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
  const sv=$('fig').querySelector('svg');if(sv&&S.li===0)sv.onclick=e=>{const g=e.target.closest&&e.target.closest('[data-part]');if(g)tap(g.dataset.part)}}
function flash(k){$('fig').querySelectorAll(`[data-part="${k}"] > :not(.hit)`).forEach(e=>e.classList.add('flash'))}
function tap(k){if(!S||S.lock||K.mode!=='play'||S.li!==0)return;
  if(k!==S.q.ans){K.fx([0,-3],'sine',.07);say(`That’s your ${k}. Find the ${S.q.ans}!`);K.toast(`That’s the ${k}`,900);return}
  S.lock=1;S.right++;S.score++;flash(k);K.great();say(`Yes! That’s the ${k}!`);hud();
  setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1300)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(S.show){const k=S.show;S.show=null;$('fig').innerHTML=inside(k)}
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great exploring!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'beat':'beats'} added to the family heart.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
