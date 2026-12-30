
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
const OPP=[[['🐘','big'],['🐜','small']],[['🔥','hot'],['🧊','cold']],[['😀','happy'],['😢','sad']],[['☀️','day'],['🌙','night']],[['🐇','fast'],['🐢','slow']],[['📢','loud'],['🤫','quiet']],[['⬆️','up'],['⬇️','down']],[['📖','open'],['📕','closed']],[['🦒','tall'],['🐿️','short']],[['🌧️','wet'],['🌵','dry']]];
const PRE=[['happy','unhappy'],['kind','unkind'],['fair','unfair'],['honest','dishonest'],['agree','disagree'],['obey','disobey'],['possible','impossible'],['patient','impatient'],['polite','impolite'],['regular','irregular'],['responsible','irresponsible'],['legal','illegal'],['visible','invisible'],['correct','incorrect'],['tidy','untidy']];
const PRES=['un','dis','im','ir','il','in'];
const SYN=[['big','large',['tiny','slow','loud']],['happy','glad',['angry','tired','sad']],['quick','fast',['heavy','late','soft']],['begin','start',['finish','stop','sleep']],['brave','courageous',['scared','lazy','quiet']],['kind','caring',['cruel','bored','sleepy']],['tired','sleepy',['lively','hungry','proud']],['shout','yell',['whisper','smile','walk']],['calm','peaceful',['angry','noisy','busy']],['gift','present',['trouble','storm','price']]];
const ANT=[['generous','selfish',['giving','kind','rich']],['ancient','modern',['old','dusty','huge']],['victory','defeat',['win','prize','game']],['humble','proud',['modest','quiet','gentle']],['arrive','depart',['come','reach','land']],['shallow','deep',['wide','low','thin']],['expand','shrink',['grow','stretch','spread']],['permanent','temporary',['lasting','solid','fixed']],['forgiving','resentful',['kind','patient','gentle']],['content','greedy',['happy','calm','satisfied']],['truthful','deceitful',['honest','sincere','open']],['gentle','violent',['soft','kind','calm']]];
const JSAY=[['Ahimsa paramo dharma','Non-violence is the highest duty',['Wealth is the highest goal','Knowledge comes only from books','Always obey the king']],
 ['Parasparopagraho jivanam','Living beings help and depend on one another',['Every soul lives alone','Animals must serve people','Wealth helps only the rich']],
 ['Live and let live','Let every living being live its life without harm',['Live only for yourself','Let others decide for you','Live in one place for ever']],
 ['Khamemi savve jiva','I forgive all living beings',['I bow to all the temples','All beings are the same size','I will fast for all beings']],
 ['Micchami dukkadam','May my wrongs be forgiven',['Happy new year','Good morning','Well done']],
 ['Jai Jinendra','A Jain greeting that honours the Jinas, the victorious ones',['Goodbye for ever','Let us eat','Well played']],
 ['Namo Arihantanam','I bow to the Arihantas, who have conquered their inner enemies',['I bow to the king','I thank my parents','I begin my fast']],
 ['Uttam kshama','Supreme forgiveness, the first of the ten virtues',['A big feast','The highest mountain','A quick answer']],
 ['Mitti me savva bhuesu','I have friendship with all living beings',['I own all the land','I am stronger than all beings','All beings must obey me']],
 ['Samyak darshan','Right faith, the first of the three jewels',['A beautiful view','A temple painting','A long journey']]];
const IDI=[['a piece of cake','Very easy',['A sweet treat','A small amount','A birthday present']],['break the ice','Make people feel relaxed when they first meet',['Make something cold','Break a promise','Start an argument']],
 ['under the weather','A little unwell',['Out in the rain','Very happy','Feeling cold']],['spill the beans','Tell a secret',['Make a mess','Cook dinner','Waste food']],['once in a blue moon','Very rarely',['Every night','During a festival','Only in winter']],
 ['cost an arm and a leg','Be very expensive',['Be painful','Be free','Take a long time']],['let the cat out of the bag','Give away a secret by mistake',['Free an animal','Go shopping','Lose something']],['the ball is in your court','It’s your turn to decide or act',['You won the game','You must play sport','You lost the ball']],
 ['bite off more than you can chew','Take on more than you can manage',['Eat too fast','Be greedy with food','Talk too much']],['hit the books','Study hard',['Throw books','Tidy a shelf','Visit a library']],['keep your chin up','Stay cheerful when things are hard',['Look at the sky','Sit up straight','Be proud']],
 ['a blessing in disguise','Something that seems bad but turns out good',['A hidden present','A costume party','A secret prayer']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'opposites-park-1',name:'Jain sayings and opposites',
  levels:['Picture opposites','Prefixes and same-meaning words','Jain sayings and idioms'],
  sub:s=>s.prog>=GOAL?'Your family’s see-saw is perfectly balanced':'Every right answer adds a friend to the family see-saw',
  tally:s=>s.prog>=GOAL?`Your family scored ${s.prog} word points`:s.prog?`${s.prog} of ${GOAL} word points`:'Who’s first on the see-saw?',
  learn:`<ul><li><b>Little one</b> finds opposites with pictures: big and small (an elephant and an ant, both living beings), day and night, fast and slow.</li>
<li><b>Big kid</b> makes opposites with a prefix: <b>un</b>kind, <b>dis</b>honest, <b>im</b>patient. These are the qualities Jain teaching asks us to grow, like kindness, honesty and patience. Big kids also find words that mean the same and the opposite, like content and greedy, gentle and violent.</li>
<li><b>Grown-up</b> says what Jain sayings mean, like “Parasparopagraho jivanam”, living beings help one another, “Khamemi savve jiva”, I forgive all living beings, and “Mitti me savva bhuesu”, I have friendship with all, with a few English idioms mixed in.</li></ul>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h=`<svg viewBox="0 0 300 200"><path d="M150 170l-22 26h44z" fill="#d0457a"/><rect x="30" y="160" width="240" height="10" rx="5" fill="#8a5a2a"/>`;
  const L=['🐘','🐇','😀','☀️','🔥','📢'],R=['🐭','🐢','😢','🌙','🧊','🤫'];for(let i=0;i<k;i++){h+=`<text x="${50+i*16}" y="${154-(i%2)*4}" font-size="22">${L[i]}</text><text x="${230-i*16}" y="${154-(i%2)*4}" font-size="22">${R[i]}</text>`}
  $('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:''};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
const fresh=(L,k)=>{const left=L.filter(f=>!S.used.includes(k(f))),f=pick(left.length?left:L);S.used.push(k(f));return f};
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){let p;do p=pick(OPP);while(p[0][1]===S.last);S.last=p[0][1];const flip=Math.random()<.5,w=flip?p[1]:p[0],ans=flip?p[0]:p[1];
    const others=shuffle(OPP.filter(x=>x!==p)).slice(0,2).map(x=>pick(x));o=shuffle([ans,...others]);S.q={ans:ans[1],opts:o.map(x=>x[1])};
    $('big').innerHTML=`${w[0]}<span>${w[1]}</span>`;$('ask').innerHTML=`What is the opposite of ${w[1]}?${w[1]==='big'||w[1]==='small'?'<small>Big or small, every creature is a jiva</small>':w[1]==='day'||w[1]==='night'?'<small>Many Jains eat in the day and not at night</small>':''}`;say(`This is ${w[1]}. What is the opposite of ${w[1]}?`);setOpts(o,x=>`<b>${x[0]}</b>${x[1]}`,'three');return}
  if(S.li===1){const r=Math.random();
    if(r<.45){const p=fresh(PRE,x=>x[0]);const pre=p[1].slice(0,p[1].length-p[0].length);a=p[1];q=`Which word means the opposite of “${p[0]}”?`;o=[a,...shuffle(PRES.filter(x=>x!==pre)).slice(0,3).map(x=>x+p[0])]}
    else if(r<.75){const x=fresh(SYN,y=>y[0]);a=x[1];q=`Which word means the same as “${x[0]}”?`;o=[a,...x[2]]}
    else{const x=fresh(ANT,y=>y[0]);a=x[1];q=`Which word means the opposite of “${x[0]}”?`;o=[a,...x[2]]}}
  else if(Math.random()<.72){const x=fresh(JSAY,y=>y[0]);a=x[1];q=`What does the Jain saying “${x[0]}” mean?`;o=[a,...x[2]]}
  else{const x=fresh(IDI,y=>y[0]);a=x[1];q=`What does the English idiom “${x[0]}” mean?`;o=[a,...x[2]]}
  o=shuffle([...new Set(o)]);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(`Not ${q.opts[i]}. Try again!`);return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${q.ans}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Opposite expert!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} word ${s.right===1?'point':'points'} for the family.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
