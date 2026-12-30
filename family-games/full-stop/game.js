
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
const LET='ABDEFGHMNQRT';
const END={'.':['Mahavira was the 24th Tirthankara','We eat our dinner before sunset','Dadi tells a Jain story every night','We say the Navkar Mantra each morning','Our temple has a white marble dome'],
 '?':['Shall we go to the temple today','Who was the first Tirthankara','Have you said the Navkar Mantra','Where is the temple flag','Who rang the temple bell'],
 '!':['Jai Jinendra, Dadi','Hooray, it is Diwali','Wow, look at that marble temple','Watch out, an ant is on the path','Happy Mahavir Jayanti']};
const CAP=[['Jains celebrate diwali too.','diwali'],['We visit the temple every sunday.','sunday'],['Lord rishabhdev was the first Tirthankara.','rishabhdev'],['We climbed the hill at palitana.','palitana'],
 ['Our pathshala teacher is Mrs mehta.','mehta'],['Riya and aarav say Jai Jinendra.','aarav'],['Mahavira was born in ancient india.','india'],['Lord parshvanath has a snake as his sign.','parshvanath'],
 ['Can i light the diya, please?','i'],['Our family went to ranakpur in May.','ranakpur']];
const GOOD=['Riya went to the temple on Monday.','Dadi says the Navkar Mantra every morning.','Can we visit Palitana in May?','Mahavira taught kindness to all.','Our pathshala meets on Sunday.'];
function spoil(s){const v=new Set();const w=s.split(' ');
  v.add(s[0].toLowerCase()+s.slice(1));v.add(s.slice(0,-1));
  const caps=w.map((x,i)=>i>0&&/^[A-Z]/.test(x)?i:-1).filter(i=>i>0);if(caps.length){const k=pick(caps),w2=[...w];w2[k]=w2[k][0].toLowerCase()+w2[k].slice(1);v.add(w2.join(' '))}
  else v.add(s.slice(0,-1)+(s.endsWith('?')?'.':'?'));return [...v].slice(0,3)}
const GR=[['Which sentence asks Dadi to come and eat with us before sunset?','Let’s eat, Dadi!',['Let’s eat Dadi!','Lets eat Dadi!','Let’s, eat Dadi!']],
 ['The puja plate belongs to one girl. Which is right?','the girl’s puja plate',['the girls’ puja plate','the girls puja plate','the girl’s’ puja plate']],
 ['The bowls belong to three monks. Which is right?','the monks’ bowls',['the monk’s bowls','the monks bowls','the monks’s bowls']],
 ['Which uses the apostrophe correctly?','the children’s pathshala',['the childrens’ pathshala','the childrens pathshala','the children’s’ pathshala']],
 ['Which uses speech marks correctly?','Dadi said, “Jai Jinendra.”',['Dadi said, Jai Jinendra.','“Dadi said, Jai Jinendra.”','Dadi “said, Jai Jinendra.”']],
 ['Which list uses commas correctly?','We took rice, almonds, saffron and flowers for the puja.',['We took, rice almonds saffron and flowers for the puja.','We took rice almonds, saffron, and, flowers for the puja.','We, took rice, almonds saffron and flowers for the puja.']],
 ['Which sentence uses a colon correctly?','Jains follow three jewels: right faith, right knowledge and right conduct.',['Jains follow: three jewels right faith, right knowledge and right conduct.','Jains follow three: jewels right faith, right knowledge and right conduct.','Jains follow three jewels right faith: right knowledge and right conduct.']],
 ['Which sentence uses a semicolon correctly?','The sun had set; we did not eat again until morning.',['The sun; had set we did not eat again until morning.','The sun had set we; did not eat again until morning.','The; sun had set we did not eat again until morning.']],
 ['Which is the correct short form of “do not”, as in “do not step on the ant”?','don’t',['dont’','do’nt','don,t']],
 ['Which sentence needs a question mark?','Have you said the Navkar Mantra today',['Please say the Navkar Mantra','I said the Navkar Mantra','Say the Navkar Mantra now']]];
const MK={'.':'full stop','?':'question mark','!':'exclamation mark'};
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'full-stop-1',name:'Full stop: Jain sentences',
  levels:['Big and small letters','Stops, questions and capitals','Commas, apostrophes and more'],
  sub:s=>s.prog>=GOAL?'Your family filled a whole storybook':'Every right answer writes one more line in the family storybook',
  tally:s=>s.prog>=GOAL?`Your family wrote ${s.prog} lines`:s.prog?`${s.prog} of ${GOAL} lines written`:'Who’ll write the first line?',
  learn:`<ul><li><b>Little one</b> matches each big letter with its small letter.</li><li><b>Big kid</b> chooses a full stop, question mark or exclamation mark for Jain sentences, and finds the word that needs a capital letter, like Diwali, Rishabhdev, Palitana and Parshvanath.</li>
<li><b>Grown-up</b> practises commas, apostrophes, speech marks, colons and semicolons, with sentences about the three jewels, puja and eating before sunset.</li></ul>
<p>Punctuation changes meaning. “Let’s eat, Dadi!” invites Dadi to dinner before sunset. Without the comma, “Let’s eat Dadi!” puts Dadi on the menu, and that is certainly not ahimsa.</p>
<p>When you read a Jain story together tonight, let the children spot every question mark.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="60" y="30" width="180" height="150" rx="10" fill="#fff" stroke="#2a86c9" stroke-width="4"/>';
  for(let i=0;i<6;i++)h+=`<rect x="80" y="${52+i*20}" width="${i<k?120+((i*37)%30):0}" height="6" rx="3" fill="#2a86c9"/>`;h+=`<text x="225" y="170" font-size="40" fill="#d0527a" font-family="Lilita One,sans-serif">.</text>`;$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function big(t,cls){$('big').className=cls||'';$('big').textContent=t}
function next(){S.n++;S.lock=0;S.t0=S.t;big('');let q,a,o;
  if(S.li===0){const L=fresh([...LET],x=>x),l=L.toLowerCase();o=shuffle([l,...shuffle([...LET].filter(x=>x!==L)).slice(0,2).map(x=>x.toLowerCase())]);
    big(L,'huge');S.q={ans:l,opts:o,L};$('ask').textContent=`Big ${L}. Which one is small ${l}?`;say(`Big ${L}. Can you find small ${l}?`);setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['end','end','cap','good']:['gr','gr','gr','good']);while(type===S.last&&Math.random()<.6);S.last=type;
  if(type==='end'){const m=pick(Object.keys(END)),s=fresh(END[m],x=>x);big(s+' __');q='Which mark fits best at the end?';a=m;o=['.','?','!'];S.q={ans:a,opts:o,why:MK[m]};$('ask').textContent=q;setOpts(o,'three','mark');return}
  if(type==='cap'){const f=fresh(CAP,f=>f[0]);big(f[0]);q='Which word should start with a capital letter?';a=f[1];
    const others=f[0].replace(/[.,?!]/g,'').split(' ').filter(w=>w!==a&&/^[a-z]/.test(w));o=shuffle([a,...shuffle(others).slice(0,3)])}
  else if(type==='good'){const g=fresh(GOOD,x=>x);q='Which sentence is written correctly?';a=g;o=shuffle([g,...spoil(g)]);$('ask').textContent=q;S.q={ans:a,opts:o};setOpts(o,'one');return}
  else{const f=fresh(GR,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);
    S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o,'one');return}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Look again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! Big ${q.L}, small ${q.ans}!`);else K.toast(q.why?`+${p}, a ${q.why}`:`+${p}`,900)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.why?'a '+q.why:q.ans}`,2800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2900)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Letter star!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'line':'lines'} written.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
