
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
const TD=[['☀️','sun','🌸','flower','🌻','sunflower',['🌧️','🍎']],['❄️','snow','👨','man','⛄','snowman',['🧤','🚗']],['🔥','fire','🚚','truck','🚒','fire truck',['🚲','🛶']],
 ['🧈','butter','🪰','fly','🦋','butterfly',['🐝','🍞']],['💥','pop','🌽','corn','🍿','popcorn',['🥕','🎈']],['🥤','cup','🍰','cake','🧁','cupcake',['🍕','🍵']],['🌧️','rain','🎀','bow','🌈','rainbow',['☂️','🎁']]];
const AFF=[['kind','un','unkind','not kind'],['happy','un','unhappy','not happy'],['agree','dis','disagree','not agree'],['play','re','replay','play again'],['write','re','rewrite','write again'],
 ['help','ful','helpful','full of help'],['care','less','careless','without care'],['fear','less','fearless','without fear'],['teach','er','teacher','a person who teaches'],['dark','ness','darkness','being dark'],
 ['possible','im','impossible','not possible'],['visible','in','invisible','not able to be seen']];
const PRE=['un','dis','re','im','in'],SUF=['ful','less','er','ness'];
const COMP=[['butterfly','butter','fly'],['football','foot','ball'],['toothbrush','tooth','brush'],['bookshelf','book','shelf'],['classroom','class','room'],['playground','play','ground'],['moonlight','moon','light'],['waterfall','water','fall'],['grandmother','grand','mother'],['sunflower','sun','flower']];
const ROOT=[['tele','telephone, telescope','far'],['bio','biology, biography','life'],['graph','autograph, paragraph','write'],['micro','microscope, microphone','small'],['geo','geography, geology','earth'],['aqua','aquarium, aquatic','water'],
 ['port','transport, portable','carry'],['phon','telephone, phonics','sound'],['scope','telescope, microscope','look at'],['auto','automatic, autograph','self'],['chron','chronology, chronic','time'],['dict','dictionary, predict','say']];
const JAIN=[['🙏','In ahimsa, asteya and aparigraha, what does the starting “a” mean?','Not',['Very','Before','Always']],
 ['🛶','Tirthankara is built from tirtha, a river crossing, and kara, a maker. So a Tirthankara is a…','Ford-maker, who makes a crossing for others',['River swimmer','Bridge seller','Boat painter']],
 ['🏆','Jina means “conqueror”. So what does Jain mean?','A follower of the Jina, who conquered inner enemies',['A soldier in an army','A king’s guard','A winner of races']],
 ['💡','Kevala jnana joins kevala, complete, and jnana. What does jnana mean?','Knowledge',['Food','Journey','Song']],
 ['🔭','Anekanta joins an (not), eka (one) and anta (side). So it means…','Not one-sided',['Many temples','One single side','No sides to argue']]];
const words=(arr,a,k,key)=>shuffle([a,...shuffle(arr.map(key).filter(x=>x!==a)).slice(0,k-1)]);
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'word-builder-1',name:'Word builder',
  levels:['Picture plus picture','Prefixes, suffixes, compounds','Word roots and Jain words'],
  sub:s=>s.prog>=GOAL?'Your family has built a whole word tower':'Every right answer adds one more block to the family word tower',
  tally:s=>s.prog>=GOAL?`Your family built ${s.prog} words`:s.prog?`${s.prog} of ${GOAL} word blocks`:'Who’ll build the first word?',
  learn:`<ul><li><b>Little one</b> adds two pictures to make a new one, like sun and flower making sunflower.</li><li><b>Big kid</b> builds words with beginnings like un-, re- and dis- and endings like -ful, -less and -er, and splits compound words into their two parts.</li>
<li><b>Grown-up</b> learns Greek and Latin roots like tele (far), bio (life) and graph (write), and how Jain words are built: a-himsa means not harming, and a Tirthankara is a ford-maker.</li></ul>
<p>Knowing the parts of a word lets you guess words you have never seen. If tele means far and scope means look, a telescope must be for looking far away.</p>
<p>Play a word chain: each person adds a beginning or ending to change the word.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8),w=['un','kind','ness','re','play','ful','tele','scope'];let h='<svg viewBox="0 0 300 200">';
  for(let i=0;i<8;i++){const r=Math.floor(i/2),x=95+(i%2)*58+(r%2)*10,y=165-r*36;h+=`<rect x="${x}" y="${y}" width="54" height="30" rx="5" fill="${i<k?'#4263eb':'#ffffff'}" stroke="#364fc7" stroke-width="2"/><text x="${x+27}" y="${y+21}" font-size="14" font-weight="800" text-anchor="middle" fill="${i<k?'#fff':'#a5b9f5'}" font-family="Nunito,sans-serif">${w[i]}</text>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:7},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function tiles(parts){$('big').innerHTML=parts.map(p=>p==='+'||p==='='?`<span class="op">${p}</span>`:`<span class="t${p.e?' e':''}">${esc(p.e||p)}</span>`).join('')}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[5]);tiles([{e:f[0]},'+',{e:f[2]},'=',{e:'❓'}]);o=shuffle([f[4],...f[6]]);S.q={ans:f[4],opts:o,f};$('ask').textContent=`${f[1]} + ${f[3]} = ?`;say(`${f[1]} plus ${f[3]} makes what?`);setOpts(o,'three','em');return}
  let type;do type=pick(S.li===1?['mean','aff','comp','comp2']:['root','root','rmean','jain']);while(type===S.last);S.last=type;
  if(type==='mean'){const f=fresh(AFF,f=>f[2]);q=`Which word means “${f[3]}”?`;a=f[2];o=words(AFF,a,4,x=>x[2]);tiles([f[2].length>9?f[0]:f[0],'?'])}
  else if(type==='aff'){const f=fresh(AFF,f=>f[2]+'a');const isPre=f[2].startsWith(f[1]);a=isPre?f[1]+'-':'-'+f[1];q=`Which ${isPre?'beginning':'ending'} turns “${f[0]}” into a word meaning “${f[3]}”?`;
    o=shuffle([a,...shuffle((isPre?PRE:SUF).filter(x=>x!==f[1])).slice(0,3).map(x=>isPre?x+'-':'-'+x)]);tiles(isPre?['?','+',f[0]]:[f[0],'+','?'])}
  else if(type==='comp'){const f=fresh(COMP,f=>f[0]);q=`Which two words make “${f[0]}”?`;a=`${f[1]} + ${f[2]}`;const bad=new Set();const all=COMP.flatMap(c=>[c[1],c[2]]);
    while(bad.size<3){const x=Math.random()<.5?`${f[1]} + ${pick(all)}`:`${pick(all)} + ${f[2]}`;if(x!==a)bad.add(x)}o=shuffle([a,...bad]);tiles([f[0]])}
  else if(type==='comp2'){const f=fresh(COMP,f=>f[0]+'2');q='Put the two words together. What word do they make?';a=f[0];tiles([f[1],'+',f[2]]);o=words(COMP,a,4,x=>x[0])}
  else if(type==='root'){const f=fresh(ROOT,f=>f[0]);q=`What does the root “${f[0]}” mean, as in ${f[1]}?`;a=f[2];o=words(ROOT,a,4,x=>x[2]);tiles([f[0]])}
  else if(type==='rmean'){const f=fresh([['biology','study of life'],['geology','study of the earth and its rocks'],['microscope','a tool for looking at small things'],['telescope','a tool for looking at far things'],['autograph','a person writing their own name'],['aquarium','a tank that holds water animals'],['portable','easy to carry'],['chronology','events in time order']],f=>f[0]);
    q=`Use the roots. What does “${f[0]}” mean?`;a=f[1];o=shuffle([a,...shuffle(['study of life','study of the earth and its rocks','a tool for looking at small things','a tool for looking at far things','a person writing their own name','a tank that holds water animals','easy to carry','events in time order'].filter(x=>x!==a)).slice(0,3)]);tiles([f[0]])}
  else{const f=fresh(JAIN,f=>f[1]);q=f[1];a=f[2];o=shuffle([f[2],...f[3]]);tiles([{e:f[0]}])}
  S.q={ans:a,opts:o};$('ask').textContent=q;setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not that one. Try again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0){say(`Yes! ${q.f[5]}!`);$('big').lastElementChild.textContent=q.ans}else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1600:1100):2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Word wizard!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'word':'words'} built.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
