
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
const TB=[['🔔','bell',['bell']],['🪔','lamp',['lamp']],['🚩','flag',['flag']],['🦁','lion',['li','on']],['🛕','temple',['tem','ple']],['🪷','lotus',['lo','tus']],['📿','Navkar',['Nav','kar']],['👵','Dadi',['Da','di']],['🦚','peacock',['pea','cock']],['🐢','tortoise',['tor','toise']],['🥥','coconut',['co','co','nut']],['🐘','elephant',['el','e','phant']],['🧘','Mahavir',['Ma','ha','vir']],['🌸','rangoli',['ran','go','li']],['🙏','Paryushan',['Par','yu','shan']],['🦌','Shantinath',['Shan','ti','nath']]];
const CL=['👏','👏👏','👏👏👏'];
const RG=[['cat','hat','bat','mat','rat'],['cake','lake','snake','bake','make'],['light','night','kite','bite','white'],['moon','spoon','June','tune','balloon'],['tree','bee','sea','key','free'],['rain','train','plane','chain','lane'],
 ['star','car','far','jar','guitar'],['bear','chair','pear','hair','square'],['goat','boat','coat','note','float'],['ring','king','sing','swing','wing'],['fox','box','socks','rocks','clocks'],['book','cook','look','hook','brook']];
const SY=[['cat',1],['sun',1],['tiger',2],['rainbow',2],['pencil',2],['temple',2],['apple',2],['butterfly',3],['elephant',3],['banana',3],['umbrella',3],['dinosaur',3],['crocodile',3],['caterpillar',4],['watermelon',4],['alligator',4],['Mahavira',4],['Navkar',2],['Paryushan',3],['Bahubali',4],['Tirthankara',4],['Chandanbala',4],['derasar',3],['samayika',4]];
const TR=[['through',['blue','shoe','flew','true','two'],['though','rough','cough']],['weight',['eight','gate','straight','great','late'],['height','eighty','sweet']],['laugh',['half','staff','giraffe','calf','graph'],['caught','though','rough']],
 ['though',['snow','go','toe','sew','below'],['tough','through','bough']],['bough',['cow','now','how','allow','plough'],['dough','rough','through']],['rough',['stuff','puff','enough','tough','cuff'],['though','bough','through']]];
const DV=[['“The Tirthankara is a lamp that lights the way.” Which poetry device is this?','Metaphor',['Simile','Onomatopoeia','Alliteration']],
 ['“Calm as a lake at dawn, the monk sat in samayika.” Which device is this?','Simile',['Metaphor','Hyperbole','Personification']],
 ['“The temple bells go ding, dong, ding.” Which device makes words sound like what they describe?','Onomatopoeia',['Alliteration','Metaphor','Simile']],
 ['“Patient Parshva prayed peacefully.” Which device is this?','Alliteration',['Simile','Metaphor','Onomatopoeia']],
 ['A legend says Acharya Manatunga was locked behind 48 locks, and one opened with each verse he sang. Which hymn did he sing?','The Bhaktamar Stotra',['The Navkar Mantra','The Uvasaggaharam Stotra','The Kalpa Sutra']],
 ['Which hymn by Acharya Bhadrabahu praises Parshvanath and asks for protection from troubles?','The Uvasaggaharam Stotra',['The Bhaktamar Stotra','The Navkar Mantra','The Tattvartha Sutra']],
['“Peter Piper picked a peck of pickled peppers.” Which poetry device is this?','Alliteration',['Simile','Metaphor','Onomatopoeia']],['“The bees buzz and the fire crackles.” Which device makes words sound like what they describe?','Onomatopoeia',['Alliteration','Hyperbole','Metaphor']],
 ['“Her smile was as bright as the sun.” Which device is this?','Simile',['Metaphor','Personification','Alliteration']],['“The classroom was a zoo.” Which device is this?','Metaphor',['Simile','Onomatopoeia','Hyperbole']],
 ['“The wind whispered through the trees.” Which device is this?','Personification',['Simile','Alliteration','Rhyme']],['“I’ve told you a million times!” Which device is this?','Hyperbole',['Metaphor','Simile','Personification']],
 ['Which kind of poem has three lines of 5, 7 and 5 syllables?','Haiku',['Limerick','Sonnet','Couplet']],['A limerick has five lines. What is its rhyme pattern?','AABBA',['ABABA','AAAAA','ABCAB']],
 ['Two rhyming lines that come one after the other are called what?','A couplet',['A stanza','A haiku','A chorus']],['A group of lines in a poem, like a paragraph, is called what?','A stanza',['A couplet','A rhyme','A syllable']],
 ['In Jain temples, devotional songs sung together are often called what?','Stavans',['Sonnets','Limericks','Sea shanties']],
 ['The Bhaktamar Stotra, a much-loved Jain hymn praising Rishabhadeva, was written by which acharya?','Manatunga',['Hemachandra','Kundakunda','Bhadrabahu']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'rhyme-time-1',name:'Stavan rhyme time',
  levels:['Clap the beats','Rhymes and syllables','Poetry and Jain hymns'],
  sub:s=>s.prog>=GOAL?'Your family wrote a whole poem book':'Every right answer adds a line to the family poem book',
  tally:s=>s.prog>=GOAL?`Your family wrote ${s.prog} lines`:s.prog?`${s.prog} of ${GOAL} lines written`:'Who’ll write the first line?',
  learn:`<ul><li><b>Little one</b> claps the beats in Jain words, like Nav-kar, ran-go-li and Ma-ha-vir. Hearing the parts of words is one of the first steps to reading, and clapping the beat is how stavans are sung.</li><li><b>Big kid</b> finds rhyming words, spots the word that doesn’t rhyme and counts syllables in words like Paryushan and Tirthankara.</li>
<li><b>Grown-up</b> finds rhymes with tricky spellings and names poetry devices in Jain lines, then answers questions on Jain hymns like the Bhaktamar Stotra and the Uvasaggaharam Stotra.</li></ul>
<p>Jain families sing stavans, devotional songs, and recite hymns like the Bhaktamar Stotra by Acharya Manatunga, which tells of locks opening verse by verse, and the Uvasaggaharam Stotra by Acharya Bhadrabahu, in praise of Parshvanath.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200"><rect x="70" y="40" width="160" height="130" rx="8" fill="#fff" stroke="#1f4a7a" stroke-width="4"/><line x1="150" y1="40" x2="150" y2="170" stroke="#1f4a7a" stroke-width="3"/>';
  for(let i=0;i<8;i++){const x=(i<4?84:164),y=64+(i%4)*26;h+=`<rect x="${x}" y="${y}" width="${52+(i*7)%14}" height="7" rx="3" fill="${i<k?'#1f4a7a':'#dbe6f2'}"/>`}
  h+='<text x="250" y="60" font-size="30" text-anchor="middle">🎵</text><text x="50" y="180" font-size="30" text-anchor="middle">✏️</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:100,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls,html){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${html?html(x):esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const p=fresh(TB,p=>p[1]),n=p[2].length;o=CL.slice();S.q={ans:CL[n-1],opts:o,t:p};$('ask').innerHTML=`How many claps for ${p[1]}?`;$('big').innerHTML=`${p[0]}<small>${p[2].join(' · ')}</small>`;
    say(`${p[1]}. ${p[2].join(', ')}. How many claps?`);setOpts(o,'three','clap');return}

  const r=Math.random();
  if(S.li===1){
    if(r<.36){const g=pick(RG),[w,ans]=shuffle(g);a=ans;q=`Which word rhymes with “${w}”?`;o=shuffle([a,...shuffle(RG.filter(x=>x!==g)).slice(0,3).map(x=>pick(x))])}
    else if(r<.62){const g=pick(RG),three=shuffle(g).slice(0,3),odd=pick(pick(RG.filter(x=>x!==g)));a=odd;q='Which word does NOT rhyme with the others?';o=shuffle([...three,odd])}
    else{const f=fresh(SY,f=>f[0]);a=String(f[1]);q=`How many syllables, or beats, are in “${f[0]}”? Clap it out!`;o=['1','2','3','4','5'].filter(x=>Math.abs(+x-f[1])<=2).slice(0,4);if(!o.includes(a))o[0]=a}}
  else{
    if(r<.3){const f=fresh(TR,f=>f[0]);a=pick(f[1]);q=`Which word rhymes with “${f[0]}”?`;o=shuffle([a,...f[2]])}
    else{const B=Math.random()<.6?DV.slice(0,6).concat(DV.slice(-2)):DV,f=fresh(B,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Let's clap it again. ${q.t[2].join(', ')}.`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  const show=q.ans;
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${q.t[2].join(', ')}. ${q.t[2].length} ${q.t[2].length===1?'clap':'claps'}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${show}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):2300)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super clapper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'line':'lines'} added to the poem book.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
