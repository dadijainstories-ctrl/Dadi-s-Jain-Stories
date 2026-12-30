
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
const ANI=['🐰','🐿️','🐹','🦔','🐢','🐸'];
const COL=[['red','#e53935'],['blue','#1e88e5'],['green','#43a047'],['yellow','#fdd835']];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'steady-mind-1',name:'Steady mind',
  levels:['Boop the animals','Green go, red stop','Say the ink, not the word'],
  sub:s=>s.prog>=GOAL?'Your family has steady, calm minds':'Every steady answer adds a leaf to Bahubali’s vine',
  tally:s=>s.prog>=GOAL?`Your family grew ${s.prog} leaves`:s.prog?`${s.prog} of ${GOAL} leaves`:'Who’s feeling steady?',
  learn:`<p>A Jain story tells of the brothers <b>Bharat</b> and <b>Bahubali</b>, sons of Rishabhdev. To settle who would rule, they held three contests instead of a war: a staring contest, a water-splashing contest and a wrestling match. Bahubali won them all. But at the moment of victory he saw that winning against his brother meant nothing, gave it all up and became a monk.</p>
<p>He stood in meditation so long that vines grew up around his legs, yet perfect knowledge only came when he let go of his last bit of pride. The great statue at Shravanabelagola shows him with those vines.</p>
<ul><li><b>Little one</b> taps the animals that pop up.</li><li><b>Big kid</b> taps green lamps quickly but holds back on red ones. Stopping yourself is a skill called self-control.</li>
<li><b>Grown-up</b> taps the colour of the ink, not the word written. Your brain wants to read the word, so this takes a steady mind. It’s called the Stroop effect.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),lv=Math.round(n/GOAL*14);let h=`<svg viewBox="0 0 300 240"><ellipse cx="150" cy="226" rx="80" ry="10" fill="#0006"/><path d="M130 220V120q0-16 20-16t20 16v100z" fill="#c9b79a"/><circle cx="150" cy="80" r="22" fill="#c9b79a"/><path d="M128 120l-16 60M172 120l16 60" stroke="#c9b79a" stroke-width="12" stroke-linecap="round"/>`;
  for(let i=0;i<lv;i++){const side=i%2?1:-1,y=214-i*7,x=150+side*(14+((i*7)%6));h+=`<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#5cb85c" transform="rotate(${side*30} ${x} ${y})"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null;
const LV=[{time:25},{time:60,lives:3},{time:60,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,lock:0,streak:0,next:.8,cells:Array(9).fill(null),rts:[]};['field','word','opts'].forEach(k=>$(k).innerHTML='');
  if(i<2){$('ask').innerHTML=i===0?'Boop the animals as they pop up!':'Tap the green lamps. Don’t tap the red ones!';$('field').innerHTML=[...Array(9).keys()].map(k=>`<button class="hole" data-k="${k}" aria-label="Hole ${k+1}"><span></span></button>`).join('');
    $('field').querySelectorAll('.hole').forEach(b=>b.onclick=()=>tap(+b.dataset.k));if(i===0)say('Boop the animals!')}
  else{$('ask').innerHTML='Tap the colour of the ink<small>Not the word you read</small>';$('opts').innerHTML=COL.map((c,k)=>`<button class="cb" data-k="${k}"><i style="background:${c[1]}"></i>${c[0]}</button>`).join('');
    $('opts').querySelectorAll('.cb').forEach(b=>b.onclick=()=>ink(+b.dataset.k));stroop()}
  hud()}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.t/L.time,S.lives,L.lives||0)}
function cellEl(k){return $('field').children[k]}
function spawn(){const free=S.cells.map((c,k)=>c?-1:k).filter(k=>k>=0);if(!free.length)return;const k=pick(free);
  const red=S.li===1&&Math.random()<.35,life=S.li===0?2.2:Math.max(.75,1.4-S.t/90);S.cells[k]={red,until:S.t+life,born:S.t};
  const el=cellEl(k);el.classList.remove('hit','bad');el.firstChild.textContent=S.li===0?pick(ANI):red?'🔴':'🪔';el.classList.add('up')}
function down(k){S.cells[k]=null;const el=cellEl(k);el.classList.remove('up')}
function tap(k){if(!S||K.mode!=='play'||S.li===2)return;const c=S.cells[k],el=cellEl(k);if(!c)return;down(k);
  if(c.red){S.lives--;S.streak=0;el.classList.add('bad');K.bad();K.toast('Red means stop!',800);hud();if(S.lives<=0)finish();return}
  S.right++;S.streak++;const rt=S.t-c.born;S.rts.push(rt);const p=S.li===0?1:5+(rt<.5?5:0)+Math.min(5,Math.floor(S.streak/5));S.score+=p;el.classList.add('hit');K.fx([S.streak%8*2],'triangle',.1);if(S.li===0&&S.right%5===0)say(`${S.right}!`);hud()}
function stroop(){const w=ri(0,3);let c;const congruent=Math.random()<.25;c=congruent?w:(w+ri(1,3))%4;S.q={w,c,born:S.t};const el=$('word');el.textContent=COL[w][0].toUpperCase();el.style.color=COL[c][1];[...$('opts').children].forEach(b=>b.classList.remove('ok','no'))}
function ink(k){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,bs=[...$('opts').children];
  if(k===q.c){S.right++;S.streak++;const rt=S.t-q.born;S.rts.push(rt);const p=5+(rt<1.2?5:0)+(q.w!==q.c?3:0);S.score+=p;bs[k].classList.add('ok');K.fx([7,12],'triangle',.08);hud();S.lock=1;setTimeout(()=>{if(S){S.lock=0;stroop()}},250)}
  else{S.lives--;S.streak=0;bs[k].classList.add('no');K.bad();K.toast(`The ink was ${COL[q.c][0]}`,900);hud();if(S.lives<=0)return finish();S.lock=1;setTimeout(()=>{if(S){S.lock=0;stroop()}},700)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const avg=s.rts.length?Math.round(s.rts.reduce((a,b)=>a+b,0)/s.rts.length*1000):0;
  K.end({score:s.score,added:s.right,title:s.li===0?'Great booping!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} steady ${s.right===1?'answer':'answers'}`+(s.li&&avg?`, about ${avg} ms each.`:'.')});art()}
let last=0,tick=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'){S.t+=d;
    if(S.li<2){S.cells.forEach((c,k)=>{if(c&&S.t>c.until){down(k);if(!c.red&&S.li===1){S.streak=0}}});S.next-=d;if(S.next<=0){spawn();S.next=S.li===0?ri(7,12)/10:Math.max(.35,.8-S.t/150)+Math.random()*.3}}
    if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
