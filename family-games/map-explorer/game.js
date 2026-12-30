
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
const D={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
const KID={u:'up',d:'down',l:'left',r:'right'},CMP={u:'north',d:'south',l:'west',r:'east'};
const ARW={u:'⬆️',d:'⬇️',l:'⬅️',r:'➡️'};
const TREATS=[['🧒','🛕','temple'],['👵','🪔','lamp'],['🐦','🌾','bird feeder'],['🐄','🌿','grass'],['🙏','🔔','temple bell'],['🧒','🌼','flowers for the puja']];
const SITES=[['Palitana, with hundreds of temples on Shatrunjaya hill','Gujarat'],['Shravanabelagola, home of the giant Bahubali statue','Karnataka'],['Sammed Shikharji, where 20 Tirthankaras reached moksha','Jharkhand'],
 ['Pavapuri, where Mahavir reached nirvana','Bihar'],['Ranakpur, a marble temple with over a thousand carved pillars','Rajasthan'],['The Dilwara temples of Mount Abu','Rajasthan'],['Girnar hill, linked with Neminath','Gujarat'],
 ['Mangi-Tungi, with its 108-foot statue of Rishabhdev','Maharashtra'],['Moodabidri, known as the Jain Kashi of the south','Karnataka'],['Kundalpur, home of the Bade Baba temple','Madhya Pradesh']];
const STATES=['Gujarat','Karnataka','Jharkhand','Bihar','Rajasthan','Maharashtra','Kerala','Madhya Pradesh'];
const QS=[['You face the temple, which is to the north, and turn right. Which way do you face now?','East',['West','South','North']],['You face east, towards the sunrise, and turn right round. Which way do you face now?','West',['North','South','East']],
 ['On a yatra you walk south, then turn left. Which way are you walking now?','East',['West','North','South']],['Where does the sun rise, when many Jains begin the day with a prayer?','In the east',['In the west','In the north','In the south']],
 ['In a Jain temple, which way do we walk around the idol during pradakshina?','Clockwise, keeping the idol on our right',['Anticlockwise, keeping it on our left','Straight back and forth','In a zigzag']],
 ['On which hill is Sammed Shikharji?','Parasnath Hill',['Shatrunjaya','Girnar','Mount Abu']],
 ['Samayika starts at 6:00 in the morning in Pune. What time is it in Manila?','8:30 in the morning',['3:30 in the morning','6:00 in the morning','11:30 in the morning']],
 ['Pratikramana starts at 7:00 in the evening in Manila. What time is it in Pune?','4:30 in the afternoon',['9:30 in the evening','7:00 in the evening','2:00 in the afternoon']],
 ['The Philippines is ahead of India in time by how much?','2½ hours',['1 hour','5½ hours','8 hours']],
 ['Which city in Bihar was King Shrenik’s capital in Mahavira’s time?','Rajgir, then called Rajagriha',['Patna','Varanasi','Ujjain']],
 ['Mahavira was born near which ancient city in Bihar?','Vaishali',['Ayodhya','Mathura','Ujjain']],['In which city was Rishabhdev, the first Tirthankara, born?','Ayodhya',['Vaishali','Pavapuri','Rajgir']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'map-explorer-1',name:'Pilgrim map',
  levels:['Up, down, left, right','North, south, east, west','Pilgrimage places, compass and time zones'],
  sub:s=>s.prog>=GOAL?'Your family has explored the whole map':'Every right move adds a flag to the family map',
  tally:s=>s.prog>=GOAL?`Your family planted ${s.prog} flags`:s.prog?`${s.prog} of ${GOAL} flags planted`:'Who’s exploring first?',
  learn:`<ul><li><b>Little one</b> learns up, down, left and right by guiding a child to the temple, Dadi to the lamp, or a bird to the bird feeder.</li><li><b>Big kid</b> steers an auto-rickshaw to the temple with north, south, east and west, going round water and trees. Fewest steps earns a bonus.</li>
<li><b>Grown-up</b> finds Jain pilgrimage places on the map of India, works out compass turns and the time difference for samayika and pratikramana, and answers questions on the birthplaces of Rishabhdev and Mahavira.</li></ul>
<p>On most maps north is at the top, so east is to the right, south is down and west is to the left. The sun rises in the east. In a temple we walk around the idol clockwise, keeping it on our right.</p>
<p>The Philippines is 2½ hours ahead of India: 9:00 in the morning in Manila is 6:30 in Pune.</p>
<p>Some Jain pilgrimage places: Palitana and Girnar in Gujarat, Shravanabelagola and Moodabidri in Karnataka, Sammed Shikharji in Jharkhand, Pavapuri in Bihar, Ranakpur and Mount Abu in Rajasthan, and Mangi-Tungi in Maharashtra.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),f=Math.round(n/GOAL*10);const P=[[60,60],[120,40],[200,52],[250,90],[90,120],[170,110],[230,150],[60,180],[140,190],[220,200]];
  let h=`<svg viewBox="0 0 300 240"><rect x="10" y="10" width="280" height="220" rx="16" fill="#efe2b8" stroke="#c9b27a" stroke-width="4"/><path d="M10 160q60-30 110 0t90-10 80 20" fill="none" stroke="#7ac0e0" stroke-width="12"/>
<path d="M40 210l20-40 20 40zM230 70l16-30 16 30z" fill="#9ccf7a"/><g transform="translate(262 196)"><circle r="18" fill="#fff"/><path d="M0-14l4 14h-8z" fill="#c0392b"/><path d="M0 14l4-14h-8z" fill="#2e6a6a"/><text y="-20" text-anchor="middle" font-size="10" font-weight="800" fill="#2e6a6a">N</text></g>`;
  P.forEach((p,i)=>{if(i<f)h+=`<path d="M${p[0]} ${p[1]}v-22" stroke="#5a3a1a" stroke-width="2.5"/><path d="M${p[0]} ${p[1]-22}l14 5-14 5z" fill="${['#e74c3c','#ffc23a','#2e86de'][i%3]}"/>`;else h+=`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#c9b27a"/>`});
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:150},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['map','pad','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function bfs(M){const N=M.N,dist=Array(N*N).fill(-1),q=[M.s];dist[M.s]=0;while(q.length){const c=q.shift();for(const k in D){const x=c%N+D[k][0],y=Math.floor(c/N)+D[k][1];if(x<0||y<0||x>=N||y>=N)continue;const j=y*N+x;if(M.block[j]||dist[j]>=0)continue;dist[j]=dist[c]+1;q.push(j)}}return dist[M.g]}
function makeMap(N,blocks){for(let tries=0;tries<200;tries++){const block=Array(N*N).fill(0),kind=Array(N*N).fill('');let b=0;while(b<blocks){const i=ri(0,N*N-1);if(!block[i]){block[i]=1;kind[i]=Math.random()<.5?'w':'t';b++}}
    const free=[...block.keys()].filter(i=>!block[i]);const s=pick(free),g=pick(free);const M={N,block,kind,s,g};if(s===g)continue;const d=bfs(M);if(d>=Math.max(3,N-1)){M.best=d;return M}}
  return makeMap(N,Math.max(0,blocks-1))}
function draw(){const M=S.M,N=M.N;
  $('map').innerHTML=`<div id="grid" style="grid-template-columns:repeat(${N},1fr);grid-template-rows:repeat(${N},1fr)">`+[...Array(N*N).keys()].map(i=>{const c=M.block[i]?M.kind[i]:(S.trail&&S.trail.has(i)?'trail':'');
    const e=i===S.pos?M.who:i===M.g?M.goal:M.block[i]?(M.kind[i]==='w'?'🌊':'🌳'):'';return `<div class="cl ${c}">${e}</div>`}).join('')+'</div>'+(S.li===1?'<div id="rose">N ⬆️</div>':'')}
function pad(names){$('pad').innerHTML=['u','l','d','r'].map(k=>`<button class="${k}" data-k="${k}" aria-label="${names[k]}"><b>${ARW[k]}</b>${names[k]}</button>`).join('');$('pad').querySelectorAll('button').forEach(b=>b.onclick=()=>move(b.dataset.k,b))}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===2)return quiz();
  if(S.li===0){const tr=pick(TREATS),k=pick(Object.keys(D));S.M={N:3,block:Array(9).fill(0),kind:[],s:4,g:4+D[k][0]+D[k][1]*3,who:tr[0],goal:tr[1],treat:tr[2]};S.pos=4;S.trail=null;S.want=k;
    $('ask').innerHTML=`Which way to the ${tr[2]}?`;say(`Which way to the ${tr[2]}? Up, down, left or right?`);if(!$('pad').children.length)pad(KID)}
  else{const N=S.right<3?5:6;S.M=makeMap(N,S.right<3?5:8);S.M.who='🛺';S.M.goal='🛕';S.pos=S.M.s;S.steps=0;S.trail=new Set([S.pos]);
    $('ask').innerHTML=`Drive to the temple<small>Fewest steps: ${S.M.best}. Go round water and trees.</small>`;if(!$('pad').children.length)pad(CMP)}
  draw()}
function move(k,b){if(!S||S.lock||K.mode!=='play'||S.li===2)return;const M=S.M,N=M.N,x=S.pos%N+D[k][0],y=Math.floor(S.pos/N)+D[k][1],j=y*N+x;
  const bump=msg=>{b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);if(msg)K.toast(msg,1000)};
  if(S.li===0){if(k!==S.want){bump();say(`That’s ${KID[k]}. Try again!`);return}S.pos=j;draw();S.lock=1;S.right++;S.score++;K.great();say(`Yes, ${KID[k]}! Yum!`);hud();
    setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},1400);return}
  if(x<0||y<0||x>=N||y>=N){bump('That’s the edge of the map');return}
  if(M.block[j]){bump(M.kind[j]==='w'?'Water! Find a way round':'Trees! Find a way round');return}
  S.pos=j;S.steps++;S.trail.add(j);K.fx([S.steps%8*2],'sine',.06);draw();
  if(j===M.g){S.lock=1;S.right++;const top=S.steps<=M.best;S.streak=top?S.streak+1:0;const p=10+M.best+(top?10:0);S.score+=p;K.great();K.toast(top?`Shortest route! +${p}`:`You made it in ${S.steps} steps! +${p}`,1200);hud();setTimeout(()=>{if(S)next()},1300)}}
function quiz(){let q,a,o;const r=Math.random();$('map').innerHTML='';$('pad').innerHTML='';
  if(r<.25){const s=pick(SITES);a=s[1];q=`In which Indian state is ${s[0]}?`;const os=new Set([a]);while(os.size<4)os.add(pick(STATES));o=[...os]}
  else if(r<.4){const t=ri(7,20)*60+pick([0,30]);const f=v=>{v=((v%1440)+1440)%1440;const hh=Math.floor(v/60),mm=v%60;return `${hh%12||12}:${String(mm).padStart(2,'0')} ${hh<12?'am':'pm'}`};
    a=f(t-150);q=`When it is ${f(t)} in Manila, what time is it in Pune?`;o=[a,f(t+150),f(t-210),f(t)]}
  else{const left=QS.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:QS);S.used.push(f[0]);q=f[0];a=f[1];o=[f[1],...f[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;
  $('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${esc(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function answer(i){if(!S||S.lock||K.mode!=='play'||S.li!==2)return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?1000:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super steering!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'flag':'flags'} planted on the family map.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
