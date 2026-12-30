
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

const GOAL=108;
// The Navkar Mantra: Prakrit line, English meaning.
const NV=[['Namo Arihantanam','I bow to the Arihants, who have conquered anger, pride, trickery and greed'],
 ['Namo Siddhanam','I bow to the Siddhas, the souls who are free forever'],
 ['Namo Ayariyanam','I bow to the Acharyas, the leaders of the monks and nuns'],
 ['Namo Uvajjhayanam','I bow to the Upadhyayas, who teach the scriptures'],
 ['Namo Loe Savva Sahunam','I bow to all the monks and nuns in the world'],
 ['Eso Pancha Namukkaro','These five bows'],['Savva Pava Ppanasano','destroy all wrongdoing'],
 ['Mangalanam Cha Savvesim','and of all good and holy things'],['Padhamam Havai Mangalam','this is the first and highest']];
const FIVE=[['Arihants',12],['Siddhas',8],['Acharyas',36],['Upadhyayas',25],['monks and nuns (Sadhus)',27]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];

const G={key:'navkar-mala-1',name:'Navkar mala',
  levels:['Count the beads','Put the mantra in order','Mala maths and meanings'],
  sub:s=>s.prog>=GOAL?'Your family’s mala has all 108 beads':'Every right answer adds a bead to the family mala',
  tally:s=>s.prog>=GOAL?`Your family strung all 108 beads`:s.prog?`${s.prog} of 108 beads on the mala`:'Who’s adding the first bead?',
  learn:`<p>The <b>Navkar Mantra</b> (also called the Namokar Mantra) is the most important Jain prayer. It bows to five kinds of great souls, honouring their qualities rather than any one person. Here it is with its meaning:</p>
<ul>${NV.map(([p,e])=>`<li><b>${p}</b>: ${e}</li>`).join('')}</ul>
<p>Jains often count recitations on a <b>mala</b> of 108 beads. One reason given for 108: the five great souls have 12 + 8 + 36 + 25 + 27 = 108 virtues between them (Arihants 12, Siddhas 8, Acharyas 36, Upadhyayas 25, monks and nuns 27).</p>
<ul><li><b>Little one</b> counts beads, with the phone counting aloud.</li><li><b>Big kid</b> puts the lines in order and learns what each one means.</li><li><b>Grown-up</b> answers questions about the five great souls and mala maths, like 108 ÷ 12.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:mala};
const K=makeKit(G);
function mala(){const n=Math.min(K.save.prog,GOAL),R=130;let h='<svg viewBox="-170 -170 340 340">';
  for(let i=0;i<108;i++){const a=-Math.PI/2+i*T/108+.12,x=Math.cos(a)*R,y=Math.sin(a)*R*.92;h+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.2" fill="${i<n?'#fff7e8':'#ffffff22'}" stroke="${i<n?'#c9963a':'none'}"/>`}
  h+=`<path d="M-10-${R*.92+4}l10 22 10-22" fill="none" stroke="#ffe08a" stroke-width="3"/><circle cy="${-R*.92+26}" r="9" fill="#ffe08a"/><path d="M-6 ${-R*.92+34}l6 22 6-22z" fill="#c2551a"/>
   <text class="mn" y="6" text-anchor="middle" fill="#fff7e8">${n}</text><text y="34" text-anchor="middle" font-size="15" font-weight="800" fill="#ffe08a">of 108 beads</text></svg>`;
  $('mala').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:120,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;if(S.li===0)beads();else if(S.li===1)(S.n%3===0?meaning():order(S.n%3===1?5:9));else quiz()}
/* little one: count beads */
function beads(){const want=ri(S.n<3?2:3,S.n<3?5:10),total=Math.max(want+2,10);S.want=want;S.c=0;
  $('ask').innerHTML=`Count ${want} ${want===1?'bead':'beads'}<small>Tap each bead to slide it along</small>`;say(`Count ${NUM[want]} beads!`);
  let h=`<div id="beads"><svg viewBox="0 0 400 260"><path d="M20 60Q200 300 380 60" fill="none" stroke="#ffe08a" stroke-width="3"/>`;
  for(let i=0;i<total;i++){const t=(i+.5)/total,x=20+360*t,y=60+4*240*t*(1-t)*.92;h+=`<g class="bd" data-i="${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="#fff7e8" stroke="#c9963a" stroke-width="3"/><text class="bn" x="${x.toFixed(1)}" y="${(y+6).toFixed(1)}" text-anchor="middle" fill="#b4501a"></text></g>`}
  $('area').innerHTML=h+'</svg></div>';
  $('area').querySelectorAll('.bd').forEach(b=>{b.style.cursor='pointer';b.addEventListener('click',()=>bead(b))})}
function bead(b){if(!S||S.lock||K.mode!=='play'||b.dataset.on)return;b.dataset.on=1;S.c++;b.querySelector('circle').setAttribute('fill','#ffe08a');b.querySelector('text').textContent=S.c;K.fx([S.c]);say(NUM[S.c]||String(S.c));
  if(S.c>=S.want){S.lock=1;S.right++;S.score++;K.great();K.toast(`${S.want}!`,900);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1300)}}
/* big kid: order the lines */
function order(n){S.ord=NV.slice(0,n);S.pos=0;const ids=shuffle(S.ord.map((_,i)=>i));
  $('ask').innerHTML=`Tap the lines in order<small>${n===5?'The five bows':'The whole Navkar Mantra'}</small>`;
  $('area').innerHTML=ids.map(i=>`<button class="ln${n>5?' c':''}" data-i="${i}"><span class="n"></span><b>${NV[i][1]}</b><i>${NV[i][0]}</i></button>`).join('');
  $('area').querySelectorAll('.ln').forEach(b=>b.onclick=()=>pickLine(b))}
function pickLine(b){if(!S||S.lock||K.mode!=='play'||b.classList.contains('done'))return;const i=+b.dataset.i;
  if(i===S.pos){b.classList.add('done');b.querySelector('.n').textContent=i+1;S.pos++;S.score+=5;K.fx([S.pos]);say(NV[i][1]);
    if(S.pos>=S.ord.length){S.lock=1;S.right++;S.score+=20;K.great();K.toast('In order!',1000);hud();setTimeout(()=>{if(S)next()},1400)}}
  else{S.lives--;K.bad();b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.toast(`Line ${S.pos+1}: ${NV[S.pos][0]}`,1600);hud();if(S.lives<=0){S.lock=1;setTimeout(finish,1200)}}
  hud()}
/* big kid: what does it mean? */
function meaning(){const i=ri(0,4),opts=shuffle([0,1,2,3,4]).slice(0,4);if(!opts.includes(i))opts[0]=i;const o=shuffle(opts);
  ask4(`What does “${NV[i][0]}” mean?`,'',o.map(j=>NV[j][1].replace(/^I bow to /,'Bowing to ').replace(/,.*$/,'')),o.indexOf(i),NV[i][1])}
/* grown-up: quiz */
function quiz(){const r=Math.random();let q,ans,opts,ex;
  if(r<.35){const [who,v]=pick(FIVE);q=`How many virtues do the ${who} have?`;ans=v;opts=[12,8,36,25,27];ex=`The ${who} have ${v} virtues.`}
  else if(r<.55){const a=ri(1,5),b=ri(0,107);q=`You have counted ${a} full ${a===1?'round':'rounds'} of the mala and ${b} more beads. How many recitations?`;ans=a*108+b;opts=[ans,ans+108,ans-10,ans+12].filter(x=>x>0);ex=`${a} × 108 + ${b} = ${ans}`}
  else if(r<.7){const d=pick([2,3,4,6,9,12,27,36,54]);q=`108 ÷ ${d} = ?`;ans=108/d;opts=[ans,ans+1,ans*2,Math.max(1,ans-2)];ex=`108 ÷ ${d} = ${ans}`}
  else if(r<.85){const i=ri(0,8);q=`Which line comes after “${NV[i][0]}”?`;if(i===8){return quiz()}ans=NV[i+1][0];opts=shuffle(NV.map(x=>x[0]).filter(x=>x!==ans&&x!==NV[i][0])).slice(0,3).concat(ans);ex=`${NV[i][0]} is followed by ${ans}.`}
  else{const pairs=[['who teach the scriptures','Namo Uvajjhayanam'],['who are free forever','Namo Siddhanam'],['who lead the monks and nuns','Namo Ayariyanam'],['who have conquered their inner enemies','Namo Arihantanam']];const [d,a]=pick(pairs);q=`Which line bows to the great souls ${d}?`;ans=a;opts=shuffle(NV.slice(0,5).map(x=>x[0]).filter(x=>x!==a)).slice(0,3).concat(a);ex=`${a}`}
  opts=[...new Set(opts.map(String))];while(opts.length<4)opts.push(String(+opts[0]+opts.length*3));opts=shuffle(opts.slice(0,4));if(!opts.includes(String(ans)))opts[0]=String(ans);opts=shuffle(opts);
  ask4(q,'',opts,opts.indexOf(String(ans)),ex)}
function ask4(q,sm,opts,ai,ex){S.ai=ai;S.ex=ex;S.t0=S.t;$('ask').innerHTML=`${q}${sm?`<small>${sm}</small>`:''}`;
  $('area').innerHTML=`<div class="opt">${opts.map((o,i)=>`<button class="ob" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
  $('area').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const ok=i===S.ai,bs=[...$('area').querySelectorAll('.ob')];bs.forEach((b,j)=>{if(j===S.ai)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=(10+(S.t-S.t0<4?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(S.ex,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?900:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Lovely counting!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} new ${s.right===1?'bead':'beads'} for the family mala.`});mala()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{mala();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
