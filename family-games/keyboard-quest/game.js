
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
const ROWS=['qwertyuiop','asdfghjkl','zxcvbnm'];
const WORDS=['cat','sun','dal','jam','map','owl','kind','lamp','moon','star','book','leaf','frog','rice','milk','tree','lotus','mango','smile','peace','water','share','happy','tiger'];
const SAYS=['live and let live','be kind to all living beings','ahimsa paramo dharma','souls help one another','forgive and ask forgiveness','speak the truth gently','own less and share more','every life is precious','a calm mind sees clearly','small steps make long journeys'];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'keyboard-quest-1',name:'Keyboard quest',
  levels:['Find the letter','Type the word','Type kind sayings'],
  sub:s=>s.prog>=GOAL?'Your family has typed a whole storybook':'Every word you type adds a page to the family storybook',
  tally:s=>s.prog>=GOAL?`Your family typed ${s.prog} words`:s.prog?`${s.prog} of ${GOAL} words typed`:'Who’ll type the first word?',
  learn:`<ul><li><b>Little one</b> finds the letter shown on the keyboard.</li><li><b>Big kid</b> types short words, with the next key lit up to help.</li>
<li><b>Grown-up</b> types kind sayings, like “live and let live”, with no hints, and sees their speed in words per minute.</li></ul>
<p>The keyboard’s letters are not in alphabet order. The QWERTY layout was designed in the 1870s for typewriters. Rest your fingers on the middle row, ASDF and JKL, and reach up and down from there.</p>
<p>Works with the on-screen keys or a real keyboard. Take turns and see whose speed grows each week.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 200"><rect x="40" y="60" width="220" height="100" rx="12" fill="#2a3347" stroke="#66d9a3" stroke-width="3"/>';
  for(let r=0;r<3;r++)for(let c=0;c<9-r;c++){const i=r*9+c;h+=`<rect x="${55+c*22+r*11}" y="${75+r*26}" width="18" height="20" rx="3" fill="${i<k*3?'#66d9a3':'#eef3ff'}"/>`}$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:90},{time:120}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:0,n:0,lock:0,streak:0,miss:0,chars:0,words:0,used:[]};buildKb();next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,0,0)}
function buildKb(){$('kb').innerHTML=ROWS.map(r=>`<div>${[...r].map(c=>`<button data-k="${c}">${c.toUpperCase()}</button>`).join('')}</div>`).join('')+(S.li===2?'<div><button class="sp" data-k=" ">space</button></div>':'');
  $('kb').querySelectorAll('button').forEach(b=>b.onclick=()=>press(b.dataset.k))}
function keyEl(k){return $('kb').querySelector(`[data-k="${k===' '?' ':k}"]`)}
function next(){S.n++;S.lock=0;S.pos=0;$('stat').textContent='';
  if(S.li===0){const L=pick([...'abcdefghijklmnopqrstuvwxyz'].filter(x=>!S.used.includes(x)));S.used.push(L);S.target=L;$('target').className='big';$('target').textContent=L.toUpperCase();$('ask').textContent=`Find the letter ${L.toUpperCase()} on the keyboard.`;say(`Find the letter ${L.toUpperCase()}`);return}
  const list=S.li===1?WORDS:SAYS;const left=list.filter(w=>!S.used.includes(w));S.target=pick(left.length?left:list);S.used.push(S.target);$('target').className='';$('ask').textContent=S.li===1?'Type the word. The yellow key shows what comes next.':'Type the saying, spaces too.';show()}
function show(){const t=S.target,p=S.pos;$('target').innerHTML=`<span class="d">${esc(t.slice(0,p))}</span><span class="c">${esc(t[p]===' '?'␣':t[p]||'')}</span><span class="r">${esc(t.slice(p+1))}</span>`;
  $('kb').querySelectorAll('.hi').forEach(b=>b.classList.remove('hi'));if(S.li===1&&t[p]){const e=keyEl(t[p]);if(e)e.classList.add('hi')}
  if(S.li===2){const mins=S.t/60;$('stat').textContent=mins>0.05?`Speed: ${Math.round(S.chars/5/mins)} words per minute`:''}}
function flash(k,cls){const e=keyEl(k);if(!e)return;e.classList.remove('ok','no');void e.offsetWidth;e.classList.add(cls);setTimeout(()=>e.classList.remove(cls),300)}
function press(k){if(!S||S.lock||K.mode!=='play')return;
  if(S.li===0){if(k===S.target){S.lock=1;flash(k,'ok');S.right++;S.score++;K.great();say(`Yes! ${k.toUpperCase()}!`);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1300)}else{flash(k,'no');K.fx([0,-3],'sine',.07);say(`That's ${k.toUpperCase()}. Find ${S.target.toUpperCase()}.`)}return}
  const want=S.target[S.pos];if(k===want){S.pos++;S.chars++;K.note(5,0,.04,.04);flash(k,'ok');
    if(S.pos>=S.target.length){S.right++;const w=S.li===1?1:S.target.split(' ').length;S.words+=w;S.streak++;const p=(S.li===1?10:20)*Math.min(3,1+Math.floor(S.streak/3));S.score+=p;K.great();K.toast(`+${p}`,700);S.lock=1;hud();setTimeout(()=>{if(S){next()}},500)}else show()}
  else{S.miss++;S.streak=0;flash(k,'no');K.fx([-2],'square',.05)}}
addEventListener('keydown',e=>{if(!S||K.mode!=='play')return;const k=e.key.length===1?e.key.toLowerCase():'';if(/^[a-z ]$/.test(k)){if(k===' ')e.preventDefault();press(k)}});
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const mins=s.t/60,wpm=mins>0?Math.round(s.chars/5/mins):0,acc=s.chars+s.miss?Math.round(100*s.chars/(s.chars+s.miss)):100;
  K.end({score:s.score,added:s.li===0?s.right:s.words,title:s.li===0?'Letter finder!':'Time’s up!',lines:s.li===0?`${s.right} letters found.`:`${s.right} ${s.li===1?'words':'sayings'} typed. Speed ${wpm} words per minute, ${acc}% accurate.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
