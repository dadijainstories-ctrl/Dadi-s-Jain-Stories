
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
const FACES=[['😀','happy'],['😢','sad'],['😠','angry'],['😨','scared'],['😴','sleepy'],['😲','surprised'],['🤒','sick']];
const SCN=[['🧸','Your little sister is crying because her tower fell down.','Help her build it again',['Laugh at her','Knock it down again','Walk away']],
 ['🍪','You have three cookies and your friend has none.','Share one with your friend',['Eat them all quickly','Hide them','Show off your cookies']],
 ['🐜','A line of ants is walking across the path.','Step carefully around them',['Stamp on them','Pour water on them','Draw lines to block them']],
 ['💬','A new child at school is sitting alone at lunch.','Ask them to sit with you',['Ignore them','Whisper about them','Take their seat']],
 ['🏺','You broke Grandma’s cup by accident.','Tell her the truth and say sorry',['Hide the pieces','Blame the cat','Say nothing']],
 ['😠','Your brother took your pencil without asking, and you feel angry.','Take a deep breath, then ask for it back kindly',['Shout at him','Grab it and push him','Break his pencil']],
 ['🐦','A bird has fallen from its nest.','Ask a grown-up to help it gently',['Poke it with a stick','Keep it in a box forever','Leave it in the road']],
 ['🏆','Your friend won the race and you came last.','Say “Well done!” to your friend',['Say it wasn’t fair','Sulk and go home','Say they cheated']],
 ['💡','You leave your room, and the light and fan are still on.','Switch them off to save energy',['Leave them on','Turn on more lights','Open the fridge too']],
 ['🍛','Mum has cooked dinner after a long day.','Say thank you and help clear the plates',['Complain about the food','Leave your plate on the table','Ask for different food']],
 ['🧓','Grandpa is carrying heavy bags to the door.','Offer to carry one',['Watch TV','Ask him for a sweet','Run past him']],
 ['😢','You said something that hurt your friend’s feelings.','Say sorry and mean it',['Pretend it didn’t happen','Say it again','Tell them to stop crying']],
 ['🚰','You are brushing your teeth.','Turn the tap off while you brush',['Let the water run','Fill the sink for fun','Splash water around']],
 ['🎁','You get a present you don’t like very much.','Say thank you kindly',['Say “I don’t like it”','Throw it away','Ask for a different one']]];
const DAS=[['Uttam Kshama','Forgiveness'],['Uttam Mardava','Humility, not being proud'],['Uttam Arjava','Honesty, being straightforward'],['Uttam Shaucha','Purity, freedom from greed'],['Uttam Satya','Truthfulness'],
 ['Uttam Sanyam','Self-control'],['Uttam Tap','Austerity, like fasting'],['Uttam Tyag','Giving, letting go'],['Uttam Akinchanya','Not clinging to anything'],['Uttam Brahmacharya','A pure, restrained life']];
const BHAV=[['Maitri','Friendship towards every living being'],['Pramod','Joy at the goodness of others'],['Karunya','Compassion for those who suffer'],['Madhyastha','Calm patience with those who behave badly']];
const QS=[['What do Jains say to each other on Samvatsari, the day of forgiveness?','Michchhami Dukkadam',['Happy Diwali','Jai Hind','Good morning']],
 ['What does “Michchhami Dukkadam” ask for?','That any wrong I did to you be forgiven',['Good luck in exams','A happy birthday','A safe journey']],
 ['How many virtues are celebrated during Das Lakshan Parva?','10',['5','8','24']],
 ['Which virtue is celebrated on the first day of Das Lakshan Parva?','Forgiveness',['Giving','Truthfulness','Self-control']],
 ['In Jain teaching, which virtue overcomes anger?','Forgiveness',['Pride','Greed','Fear']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'kind-hearts-1',name:'Kind hearts',
  levels:['Find the feeling','What would a kind friend do?','Ten virtues and four reflections'],
  sub:s=>s.prog>=GOAL?'Your family flower is in full bloom':'Every kind answer adds a petal to the family flower',
  tally:s=>s.prog>=GOAL?`Your family grew ${s.prog} petals`:s.prog?`${s.prog} of ${GOAL} petals`:'Who’ll add the first petal?',
  learn:`<ul><li><b>Little one</b> finds faces that show feelings: happy, sad, angry, scared and more. Naming feelings is the first step to handling them.</li>
<li><b>Big kid</b> picks the kind thing to do in everyday moments at home, at school and with animals.</li>
<li><b>Grown-up</b> matches the virtues of <b>Das Lakshan Parva</b>, the ten-day Digambar festival after Paryushan, and the four Jain reflections.</li></ul>
<p>The ten virtues: ${DAS.map(d=>`${d[0]} (${d[1].toLowerCase()})`).join(', ')}.</p>
<p>The four reflections: ${BHAV.map(b=>`<b>${b[0]}</b>, ${b[1].toLowerCase()}`).join('; ')}.</p>
<p>On Samvatsari, Jains say <b>Michchhami Dukkadam</b> to each other, asking forgiveness for any hurt they caused, knowingly or not.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),p=Math.round(n/GOAL*12);let h=`<svg viewBox="0 0 300 240"><path d="M150 236V130" stroke="#3a8f3a" stroke-width="7"/><path d="M150 200q-40-6-50-34 34 0 50 30M150 182q40-6 50-34-34 0-50 30" fill="#5cb85c"/>`;
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,x=150+Math.cos(a)*44,y=100+Math.sin(a)*44;h+=`<ellipse cx="${x}" cy="${y}" rx="26" ry="14" transform="rotate(${i*30} ${x} ${y})" fill="${i<p?['#ff6f91','#ff9671','#ffc75f'][i%3]:'#f4dce4'}" stroke="#fff" stroke-width="2"/>`}
  h+=`<circle cx="150" cy="100" r="26" fill="#ffd04a"/><circle cx="141" cy="96" r="3" fill="#33121c"/><circle cx="159" cy="96" r="3" fill="#33121c"/><path d="M140 106q10 9 20 0" fill="none" stroke="#33121c" stroke-width="3" stroke-linecap="round"/></svg>`;
  $('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:120,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['scene','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;let q,a,o;$('scene').innerHTML='';
  if(S.li===0){let f;do f=pick(FACES);while(f[1]===S.last);S.last=f[1];const os=new Set([f[1]]);while(os.size<3)os.add(pick(FACES)[1]);o=shuffle([...os]);a=f[1];
    S.q={ans:a,opts:o};$('ask').innerHTML=`Find the ${a} face!`;say(`Can you find the ${a} face?`);setOpts(o,x=>`<b>${FACES.find(y=>y[1]===x)[0]}</b>${x}`,'faces');return}
  if(S.li===1){const left=SCN.filter(x=>!S.used.includes(x[1])),x=pick(left.length?left:SCN);S.used.push(x[1]);$('scene').innerHTML=x[0];q=`${x[1]}<small>What’s the kind thing to do?</small>`;a=x[2];o=shuffle([x[2],...x[3]])}
  else{const r=Math.random();
    if(r<.3){const d=pick(DAS);if(Math.random()<.5){q=`In Das Lakshan Parva, what does ${d[0]} mean?`;a=d[1];const os=new Set([a]);while(os.size<4)os.add(pick(DAS)[1]);o=shuffle([...os])}
      else{q=`Which of the ten virtues means “${d[1].toLowerCase()}”?`;a=d[0];const os=new Set([a]);while(os.size<4)os.add(pick(DAS)[0]);o=shuffle([...os])}}
    else if(r<.55){const b=pick(BHAV);if(Math.random()<.5){q=`Which of the four Jain reflections means ${b[1].toLowerCase()}?`;a=b[0];o=shuffle(BHAV.map(x=>x[0]))}
      else{q=`What does the reflection called ${b[0]} mean?`;a=b[1];o=shuffle(BHAV.map(x=>x[1]))}}
    else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x),S.li===2?'':'')}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`That face looks ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! That face is ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`${S.li===1?'Kinder choice':'Answer'}: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1200:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'You know your feelings!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'petal':'petals'} added to the family flower.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
