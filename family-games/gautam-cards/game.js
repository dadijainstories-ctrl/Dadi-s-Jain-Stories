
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
const PICS=['🪷','🐘','🦁','🌙','☀️','🐄','🐢','🦚','🪔','🐚'];
const KID=[['Samyak darshan','Right faith'],['Samyak jnana','Right knowledge'],['Samyak charitra','Right conduct'],['Ahimsa','Not harming any living being'],['Satya','Telling the truth'],['Asteya','Not taking what isn’t given'],
 ['Brahmacharya','Self-control over desires'],['Aparigraha','Not clinging to things'],['Kshama','Forgiveness'],['Tirthankara','A ford-maker who shows the way across'],['Jina','One who has conquered inner enemies'],['Moksha','Freedom from the cycle of birth']];
const ADULT=[['Jiva','Soul, the living being'],['Pudgala','Matter'],['Dharma (as a substance)','What makes motion possible'],['Adharma (as a substance)','What makes rest possible'],['Akasha','Space'],['Kala','Time'],
 ['Mati jnana','Knowing through the senses and mind'],['Shruta jnana','Knowing through words and scripture'],['Avadhi jnana','Seeing things far away without the senses'],['Manahparyaya jnana','Knowing the thoughts of others'],['Kevala jnana','Perfect, complete knowledge'],
 ['Anekantavada','Truth has many sides'],['Syadvada','Every statement is true from some point of view'],['Karma','Fine matter that sticks to the soul through our actions'],['Samvara','Stopping new karma from coming in'],['Nirjara','Shedding the karma already bound']];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'gautam-cards-1',name:'Gautam’s question cards',
  levels:['Picture pairs','Jewels and vows','Substances and knowledge'],
  sub:s=>s.prog>=GOAL?'Gautam Swami would be proud of your family’s answers':'Every pair you match answers one of Gautam’s questions',
  tally:s=>s.prog>=GOAL?`Your family answered ${s.prog} questions`:s.prog?`${s.prog} of ${GOAL} questions answered`:'Who’s turning the first card?',
  learn:`<p><b>Gautam Swami</b> (Indrabhuti Gautam) was Mahavir’s first chief disciple. Jain texts record thousands of questions he asked Mahavir about life, the soul and the world. This game turns some of those big ideas into memory cards.</p>
<ul><li><b>Little one</b> turns cards over two at a time to find picture pairs.</li><li><b>Big kid</b> matches the <b>three jewels</b> (right faith, right knowledge, right conduct) and the <b>five vows</b> (ahimsa, satya, asteya, brahmacharya, aparigraha) to their meanings.</li>
<li><b>Grown-up</b> matches the <b>six substances</b> that make up the universe in Jain teaching (soul, matter, the mediums of motion and rest, space and time), the <b>five kinds of knowledge</b>, and ideas like anekantavada.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*12);let h='<svg viewBox="0 0 300 220">';
  for(let i=0;i<12;i++){const x=30+(i%6)*42,y=40+Math.floor(i/6)*76,up=i<k;h+=`<rect x="${x}" y="${y}" width="36" height="60" rx="6" fill="${up?'#fffaf0':'#6a4a1a'}" stroke="#6a4a1a" stroke-width="2"/>`+(up?`<text x="${x+18}" y="${y+40}" font-size="22" text-anchor="middle">${PICS[i%10]}</text>`:`<text x="${x+18}" y="${y+40}" font-size="22" text-anchor="middle" fill="#ffc83a" font-weight="800">?</text>`)}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{rounds:4},{time:150,pairs:6},{time:180,pairs:8}];
function begin(i){S={li:i,t:0,score:0,right:0,n:0,lock:0,streak:0,miss:0};deal();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-(S.n-1)/L.rounds,0,0)}
function deal(){S.n++;S.open=[];S.pairs=0;S.lock=0;let cards,c;
  if(S.li===0){const np=S.n<3?3:4;const ps=shuffle(PICS).slice(0,np);cards=shuffle(ps.flatMap(p=>[{id:p,h:p,em:1},{id:p,h:p,em:1}]));c=np===3?3:4;$('ask').innerHTML='Find the matching pairs!';say('Turn over two cards. Can you find a pair?')}
  else{const pool=S.li===1?KID:ADULT,np=LV[S.li].pairs;const ps=shuffle(pool).slice(0,np);cards=shuffle(ps.flatMap(p=>[{id:p[0],h:esc(p[0])},{id:p[0],h:esc(p[1])}]));c=4;
    $('ask').innerHTML=`Match each word to its meaning<small>${S.li===1?'Three jewels, five vows and more':'Six substances, five kinds of knowledge and more'}</small>`}
  S.cards=cards;S.need=cards.length/2;document.body.style.setProperty('--c',c);
  $('grid').innerHTML=cards.map((x,i)=>`<button class="card" data-i="${i}" aria-label="Card ${i+1}"><div class="${x.em?'em':''}">${x.h}</div></button>`).join('');
  $('grid').querySelectorAll('.card').forEach(b=>b.onclick=()=>flip(+b.dataset.i))}
function flip(i){if(!S||S.lock||K.mode!=='play')return;const el=$('grid').children[i],c=S.cards[i];if(c.done||S.open.includes(i))return;el.classList.add('up');S.open.push(i);K.fx([12],'sine',.05);
  if(S.open.length<2)return;const [a,b]=S.open.map(j=>S.cards[j]);
  if(a.id===b.id){a.done=b.done=1;S.open.forEach(j=>{const e=$('grid').children[j];e.classList.remove('up');e.classList.add('done')});S.open=[];S.pairs++;S.right++;S.streak++;
    const p=S.li===0?1:15+Math.min(25,S.streak*5);S.score+=p;K.great();if(S.li===0)say('A pair!');else K.toast(`${a.id}! +${p}`,1100);hud();
    if(S.pairs===S.need){S.lock=1;if(S.li)S.score+=Math.round(Math.max(0,LV[S.li].time-S.t)/2);setTimeout(()=>{if(!S)return;if(S.li===0&&S.n<LV[0].rounds){deal();hud()}else finish()},1300)}}
  else{S.lock=1;S.streak=0;S.miss++;S.open.forEach(j=>$('grid').children[j].classList.add('no'));K.fx([0,-3],'sine',.06);
    setTimeout(()=>{if(!S)return;S.open.forEach(j=>$('grid').children[j].classList.remove('up','no'));S.open=[];S.lock=0},S.li?1100:900)}}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  const all=s.li===0||s.pairs===s.need;K.end({score:s.score,added:s.right,title:s.li===0?'Memory star!':all?'Every pair found!':'Time’s up!',lines:`${s.right} of Gautam’s questions answered.`+(s.li&&all?' Time left became bonus points.':'')});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&S.pairs<S.need)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
