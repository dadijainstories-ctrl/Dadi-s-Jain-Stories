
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
const AN=['🐐','🐑','🐄','🦌','🐇','🐓','🦆','🐖','🐃'];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'neminath-gates-1',name:'Neminath’s gates',
  levels:['Open every pen','Switch puzzle, 3 by 3','Switch puzzle, 4 by 4'],
  sub:s=>s.prog>=GOAL?'Every animal is free, just as Neminath wished':'Every gate you open sets an animal free',
  tally:s=>s.prog>=GOAL?`Your family freed ${s.prog} animals`:s.prog?`${s.prog} of ${GOAL} animals freed`:'Who’ll open the first gate?',
  learn:`<p>A Jain story tells of <b>Prince Neminath</b>, who later became the 22nd Tirthankara. On the way to his wedding with Princess <b>Rajul</b>, he heard animals crying in pens. They were to be killed for the wedding feast. Neminath had every gate opened and the animals set free, then turned away from the wedding to become a monk. Rajul later followed him and became a nun.</p>
<ul><li><b>Little one</b> taps each pen to let the animal out.</li><li><b>Big kid</b> and <b>grown-up</b> solve a switching puzzle. Tapping a gate flips it and the gates above, below, left and right of it: open ones close and closed ones open. Get every gate open. Fewer taps earn a bonus.</li></ul>
<p>A tip: tapping the same gate twice undoes it, so each gate only ever needs one tap or none. The order of taps doesn’t matter, only which gates you tap.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*9);let h=`<svg viewBox="0 0 300 220"><rect x="0" y="150" width="300" height="70" fill="#b8e6a0"/>`;
  for(let i=0;i<9;i++){const x=20+i*31;if(i<k)h+=`<text x="${x+14}" y="${120-((i*13)%30)}" font-size="22" text-anchor="middle">${AN[i]}</text><path d="M${x} 150v-26M${x+26} 150v-26" stroke="#8a5a2a" stroke-width="3"/>`;else h+=`<rect x="${x}" y="122" width="26" height="28" fill="#c8945a" stroke="#8a5a2a" stroke-width="2"/><text x="${x+13}" y="144" font-size="16" text-anchor="middle">${AN[i]}</text>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{rounds:4},{time:150,N:3},{time:180,N:4}];
function begin(i){S={li:i,t:0,score:0,right:0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-(S.n-1)/L.rounds,0,0)}
function next(){S.n++;S.lock=0;S.taps=0;
  if(S.li===0){const N=S.n<3?2:3,M=N===2?3:3;S.N=M;S.cols=M;S.rows=N;S.st=Array(N*M).fill(0);S.em=S.st.map(()=>pick(AN));$('ask').innerHTML='Tap each pen to let the animals out!';say('Open the gates and let the animals go free!')}
  else{const N=LV[S.li].N;S.cols=S.rows=N;S.st=Array(N*N).fill(1);const k=S.li===1?Math.min(5,2+Math.floor(S.right/2)):Math.min(8,4+Math.floor(S.right/2));const taps=shuffle([...S.st.keys()]).slice(0,k);taps.forEach(i=>tog(i,true));S.sol=taps;
    if(S.st.every(v=>v))return next();S.k=k;S.em=S.st.map(()=>pick(AN));S.start=S.st.slice();$('ask').innerHTML=`Open every gate<small>Each tap flips a gate and its neighbours. Can you do it in ${k} taps?</small>`}
  draw();$('ctl').innerHTML=S.li?'<button id="reset">Start again</button><span id="moves">Taps: 0</span>':'';if(S.li)$('reset').onclick=()=>{if(S&&!S.lock){S.st=S.start.slice();S.taps=0;draw();$('moves').textContent='Taps: 0'}}}
function tog(i,quiet){const C=S.cols,R=S.rows,x=i%C,y=Math.floor(i/C);[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<C&&Y<R){const j=Y*C+X;S.st[j]^=1;if(!quiet){const e=$('grid').children[j];e.classList.remove('flip');void e.offsetWidth;e.classList.add('flip')}}})}
function draw(){$('board').innerHTML=`<div id="grid" style="grid-template-columns:repeat(${S.cols},1fr);grid-template-rows:repeat(${S.rows},1fr);aspect-ratio:${S.cols}/${S.rows}">`+S.st.map((v,i)=>`<button class="pen ${v?'open':'shut'}" data-i="${i}" aria-label="${v?'Open':'Closed'} gate"><span>${S.em[i]}</span></button>`).join('')+'</div>';
  $('grid').querySelectorAll('.pen').forEach(b=>b.onclick=()=>tap(+b.dataset.i))}
function tap(i){if(!S||S.lock||K.mode!=='play')return;
  if(S.li===0){if(S.st[i])return;S.st[i]=1;S.right++;S.score++;draw();K.fx([S.right%8*2]);say('Free!');hud();if(S.st.every(v=>v)){S.lock=1;K.great();setTimeout(()=>say('Every animal is free!'),600);setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1800)}return}
  tog(i);S.taps++;const els=[...$('grid').children];S.st.forEach((v,j)=>{els[j].className=`pen ${v?'open':'shut'} flip`;els[j].setAttribute('aria-label',v?'Open gate':'Closed gate')});$('moves').textContent=`Taps: ${S.taps}`;K.fx([S.st.filter(v=>v).length%12],'sine',.06);
  if(S.st.every(v=>v)){S.lock=1;S.right+=2;S.streak++;const top=S.taps<=S.k;const p=15+S.k*3+(top?15:0);S.score+=p;K.great();K.toast(top?`All gates open in ${S.taps} taps! +${p}`:`All gates open! +${p}`,1300);hud();setTimeout(()=>{if(S)next()},1500)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Every animal is free!':'Time’s up!',lines:`${s.right} ${s.right===1?'animal':'animals'} set free.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
