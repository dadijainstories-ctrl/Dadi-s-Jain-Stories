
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
const BK={animals:['CAT','DOG','COW','LION','FROG','GOAT','DUCK','BEAR','DEER','FISH'],fruit:['MANGO','APPLE','PEAR','PLUM','LIME','FIG','KIWI','DATE','GRAPE'],colours:['RED','BLUE','PINK','GOLD','GREY','TEAL','GREEN','WHITE']};
const GR={'Jain words':['AHIMSA','KARMA','MOKSHA','JIVA','SATYA','NAVKAR','DIWALI','ASTEYA','SAMAYIKA','PALITANA','AGAMA','JINA'],'science words':['ATOM','ENERGY','MAGNET','PLANET','GRAVITY','OXYGEN','FOSSIL','LIGHT','CARBON','ORBIT']};
const LET='ABCDEFGHIJKLMNOPRSTUVWY';
function place(N,words,dirs){for(let tries=0;tries<200;tries++){const g=Array.from({length:N},()=>Array(N).fill('')),pl=[];let okAll=true;
  for(const w of words){let done=false;for(let t=0;t<120&&!done;t++){const [dr,dc]=pick(dirs),r0=ri(0,N-1),c0=ri(0,N-1),r1=r0+dr*(w.length-1),c1=c0+dc*(w.length-1);if(r1<0||r1>=N||c1<0||c1>=N)continue;
    let fit=true;for(let i=0;i<w.length;i++){const ch=g[r0+dr*i][c0+dc*i];if(ch&&ch!==w[i]){fit=false;break}}if(!fit)continue;for(let i=0;i<w.length;i++)g[r0+dr*i][c0+dc*i]=w[i];pl.push({w,r0,c0,r1,c1});done=true}
    if(!done){okAll=false;break}}
  if(okAll){for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(!g[r][c])g[r][c]=pick([...LET]);return {g,pl}}}return null}
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'word-search-1',name:'Word search',
  levels:['Find the letter','Words across and down','Words every way'],
  sub:s=>s.prog>=GOAL?'Your family found every hidden word':'Every word you find lights a star on the family word map',
  tally:s=>s.prog>=GOAL?`Your family found ${s.prog} words`:s.prog?`${s.prog} of ${GOAL} found`:'Who’ll find the first word?',
  learn:`<ul><li><b>Little one</b> finds every copy of one letter in a small grid.</li><li><b>Big kid</b> finds animal, fruit and colour words hidden across and down. Tap the first letter, then the last.</li>
<li><b>Grown-up</b> finds Jain and science words hidden in every direction, even diagonally and backwards.</li></ul>
<p>Word searches build spelling and careful scanning. A tip: look for an unusual letter in the word, like the K in KARMA, then check around it.</p>
<p>Jain words to find include ahimsa (doing no harm), satya (truth), asteya (not stealing), moksha (freedom of the soul) and samayika (a time of calm).</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*25);let h='<svg viewBox="0 0 300 220"><rect x="50" y="10" width="200" height="200" rx="12" fill="#fff" stroke="#7a4a12" stroke-width="4"/>';
  const L='AHIMSAKARMAJIVAMOKSHANAVK';for(let i=0;i<25;i++){const x=70+(i%5)*40,y=40+Math.floor(i/5)*38;h+=`<text x="${x}" y="${y}" font-size="22" font-weight="800" text-anchor="middle" fill="${i<k?'#0e8f86':'#d9cbb0'}" font-family="Nunito,sans-serif">${L[i]}</text>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:240,N:6,words:4,dirs:[[0,1],[1,0]]},{time:300,N:8,words:6,dirs:[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]]}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:0,n:0,lock:0,puz:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,0,0)}
function next(){S.n++;S.lock=0;S.sel=-1;const L=LV[S.li];
  if(S.li===0){const tl=pick(['A','B','M','S','T','O','E']),cnt=ri(2,4),cells=Array(16).fill(0).map(()=>pick([...LET].filter(x=>x!==tl)));shuffle([...Array(16).keys()]).slice(0,cnt).forEach(k=>cells[k]=tl);
    S.g=[0,1,2,3].map(r=>cells.slice(r*4,r*4+4));S.target=tl;S.left=cnt;S.found={};$('ask').textContent=`Find every letter ${tl}!`;$('words').innerHTML=`<span>${cnt} to find</span>`;draw(4);say(`Can you find every letter ${tl}?`);return}
  const pool=S.li===1?BK:GR,theme=pick(Object.keys(pool));let res=null,words;while(!res){words=shuffle(pool[theme].filter(w=>w.length<=L.N)).slice(0,L.words);res=place(L.N,words,L.dirs)}
  S.g=res.g;S.pl=res.pl;S.found={};S.fw=[];S.puz++;$('ask').textContent=`Find the ${theme}! Tap the first and last letter.`;drawWords();draw(L.N)}
function drawWords(){$('words').innerHTML=S.pl.map(p=>`<span class="${S.fw.includes(p.w)?'f':''}">${p.w}</span>`).join('')}
function draw(N){$('grid').className='n'+N;$('grid').style.gridTemplateColumns=`repeat(${N},1fr)`;
  $('grid').innerHTML=S.g.flat().map((ch,k)=>`<button class="c${S.found[k]?' f':''}${k===S.sel?' sel':''}" data-k="${k}">${ch}</button>`).join('');$('grid').querySelectorAll('.c').forEach(b=>b.onclick=()=>tap(+b.dataset.k))}
function tap(k){if(!S||S.lock||K.mode!=='play')return;const N=S.g.length,r=Math.floor(k/N),c=k%N;
  if(S.li===0){if(S.found[k])return;if(S.g[r][c]===S.target){S.found[k]=1;S.left--;K.good();S.right++;S.score++;$('words').innerHTML=`<span>${S.left} to find</span>`;draw(4);hud();if(S.left===0){S.lock=1;K.cheer();say('You found them all!');setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1500)}}
    else{const b=$('grid').children[k];b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.06);say(`That is ${S.g[r][c]}. Look for ${S.target}!`)}return}
  if(S.sel<0){S.sel=k;draw(N);return}if(S.sel===k){S.sel=-1;draw(N);return}
  const r0=Math.floor(S.sel/N),c0=S.sel%N,dr=Math.sign(r-r0),dc=Math.sign(c-c0),len=Math.max(Math.abs(r-r0),Math.abs(c-c0))+1;
  let hit=null;if((r-r0===0||c-c0===0||Math.abs(r-r0)===Math.abs(c-c0))){const w=Array.from({length:len},(_,i)=>S.g[r0+dr*i][c0+dc*i]).join('');hit=S.pl.find(p=>!S.fw.includes(p.w)&&(p.w===w||p.w===[...w].reverse().join(''))&&((p.r0===r0&&p.c0===c0&&p.r1===r&&p.c1===c)||(p.r0===r&&p.c0===c&&p.r1===r0&&p.c1===c0)))}
  if(hit){for(let i=0;i<len;i++)S.found[(r0+dr*i)*N+c0+dc*i]=1;S.fw.push(hit.w);S.right++;const p=10*S.li+hit.w.length;S.score+=p;K.great();K.toast(`${hit.w}! +${p}`,900);S.sel=-1;drawWords();draw(N);hud();
    if(S.fw.length===S.pl.length){S.lock=1;const bonus=S.li===1?30:60;S.score+=bonus;K.cheer();K.toast(`All found! +${bonus}`,1500);hud();setTimeout(()=>{if(S)next()},1700)}}
  else{const b=$('grid').children[k];b.classList.add('no');K.fx([0,-3],'sine',.06);S.sel=k;setTimeout(()=>{if(S)draw(N)},350)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Letter detective!':'Time’s up!',lines:s.li===0?`${s.right} letters found.`:`${s.right} words found in ${s.puz} ${s.puz===1?'puzzle':'puzzles'}.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
