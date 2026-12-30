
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
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const TD=[['Which one shows good sportsmanship, like a kind Jain player?','🤝','shaking hands',['😠','👊']],['A friend falls over in the race. What is the kind thing to do?','🤗','help them up',['😂','🙈']],
 ['Which ball do we kick in football?','⚽','the football',['🏀','🎾']],['Which one do we use to hit the ball in cricket?','🏏','the cricket bat',['🥄','🪥']],
 ['Which ball do we bounce and throw into a hoop?','🏀','the basketball',['⚽','🏈']],['Which one do we hit over the net in badminton?','🏸','the shuttlecock',['🏓','🥊']],
 ['The winner of the race gets which medal?','🥇','the gold medal',['🥉','🧦']],['Where do we go swimming?','🏊','the swimming pool',['🚲','⛷️']]];
const BK=[['🙏','After a hard match, what can Jain friends say to ask forgiveness for any hurt?','Michchhami Dukkadam',['Jai ho','Well played only','Nothing at all']],
 ['🤝','What does ahimsa mean when you play sport?','Play hard, but never try to hurt anyone',['Win at any cost','Never play sport','Only play alone']],
 ['⚖️','What does satya, truthfulness, mean in a game?','Owning up when the ball touched you, even if no one saw',['Keeping quiet if no one saw','Blaming the referee','Changing the score']],
 ['🚶','Jains walk around the temple three times, once for each of the three jewels. What is this walk called?','Pradakshina',['Pratikraman','Paryushan','Prabhavana']],
 ['🧘','Before a big race, which Jain habit can help calm your mind?','Sitting quietly and breathing slowly, as in samayika',['Shouting at the other team','Eating lots of sweets','Running without stopping']],
['⚽','How many players does a football team have on the field?','11',['5','7','15']],['🏏','How many players are in a cricket team on the field?','11',['9','6','15']],
 ['🏀','How many players from each team are on a basketball court?','5',['11','3','8']],['🏐','How many players from each team are on a volleyball court?','6',['11','4','9']],
 ['🤼','How many players from each team are on a kabaddi court?','7',['11','5','3']],['🏏','In cricket, how many balls are in one over?','6',['4','10','12']],
 ['🏏','In cricket, what do you score when the ball goes over the boundary without bouncing?','Six runs',['Four runs','One run','Ten runs']],
 ['🏀','How many points is a basketball shot from behind the long curved line?','3',['1','2','5']],
 ['🏅','What colour is the medal for coming second?','Silver',['Gold','Bronze','Green']],
 ['🤝','Which shows good sportsmanship?','Shaking hands with the other team after the game',['Shouting at the referee','Laughing when someone falls','Leaving without saying goodbye']]];
const GR=[['🏆','Jina, the word that gives Jainism its name, means what?','Conqueror, one who has conquered anger, pride, deceit and greed',['Champion runner','Strong king','Fast swimmer']],
 ['🏅','Mahavira means great hero. What was his great victory?','Conquering his own anger, greed and desires',['Winning a wrestling match','Winning a chariot race','Winning a war']],
 ['🤼','Bharata and his brother Bahubali settled their quarrel without a bloody war. How?','With contests between the two of them, not their armies',['With a game of chess','By a coin toss','Their armies fought for years']],
 ['🧍','Bahubali stood still in meditation for so long that what grew up around his legs?','Climbing vines',['Mushrooms','Snow','Grass mats']],
 ['⛰️','In the Navvanu yatra, pilgrims climb Shatrunjaya hill 99 times. If each climb were 3,500 steps, about how many steps is that?','346,500',['35,000','99,000','3,500,000']],
['🎯','Which Indian athlete won the javelin gold medal at the Tokyo Olympics?','Neeraj Chopra',['Milkha Singh','Sachin Tendulkar','Viswanathan Anand']],
 ['🏋️','Hidilyn Diaz won the Philippines’ first Olympic gold medal in which sport?','Weightlifting',['Boxing','Swimming','Basketball']],
 ['🤸','Carlos Yulo won two Olympic gold medals at Paris 2024 in which sport?','Gymnastics',['Badminton','Diving','Athletics']],
 ['🏃','How long is a marathon?','42.195 km',['10 km','21 km','100 km']],
 ['⭕','How many rings are on the Olympic flag?','5',['3','4','7']],
 ['📅','How often are the Summer Olympic Games held?','Every 4 years',['Every year','Every 2 years','Every 10 years']],
 ['🥢','Arnis, a martial art with sticks, is the national sport of which country?','The Philippines',['India','Japan','Brazil']],
 ['🦶','In sepak takraw, popular in Southeast Asia, how do players hit the ball over the net?','With their feet, knees and head',['Only with their hands','With rackets','With bats']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
function near(a,ds,f){const s=new Set();let g=0;while(s.size<3&&g++<200){const d=a+pick(ds);if(d>0&&d!==a)s.add(d)}return shuffle([a,...s]).map(f||String)}

const G={key:'sports-day-1',name:'Pathshala sports day',
  levels:['Balls, medals and kindness','Fair play, teams and scores','Jain heroes, averages and rates'],
  sub:s=>s.prog>=GOAL?'Your family has won the sports day trophy':'Every right answer runs the family one more step around the track',
  tally:s=>s.prog>=GOAL?`Your family ran ${s.prog} steps`:s.prog?`${s.prog} of ${GOAL} steps around the track`:'Who’ll take the first step?',
  learn:`<ul><li><b>Little one</b> finds the football, the cricket bat and the gold medal, and the kind thing to do when a friend falls.</li><li><b>Big kid</b> learns ahimsa and satya on the sports field, Michchhami Dukkadam after a hard match, pradakshina around the temple, and adds up runs, laps and points at the pathshala sports day.</li>
<li><b>Grown-up</b> learns what Jina and Mahavira really mean, how Bharata and Bahubali settled their quarrel without a war, and works out run rates, averages and percentages.</li></ul>
<p>Jina means conqueror, but the victory is over your own anger, pride, deceit and greed. A Jain player can play to win and still be kind: own up, help a fallen friend, and say Michchhami Dukkadam if something went wrong.</p>
<p>At your next family game, shake hands at the end and ask each other’s forgiveness, win or lose.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),a=Math.PI/2+n/GOAL*Math.PI*2;
  $('art').innerHTML=`<svg viewBox="0 0 300 200"><ellipse cx="150" cy="100" rx="120" ry="70" fill="#e8590c" opacity=".85"/><ellipse cx="150" cy="100" rx="95" ry="48" fill="#bfe6b0"/><line x1="150" y1="152" x2="150" y2="170" stroke="#fff" stroke-width="4"/><text x="${150+108*Math.cos(a)}" y="${108+59*Math.sin(a)}" font-size="26" text-anchor="middle">🏃</text><text x="150" y="112" font-size="34" text-anchor="middle">🏆</text></svg>`;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:6},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').textContent='';let q,a,o,e='';
  if(S.li===0){const f=fresh(Math.random()<.4?TD.slice(0,2):TD,f=>f[0]);o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];say(f[0]);setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['fact','fact','fact','runs','laps','diff']:['fact','fact','rr','avg','pct']);while(type===S.last&&type!=='fact');S.last=type;
  if(type==='fact'){const f=fresh(Math.random()<.6?(S.li===1?BK.slice(0,5):GR.slice(0,5)):(S.li===1?BK:GR),f=>f[1]);e=f[0];q=f[1];a=f[2];o=shuffle([f[2],...f[3]])}
  else if(type==='runs'){const r=[ri(0,6),ri(0,6),pick([4,6]),ri(1,3)];e='🏏';q=`At the pathshala cricket match, Aarav scored ${r.join(', ')} runs off four balls. How many runs in all?`;const t=r.reduce((x,y)=>x+y,0);o=near(t,[-2,-1,1,2,4]);a=String(t)}
  else if(type==='laps'){const l=ri(2,6),m=pick([100,200,400]);e='🏃';q=`One lap of the pathshala sports track is ${m} metres. How far is ${l} laps?`;const t=l*m;o=near(t,[-m,m,-100,100],x=>x+' m');a=t+' m'}
  else if(type==='diff'){const x=ri(40,95),y=ri(15,x-5);e='🏀';q=`Team Lotus scored ${x} points and Team Peacock scored ${y}. How many more did Team Lotus score?`;const t=x-y;o=near(t,[-10,-2,2,10,1]);a=String(t)}
  else if(type==='rr'){const ov=pick([10,20,25,40,50]),r=pick([4,5,6,7,8]);e='🏏';q=`A team scored ${ov*r} runs in ${ov} overs. What was the run rate (runs per over)?`;o=near(r,[-2,-1,1,2]);a=String(r)}
  else if(type==='avg'){const outs=ri(3,8),av=ri(20,60);e='📊';q=`A batter scored ${outs*av} runs and was out ${outs} times. What is the batting average (runs ÷ times out)?`;o=near(av,[-10,-5,5,10,2]);a=String(av)}
  else{const sh=pick([10,20,40,50]),pc=pick([20,30,40,50,60,70,80]);const made=sh*pc/100;e='🏀';q=`A player made ${made} out of ${sh} shots. What percentage is that?`;o=near(pc,[-20,-10,10,20],x=>x+'%');a=pc+'%'}
  $('big').textContent=e;S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes, ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1400:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Little champion!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'step':'steps'} around the track.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
