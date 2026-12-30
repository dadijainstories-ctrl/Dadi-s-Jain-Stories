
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
const SHP=['circle','square','triangle','star'],COL=[['red','#e0453a'],['blue','#3a7ad8'],['yellow','#f2c12e'],['green','#3fae5a']];
function shp(s,c,sz){const d=sz==='big'?40:24,st=`fill="${c}" stroke="#2a1606" stroke-width="2"`;
  const m={circle:`<circle cx="20" cy="20" r="16" ${st}/>`,square:`<rect x="5" y="5" width="30" height="30" rx="3" ${st}/>`,triangle:`<polygon points="20,4 37,35 3,35" ${st}/>`,star:`<path d="M20 3l5 11h12l-10 8 4 13-11-8-11 8 4-13-10-8h12z" ${st}/>`}[s];
  return `<svg width="${d}" height="${d}" viewBox="0 0 40 40" aria-hidden="true">${m}</svg>`}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const NUMW=['zero','one','two','three'];
// Clue makers: each returns {t:text, f:test(card)}
const CL={
 col:c=>({t:`It is ${COL[c][0]}`,f:x=>x.c===c}),notcol:c=>({t:`It is not ${COL[c][0]}`,f:x=>x.c!==c}),
 notshp:s=>({t:`Its shapes are not ${s}s`,f:x=>x.s!==s}),
 n:n=>({t:`It has exactly ${NUMW[n]} ${n===1?'shape':'shapes'}`,f:x=>x.n===n}),more:n=>({t:`It has more than ${NUMW[n]} ${n===1?'shape':'shapes'}`,f:x=>x.n>n}),
 big:()=>({t:'Its shapes are big',f:x=>x.z==='big'}),small:()=>({t:'Its shapes are small',f:x=>x.z==='small'}),
 either:(a,b)=>({t:`It is ${COL[a][0]} or ${COL[b][0]}`,f:x=>x.c===a||x.c===b})};
function cardAttrs(){return{s:pick(SHP),c:ri(0,3),n:ri(1,3),z:Math.random()<.5?'big':'small'}}
function clueFor(card,kind){switch(kind){
  case 'col':return CL.col(card.c);case 'notcol':{let c;do c=ri(0,3);while(c===card.c);return CL.notcol(c)}
  case 'shp':return{t:`Its shapes are ${card.s}s`,f:x=>x.s===card.s};case 'notshp':{let s;do s=pick(SHP);while(s===card.s);return CL.notshp(s)}
  case 'n':return CL.n(card.n);case 'more':{if(card.n===1)return CL.n(1);return CL.more(ri(1,card.n-1))}
  case 'size':return card.z==='big'?CL.big():CL.small();case 'either':{let b;do b=ri(0,3);while(b===card.c);return Math.random()<.5?CL.either(card.c,b):CL.either(b,card.c)}}}
// Build a puzzle: a target, clues true of it, and other cards that each break at least one clue.
function build(li){const kinds=li===0?[pick(['col','shp'])]:li===1?shuffle(['col','shp','n','size']).slice(0,ri(2,3)):shuffle(['notcol','notshp',Math.random()<.5?'more':'n','size','either','shp']).slice(0,ri(3,4));
  for(let tries=0;tries<200;tries++){const target=cardAttrs(),clues=kinds.map(k=>clueFor(target,k)),cnt=li===0?4:li===1?6:8,cards=[target];let g=0;
    while(cards.length<cnt&&g++<400){const c=cardAttrs();if(clues.some(cl=>!cl.f(c))&&!cards.some(o=>o.s===c.s&&o.c===c.c&&o.n===c.n&&o.z===c.z))cards.push(c)}
    if(cards.length===cnt&&cards.filter(c=>clues.every(cl=>cl.f(c))).length===1)return{target,clues,cards:shuffle(cards)}}
  return build(li)}

const G={key:'every-condition-1',name:'Every condition',
  levels:['Follow one clue','Two or three clues','Tricky clues with not and or'],
  sub:s=>s.prog>=GOAL?'Your family met every condition, every time':'Find the one card that fits every clue',
  tally:s=>s.prog>=GOAL?`Your family solved ${s.prog} puzzles`:s.prog?`${s.prog} of ${GOAL} puzzles solved`:'Who’s the first detective?',
  learn:`<p>This game is inspired by the Jain story of <b>Chandanbala</b>. Mahavir made a secret vow: he would accept food only if a long list of unusual conditions were all true at once. For months, no one met them. Then Chandanbala, a princess who had been sold as a servant, offered him simple boiled lentils, and every condition was met.</p>
<ul><li><b>Little one</b> follows one clue, like “It is red”.</li><li><b>Big kid</b> keeps two or three clues in mind and rules cards out one by one.</li><li><b>Grown-up</b> handles “not”, “more than” and “either … or”. Tip: check each card against each clue, and cross it off as soon as one clue fails.</li></ul>
<p>This kind of careful step-by-step thinking is called <b>logical reasoning</b>.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:door};
const K=makeKit(G);
function door(){const n=Math.min(K.save.prog,GOAL),lit=Math.ceil(n/GOAL*12);let h='<svg viewBox="0 0 300 260"><rect x="70" y="40" width="160" height="200" rx="80" ry="70" fill="#24183c" stroke="#ffb84a" stroke-width="6"/><rect x="90" y="70" width="120" height="170" rx="60" ry="50" fill="#5a3f86"/>';
  for(let i=0;i<12;i++){const a=Math.PI*(1+i/11),x=150+Math.cos(a)*110,y=150+Math.sin(a)*100;h+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${i<lit?'#ffb84a':'#ffffff22'}"/>`}
  h+=`<path d="M100 240h100" stroke="#ffb84a" stroke-width="6"/><circle cx="150" cy="170" r="22" fill="#fff6ec"/><text class="dn" x="150" y="178" text-anchor="middle">${n}</text></svg>`;$('door').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:90,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;const p=S.p=build(S.li);
  $('clues').innerHTML=`<b>Find the card where…</b><ul>${p.clues.map(c=>`<li>${c.t}</li>`).join('')}</ul>`;if(S.li===0)say(p.clues[0].t);
  const cols=p.cards.length<=4?2:p.cards.length<=6?3:4;$('cards').style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;
  $('cards').innerHTML=p.cards.map((c,i)=>`<button class="cd" data-i="${i}" aria-label="${c.n} ${c.z} ${COL[c.c][0]} ${c.s}${c.n>1?'s':''}">${Array(c.n).fill(shp(c.s,COL[c.c][1],c.z)).join('')}</button>`).join('');
  const rows=Math.ceil(p.cards.length/cols);$('cards').style.gridAutoRows=`minmax(0,${Math.min(140,Math.floor(((innerHeight-260)/rows)))}px)`;
  $('cards').querySelectorAll('.cd').forEach(b=>b.onclick=()=>pickCard(+b.dataset.i,b))}
function pickCard(i,b){if(!S||S.lock||K.mode!=='play')return;const p=S.p,c=p.cards[i],ok=c===p.target;
  if(ok){S.lock=1;b.classList.add('ok');S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,pts=S.li===0?1:(10+(S.t-S.t0<(S.li===1?6:10)?5:0))*m;S.score+=pts;K.great();K.toast(S.li?`+${pts}`:'Yes!',800);
    $('cards').querySelectorAll('.cd').forEach((x,j)=>{if(j!==i)x.classList.add('x')});hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else next()},1200)}
  else{const broke=p.clues.find(cl=>!cl.f(c));b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.bad();
    if(S.li){S.lives--;S.streak=0;K.toast(`That one breaks: ${broke.t.toLowerCase()}`,1700);hud();if(S.lives<=0){S.lock=1;setTimeout(finish,1300)}}else{say(`Not that one. ${broke.t}.`);b.classList.add('x')}}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super detective!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'puzzle':'puzzles'} solved.`});door()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{door();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
