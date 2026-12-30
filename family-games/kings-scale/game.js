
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
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
/* ---------- the scale ---------- */
const BX=200,BY=120,ARM=130;
function apple(x,y){return `<g transform="translate(${x} ${y})"><circle r="11" fill="#e0453a" stroke="#7a1a1a" stroke-width="1.5"/><path d="M0-10q2-6 6-7" stroke="#6b4a1e" stroke-width="2.5" fill="none"/><path d="M1-12q6-6 10-2-6 4-10 2z" fill="#3c9a4a"/><ellipse cx="-4" cy="-4" rx="3" ry="4" fill="#ff8a7a"/></g>`}
function weight(x,y,v,w){const ww=w||Math.max(30,String(v).length*12+18);return `<g transform="translate(${x} ${y})"><path d="M${-ww/2} 0h${ww}l-4 -24h${-ww+8}z" fill="#8a8f98" stroke="#3a3f48" stroke-width="1.5"/><rect x="-6" y="-30" width="12" height="7" rx="3" fill="#8a8f98" stroke="#3a3f48" stroke-width="1.5"/><text y="-6" text-anchor="middle" class="wt">${v}</text></g>`}
function box(x,y,lbl){return `<g transform="translate(${x} ${y})"><rect x="-15" y="-30" width="30" height="30" rx="4" fill="#c98a4a" stroke="#5a3418" stroke-width="1.5"/><path d="M-15-22h30" stroke="#5a3418"/><text y="-8" text-anchor="middle" class="wt">${lbl}</text></g>`}
function panItems(items){// items: array of {k:'apple'|'w'|'box',v}
  const out=[];let x=-46,row=0,col=0;const per=4;
  items.forEach((it,i)=>{const c=i%per,r=Math.floor(i/per);const px=-42+c*28,py=-r*26;
    out.push(it.k==='apple'?apple(px,py-12):it.k==='box'?box(px,py,it.v):weight(px,py,it.v,26))});return out.join('')}
function scene(L,R,tilt,royal){const a=clamp(tilt,-1,1)*16,rad=a*Math.PI/180,lx=BX-Math.cos(rad)*ARM,ly=BY-Math.sin(rad)*ARM,rx=BX+Math.cos(rad)*ARM,ry=BY+Math.sin(rad)*ARM;
  const pan=(x,y,items)=>`<g class="pan" style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)"><path d="M0 0L-52 70M0 0L52 70" stroke="#c9963a" stroke-width="2"/><path d="M-64 70h128q-8 22-64 22t-64-22z" fill="#e8b44a" stroke="#8a5a1a" stroke-width="2"/><g transform="translate(0 70)">${panItems(items)}</g></g>`;
  let bg='';for(let i=0;i<6;i++)bg+=`<rect x="${10+i*70}" y="0" width="34" height="300" fill="#ffffff08"/>`;
  return `<svg viewBox="0 0 400 300">${bg}<path d="M0 270h400v30H0z" fill="#2e0810"/>
   ${royal?`<path d="M150 270q50-40 100 0z" fill="#7a1d2a"/>`:''}
   <path d="M${BX-40} 270h80l-14-16h-52z" fill="#c9963a" stroke="#8a5a1a" stroke-width="2"/><rect x="${BX-7}" y="${BY}" width="14" height="140" fill="#e8b44a" stroke="#8a5a1a" stroke-width="2"/>
   <g><line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#e8b44a" stroke-width="9" stroke-linecap="round"/><line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#8a5a1a" stroke-width="2"/></g>
   <circle cx="${BX}" cy="${BY}" r="10" fill="#f2c14e" stroke="#8a5a1a" stroke-width="2"/><path d="M${BX} ${BY-10}l0-18" stroke="#e8b44a" stroke-width="4"/><circle cx="${BX}" cy="${BY-32}" r="7" fill="#f2c14e"/>
   ${pan(lx,ly,L)}${pan(rx,ry,R)}</svg>`}

/* ---------- puzzles ---------- */
function puzzle(li,n){
  if(li===0){const a=ri(1,n<3?3:5);return{kind:'count',want:a,L:Array(a).fill({k:'apple'}),txt:`Make both sides the same`,sayit:`There ${a===1?'is 1 apple':'are '+a+' apples'} on this side. Make both sides the same!`}}
  if(li===1){const a=ri(2,9),b=ri(1,9),c=ri(1,Math.min(9,a+b-1)),x=a+b-c;return{kind:'missing',ans:x,L:[{k:'w',v:a},{k:'w',v:b}],R:[{k:'w',v:c}],txt:`${a} + ${b} = ${c} + ?`,opts:opts(x,1,18)}}
  const r=Math.random();
  if(r<.5||n<3){const k=ri(2,4),x=ri(1,9),a=ri(0,9),b=k*x+a;return{kind:'x',ans:x,L:[...Array(k).fill({k:'box',v:'?'}),...(a?[{k:'w',v:a}]:[])],R:[{k:'w',v:b}],txt:`${k}? ${a?'+ '+a+' ':''}= ${b}`,opts:opts(x,1,12)}}
  const k=ri(3,5),m=ri(1,k-1),x=ri(1,9),a=ri(0,8),b=(k-m)*x+a;return{kind:'x',ans:x,L:[...Array(k).fill({k:'box',v:'?'}),...(a?[{k:'w',v:a}]:[])],R:[...Array(m).fill({k:'box',v:'?'}),{k:'w',v:b}],txt:`${k}? ${a?'+ '+a+' ':''}= ${m===1?'':m}? + ${b}`,opts:opts(x,1,12)}}
function opts(x,lo,hi){const s=new Set([x]);const near=shuffle([x-1,x+1,x+2,x-2,x+3,x*2]);for(const v of near)if(v>=lo&&v<=hi&&s.size<4)s.add(v);while(s.size<4)s.add(lo+s.size+hi);return shuffle([...s])}
const weightOf=(items,x)=>items.reduce((a,it)=>a+(it.k==='apple'?1:it.k==='box'?x:it.v),0);

/* ---------- game ---------- */
const LV=[{time:0,rounds:6},{time:60,lives:3},{time:75,lives:3}];
const G={key:'kings-scale-1',name:'The king’s scale',
  levels:['Make both sides the same','Find the missing weight','Solve for the mystery box'],
  sub:s=>s.prog>=GOAL?'Your family balanced the scale 100 times':'A kind king, a frightened pigeon and a golden scale',
  tally:s=>s.prog?`${Math.min(s.prog,GOAL)} of ${GOAL} scales balanced`:'Who’s balancing first?',
  learn:`<p>This game is inspired by a Jain story. A frightened pigeon flew into the lap of <b>King Megharath</b>, chased by a hungry hawk. The hawk said it would accept food equal to the pigeon’s weight. The king would not let any other creature be harmed, so he offered himself, and put himself on the scale. The pigeon and hawk were really two heavenly beings testing his kindness. Jains tell this story because that soul was later born as <b>Shantinath</b>, the 16th Tirthankara.</p>
<p>The maths is about <b>balance</b>: when a scale is level, both sides are equal. That is what the = sign means.</p>
<ul><li><b>Little one</b> adds or takes away apples until both sides match, learning same, more and less.</li><li><b>Big kid</b> finds the missing number: 7 + 5 = 4 + ? means the right side needs 8.</li><li><b>Grown-up</b> solves for the mystery box. Take the same off both sides and the scale stays balanced: 3? + 4 = 19 becomes 3? = 15, so ? = 5.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:()=>{$('court').innerHTML=scene([{k:'apple'},{k:'apple'}],[{k:'w',v:2}],0,1);fit()}};
const K=makeKit(G);
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px');document.body.style.setProperty('--cb',($('ctl').offsetHeight||110)+'px')}
addEventListener('resize',fit);
let S=null,tick=0;
function begin(i){S={li:i,t:0,score:0,lives:LV[i].lives||0,n:0,right:0,streak:0,lock:0,p:null,R:[]};next();hud();fit()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function draw(tilt){const p=S.p;$('court').innerHTML=scene(p.L,p.kind==='count'?S.R:p.R.concat(S.R),tilt,0)}
function next(){S.n++;S.lock=0;S.R=[];const p=S.p=puzzle(S.li,S.n);
  $('eq').innerHTML=p.kind==='count'?`Same weight?<small>${p.txt}</small>`:`${p.txt}<small>${p.kind==='x'?'Every box weighs the same. What is in one box?':'Which weight balances the scale?'}</small>`;
  if(p.kind==='count'){$('opts').className='opts two';$('opts').innerHTML=`<button class="ob" id="addA">+ 1<small>Add an apple</small></button><button class="ob" id="remA">− 1<small>Take one away</small></button>`;
    $('addA').onclick=()=>count(1);$('remA').onclick=()=>count(-1);say(p.sayit);draw(-1)}
  else{$('opts').className='opts';$('opts').innerHTML=p.opts.map((v,i)=>`<button class="ob" data-i="${i}">${v}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>choose(+b.dataset.i,b));
    const l=weightOf(p.L,p.ans),r=weightOf(p.R,p.ans);draw(clamp((r-l)/6,-1,1))}
  fit()}
function count(d){if(!S||S.lock||K.mode!=='play')return;const p=S.p;if(d<0&&!S.R.length)return;if(d>0&&S.R.length>=8)return;
  if(d>0)S.R.push({k:'apple'});else S.R.pop();const diff=S.R.length-p.want;K.fx([S.R.length*2],'sine',.08);draw(clamp(diff/3,-1,1));
  if(diff===0){S.lock=1;S.score++;S.right++;K.great();say(`${p.want} and ${p.want}. Balanced!`);K.toast('Balanced!',1000);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1400)}
  else say(String(S.R.length))}
function choose(i,b){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const p=S.p,v=p.opts[i],ok=v===p.ans,bs=[...$('opts').children];
  if(p.kind==='missing')S.R=[{k:'w',v}];
  const l=weightOf(p.L,p.kind==='x'?v:0),r=weightOf(p.R.concat(S.R),p.kind==='x'?v:0);
  if(p.kind==='x'){$('court').innerHTML=scene(p.L.map(it=>it.k==='box'?{k:'box',v}:it),p.R.map(it=>it.k==='box'?{k:'box',v}:it),clamp((r-l)/6,-1,1),0)}else draw(clamp((r-l)/6,-1,1));
  bs.forEach((x,j)=>{if(p.opts[j]===p.ans)x.classList.add('ok');else if(j===i)x.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,pts=10*m;S.score+=pts;K.great();K.toast(`Balanced! +${pts}`,900)}
  else{S.lives--;S.streak=0;K.bad();K.toast(r>l?'Too heavy!':'Too light!',1100);setTimeout(()=>{if(S)K.toast(`It was ${p.ans}`,1100)},1000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1100:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Perfectly balanced!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'scale':'scales'} balanced.`});G.onMenu()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
