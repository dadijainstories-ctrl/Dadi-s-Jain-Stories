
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
const BC=['#e53935','#1e88e5','#43a047','#fdd835','#8e24aa','#fb8c00'];const BN=['red','blue','green','yellow','purple','orange'];const NOTE=[0,4,7,12,16,19];
const LV=[{bells:3,start:1,rounds:8,rev:0,speed:.75},{bells:4,start:2,lives:3,rev:0,speed:.6,max:14},{bells:6,start:3,lives:3,rev:1,speed:.5,max:12}];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'temple-bells-1',name:'Temple bells',
  levels:['Three little bells','Longer patterns','Backwards with six bells'],
  sub:s=>s.prog>=GOAL?'Your family rang every bell in the temple':'Every pattern you repeat rings a bell in the family temple',
  tally:s=>s.prog>=GOAL?`Your family rang ${s.prog} patterns`:s.prog?`${s.prog} of ${GOAL} patterns rung`:'Who’ll ring the first pattern?',
  learn:`<ul><li><b>Little one</b> watches and listens as the bells ring, then copies short patterns on three bells.</li><li><b>Big kid</b> copies longer and longer patterns on four bells. How long can you go?</li>
<li><b>Grown-up</b> rings six bells back in reverse order, a real test of working memory.</li></ul>
<p>Holding a pattern in your mind and repeating it trains working memory, which helps with reading, maths and following instructions. A handy trick: say the colours to yourself, or group them in twos and threes.</p>
<p>Many Jain temples have a bell, the ghanta, that visitors ring gently as they arrive.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="30" y="30" width="240" height="10" rx="5" fill="#c49a5a"/>';
  for(let i=0;i<6;i++){const x=55+i*38;h+=`<line x1="${x}" y1="40" x2="${x}" y2="62" stroke="#c49a5a" stroke-width="3"/><path d="M${x-14} 100q0-38 14-38t14 38z" fill="${i<k?BC[i]:'#5a4870'}"/><circle cx="${x}" cy="104" r="5" fill="${i<k?'#ffcf3c':'#4a3a60'}"/>`}
  h+='</svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null;
function ring(b,dur){const el=$('opts').children[b];if(!el)return;el.classList.add('lit');K.note(NOTE[b],K.now(),.7,.2,'sine');K.note(NOTE[b]+12,K.now(),.35,.06,'sine');setTimeout(()=>el.classList.remove('lit'),dur*1000)}
function begin(i){const L=LV[i];S={li:i,score:0,right:0,lives:L.lives||0,round:0,seq:[],lock:1,showAt:0,showI:0,phase:'show',pos:0};
  $('opts').className=L.bells===3?'b3':L.bells===6?'b6':'';$('opts').innerHTML=BC.slice(0,L.bells).map((c,j)=>`<button class="bell" data-i="${j}" style="background:${c}" aria-label="${BN[j]} bell">🔔</button>`).join('');
  $('opts').querySelectorAll('.bell').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
  for(let k=0;k<L.start;k++)S.seq.push(Math.floor(Math.random()*L.bells));newRound(true);hud()}
function hud(){const L=LV[S.li];K.hud(S.score,S.li===0?1-S.round/L.rounds:null,S.lives,L.lives||0)}
function dots(){$('dots').innerHTML=S.seq.map((_,i)=>`<i class="${i<S.pos?'on':''}"></i>`).join('')}
function newRound(first){S.phase='show';S.lock=1;S.showI=0;S.showAt=first?0.8:0.9;S.pos=0;S.q=null;$('ask').textContent='Watch and listen…';dots();if(S.li===0&&first)say('Watch the bells, then ring them the same way!')}
function expected(){const L=LV[S.li];return L.rev?S.seq[S.seq.length-1-S.pos]:S.seq[S.pos]}
function startInput(){S.phase='input';S.lock=0;const L=LV[S.li];$('ask').textContent=L.rev?'Now ring them in REVERSE order!':'Your turn!';S.q={ans:expected(),opts:[...Array(L.bells).keys()]}}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.phase!=='input')return;const L=LV[S.li];ring(i,.25);
  if(i===expected()){S.pos++;dots();if(S.pos>=S.seq.length){S.lock=1;S.right++;S.round++;const p=S.li===0?1:S.seq.length*10*(S.li);S.score+=p;K.great();if(S.li)K.toast(`+${p}`,800);else say('Well done!');hud();
      setTimeout(()=>{if(!S)return;if(S.li===0&&S.round>=L.rounds||L.max&&S.seq.length>=L.max)return finish(true);S.seq.push(Math.floor(Math.random()*L.bells));if(S.li===0&&S.seq.length>4)S.seq=S.seq.slice(-4);newRound()},900)}
    else S.q={ans:expected(),opts:S.q.opts}}
  else{S.lock=1;const el=$('opts').children[i];el.classList.remove('no');void el.offsetWidth;el.classList.add('no');K.bad();
    if(S.li===0){say('Oops! Let’s listen again.');setTimeout(()=>{if(S)newRound()},1200);return}
    S.lives--;hud();if(S.lives<=0)return setTimeout(()=>finish(false),900);K.toast('Listen again!',1200);setTimeout(()=>{if(S)newRound()},1300)}}
function finish(win){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const best=s.seq.length-(win?0:1);K.end({score:s.score,added:s.right,title:s.li===0?'Lovely ringing!':win?'Master of bells!':'Out of hearts',lines:s.li===0?`${s.right} ${s.right===1?'pattern':'patterns'} rung.`:`Longest pattern: ${Math.max(0,best)} bells. ${s.right} ${s.right===1?'pattern':'patterns'} rung.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&S.phase==='show'){const sp=LV[S.li].speed;S.showAt-=d;if(S.showAt<=0){if(S.showI<S.seq.length){ring(S.seq[S.showI],sp*.7);S.showI++;S.showAt=sp}else startInput()}}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
