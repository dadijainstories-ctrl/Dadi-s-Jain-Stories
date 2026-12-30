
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
const RH=[['lamp','🪔',[['camp','⛺']]],['bell','🔔',[['shell','🐚']]],['moon','🌙',[['spoon','🥄']]],['snake','🐍',[['lake','🏞️']]],['goat','🐐',[['boat','⛵'],['coat','🧥']]],
 ['bee','🐝',[['tree','🌳'],['key','🔑']]],['fish','🐟',[['dish','🍽️']]],['king','👑',[['ring','💍']]],['flag','🚩',[['bag','👜']]],['rice','🍚',[['dice','🎲']]],['star','⭐',[['car','🚗'],['jar','🫙']]],['hand','✋',[['sand','🏖️']]]];
const RHFACT={lamp:'We light a lamp for aarti.',bell:'We ring the bell at the temple.',moon:'The moon is Chandraprabha’s sign.',snake:'The snake is Parshvanath’s sign.',goat:'The goat is Kunthunath’s sign.',bee:'Jains protect bees and their homes.',
 fish:'Jains care for fish and every living being.',king:'Mahavira was born a prince.',flag:'A flag flies on every Jain temple.',rice:'We offer rice in the puja.',star:'Stars shine over the temple at night.',hand:'The raised hand in the Jain symbol means do not be afraid.'};
const SENT=['Mahavira taught us to be gentle.','Be kind to every living being.','We bow to the Tirthankaras.','Rishabhdev taught people to farm.','Forgive me if I hurt you.','We eat our dinner before sunset.',
 'We walk softly to protect insects.','Grandma lights a lamp at the temple.','Neminath set the animals free.','Chandanbala offered lentils to Mahavira.','Parshvanath saved the snakes from fire.','We say Micchami Dukkadam at Paryushan.',
 'Bahubali let go of his pride.','We share our food with friends.','Please always speak the truth.','The monk sweeps the path gently.','Many Jains fast during Paryushan.','Take only what you really need.'];
const POS=[['The kind prince gave away his riches.','an adjective (describing word)','kind',['prince','gave','riches']],['The monk walked slowly along the path.','an adverb','slowly',['monk','walked','path']],
 ['Chandanbala offered lentils to Mahavira.','a verb (doing word)','offered',['Chandanbala','lentils','Mahavira']],['The bright lamp glowed in the temple.','a noun (naming word)','lamp',['bright','glowed','in']],
 ['He forgave the angry snake.','a pronoun','He',['forgave','angry','snake']],['The Tirthankara sat under the sal tree.','a preposition (position word)','under',['Tirthankara','sat','tree']]];
const QS=[['What is the plural of child, as in “the ___ of the Jain school”?','children',['childs','childes','childrens']],['What is the plural of leaf, as in “the ___ of the sal tree”?','leaves',['leafs','leafes','leavs']],
 ['Which is right? “___ going to the temple.”','They’re',['Their','There','Theyre']],['Which is right? “The snake raised ___ hood.”','its',['it’s','its’','it is']],
 ['Which is right? “We climbed ___ hills on our yatra.”','two',['to','too','tow']],['What is the past tense of “teach”, as in “Mahavira ___ ahimsa”?','taught',['teached','tought','teach’d']],
 ['What is the past tense of “bring”, as in “We ___ flowers for the puja”?','brought',['bringed','brang','brung']],['What is the opposite of generous?','greedy',['kind','rich','giving']],
 ['What is the opposite of honest?','dishonest',['unhonest','inhonest','nonhonest']],['Which word means the same as “calm”, the way we feel in samayika?','peaceful',['angry','noisy','quick']],
 ['Which Jain word means not harming any living thing?','Ahimsa',['Aparigraha','Asteya','Satya']],['Which Jain word means forgiveness?','Kshama',['Karma','Moksha','Tapas']],
 ['Which Jain word means not holding on to more than you need?','Aparigraha',['Ahimsa','Anekantavada','Jiva']],['Which sentence is written correctly?','We visited Palitana in May.',['we visited palitana in may.','We visited palitana in May.','We Visited Palitana In May.']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'sentence-train-1',name:'Jain sentence train',
  levels:['Rhyme time','Build the sentence','Grammar and tricky words'],
  sub:s=>s.prog>=GOAL?'Your family train is the longest in town':'Every right answer adds a wagon to the family train',
  tally:s=>s.prog>=GOAL?`Your family train has ${s.prog} wagons`:s.prog?`${s.prog} of ${GOAL} wagons`:'Who’ll be the first driver?',
  learn:`<ul><li><b>Little one</b> hears a word and finds the picture that rhymes with it, with words from temple life like lamp, bell and flag. Rhyming helps children hear the sounds inside words, which helps with reading.</li>
<li><b>Big kid</b> taps word wagons in order to build a sentence about Jain teachings and stories, like “Neminath set the animals free.” A sentence starts with a capital letter and ends with a full stop.</li>
<li><b>Grown-up</b> answers questions on parts of speech, plurals, past tenses and words that sound alike, all set in Jain sentences, and on the meaning of Jain words like kshama and aparigraha.</li></ul>
<p>Try it: pick one sentence from the game and talk about the story behind it together.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),w=Math.min(6,Math.ceil(n/GOAL*6));let h=`<svg viewBox="0 0 300 200"><path d="M0 170h300" stroke="#7a5a3a" stroke-width="6"/><path d="M0 182h300" stroke="#7a5a3a" stroke-width="3" stroke-dasharray="8 10"/>
<g><rect x="230" y="96" width="56" height="60" rx="8" fill="#1d5a8a"/><rect x="246" y="76" width="30" height="26" rx="4" fill="#1d5a8a"/><rect x="236" y="104" width="20" height="18" rx="3" fill="#bfe4ff"/><rect x="270" y="62" width="10" height="18" fill="#333"/><circle cx="246" cy="162" r="10" fill="#333"/><circle cx="274" cy="162" r="10" fill="#333"/></g>`;
  const cols=['#ff7a5a','#ffcf3a','#5ac08a','#a07ae0','#ff9ac0','#5ab0ff'];
  for(let i=0;i<6;i++){const x=190-i*38;h+=`<rect x="${x}" y="116" width="34" height="40" rx="5" fill="${i<w?cols[i]:'#0000'}" stroke="${i<w?'#0003':'#7a5a3a55'}" stroke-dasharray="${i<w?'':'4 4'}"/>`+(i<w?`<circle cx="${x+9}" cy="162" r="6" fill="#333"/><circle cx="${x+25}" cy="162" r="6" fill="#333"/>`:'')}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:120},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','track','pool','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,pics){$('opts').className=pics?'pics':'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===0){let r;do r=pick(RH);while(r[0]===S.last);S.last=r[0];const good=pick(r[2]);const others=shuffle(RH.filter(x=>x!==r)).slice(0,2).map(x=>pick(x[2]));
    const o=shuffle([good,...others]);S.q={ans:good[0],opts:o.map(x=>x[0])};$('ask').innerHTML='Which one rhymes?';$('big').innerHTML=`${r[1]}<span>${r[0]}</span>`;
    setOpts(o,x=>`<b>${x[1]}</b>${x[0]}`,1);say(`${r[0]}. Which one rhymes with ${r[0]}? ${o.map(x=>x[0]).join(', ')}?`)}
  else if(S.li===1){const left=SENT.filter(x=>!S.used.includes(x)),s=pick(left.length?left:SENT);S.used.push(s);const words=s.split(' ');let mix;do mix=shuffle(words.map((w,i)=>({w,i})));while(mix.every((m,j)=>m.i===j));
    S.q={words,at:0};$('ask').innerHTML='Tap the words in order<small>Look for the capital letter to start</small>';$('track').innerHTML='<span class="eng">🚂</span>';
    $('pool').innerHTML=mix.map(m=>`<button class="wb">${esc(m.w)}</button>`).join('');$('pool').querySelectorAll('.wb').forEach(b=>b.onclick=()=>pickW(b))}
  else quiz()}
function pickW(b){if(!S||S.lock||K.mode!=='play'||S.li!==1)return;const want=S.q.words[S.q.at];
  if(b.textContent!==want){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);S.miss=(S.miss||0)+1;return}
  b.classList.add('used');$('track').insertAdjacentHTML('beforeend',`<span class="wg">${esc(want)}</span>`);K.fx([S.q.at*2],'sine',.07);S.q.at++;
  if(S.q.at===S.q.words.length){S.lock=1;S.right++;const clean=!S.miss;S.miss=0;S.streak=clean?S.streak+1:0;const p=10+S.q.words.length+(clean?10:0);S.score+=p;K.great();K.toast(clean?`No mistakes! +${p}`:`+${p}`,1000);say(S.q.words.join(' '));hud();
    setTimeout(()=>{if(S)next()},1600)}}
function quiz(){let q,a,o;const r=Math.random();$('big').innerHTML='';
  if(r<.3){const x=pick(POS);q=`In “${x[0]}” which word is ${x[1]}?`;a=x[2];o=[x[2],...x[3]]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x),0)}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li===1)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`${q.opts[i]} doesn’t rhyme. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li===2?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${S.last} and ${q.ans} rhyme! ${RHFACT[S.last]||''}`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1300:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Rhyme star!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'wagon':'wagons'} added to the family train.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
