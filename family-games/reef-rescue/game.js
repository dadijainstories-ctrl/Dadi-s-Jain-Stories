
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
const PAIRS=[['🐟','🐠'],['🐠','🐡'],['🦀','🦞'],['🐙','🦑'],['🐢','🦀'],['🐬','🐳'],['🦈','🐬'],['🐚','🦪'],['⭐','🐚'],['🐡','🐟']];
const CHAINS=[[['☀️','Sun'],['🌿','Seaweed'],['🐟','Small fish'],['🦈','Shark']],[['☀️','Sun'],['🦠','Plankton'],['🦐','Shrimp'],['🐟','Small fish'],['🐬','Dolphin']],
 [['☀️','Sun'],['🌱','Seagrass'],['🐢','Green sea turtle']],[['🦠','Plankton'],['🐟','Sardine'],['🐧','Penguin'],['🦭','Seal']],[['☀️','Sun'],['🦠','Plankton'],['🦈','Whale shark']]];
const FISH=[['🦈','Whale shark',1],['🐟','Sardine',1],['🐠','Clownfish',1],['🐡','Pufferfish',1],['🐬','Dolphin',0],['🐳','Whale',0],['⭐','Starfish',0],['🪼','Jellyfish',0],['🐙','Octopus',0],['🦀','Crab',0],['🦭','Seal',0],['🐢','Sea turtle',0]];
const WHY={'Dolphin':'a mammal that breathes air','Whale':'a mammal that breathes air','Starfish':'an echinoderm, related to sea urchins','Jellyfish':'a jelly with no bones or brain','Octopus':'a mollusc, like a snail','Crab':'a crustacean, like a shrimp','Seal':'a mammal','Sea turtle':'a reptile'};
const SENSE=[['🐚','conch shell creature','Two senses: touch and taste'],['🐚','cowrie','Two senses: touch and taste'],['🦪','oyster','Two senses: touch and taste'],
 ['🐟','fish','Five senses'],['🐬','dolphin','Five senses'],['🐢','sea turtle','Five senses'],['🐳','whale','Five senses']];
const SOPT=['One sense: touch','Two senses: touch and taste','Four senses','Five senses'];
const QS=[['Jain texts call the cycle of birth and death an ocean. What does a Tirthankara make across it?','A ford, a safe crossing place',['A bridge of gold','A boat for one person','A high wall']],
 ['Which Tirthankara’s sign is the conch shell?','Neminath',['Parshvanath','Mahavira','Rishabhdev']],
 ['In the Digambara tradition, which Tirthankara’s sign is the fish?','Aranath',['Shantinath','Kunthunath','Mallinath']],
 ['Why might a Jain choose not to wear pearls?','Getting pearls usually harms the oyster',['Pearls are too heavy','Pearls are unlucky','Pearls are only for kings']],
 ['Is coral a plant, an animal or a rock?','An animal',['A plant','A rock','A fungus']],
 ['Which famous reef in the Sulu Sea is a UNESCO World Heritage Site?','Tubbataha Reefs',['Great Barrier Reef','Apo Reef','Manila Bay']],
 ['What is the biggest fish in the world, called butanding in the Philippines?','The whale shark',['The blue whale','The great white shark','The manta ray']],
 ['What does a whale shark mostly eat?','Plankton and tiny fish',['Seals','Seaweed only','Other sharks']],
 ['The Philippines lies in a part of the ocean famous for having the most kinds of coral. What is it called?','The Coral Triangle',['The Bermuda Triangle','The Ring of Fire','The Coral Square']],
 ['What usually causes coral bleaching, when coral turns white?','Water that is too warm',['Too many fish','Moonlight','Cold winters']],
 ['About how much of the Earth’s surface is covered by ocean?','About 71%',['About 25%','About 50%','About 95%']],
 ['In Jain teaching, how many senses does a fish have?','5',['1','2','3']],
 ['In Jain teaching, water itself holds one-sensed beings. Which habit shows care for them?','Not wasting water',['Swimming every day','Drinking only juice','Filling more buckets']],
 ['Why are plastic bags dangerous for sea turtles?','Turtles can mistake them for jellyfish and eat them',['They make the sea colder','They scare away sharks','They are too heavy to carry']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'reef-rescue-1',name:'Ocean of jivas',
  levels:['Spot the different one','Food chains, real fish and Jain senses','Coral, the deep and the Jain ocean'],
  sub:s=>s.prog>=GOAL?'Your family reef is bright and full of life':'Every right answer brings colour back to the family reef',
  tally:s=>s.prog>=GOAL?`Your family restored ${s.prog} corals`:s.prog?`${s.prog} of ${GOAL} corals restored`:'Who’ll dive in first?',
  learn:`<p>Jain teaching sees every sea creature as a <b>jiva</b>, a living soul, and even calls the cycle of birth and death an ocean that a Tirthankara helps us cross, like a ford in a river.</p>
<ul><li><b>Little one</b> spots the sea creature that is different from the rest.</li><li><b>Big kid</b> builds food chains, starting with the sun, sorts which sea animals are really fish, and learns how many senses Jain teaching gives sea creatures: two for creatures in conch shells, cowries and oysters, five for fish, dolphins and turtles.</li>
<li><b>Grown-up</b> answers questions on coral reefs, the whale shark and the deep sea, and on the ocean in Jain teaching, the conch sign of Neminath and why some Jains avoid pearls.</li></ul>
<p>The Philippines sits in the <b>Coral Triangle</b>, which has more kinds of coral than anywhere else. Under water, every 10 metres deeper adds about one more atmosphere of pressure.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),f=n/GOAL;const C=['#ff7a8a','#ffb84a','#c77dff','#4fd1c5','#ff6fb5','#ffd04a'];
  let h=`<svg viewBox="0 0 300 220"><path d="M0 180q40-20 80 0t80 0 80 0 60-6v66H0z" fill="#e8d6a8"/>`;
  for(let i=0;i<9;i++){const x=20+i*33,on=i<Math.round(f*9),c=on?C[i%6]:'#d8d8d0';h+=`<path d="M${x} 186v-${30+(i%3)*14}m0 18l-12-14m12 6l12-16" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/>`}
  const fish=Math.round(f*6);for(let i=0;i<fish;i++){const x=40+i*42,y=60+(i%2)*40;h+=`<text x="${x}" y="${y}" font-size="26">${['🐠','🐟','🐡'][i%3]}</text>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:120,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};clr();next();hud()}
const clr=()=>['big','grid','chain','cards','opts'].forEach(k=>$(k).innerHTML='');
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o){$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;S.miss=0;clr();
  if(S.li===0){const p=pick(PAIRS),sw=Math.random()<.5,a=sw?p[1]:p[0],b=sw?p[0]:p[1];const N=S.n<4?4:S.n<7?6:9;const odd=ri(0,N-1);S.q={ans:odd};
    document.body.style.setProperty('--c',N===4?2:3);$('ask').innerHTML='Which one is different?<small>Every sea creature is a jiva, a living soul</small>';say('Which one is different?');
    $('grid').innerHTML=[...Array(N).keys()].map(i=>`<button class="cr" data-i="${i}">${i===odd?b:a}</button>`).join('');$('grid').querySelectorAll('.cr').forEach(x=>x.onclick=()=>odd0(+x.dataset.i,x));return}
  if(S.li===1){if(Math.random()<.5){const ch=pick(CHAINS);S.q={ch,at:0};$('ask').innerHTML='Build the food chain<small>Start with what makes the food, end with the top eater</small>';$('chain').innerHTML='';
      let mix;do mix=shuffle(ch.map((x,i)=>({x,i})));while(mix.every((m,j)=>m.i===j));$('cards').innerHTML=mix.map(m=>`<button class="cd" data-i="${m.i}"><b>${m.x[0]}</b>${m.x[1]}</button>`).join('');
      $('cards').querySelectorAll('.cd').forEach(b=>b.onclick=()=>link(+b.dataset.i,b));return}
    if(Math.random()<.4){const f=pick(SENSE);$('big').innerHTML=`${f[0]}<span>${f[1]}</span>`;S.q={ans:f[2],opts:SOPT};$('ask').innerHTML=`In Jain teaching, how many senses does ${/^[aeiou]/i.test(f[1])?'an':'a'} ${f[1]} have?`;setOpts(SOPT);return}
    const f=pick(FISH);$('big').innerHTML=`${f[0]}<span>${f[1]}</span>`;S.q={ans:f[2]?'Yes, it’s a fish':'No, it isn’t a fish',opts:['Yes, it’s a fish','No, it isn’t a fish'],why:WHY[f[1]],nm:f[1]};$('ask').innerHTML=`Is ${/^[aeiou]/i.test(f[1])?'an':'a'} ${f[1].toLowerCase()} a fish?`;setOpts(S.q.opts);return}
  const r=Math.random();let q,a,o;
  if(r<.2){const d=pick([10,20,30,40,50]);a=`${d/10+1} atmospheres`;q=`At the surface there is 1 atmosphere of pressure, and every 10 m deeper adds 1 more. How much at ${d} m deep?`;o=[a,`${d/10} atmospheres`,`${d} atmospheres`,`${d/10+2} atmospheres`]}
  else if(r<.32){const l=pick([8,10,12]),s=4;a=`About ${Math.round(l/s*10)/10}`;q=`A whale shark can be about ${l} m long. A family car is about ${s} m long. About how many cars long is the whale shark?`;o=[a,`About ${l*s}`,`About ${l+s}`,`About ${l-s}`]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o)}
function odd0(i,el){if(!S||S.lock||K.mode!=='play')return;if(i!==S.q.ans){el.classList.remove('no');void el.offsetWidth;el.classList.add('no');K.fx([0,-3],'sine',.07);say('Look again!');return}
  S.lock=1;el.classList.add('ok');S.right++;S.score++;K.great();say('You found it! Every sea creature is alive, just like us.');hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1300)}
function link(i,b){if(!S||S.lock||K.mode!=='play')return;const q=S.q;
  if(i!==q.at){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);S.miss++;return}
  b.classList.add('used');const x=q.ch[i];$('chain').insertAdjacentHTML('beforeend',`${q.at?'<span>→</span>':''}<span>${x[0]} ${x[1]}</span>`);q.at++;K.fx([q.at*3],'sine',.08);
  if(q.at===q.ch.length){S.lock=1;S.right++;const clean=!S.miss;S.streak=clean?S.streak+1:0;const p=10+q.ch.length*2+(clean?10:0);S.score+=p;K.great();K.toast(clean?`Perfect chain! +${p}`:`+${p}`,1000);hud();setTimeout(()=>{if(S)next()},1400)}}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();K.toast(q.why?`Right: ${/^[aeiou]/i.test(q.nm)?'an':'a'} ${q.nm.toLowerCase()} is ${q.why}. +${p}`:`+${p}`,q.why?1800:800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(q.why?`${/^[aeiou]/i.test(q.nm)?'An':'A'} ${q.nm.toLowerCase()} is ${q.why}`:q.nm?`A ${q.nm.toLowerCase()} is a real fish`:`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?(q.why?1800:1000):2600)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Sharp eyes, diver!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'coral':'corals'} restored on the family reef.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
