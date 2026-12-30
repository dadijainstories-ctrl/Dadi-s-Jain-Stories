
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
const AN=[['🐂','bull','moo'],['🦁','lion','roar'],['🐍','snake','hiss'],['🐘','elephant','trumpet'],['🐎','horse','neigh'],['🐐','goat','maa'],['🐒','monkey','ooh ooh aah aah'],['🦆','duck','quack quack'],['🐸','frog','ribbit'],['🦉','owl','hoo hoo'],['🐝','bee','buzz']];
const AF={bull:'The bull is Rishabhdev’s sign.',lion:'The lion is Mahavira’s sign.',snake:'The snake is Parshvanath’s sign.',elephant:'The elephant is Ajitnath’s sign.',horse:'The horse is Sambhavnath’s sign.',goat:'The goat is Kunthunath’s sign.',monkey:'The monkey is Abhinandan Swami’s sign.',
 duck:'Every creature is a jiva, just like us.',frog:'Jains take care not to harm frogs in the rainy season.',owl:'Owls are awake at night, when Jains rest.',bee:'Jains protect bees and their homes.'};
const INS=[['Temple drum (nagara)','Drums'],['Tabla','Drums'],['Dholak','Drums'],['Sitar','Strings'],['Veena','Strings'],['Ektara','Strings'],['Flute (bansuri)','Wind'],['Shehnai','Wind'],['Harmonium','Wind'],['Conch shell','Wind']];
const QS=[['In Jain teaching, a Tirthankara’s sermon is a divine sound that every listener understands in their own language. What is it called?','Divya dhvani',['Navkar','Stavan','Aarti']],
 ['What is a Jain devotional song in praise of a Tirthankara called?','A stavan',['A sutra','A mudra','A tithi']],
 ['In which ancient language is the Navkar Mantra chanted?','Prakrit',['Sanskrit','Tamil','Pali']],
 ['Some Jain monks and nuns wear a cloth, the muhpatti, over the mouth. Why?','To protect tiny living beings in the air while speaking',['To keep warm','To speak more quietly','To hide their face']],
 ['Why do many Jain families choose not to burst loud firecrackers at Diwali?','The noise and fire harm birds, animals and tiny beings',['They are too expensive','They are hard to light','Diwali is a quiet festival for everyone']],
 ['About how fast does sound travel through air?','About 340 metres a second',['About 3 metres a second','About 300,000 km a second','About 34 km a second']],
 ['Does sound travel faster through water or through air?','Through water',['Through air','The same in both','Sound can’t travel in water']],
 ['Why can’t you hear sound in outer space?','There is no air to carry the vibrations',['It is too cold','It is too dark','Space is too big']],
 ['If one note vibrates 440 times a second, the same note an octave higher vibrates how many times?','880',['441','660','220']],
 ['Roughly what range of sounds can young humans hear?','From about 20 to 20,000 vibrations a second',['From 1 to 100 vibrations a second','Only above 50,000','Only one pitch']],
 ['How many notes are in the Indian sargam, Sa Re Ga Ma Pa Dha Ni?','7',['5','8','12']],
 ['Which is the fifth note of the sargam?','Pa',['Ma','Dha','Ga']],
 ['Bats and dolphins find their way by listening to echoes. What is this called?','Echolocation',['Photosynthesis','Hibernation','Migration']],
 ['What makes a sound in the first place?','Something vibrating',['Something glowing','Something melting','Something cooling']],
 ['A short string and a long string are plucked. Which makes the higher note?','The short string',['The long string','Both the same','Neither makes a note']],
 ['What unit do we use to measure how loud a sound is?','Decibels',['Kilograms','Litres','Degrees']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'sound-safari-1',name:'Temple sounds',
  levels:['Who makes that sound?','Higher or lower?','Sound science and Jain sound'],
  sub:s=>s.prog>=GOAL?'Your family has the sharpest ears in town':'Every right answer adds a note to the family song',
  tally:s=>s.prog>=GOAL?`Your family wrote a ${s.prog}-note song`:s.prog?`${s.prog} of ${GOAL} notes`:'Who’s listening first?',
  learn:`<ul><li><b>Little one</b> finds which animal makes a sound, like moo or roar, and hears which Tirthankara’s sign it is: the bull for Rishabhdev, the lion for Mahavira, the elephant for Ajitnath. Turn the sound on to hear it said aloud.</li>
<li><b>Big kid</b> listens to two notes and picks the higher one. With the sound off, the game asks which family the instruments of temple bhakti belong to: strings, drums or wind.</li>
<li><b>Grown-up</b> answers questions on how sound works and on sound in Jain life: the divya dhvani of a Tirthankara, stavans, the Prakrit of the Navkar Mantra and the muhpatti.</li></ul>
<p>Every sound starts with something vibrating. Faster vibrations make higher notes. In air, sound travels about 340 metres a second. Indian music names its seven notes <b>Sa Re Ga Ma Pa Dha Ni</b>, the sargam.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*12);let h='<svg viewBox="0 0 300 200">';for(let i=0;i<5;i++)h+=`<path d="M20 ${50+i*22}H280" stroke="#6a3aa0" stroke-width="2" opacity=".5"/>`;
  for(let i=0;i<12;i++){const x=40+i*20,y=58+((i*5)%9)*11;h+=i<k?`<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="#6a3aa0" transform="rotate(-20 ${x} ${y})"/><path d="M${x+6} ${y}v-28" stroke="#6a3aa0" stroke-width="2"/>`:`<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="none" stroke="#c8b8e0" stroke-width="2"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:120,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function play2(){if(!S||!S.pair)return;K.wake();const t=K.now()+.08,[a,b]=S.pair;K.note(a,t,.55,.18,'sine');K.note(b,t+.75,.55,.18,'sine')}
function next(){S.n++;S.lock=0;S.t0=S.t;S.pair=null;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let x;do x=pick(AN);while(x[1]===S.last);S.last=x[1];const os=new Set([x[1]]);while(os.size<3)os.add(pick(AN)[1]);o=shuffle([...os]);
    S.q={ans:x[1],opts:o};$('ask').innerHTML=`Who says “${x[2]}”?<small>Many of these animals are signs of the Tirthankaras</small>`;say(`Who says ${x[2]}?`);setOpts(o,y=>`<b>${AN.find(z=>z[1]===y)[0]}</b>${y}`,'three');return}
  if(S.li===1){if(K.save.sound&&Math.random()<.65){const gap=Math.max(1,7-Math.floor(S.right/2)),base=ri(-9,6),up=Math.random()<.5;S.pair=up?[base,base+gap]:[base+gap,base];
      S.q={ans:up?'The second note':'The first note',opts:['The first note','The second note']};$('ask').innerHTML='Which note is higher?<small>Listen, then choose</small>';
      $('big').innerHTML='<button id="again">▶ Play again</button>';$('again').onclick=play2;setOpts(S.q.opts,y=>esc(y));setTimeout(play2,250);return}
    const x=pick(INS);q=`Which family does the ${x[0].charAt(0).toLowerCase()+x[0].slice(1)} belong to? It can be played for bhakti songs.`;a=x[1];o=['Strings','Drums','Wind'];S.q={ans:a,opts:o};$('ask').innerHTML=q+(K.save.sound?'':'<small>Turn the sound on to play the listening rounds too</small>');setOpts(o,y=>esc(y),'three');return}
  const r=Math.random();
  if(r<.2){const d=pick([170,340,510,680,850]),s=d*2/340;a=`About ${d} m`;q=`You shout at a cliff and hear the echo ${s} seconds later. Sound travels about 340 m a second. How far away is the cliff?`;o=[a,`About ${d*2} m`,`About ${d/2} m`,`About ${d+170} m`]}
  else if(r<.3){const f=pick([110,220,262,330,440]),k=pick([1,2]);a=String(f*2**k);q=`A note vibrates ${f} times a second. What about the same note ${k===1?'one octave':'two octaves'} higher?`;o=[a,String(f+12*k),String(f*k+f),String(f/2)]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,y=>esc(y))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Not the ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0){say(`Yes! The ${q.ans}! ${AF[q.ans]||''}`);K.toast(AF[q.ans]||'',1800)}else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great listening!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'note':'notes'} added to the family song.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
