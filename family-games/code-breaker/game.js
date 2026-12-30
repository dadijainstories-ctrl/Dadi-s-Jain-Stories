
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
const SYM=['⭐','🌙','❤️','🔷','🟢','🔺'];
const ANI=[['🐘','elephant'],['🐢','tortoise'],['🐍','snake'],['🐂','bull'],['🐒','monkey'],['🦁','lion'],['🐟','fish'],['🦌','deer']];
const W={3:['JIN','VOW','ANT','BEE','COW','OWL','SUN','APE','YAK','HUT','JOY','KIN'],
 4:['JAIN','DAYA','PUJA','DIYA','MALA','JIVA','LAMP','BELL','LION','KIND','MOON','STAR','TRUE','VOWS','CALM','FLAG'],
 5:['LOTUS','KARMA','SATYA','PEACE','SANGH','TAPAS','AARTI','MERCY','TRUTH','SHARE']};
const MOR={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'};
const BR={A:'⠁',B:'⠃',C:'⠉',D:'⠙',E:'⠑',F:'⠋',G:'⠛',H:'⠓',I:'⠊',J:'⠚',K:'⠅',L:'⠇',M:'⠍',N:'⠝',O:'⠕',P:'⠏',Q:'⠟',R:'⠗',S:'⠎',T:'⠞',U:'⠥',V:'⠧',W:'⠺',X:'⠭',Y:'⠽',Z:'⠵'};
const AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const num=c=>AZ.indexOf(c)+1;
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'code-breaker-1',name:'Jain code breaker',
  levels:['Symbol secrets','Number and picture codes','Shift, Morse, Braille, binary'],
  sub:s=>s.prog>=GOAL?'Your family cracked the master code':'Every code you crack opens one more lock on the family safe',
  tally:s=>s.prog>=GOAL?`Your family cracked ${s.prog} codes`:s.prog?`${s.prog} of ${GOAL} codes cracked`:'Who’ll crack the first code?',
  learn:`<ul><li><b>Little one</b> reads a key to find which Tirthankara sign hides behind each symbol: the elephant, the lion, the snake, the tortoise.</li><li><b>Big kid</b> cracks number codes (A=1, B=2…), picture codes and backwards words that hide Jain words like JAIN, PUJA, JIVA and KARMA.</li>
<li><b>Grown-up</b> decodes shift codes, Morse code, Braille and binary to reveal words like SATYA, LOTUS and SANGH.</li></ul>
<p>Codes are everywhere. Louis Braille invented his raised-dot letters at 15 so that blind people could read with their fingers. Jain scribes copied their scriptures by hand, letter by careful letter, for over a thousand years, and some old manuscripts use special number words in place of digits.</p>
<p>Try sending each other a secret Jain word in the A=1, B=2 code at dinner tonight.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*5);let h='<svg viewBox="0 0 300 200"><rect x="80" y="40" width="140" height="130" rx="16" fill="#173328" stroke="#5cf2a0" stroke-width="4"/>';
  for(let i=0;i<5;i++)h+=`<circle cx="${110+i*20}" cy="80" r="7" fill="${i<k?'#5cf2a0':'#ffffff22'}"/>`;
  h+=`<circle cx="150" cy="128" r="26" fill="none" stroke="#5cf2a0" stroke-width="5"/><line x1="150" y1="128" x2="${150+18*Math.cos(n/10)}" y2="${128+18*Math.sin(n/10)}" stroke="#ffd75c" stroke-width="5" stroke-linecap="round"/><text x="150" y="30" text-anchor="middle" font-size="18" fill="#5cf2a0" font-family="Courier New,monospace">3·15·4·5</text></svg>`;
  $('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:''};['key','big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function setKey(items){$('key').innerHTML=items.map(x=>`<span>${esc(x)}</span>`).join('')}
function words(len,ans,k){return shuffle([ans,...shuffle(W[len].filter(w=>w!==ans)).slice(0,k-1)])}
function shift(w,s){return [...w].map(c=>AZ[(num(c)-1+s+26)%26]).join('')}
function next(){S.n++;S.lock=0;S.t0=S.t;setKey([]);$('big').textContent='';let q,a,o,type;
  if(S.li===0){const sy=shuffle(SYM).slice(0,3),an=shuffle(ANI).slice(0,3),j=Math.floor(Math.random()*3);
    setKey(sy.map((s,i)=>`${s} = ${an[i][0]}`));q=`Which animal is hiding behind the ${sy[j]}?`;a=an[j][0];o=shuffle(an.map(x=>x[0]));
    S.q={ans:a,opts:o,nm:an[j][1]};$('ask').textContent=q;$('big').textContent=sy[j];say(`Which animal is hiding behind this shape? Look at the key.`);setOpts(o,'three','em');return}
  do type=pick(S.li===1?['num','num','back','pic','enc']:['shift','shift','morse','braille','binary','sum']);while(type===S.last&&Math.random()<.7);S.last=type;
  if(type==='num'){a=pick(W[pick([3,4])]);setKey(['A=1','B=2','C=3','…','M=13','…','Z=26']);q='Crack the number code. Which word is it?';$('big').textContent=[...a].map(num).join(' · ');o=words(a.length,a,4)}
  else if(type==='back'){a=pick(W[pick([4,5])]);q='This word is written backwards. What is it?';$('big').textContent=[...a].reverse().join('');o=words(a.length,a,4)}
  else if(type==='pic'){a=pick(W[3]);const ic=shuffle(['🍎','🍌','⭐','🌸','🎈','🐚','🍪']),m={};[...new Set(a)].forEach((c,i)=>m[c]=ic[i]);
    const extra=shuffle([...AZ].filter(c=>!m[c])).slice(0,2);extra.forEach((c,i)=>m[c]=ic[5+i]);
    setKey(shuffle(Object.keys(m)).map(c=>`${m[c]} = ${c}`));q='Use the key. Which word do the pictures spell?';$('big').textContent=[...a].map(c=>m[c]).join(' ');o=words(3,a,4)}
  else if(type==='enc'){const w=pick(W[3]);a=[...w].map(num).join(' ');setKey(['A=1','B=2','C=3','…','M=13','…','Z=26']);q=`Which number code spells ${w}?`;
    const bad=new Set();while(bad.size<3){const k=Math.floor(Math.random()*3),d=pick([-1,1,2,-2]),c=[...w].map(num);c[k]=Math.min(26,Math.max(1,c[k]+d));const s=c.join(' ');if(s!==a)bad.add(s)}o=shuffle([a,...bad])}
  else if(type==='shift'){a=pick(W[pick([4,5])]);const s=pick([1,2,3]);q=`Each letter was moved ${s} ${s===1?'step':'steps'} forward in the alphabet. Move them back to read the word.`;
    setKey([`A→${shift('A',s)}`,`B→${shift('B',s)}`,'…',`Z→${shift('Z',s)}`]);$('big').textContent=shift(a,s);o=words(a.length,a,4)}
  else if(type==='morse'){a=pick(W[3]);const ks=[...new Set([...a,...shuffle([...AZ].filter(c=>!a.includes(c))).slice(0,3)])];setKey(shuffle(ks).map(c=>`${c} ${MOR[c].replace(/\./g,'•').replace(/-/g,'–')}`));
    q='Read the Morse code with the key. Which word is it?';$('big').textContent=[...a].map(c=>MOR[c].replace(/\./g,'•').replace(/-/g,'–')).join(' / ');o=words(3,a,4)}
  else if(type==='braille'){a=pick(W[pick([3,4])]);const ks=[...new Set([...a,...shuffle([...AZ].filter(c=>!a.includes(c))).slice(0,3)])];setKey(shuffle(ks).map(c=>`${BR[c]} ${c}`));
    q='Read the Braille letters with the key. Which word is it?';$('big').textContent=[...a].map(c=>BR[c]).join(' ');o=words(a.length,a,4)}
  else if(type==='binary'){const n=1+Math.floor(Math.random()*15);a=String(n);setKey(['8','4','2','1']);q='Computers count in binary. Each 1 switches on the place value above it. Which number is this?';
    $('big').textContent=n.toString(2).padStart(4,'0').split('').join(' ');const bad=new Set();while(bad.size<3){const d=n+pick([-3,-2,-1,1,2,3,4,-4]);if(d>0&&d<16&&d!==n)bad.add(String(d))}o=shuffle([a,...bad])}
  else{const w=pick(W[4]);const t=[...w].reduce((x,c)=>x+num(c),0);a=String(t);setKey(['A=1','B=2','…','Z=26']);q=`Using A=1, B=2 … Z=26, what do the letters of ${w} add up to?`;
    $('big').textContent=[...w].join(' + ');const bad=new Set();while(bad.size<3){const d=t+pick([-5,-3,-2,-1,1,2,3,5]);if(d>0&&d!==t)bad.add(String(d))}o=shuffle([a,...bad])}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Check the key again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! It's the ${q.nm}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Secret spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'code':'codes'} cracked.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
