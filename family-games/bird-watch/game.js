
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
const TD=[['Some Jain monks carry a soft brush of feathers that peacocks dropped. Which bird is it?','🦚','the peacock',['🐔','🦆']],['In a Jain story, a kind king saved a little pigeon. Which one is the pigeon?','🕊️','the pigeon',['🦅','🦉']],
 ['Which one is a bird?','🐦','the bird',['🐟','🐈']],['Which bird is pink and stands on one leg?','🦩','the flamingo',['🦆','🦉']],['Which bird cannot fly, but swims really well?','🐧','the penguin',['🦅','🦜']],
 ['Which bird stays awake at night?','🦉','the owl',['🐔','🦚']],['Which bird is green and can copy words?','🦜','the parrot',['🦢','🐧']],['What do baby birds hatch out of?','🥚','an egg',['🍎','🎈']]];
const BK=[['🕊️','In a Jain story, King Meghratha saved a frightened pigeon from a hawk. What did he offer the hawk instead?','His own flesh',['Gold coins','A different bird','A cage']],
 ['🦚','Why do some Jain monks use a brush of soft peacock feathers?','To gently move tiny creatures out of the way without hurting them',['To fan themselves','To decorate the temple','To write letters']],
 ['🪁','During the kite festival in Gujarat, many Jain volunteers run camps for what?','Treating birds hurt by kite strings',['Selling kites','Kite races','Making new strings']],
 ['🏥','The Charity Birds Hospital in Old Delhi, run by Jains, does what?','Cares for sick and injured birds for free',['Sells pet birds','Trains racing pigeons','Teaches birds to talk']],
 ['🐦','Why do many Jain families choose not to keep birds in cages?','Ahimsa: birds should live free and unharmed',['Cages are too expensive','Birds are too noisy','Birds do not like seeds']],
['🦅','An eagle has a sharp hooked beak. What is it best for?','Tearing meat',['Sipping nectar','Cracking open nuts','Filtering water']],
 ['🦆','Why does a duck have webbed feet?','To paddle and swim',['To climb trees','To dig holes','To hold food']],
 ['🪵','A woodpecker has a strong pointed beak. What does it use it for?','Drilling into wood to find insects',['Catching fish','Eating fruit','Building sandcastles']],
 ['🌺','Sunbirds have long, thin, curved beaks. What are they for?','Reaching nectar deep inside flowers',['Breaking shells','Tearing meat','Digging soil']],
 ['🦉','Why does an owl have such big eyes?','To see in the dark when it hunts at night',['To look pretty','To keep out rain','To smell food']],
 ['🐟','A kingfisher has a long, dagger-like beak. What does it catch?','Fish',['Nuts','Mice in the desert','Leaves']],
 ['🦜','A parrot has a strong, curved beak. What is it good for?','Cracking seeds and nuts',['Catching fish','Drilling wood','Sucking nectar']],
 ['🧭','Why do many birds migrate far away each year?','To find food and warmer weather',['To go on holiday','Because they get lost','To visit the Moon']],
 ['🪶','How do feathers help birds?','They help them fly and keep them warm',['They help them swim underwater only','They help them see','They make them heavier']]];
const GR=[['🕊️','King Meghratha, who saved the pigeon, was born in a later life as which Tirthankara?','Shantinath',['Mahavira','Parshvanath','Neminath']],
 ['🏛️','The Charity Birds Hospital in Delhi stands beside which Jain temple, opposite the Red Fort?','The Digambar Jain Lal Mandir',['The Ranakpur temple','The Dilwara temples','The Palitana temples']],
 ['🐄','What is a panjrapole, run by many Jain communities?','A shelter that cares for old, sick and injured animals and birds',['A bird market','A cattle farm for milk','A zoo']],
['🦢','Which Indian bird is the tallest flying bird in the world?','The Sarus crane',['The peacock','The house sparrow','The kingfisher']],
 ['🪶','Which large bird of Rajasthan’s grasslands is critically endangered?','The Great Indian Bustard',['The pigeon','The crow','The myna']],
 ['🦩','Why are flamingos pink?','Colours in the tiny shrimp and algae they eat',['They are painted at birth','They blush when shy','Pink feathers keep them cool']],
 ['🪺','Hornbills have an unusual nest. What does the mother do?','Seals herself inside a tree hole while the male brings food',['Builds a nest on the ground in the open','Lays eggs in another bird’s nest','Never sits on her eggs']],
 ['🔭','Who was the famous ornithologist known as the Birdman of India?','Salim Ali',['C. V. Raman','Homi Bhabha','Vikram Sarabhai']],
 ['🏞️','Which bird sanctuary in Rajasthan is a UNESCO World Heritage Site?','Keoladeo National Park, Bharatpur',['Kaziranga','Gir Forest','Sundarbans']],
 ['🏝️','Olango Island, near Cebu, is famous for what?','A sanctuary where migrating birds stop to rest',['A volcano','A big shopping mall','A space centre']],
 ['🕊️','In many towns in Gujarat, what is a tall decorated chabutro for?','Feeding and sheltering birds',['Ringing bells','Storing grain for sale','Telling the time']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'bird-watch-1',name:'Jain bird watch: birds and kindness',
  levels:['Spot the birds','Kind stories, beaks and feet','Bird hospitals, rare birds and Shantinath'],
  sub:s=>s.prog>=GOAL?'Your family has filled the whole bird book':'Every right answer adds a bird to the family bird book',
  tally:s=>s.prog>=GOAL?`Your family spotted ${s.prog} birds`:s.prog?`${s.prog} of ${GOAL} birds spotted`:'Who’ll spot the first bird?',
  learn:`<ul><li><b>Little one</b> finds the peacock, whose dropped feathers some Jain monks use, the pigeon from a Jain story, the flamingo, the penguin and the owl.</li><li><b>Big kid</b> learns the story of King Meghratha and the pigeon, why Jain monks carry a soft feather brush, Jain bird rescue camps and bird hospitals, and what different beaks and feet are for.</li>
<li><b>Grown-up</b> learns that Meghratha was later born as Shantinath, about the Charity Birds Hospital by the Lal Mandir in Delhi, panjrapoles and chabutros, rare Indian birds and the Birdman of India, Salim Ali.</li></ul>
<p>Caring for birds is a living Jain tradition. Gujarat’s tall chabutros hold grain and water for birds, Jain volunteers rescue birds hurt by kite strings at Uttarayan, and the Charity Birds Hospital in Old Delhi treats injured birds for free.</p>
<p>Put out a bowl of water for the birds this week and watch together who comes to drink.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*7),b=['🐦','🦜','🦉','🦆','🦚','🦩','🦅'];let h='<svg viewBox="0 0 300 200"><path d="M20 150 Q150 110 280 150" fill="none" stroke="#6b4220" stroke-width="6"/>';
  b.forEach((e,i)=>{const x=40+i*37;h+=`<text x="${x}" y="${140-Math.sin(i/6*Math.PI)*22}" font-size="26" text-anchor="middle" opacity="${i<k?1:.2}">${e}</text>`});$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';let o;
  if(S.li===0){const f=fresh(Math.random()<.4?TD.slice(0,2):TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(Math.random()<.55?(S.li===1?BK.slice(0,5):GR.slice(0,3).concat(GR.slice(10))):(S.li===1?BK:GR),f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Look again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Bird spotter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'bird':'birds'} spotted.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
