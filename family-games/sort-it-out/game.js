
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
const TSETS=[{a:['🔴 Red basket','red'],b:['🔵 Blue basket','blue'],A:['🍎','🍓','🚒','❤️','🌹','🍅'],B:['🫐','💙','🐳','🔵','🩵','🚙']},
 {a:['🛕 Temple things','temple things'],b:['🎒 School things','school things'],A:['🪔','🔔','🪷','🚩','📿','🛕'],B:['✏️','📏','🎒','📚','🖍️','✂️']},
 {a:['✅ Jains eat','foods Jains eat'],b:['🚫 Jains avoid','foods Jains avoid'],A:['🍎','🍌','🍚','🥭','🍇','🥜'],B:['🧅','🧄','🥔','🥕','🥚','🍖']}];
const BSETS=[{A:'Has all five senses',B:'Lives in water',items:[['🐟','fish','both'],['🐢','turtle','both'],['🐸','frog','both'],['🐊','crocodile','both'],['🐄','cow','A'],['🦚','peacock','A'],['🐘','elephant','A'],['🧒','child','A'],['🐚','conch','B'],['🪷','lotus plant','B'],['🐜','ant','none'],['🐝','bee','none'],['🌳','tree','none'],['🦋','butterfly','none']]},
 {A:'Used in puja',B:'Grows on a plant',items:[['🍚','rice','both'],['🌸','flower','both'],['🥥','coconut','both'],['🪔','lamp','A'],['🔔','bell','A'],['🍬','sweet','A'],['🍎','apple','B'],['🥕','carrot','B'],['🌽','corn','B'],['📚','book','none'],['⚽','ball','none'],['🚲','bicycle','none']]},
 {A:'Can fly',B:'Lives in water',items:[['🦆','duck','both'],['🦢','swan','both'],['🐟','fish','B'],['🐋','whale','B'],['🐊','crocodile','B'],['🐧','penguin','B'],['🦅','eagle','A'],['🐝','bee','A'],['🦋','butterfly','A'],['🦜','parrot','A'],['🐕','dog','none'],['🐄','cow','none'],['🐈','cat','none'],['🐘','elephant','none']]},
 {A:'Is a fruit',B:'Is red',items:[['🍎','apple','both'],['🍓','strawberry','both'],['🍒','cherries','both'],['🍌','banana','A'],['🍇','grapes','A'],['🥭','mango','A'],['🍋','lemon','A'],['🚒','fire engine','B'],['🌹','rose','B'],['❤️','red heart','B'],['🥕','carrot','none'],['🥦','broccoli','none'],['🧀','cheese','none']]},
 {A:'Has wheels',B:'Runs on electricity',items:[['🚈','electric train','both'],['🚗','electric car','both'],['🚲','bicycle','A'],['🛒','shopping trolley','A'],['🛹','skateboard','A'],['💡','light bulb','B'],['📺','television','B'],['🧺','basket','none'],['🪁','kite','none'],['📚','books','none']]}];
const RULES={even:[n=>n%2===0,'Even'],odd:[n=>n%2===1,'Odd'],m3:[n=>n%3===0,'Multiple of 3'],m5:[n=>n%5===0,'Multiple of 5'],prime:[n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true},'Prime'],sq:[n=>Number.isInteger(Math.sqrt(n)),'Square number'],m4:[n=>n%4===0,'Multiple of 4']};
const PAIRS=[['even','m3'],['prime','odd'],['sq','even'],['m5','even'],['m4','m3'],['prime','m3']];
const REG={A:'Only in circle A',both:'In both circles',B:'Only in circle B',none:'In neither circle'};
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'sort-it-out-1',name:'Sort it out: Jain Venns',
  levels:['Temple and food baskets','Jain senses and puja Venns','Number Venns'],
  sub:s=>s.prog>=GOAL?'Your family has sorted the whole toy room':'Every right sort tidies one more thing in the family toy room',
  tally:s=>s.prog>=GOAL?`Your family sorted ${s.prog} things`:s.prog?`${s.prog} of ${GOAL} things sorted`:'Who’ll sort the first thing?',
  learn:`<ul><li><b>Little one</b> puts each thing in the right basket: temple things or school things, foods Jains eat or foods Jains avoid, red or blue.</li><li><b>Big kid</b> places living beings in a Venn diagram by the Jain way of counting senses, with all five senses or fewer, and puja things by whether they grow on a plant.</li>
<li><b>Grown-up</b> sorts pathshala roll numbers by two rules at once, such as even and multiple of 3, or prime and odd.</li></ul>
<p>Jains sort living beings by how many senses they have, from one sense, like plants, to five senses, like fish, birds, animals and people. Many traditional Jain families also avoid root vegetables like onion, garlic, potato and carrot, because pulling them up harms many tiny lives in the soil. A Venn diagram, drawn by John Venn in 1880, shows what two groups share in the overlap.</p>
<p>Try sorting the shopping together: grows above the ground, or below it?</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*8);let h='<svg viewBox="0 0 300 200"><circle cx="120" cy="100" r="70" fill="#d6336c33" stroke="#d6336c" stroke-width="4"/><circle cx="180" cy="100" r="70" fill="#1c7ed633" stroke="#1c7ed6" stroke-width="4"/>';
  const P=[[85,80],[85,125],[150,85],[150,120],[215,80],[215,125],[110,100],[190,100]];P.forEach((p,i)=>h+=`<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="${i<k?'#ffb74d':'#ffffff'}" stroke="#86184a" stroke-width="2"/>`);$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:120,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,set:null,k:0};$('venn').hidden=i===0;next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function venn(A,B,dot){const pos={A:[95,100],both:[160,100],B:[225,100],none:[160,184]};let h=`<svg viewBox="0 0 320 200"><rect x="2" y="2" width="316" height="196" rx="14" fill="#fff" stroke="#f3a8c8" stroke-width="3"/><circle cx="125" cy="100" r="72" fill="#d6336c22" stroke="#d6336c" stroke-width="3"/><circle cx="195" cy="100" r="72" fill="#1c7ed622" stroke="#1c7ed6" stroke-width="3"/>
  <text x="80" y="22" font-size="15" font-weight="800" fill="#a61e4d" text-anchor="middle" font-family="Nunito,sans-serif">A: ${esc(A)}</text><text x="240" y="22" font-size="15" font-weight="800" fill="#1864ab" text-anchor="middle" font-family="Nunito,sans-serif">B: ${esc(B)}</text>`;
  if(dot){const p=pos[dot.r];h+=`<text x="${p[0]}" y="${p[1]+10}" font-size="30" text-anchor="middle" font-family="Lilita One,sans-serif">${esc(dot.t)}</text>`}$('venn').innerHTML=h+'</svg>'}
function setOpts(o,lab,cls){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${cls||''}" data-i="${i}">${esc(lab(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;
  if(S.li===0){if(!S.set||S.k++%4===0)S.set=Math.random()<.65?pick(TSETS.slice(1)):TSETS[0];const st=S.set,inA=Math.random()<.5,e=pick(inA?st.A:st.B);$('item').textContent=e;
    S.q={ans:inA?'a':'b',opts:['a','b'],st,e};$('ask').textContent='Which basket does it go in?';say(`Does it go with the ${st.a[1]} or the ${st.b[1]}?`);setOpts(['a','b'],x=>st[x][0],'bask');return}
  let A,B,r,t,label;
  if(S.li===1){if(!S.set||S.k++%5===0)S.set=Math.random()<.6?pick(BSETS.slice(0,2)):pick(BSETS);const st=S.set,it=pick(st.items);A=st.A;B=st.B;r=it[2];t=it[0];label=it[1];$('item').innerHTML=`${it[0]}<small>${esc(it[1])}</small>`}
  else{if(!S.set||S.k++%5===0)S.set=pick(PAIRS);const [a,b]=S.set;A=RULES[a][1];B=RULES[b][1];const want=pick(['A','both','B','none']);let n,g=0;
    do{n=ri(1,60);const x=RULES[a][0](n),y=RULES[b][0](n);r=x&&y?'both':x?'A':y?'B':'none'}while(r!==want&&g++<300);t=String(n);label=t;$('item').textContent=t}
  venn(A,B);S.q={ans:r,opts:['A','both','B','none'],A,B,t,label};$('ask').textContent=S.li===2?'Help Dadi sort the pathshala roll numbers. Where does it go?':'Where does it go in the Venn diagram?';setOpts(S.q.opts,x=>REG[x])}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Hmm, try the other basket!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(S.li>0)venn(q.A,q.B,{r:q.ans,t:q.t});
  const why=S.li>0?`${q.label}: ${q.ans==='both'?'both '+q.A.toLowerCase()+' and '+q.B.toLowerCase():q.ans==='A'?q.A.toLowerCase()+' only':q.ans==='B'?q.B.toLowerCase()+' only':'neither'}`:'';
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! It goes with the ${q.st[q.ans][1]}!`);else K.toast(`+${p}. ${why}`,1300)}
  else{S.lives--;S.streak=0;K.bad();K.toast(why,2600)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1400:2700)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Tidy helper!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'thing':'things'} sorted.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
