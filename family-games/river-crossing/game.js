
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
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const TODD=[['🐄','cow'],['🐘','elephant'],['🦚','peacock'],['🐢','tortoise'],['🐇','rabbit'],['🐒','monkey'],['🐑','sheep']];
function farm(f,a,b,c,names){return{items:[{e:f,n:names[0],row:1},{e:a,n:names[1]},{e:b,n:names[2]},{e:c,n:names[3]}],cap:2,
  rule:`The boat holds the ${names[0]} and one more. Never leave the ${names[1]} alone with the ${names[2]}, or the ${names[2]} alone with the ${names[3]}.`,
  check(st){for(const s of[0,1]){const on=i=>st.side[i]===s;if(on(0))continue;if(on(1)&&on(2))return `The ${names[1]} chased the ${names[2]}!`;if(on(2)&&on(3))return `The ${names[2]} nibbled the ${names[3]}!`}return null}}}
const BIGP=[()=>farm('🧑‍🌾','🐕','🐐','🌿',['farmer','dog','goat','tulsi plant']),()=>farm('👵','🐈','🦜','🌾',['Dadi','cat','parrot','millet seeds']),()=>farm('🧒','🐶','🐔','🌽',['boy','puppy','hen','corn'])];
function monks(){const items=[];for(let i=0;i<3;i++)items.push({e:'🧘',n:'monk',row:1,t:'m'});for(let i=0;i<3;i++)items.push({e:'🐒',n:'monkey',row:1,t:'k'});
  return{items,cap:2,rule:'The boat holds two, and anyone can row. Monkeys must never outnumber the monks on either bank, or they grab the monks’ food.',
  check(st){for(const s of[0,1]){let m=0,k=0;st.items.forEach((it,i)=>{if(st.side[i]===s){if(it.t==='m')m++;else k++}});if(m>0&&k>m)return 'The monkeys outnumbered the monks and grabbed their food!'}return null}}}
function parents(){const items=[{e:'👨',n:'dad',row:1,t:'a'},{e:'👩',n:'mum',row:1,t:'a'},{e:'👦',n:'son',row:1,t:'c'},{e:'👧',n:'daughter',row:1,t:'c'}];
  return{items,cap:2,heavy:true,rule:'The little boat can carry one grown-up, or two children, or one child. Get the whole family across.',
  check(){return null}}}
const G={key:'river-crossing-1',name:'River crossing',
  levels:['Row everyone across','Farmer, dog, goat and tulsi','Monks and monkeys'],
  sub:s=>s.prog>=GOAL?'Your family has become true ford-makers':'Every puzzle you solve builds one more stepping stone across the river',
  tally:s=>s.prog>=GOAL?`Your family solved ${s.prog} crossings`:s.prog?`${s.prog} of ${GOAL} stepping stones`:'Who’ll make the first crossing?',
  learn:`<ul><li><b>Little one</b> taps an animal to put it in the boat and rows it across, until everyone is on the other side.</li><li><b>Big kid</b> gets a farmer, a dog, a goat and a tulsi plant across. The dog can’t be left with the goat, and the goat can’t be left with the plant.</li>
<li><b>Grown-up</b> gets three monks and three monkeys across without the monkeys ever outnumbering the monks, and a family across in a tiny boat.</li></ul>
<p>Tirthankara means “ford-maker”: someone who makes a safe crossing over the river of life for everyone else. These puzzles are about planning crossings so nobody comes to harm.</p>
<p>Act it out with toys on the floor, using a blue scarf for the river.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="0" y="60" width="300" height="80" fill="#4dabf7"/><rect x="0" y="0" width="300" height="60" fill="#b2f2bb"/><rect x="0" y="140" width="300" height="60" fill="#b2f2bb"/>';
  for(let i=0;i<6;i++)h+=`<ellipse cx="${40+i*44}" cy="${100+(i%2?8:-8)}" rx="16" ry="9" fill="${i<k?'#868e96':'#a5d8ff'}"/>`;h+='<text x="150" y="40" font-size="30" text-anchor="middle">⛵</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:3},{time:240,lives:3},{time:360,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,pi:0};newPuzzle();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function newPuzzle(){S.n++;S.lock=0;let p;
  if(S.li===0){const a=shuffle(TODD).slice(0,3);p={items:[{e:'👵',n:'Dadi',row:1},...a.map(x=>({e:x[0],n:x[1]}))],cap:2,rule:'Dadi rows the boat. Take one animal at a time.',check(){return null}};$('ask').textContent='Help Dadi row every animal across the river!';say('Help Dadi row every animal across the river!')}
  else if(S.li===1){p=BIGP[S.pi++%BIGP.length]();$('ask').textContent='Get everyone safely to the other side.'}
  else{p=S.pi++%2===0?monks():parents();$('ask').textContent='Get everyone safely to the other side.'}
  S.p=p;S.items=p.items;S.side=p.items.map(()=>0);S.boat=0;S.inb=[];S.trips=0;$('rule').textContent=p.rule;draw()}
function reset(){if(!S||S.lock)return;S.side=S.items.map(()=>0);S.boat=0;S.inb=[];S.trips=0;draw()}
function draw(){const mk=i=>`<button class="it" data-i="${i}" aria-label="${esc(S.items[i].n)}">${S.items[i].e}</button>`;
  $('bl').innerHTML=S.items.map((_,i)=>S.side[i]===0&&!S.inb.includes(i)?mk(i):'').join('');$('br').innerHTML=S.items.map((_,i)=>S.side[i]===1&&!S.inb.includes(i)?mk(i):'').join('');
  $('boat').innerHTML=S.inb.map(mk).join('');$('boat').className='boat '+(S.boat?'R':'L');
  document.querySelectorAll('#scene .it').forEach(b=>b.onclick=()=>tap(+b.dataset.i));$('trips').textContent=`Trips: ${S.trips}`}
function tap(i){if(!S||S.lock||K.mode!=='play')return;if(S.inb.includes(i)){S.inb=S.inb.filter(x=>x!==i);K.note(-3,0,.05,.05);draw();return}
  if(S.side[i]!==S.boat){K.toast('The boat is on the other side',1000);return}
  if(S.inb.length>=S.p.cap){K.toast('The boat is full',1000);return}
  if(S.p.heavy){const t=[...S.inb,i].map(j=>S.items[j].t);if(t.includes('a')&&t.length>1){K.toast('A grown-up fills the little boat alone',1300);return}}
  S.inb.push(i);K.note(3,0,.05,.05);draw()}
function row(){if(!S||S.lock||K.mode!=='play')return;if(!S.inb.length){K.toast('Put someone in the boat first',1100);return}
  if(!S.inb.some(i=>S.items[i].row)){K.toast(S.li===0?'Dadi needs to row the boat!':'Someone in the boat must be able to row',1300);return}
  const to=1-S.boat;S.inb.forEach(i=>S.side[i]=to);S.boat=to;S.inb=[];S.trips++;K.note(0,0,.08,.06);draw();
  const prob=S.p.check({side:S.side,items:S.items});
  if(prob){S.lock=1;K.bad();K.toast(prob,2400);if(S.li){S.lives--;S.streak=0;hud()}setTimeout(()=>{if(!S)return;if(S.li&&S.lives<=0)return finish();S.lock=0;reset()},2500);return}
  if(S.side.every(s=>s===1)){S.lock=1;S.right++;S.streak++;const best=S.li===0?S.items.length*2-3:S.li===1?7:(S.p.heavy?9:11),p=S.li===0?1:Math.max(20,60-5*(S.trips-best))*Math.min(3,1+Math.floor(S.streak/2));S.score+=p;K.great();
    if(S.li===0)say('Hooray! Everyone crossed the river!');else K.toast(`Solved in ${S.trips} trips! +${p}`,1800);hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds)finish();else newPuzzle()},1900)}}
$('row').onclick=row;$('reset').onclick=reset;
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super rower!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'crossing':'crossings'} solved.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
