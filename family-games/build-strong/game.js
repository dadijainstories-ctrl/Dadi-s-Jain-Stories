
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
const TD=[['Which one is a Jain temple?','🛕','the temple',['🏰','⛺']],['What flies from the top of the temple?','🚩','the temple flag',['🎈','🪁']],['Which stone is smooth, white and used for many Jain temples?','🤍','white marble',['🟫','🟩']],
 ['Which house is strongest when the wind blows?','🧱','the brick house',['🌾','🍃']],['Which one can we see through?','🪟','the window',['🧱','🪵']],
 ['What do builders wear to keep their heads safe?','⛑️','a hard hat',['👒','🎀']],['Which machine lifts things up high?','🏗️','the crane',['🛹','🚲']],
 ['Which one is made of metal?','🔑','the key',['🧸','🍞']],['Which one is bendy?','🪢','the rope',['🧱','🪨']]];
const BK=[['🛕','Many Jain temples are built from which stone that stays cool and can be carved very finely?','Marble',['Mud','Plastic','Ice']],
 ['🏛️','Why do big temple halls have so many pillars?','Pillars carry the heavy stone roof down to the ground',['Pillars make the roof lighter','Pillars keep out the sunlight','Pillars are only for decoration']],
 ['🗿','The tall statue of Bahubali at Shravanabelagola is carved from what?','One single block of granite',['Many small bricks','Wood','Metal sheets']],
 ['⛰️','How do pilgrims reach the temples on top of Shatrunjaya hill at Palitana?','By climbing thousands of stone steps',['By lift','By train up the hill','By boat']],
 ['🐜','Jains try not to harm even tiny creatures. What can builders do before they dig?','Check the ground and gently move small creatures away',['Dig as fast as they can','Pour water on the ants','Dig only at night']],
['🪟','Why are windows made of glass?','You can see through it',['It is soft','It bends easily','It keeps out light']],
 ['🍳','Why is a frying pan made of metal?','Metal lets heat through to cook the food',['Metal is see-through','Metal is light as a feather','Metal is soft']],
 ['🔥','Why does a pan handle often have plastic or wood on it?','They don’t get hot as fast, so you won’t burn your hand',['They look shiny','They make the food taste better','They are see-through']],
 ['🛞','Why are tyres made of rubber?','Rubber is bendy and grips the road',['Rubber is see-through','Rubber is very heavy','Rubber melts in water']],
 ['🧥','Which material is best for a raincoat?','Waterproof plastic',['Paper','Cotton wool','Sponge']],
 ['🔺','Which shape stays strongest in a bridge frame?','A triangle',['A square','A circle','A wobbly star']],
 ['🗼','Which tower is hardest to knock over?','Wide at the bottom, narrow at the top',['Narrow at the bottom, wide at the top','The same thin width all the way','A tower balanced on one point']],
 ['📄','A flat sheet of paper bends under a coin. What makes it strong enough to hold the coin?','Folding it into a zigzag',['Making it wet','Cutting it in half','Crumpling one corner']],
 ['🧱','Why are bricks laid in a pattern where each brick sits across two below it?','It spreads the weight and makes the wall stronger',['It uses more bricks','It looks messy','It makes the wall lighter']]];
const GR=[['🗿','The Bahubali statue at Shravanabelagola, carved over 1,000 years ago, is about how tall?','About 17 metres (57 feet)',['About 2 metres','About 100 metres','About 500 metres']],
 ['🛕','The Ranakpur temple is a chaumukha temple. What does that mean?','Its main shrine faces four ways, with a four-faced image',['It has four floors underground','It was built by four kings','It has four towers of gold']],
 ['🪨','The Jain Indra Sabha cave at Ellora was made how?','Carved down into solid rock',['Built from bricks','Made of wood','Cast in metal']],
 ['🛕','In a temple, what is the tall tower over the main shrine called?','The shikhara',['The mandapa','The kalash','The toran']],
 ['🏛️','In a temple, what is the pillared hall in front of the shrine called?','The mandapa',['The shikhara','The kalash','The dhvaja']],
['🌉','Why can an arch hold up a heavy load?','It turns the weight into a push along its curve, down to the ground',['It is hollow inside','It floats on air','Arches are always made of steel']],
 ['🪢','Why do suspension bridges hang from steel cables?','Cables are very strong when they are pulled tight',['Cables are strong when squashed','Cables are lighter than air','Cables stop the wind']],
 ['🏗️','Why is steel put inside concrete?','Concrete is strong when squashed but weak when stretched',['To make it lighter','To make it see-through','To stop it getting wet']],
 ['🌋','How can buildings stay safe in an earthquake?','Flexible bases and joints let them sway without breaking',['Make them as stiff as possible','Build them on loose sand','Use glass walls only']],
 ['🛕','The Ranakpur Jain temple in Rajasthan is famous for what?','About 1,444 carved marble pillars, no two alike',['A roof made of gold','A temple built under the sea','Walls made of bamboo']],
 ['🛕','The Dilwara temples at Mount Abu are famous for carvings in which stone?','White marble',['Black granite','Red sandstone','Green jade']],
 ['⛰️','Shatrunjaya hill at Palitana in Gujarat is known for what?','Hundreds of Jain temples on one hill',['The tallest skyscraper in India','A desert castle','An iron bridge']],
 ['🌾','The Banaue Rice Terraces in the Philippines were carved into the mountains by whom?','The Ifugao people',['A modern building company','Robots','Ancient Romans']],
 ['🗼','The Eiffel Tower’s iron frame is made up of many of which shape?','Triangles',['Circles','Hexagons','Stars']],
 ['🏙️','Which building in Dubai is over 800 metres tall?','Burj Khalifa',['Petronas Towers','Empire State Building','Big Ben']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'build-strong-1',name:'Build a strong temple',
  levels:['Temples, bricks and hard hats','Temple stones and strong shapes','Temple parts, arches and famous Jain temples'],
  sub:s=>s.prog>=GOAL?'Your family finished the whole temple':'Every right answer adds one more block to the family temple',
  tally:s=>s.prog>=GOAL?`Your family laid ${s.prog} blocks`:s.prog?`${s.prog} of ${GOAL} blocks laid`:'Who’ll lay the first block?',
  learn:`<ul><li><b>Little one</b> finds the temple, the temple flag, white marble, the hard hat and the crane.</li><li><b>Big kid</b> learns why temples use marble and pillars, how the Bahubali statue was carved from one rock, and why triangles, wide bases and folds make things strong.</li>
<li><b>Grown-up</b> learns the parts of a temple, the shikhara and the mandapa, the four-faced chaumukha plan of Ranakpur, rock-cut caves at Ellora, and how arches, cables and reinforced concrete carry weight.</li></ul>
<p>Jain temple builders were master engineers. The Ranakpur temple stands on about 1,444 carved marble pillars, the Dilwara temples at Mount Abu are carved so finely that the marble looks like lace, and the Bahubali statue at Shravanabelagola is about 17 metres tall, cut from a single block of granite.</p>
<p>Try building a paper temple with a tall tower together. How tall can you make it before it falls?</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*15);let h='<svg viewBox="0 0 300 200"><rect x="0" y="180" width="300" height="20" fill="#c9a12f"/>',c=0;
  for(let r=0;r<5;r++)for(let i=0;i<5-r;i++){const x=150-(5-r)*20+i*40+2,y=150-r*30;h+=`<rect x="${x}" y="${y}" width="36" height="28" rx="3" fill="${c++<k?'#e0a800':'#ffffff'}" stroke="#9c6a00" stroke-width="2" opacity="${c<=k?1:.5}"/>`}
  $('art').innerHTML=h+'</svg>';fit()}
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
  if(S.li===0){const f=fresh(Math.random()<.5?TD.slice(0,3):TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  const f=fresh(Math.random()<.55?(S.li===1?BK.slice(0,5):GR.slice(0,8)):(S.li===1?BK:GR),f=>f[1]);o=shuffle([f[2],...f[3]]);$('big').textContent=f[0];S.q={ans:f[2],opts:o};$('ask').textContent=f[1];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<10?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2800)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2900)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little builder!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'block':'blocks'} laid.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
