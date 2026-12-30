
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

const GOAL=500;
const LV=[{time:0,pairs:8},{time:60},{time:75}];
const TARGETS=[20,50,100,30,40,60,25,75,90];
const DOTS={1:[[50,62]],2:[[38,62],[62,62]],3:[[34,66],[50,58],[66,66]],4:[[38,56],[62,56],[38,70],[62,70]],5:[[34,56],[66,56],[50,63],[34,70],[66,70]]};
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
function lamp(v,on,dots){
  const face=dots?DOTS[v].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#fff4dc"/>`).join(''):`<text class="num" x="50" y="74" text-anchor="middle">${v}</text>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${on?`<circle cx="50" cy="34" r="30" fill="#ffc94a" opacity=".25"/><g class="fl"><path d="M50 8q14 20 0 38-14-18 0-38z" fill="#ff9a2c"/><path d="M50 22q7 12 0 22-7-10 0-22z" fill="#ffe27a"/></g>`:`<path d="M50 40v6" stroke="#6a4a2a" stroke-width="3"/>`}
  <path d="M10 48q40-8 80 0-6 38-40 40-34-2-40-40z" fill="${on?'#d9783a':'#a0522d'}"/><path d="M10 48q40-8 80 0-40 10-80 0z" fill="${on?'#f0a050':'#7a3a1e'}"/><path d="M82 46l12-6-8 10z" fill="#a0522d"/>${face}</svg>`}

const G={key:'pavapuri-lamps-1',name:'Pavapuri lamps',
  levels:['Light two lamps with the same dots','Light pairs that make 10','Bigger totals, against the clock'],
  sub:s=>s.prog>=GOAL?'Pavapuri is glowing with your family’s lamps':'Every pair you light glows on the pond',
  tally:s=>s.prog>=GOAL?`Your family lit ${s.prog} lamps`:s.prog?`${s.prog} of ${GOAL} lamps lit`:'Who’s lighting the first lamp?',
  learn:`<p>Jains celebrate <b>Diwali</b> as the night Mahavir, the 24th Tirthankara, reached <b>moksha</b>, freedom from the cycle of birth and death. It happened at Pavapuri, in Bihar, India.</p>
<p>The Kalpa Sutra tells how the kings of the land lit lamps that night: the light of Mahavir’s knowledge had gone, so they made light with lamps instead. Today the white Jal Mandir temple stands in a lotus pond at Pavapuri.</p>
<p>The maths:</p><ul><li><b>Little one</b> matches lamps by counting dots, and learns to see small numbers at a glance.</li><li><b>Big kid</b> finds pairs that make 10, the number bonds that make adding and subtracting easy.</li><li><b>Grown-up</b> finds pairs for bigger totals like 50, 75 and 100. Tip: for 100, the tens add to 90 and the ones add to 10.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:scene};
const K=makeKit(G);

function scene(){const n=Math.min(K.save.prog,GOAL),k=Math.min(60,Math.ceil(n/8));
  let lamps='';for(let i=0;i<k;i++){const x=20+((i*53)%360),y=232+((i*29)%40);lamps+=`<g transform="translate(${x} ${y}) scale(.18)"><circle cx="50" cy="34" r="30" fill="#ffc94a" opacity=".35"/><path d="M50 8q14 20 0 38-14-18 0-38z" fill="#ff9a2c"/><path d="M10 48q40-8 80 0-6 38-40 40-34-2-40-40z" fill="#d9783a"/></g>`}
  let st='';for(let i=0;i<40;i++)st+=`<circle cx="${(i*97)%400}" cy="${(i*53)%150}" r="${1+(i%3)*.6}" fill="#fff4dc" opacity="${.3+(i%4)*.15}"/>`;
  $('scene').innerHTML=`<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet"><rect width="400" height="300" fill="none"/>${st}
   <circle cx="330" cy="50" r="16" fill="none" stroke="#fff4dc" stroke-opacity=".25"/>
   <path d="M0 210q200-16 400 0v90H0z" fill="#1a3a6a"/><path d="M0 214q200-14 400 0" stroke="#3a6aa0" stroke-width="2" fill="none"/>
   <rect x="182" y="196" width="140" height="10" fill="#e8e2d4"/>
   <g fill="#fffaf0"><rect x="150" y="160" width="100" height="44"/><rect x="140" y="200" width="120" height="8"/><path d="M168 160q0-46 32-62 32 16 32 62z"/><path d="M150 160q0-26 14-32v32zM250 160q0-26-14-32v32z"/></g>
   <g fill="#e8d9bf"><rect x="176" y="174" width="12" height="20" rx="6"/><rect x="194" y="172" width="12" height="22" rx="6"/><rect x="212" y="174" width="12" height="20" rx="6"/></g>
   <path d="M200 98v-18" stroke="#c98a4a" stroke-width="2"/><path d="M200 80l16 4-16 4z" fill="#e0453a"/>
   ${[60,96,300,342].map(x=>`<g transform="translate(${x} 222)"><ellipse rx="16" ry="4" fill="#2f7a4a"/><path d="M0-2q-6-10 0-16 6 6 0 16z" fill="#ff8aa0"/></g>`).join('')}
   ${lamps}</svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',()=>{fit();if(S)layout()});

/* ---------- a round ---------- */
let S=null,tick=0;
function begin(i){S={li:i,t:0,score:0,pairs:0,lit:0,streak:0,sel:-1,vals:[],target:i===1?10:0,ti:0,lock:0};
  if(i===2)newTarget();else fill();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.pairs/L.pairs,0,0)}
const mate=v=>S.li===0?v:S.target-v;
function pairVal(){if(S.li===0)return 1+Math.floor(Math.random()*5);if(S.li===1)return 1+Math.floor(Math.random()*9);
  const t=S.target;return t>=50&&Math.random()<.5?5*(1+Math.floor(Math.random()*(t/5-1))):1+Math.floor(Math.random()*(t-1))}
function fill(){const n=S.li===0?8:12,v=[];while(v.length<n){const a=pairVal();v.push(a,mate(a))}S.vals=shuffle(v);S.sel=-1;draw();goal()}
function newTarget(){S.target=TARGETS[S.ti++%TARGETS.length];fill();K.toast(`Now make ${S.target}`)}
function goal(){$('goal').innerHTML=S.li===0?`Same dots<small>Light two lamps that match</small>`:`Make ${S.target}<small>Light two lamps that add up to ${S.target}</small>`}
function layout(){const n=S.vals.length,cols=S.li===0?2:3,rows=Math.ceil(n/cols),box=$('lamps'),h=box.clientHeight||innerHeight-200,w=box.clientWidth||innerWidth-24,cell=Math.min((w-8*(cols-1))/cols,(h-8*(rows-1))/rows,150);
  box.style.gridTemplateColumns=`repeat(${cols},${Math.floor(cell)}px)`;box.style.gridAutoRows=Math.floor(cell)+'px';box.style.justifyContent='center'}
function draw(){$('lamps').innerHTML=S.vals.map((v,i)=>`<button class="lp${i===S.sel?' sel':''}" data-i="${i}" aria-label="Lamp ${S.li===0?'with '+v+(v===1?' dot':' dots'):v}">${lamp(v,false,S.li===0)}</button>`).join('');
  $('lamps').querySelectorAll('.lp').forEach(b=>b.onclick=()=>tap(+b.dataset.i,b));layout()}
function tap(i,b){if(!S||S.lock||K.mode!=='play')return;
  if(S.sel===i){S.sel=-1;b.classList.remove('sel');return}
  if(S.sel<0){S.sel=i;b.classList.add('sel');K.fx([4],'sine',.07);return}
  const j=S.sel,a=S.vals[j],z=S.vals[i],bs=$('lamps').children,ok=S.li===0?a===z:a+z===S.target;
  if(ok){S.lock=1;S.pairs++;S.lit+=2;S.streak++;const p=S.li===0?1:10+(S.streak>2?5:0);S.score+=p;K.great();
    [bs[j],bs[i]].forEach((x,k)=>{x.classList.remove('sel');x.innerHTML=lamp(k?z:a,true,S.li===0)});
    say(S.li===0?`${a} and ${z}!`:`${a} and ${z} make ${S.target}!`);K.toast(S.li===0?`${a} and ${z}`:`${a} + ${z} = ${S.target}`,900);hud();
    setTimeout(()=>{if(!S)return;[bs[j],bs[i]].forEach(x=>x.classList.add('out'));
      setTimeout(()=>{if(!S)return;S.lock=0;S.sel=-1;
        if(S.li===0&&S.pairs>=LV[0].pairs)return finish();
        if(S.li===2&&S.pairs%4===0)return newTarget();
        const q=pairVal();S.vals[j]=q;S.vals[i]=mate(q);if(Math.random()<.5)[S.vals[j],S.vals[i]]=[S.vals[i],S.vals[j]];draw()},550)},650)}
  else{S.streak=0;K.bad();S.sel=-1;[bs[j],bs[i]].forEach(x=>{x.classList.remove('sel','no');void x.offsetWidth;x.classList.add('no')});
    if(S.li===0){say(`${a} and ${z} are different. Count the dots!`)}else{K.toast(`${a} + ${z} = ${a+z}`,900);if(S.li===2){S.t+=5;K.toast(`${a} + ${z} = ${a+z}  (−5 seconds)`,1100)}}hud()}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.lit,title:s.li===0?'Hooray, so many lamps!':'Time’s up!',lines:`${s.lit} lamps lit.`});scene()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{scene();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
