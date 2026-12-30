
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

const GOAL=200;
const IC={lion:'🦁',bull:'🐂',moon:'🌙',deer:'🦌',goat:'🐐',snake:'🐍',conch:'🐚',horse:'🐎',lamp:'🪔',bell:'🔔',flag:'🚩',pot:'🏺',rice:'🍚',tree:'🌳',boat:'⛵',sun:'☀️'};
const FACT={lion:'The lion is the sign of Mahavira.',bull:'The bull is the sign of Rishabhanatha, the first Tirthankara.',moon:'The moon is the sign of Chandraprabha.',deer:'The deer is the sign of Shantinatha.',
 goat:'The goat is the sign of Kunthunatha.',snake:'The snake is the sign of Parshvanatha.',conch:'The conch shell is the sign of Neminatha.',horse:'The horse is the sign of Sambhavanatha.',
 lamp:'We wave a lamp in the aarti at the temple.',bell:'We ring the bell when we enter the temple.',flag:'A flag flies on top of every Jain temple.',pot:'The water pot, a kalash, is the sign of Mallinatha.',
 rice:'Rice is one of the eight puja offerings.',tree:'Mahavira found perfect knowledge under a sal tree.',boat:'A Tirthankara helps us cross the ocean of rebirth, like a boat.',sun:'The sun lights the middle world, where we live.'};
const WORDS=Object.keys(IC);
const pic=w=>`<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="74" font-size="66" text-anchor="middle">${IC[w]}</text></svg>`;
const SPELL=[['meditation','meditasion','medetation','meditaition','Jains sit for samayika, a quiet'],['vegetarian','vegeterian','vegitarian','vegetarion','Jains eat a strict diet that is'],
 ['pilgrimage','pilgrimmage','pilgramage','pilgrimige','A visit to Palitana or Sammed Shikharji is a'],['forgiveness','forgivness','forgiveniss','forgivenes','At Paryushan, Jains ask everyone for'],
 ['renunciation','renounciation','renunsiation','renuntiation','A monk’s life begins with'],['conscience','concience','conscence','consience','Pratikramana means checking your own'],
 ['liberation','libiration','liberasion','libberation','Moksha means the soul’s'],['compassion','compasion','compassoin','commpassion','Ahimsa grows from'],
 ['sacrifice','sacrafice','sacrifise','sacrefice','Giving up something you love is a'],['Tirthankara','Tirthankra','Thirthankar','Tirthankera','The 24 great teachers are each called a'],
 ['monastery','monastary','monestery','monastry','Jain monks stay in an upashraya, not a'],['restraint','restrant','restrent','restriant','Fasting teaches self-']];
const MEAN=[['ahimsa','not harming any living being','being very rich','a kind of temple bell','a long journey'],['aparigraha','not holding on to more than you need','helping in the kitchen','a festival of lights','a type of fast'],
 ['anekantavada','the idea that truth has many sides','the study of the stars','the first Tirthankara','a holy mountain'],['satya','always telling the truth','a sweet offering','a monk’s broom','a kind of prayer bead'],
 ['asteya','not taking what is not given','sitting very still','a pilgrimage song','eating before sunset'],['kshama','forgiveness','anger','a temple flag','a long fast'],
 ['samayika','48 minutes of calm meditation','a festival meal','a temple painting','a gift of money'],['pratikramana','looking back at your faults and asking forgiveness','walking around a temple','offering flowers','reading a story aloud'],
 ['moksha','freedom of the soul from birth and death','a great feast','a temple roof','the monsoon season'],['jiva','a living soul','a non-living thing','a holy river','a kind of lamp'],
 ['ajiva','anything that is not living','a newborn baby','a wise monk','a lotus flower'],['kevala jnana','perfect, complete knowledge','a beginner’s lesson','a book of stories','a temple bell'],
 ['upvas','a full day’s fast','a temple visit','a song of praise','a gift to a monk'],['chaturmas','the four rainy months when monks stay in one place','a four-day festival','four kinds of offering','four sacred rivers'],
 ['micchami dukkadam','may my wrongs be forgiven','happy new year','see you soon','well done'],['derasar','a Jain temple','a Jain monk','a holy book','a type of sweet']];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.85;speechSynthesis.speak(u)}catch(e){}}
const AB='ABCDEFGHIJKLMNOPRSTUW';

const G={key:'word-garden-1',name:'Jain word garden',
  levels:['Which letter does it start with?','Spell the word','Jain words and their meanings'],
  sub:s=>s.prog>=GOAL?'Your family’s word garden is in full bloom':'Every word you learn blooms a flower',
  tally:s=>s.prog>=GOAL?`Your family learned ${s.prog} words`:s.prog?`${s.prog} of ${GOAL} flowers in bloom`:'Who’s planting the first word?',
  learn:`<ul><li><b>Little one</b> hears a word and finds the letter it starts with. Each picture is linked to Jain life, like the lion, the sign of Mahavira, or the bell we ring at the temple. Turn the sound on so the phone can say each word.</li>
<li><b>Big kid</b> spells the same words from letter tiles and learns which Tirthankara each animal sign belongs to.</li>
<li><b>Grown-up</b> says what Jain words mean, like aparigraha, anekantavada, samayika and chaturmas, and picks the right spelling of words used to talk about Jainism in English.</li></ul>
<p>Try it: next time you visit the temple, look for the sign carved under each Tirthankara’s image and say its name together.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:garden};
const K=makeKit(G);
function garden(){const n=Math.min(K.save.prog,GOAL),show=Math.ceil(n/GOAL*60);let h='<svg viewBox="0 0 400 260"><path d="M0 200q200-30 400 0v60H0z" fill="#8fd16a"/>';
  for(let i=0;i<60;i++){const x=12+(i*61)%376,y=206+(i*17)%44,on=i<show,c=['#ff7aa0','#ffd36b','#b48cff','#ff9a5c','#ffffff'][i%5];
    h+=`<path d="M${x} ${y}v-${on?22:8}" stroke="#3f8a3a" stroke-width="2.5"/>`+(on?`<g fill="${c}">${[0,1,2,3,4].map(p=>`<circle cx="${(x+Math.cos(p*1.256)*5).toFixed(1)}" cy="${(y-22+Math.sin(p*1.256)*5).toFixed(1)}" r="4"/>`).join('')}</g><circle cx="${x}" cy="${y-22}" r="2.5" fill="#ffb000"/>`:`<ellipse cx="${x}" cy="${y-9}" rx="3" ry="5" fill="#5cc24a"/>`)}
  h+=`<text x="200" y="60" text-anchor="middle" class="gw">A b C</text></svg>`;$('garden').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0};next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function next(){S.n++;S.lock=0;S.t0=S.t;$('slots').innerHTML='';$('opts').innerHTML='';$('pic').innerHTML='';
  if(S.li===0){const w=pick(WORDS.filter(x=>x!==S.w));S.w=w;const L=w[0].toUpperCase(),opts=new Set([L]);while(opts.size<4)opts.add(pick(AB.split('')));S.opts=shuffle([...opts]);S.ans=L;
    $('ask').innerHTML=`What does <b>?${w.slice(1)}</b> start with?<small><button id="hear">Hear it again</button></small>`;$('pic').innerHTML=pic(w);say(`${w}. What does ${w} start with?`);
    $('opts').innerHTML=S.opts.map((o,i)=>`<button class="ob" data-i="${i}">${o}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>pickL(+b.dataset.i,b));$('hear').onclick=()=>say(w)}
  else if(S.li===1){const w=pick(WORDS.filter(x=>x!==S.w));S.w=w;S.pos=0;const letters=w.toUpperCase().split(''),dec=[];while(dec.length<2){const c=pick(AB.split(''));if(!letters.includes(c)&&!dec.includes(c))dec.push(c)}
    S.tiles=shuffle([...letters,...dec]);$('ask').innerHTML=`Spell the word<small><button id="hear">Hear it</button></small>`;$('pic').innerHTML=pic(w);say(`Spell ${w}`);
    $('slots').innerHTML=letters.map(()=>`<div class="sl"></div>`).join('');$('opts').innerHTML=S.tiles.map((c,i)=>`<button class="ob" data-i="${i}">${c}</button>`).join('');
    $('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>pickT(b));$('hear').onclick=()=>say(w)}
  else{if(Math.random()<.35){const row=pick(SPELL);S.ans=row[0];S.opts=shuffle(row.slice(0,4));$('ask').innerHTML=`${esc(row[4])} … which spelling is correct?`}
    else{const row=pick(MEAN);S.ans=row[1];S.opts=shuffle(row.slice(1));$('ask').innerHTML=`What does the Jain word <b>${row[0]}</b> mean?`}
    $('opts').innerHTML=S.opts.map((o,i)=>`<button class="ob w" data-i="${i}">${esc(o)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}}
function pickL(i,b){if(!S||S.lock||K.mode!=='play')return;const L=S.opts[i];
  if(L===S.ans){S.lock=1;b.classList.add('ok');S.right++;S.score++;K.great();say(`${L} for ${S.w}! ${FACT[S.w]}`);K.toast(FACT[S.w],1900);hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[0].rounds)finish();else next()},2400)}
  else{b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.fx([0,-3],'sine',.07);say(`${S.w} starts with ${S.ans}.`)}}
function pickT(b){if(!S||S.lock||K.mode!=='play'||b.classList.contains('used'))return;const want=S.w[S.pos].toUpperCase(),c=b.textContent;
  if(c===want){b.classList.add('used');const sl=$('slots').children[S.pos];sl.textContent=c;sl.classList.add('f');S.pos++;S.score+=2;K.fx([S.pos*2]);
    if(S.pos>=S.w.length){S.lock=1;S.right++;S.streak++;S.score+=10;K.great();say(S.w);K.toast(`${S.w.toUpperCase()}: ${FACT[S.w]}`,2000);hud();setTimeout(()=>{if(S)next()},2100)}}
  else{S.lives--;S.streak=0;K.bad();b.classList.remove('no');void b.offsetWidth;b.classList.add('no');K.toast(`Next letter: ${want}`,1200);if(S.lives<=0){S.lock=1;setTimeout(finish,1200)}}
  hud()}
function answer(i){if(!S||S.lock||K.mode!=='play')return;S.lock=1;const ok=S.opts[i]===S.ans,bs=[...$('opts').children];bs.forEach((b,j)=>{if(S.opts[j]===S.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=Math.min(3,1+Math.floor(S.streak/4)),p=(10+(S.t-S.t0<5?5:0))*m;S.score+=p;K.great();K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`It’s “${S.ans}”`,1800)}
  hud();setTimeout(()=>{if(!S)return;if(S.lives<=0)finish();else next()},ok?900:2000)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Lovely listening!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'word':'words'} learned, ${s.right} new ${s.right===1?'flower':'flowers'}.`});garden()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time&&!S.lock)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{garden();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
