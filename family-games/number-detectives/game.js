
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
const WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
function hand(k,x0,flip){const SK='#f2c29b',ED='#b97a50';let h=`<g transform="translate(${x0} 0)${flip?' scale(-1 1) translate(-110 0)':''}"><rect x="20" y="80" width="70" height="70" rx="22" fill="${SK}" stroke="${ED}" stroke-width="3"/>`;
  const F=[[24,10,34],[40,4,40],[56,2,42],[72,8,36]];F.forEach((f,i)=>{const up=i<Math.max(0,k-1);h+=up?`<rect x="${f[0]}" y="${f[1]+50-f[2]}" width="14" height="${f[2]+40}" rx="7" fill="${SK}" stroke="${ED}" stroke-width="3"/>`:`<rect x="${f[0]}" y="72" width="14" height="22" rx="7" fill="${SK}" stroke="${ED}" stroke-width="3"/>`});
  h+=k>=1?`<rect x="0" y="${k>=1?96:110}" width="34" height="14" rx="7" fill="${SK}" stroke="${ED}" stroke-width="3" transform="rotate(-35 20 103)"/>`:'';return h+'</g>'}
// fingers: thumb counts as the first finger
function hands(n){const a=Math.min(5,n),b=Math.max(0,n-5);return `<svg viewBox="0 0 ${b?240:120} 160" aria-label="${n} fingers">${hand(a,5,false)}${b?hand(b,125,true):''}</svg>`}
const ROM=[[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
const rom=n=>{let s='';for(const [v,r] of ROM)while(n>=v){s+=r;n-=v}return s};
const ROMY=n=>{const M=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const [v,r] of M)while(n>=v){s+=r;n-=v}return s};
const JN={3:'the three jewels',5:'the five great vows',6:'the six substances of the universe',8:'the eight puja offerings',10:'the ten virtues of Paryushan',12:'the twelve vows of a householder',14:'Queen Trishala’s fourteen dreams',24:'the 24 Tirthankaras'};
const JQ=[['Which 9th-century Jain mathematician wrote the Ganita Sara Sangraha, a famous book of arithmetic?','Mahaviracharya',['Aryabhata','Brahmagupta','Bhaskara']],
 ['A purva, a Jain unit of time, is 84 lakh times 84 lakh years. About how long is that?','About 70 trillion years',['About 7 thousand years','About 70 million years','About 7 billion years']],
 ['What is a palyopama in Jain texts?','A huge unit of time, too many years to count',['A unit of weight','A temple measurement','A kind of prayer']],
 ['Jain texts measure the height of the universe as 14 rajju. What is a rajju?','A vast unit of distance',['A unit of time','A kind of rope for temples','A unit of weight']],
 ['Ancient Jain texts sorted numbers into three kinds. Which three?','Countable, uncountable and infinite',['Odd, even and prime','Small, medium and large','Whole, half and quarter']],
 ['In Jain teaching, which kind of number describes the qualities of a liberated soul, like its knowledge?','Infinite (ananta)',['Countable','Negative','Zero']]];
const QS=[['The digits 0 to 9 that we use every day first came from which country?','India',['Rome','Greece','Egypt']],['Which Indian mathematician wrote rules for calculating with zero in 628 CE?','Brahmagupta',['Archimedes','Euclid','Pythagoras']],
 ['Which number did Roman numerals have no symbol for?','Zero',['One','Ten','Fifty']],['Ancient Jain texts sorted numbers into three kinds. Which three?','Countable, uncountable and infinite',['Odd, even and prime','Small, medium and large','Whole, half and quarter']],
 ['Computers store everything using only which two digits?','0 and 1',['1 and 2','0 and 9','5 and 10']],['In binary, what is each place worth compared with the place to its right?','Double',['Ten times','Half','The same']],
 ['Which Indian astronomer, born in 476 CE, worked out π as about 3.1416?','Aryabhata',['Bhaskara','Ramanujan','Kalidasa']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'number-detectives-1',name:'Jain number detectives',
  levels:['Count the fingers','Roman numerals','Binary and Jain maths'],
  sub:s=>s.prog>=GOAL?'Your family cracked every number code':'Every right answer cracks a clue in the family case file',
  tally:s=>s.prog>=GOAL?`Your family cracked ${s.prog} clues`:s.prog?`${s.prog} of ${GOAL} clues cracked`:'Who’s on the case first?',
  learn:`<ul><li><b>Little one</b> counts the fingers held up on one or two hands, and hears Jain numbers like the three jewels and the five great vows.</li><li><b>Big kid</b> reads and writes Roman numerals, often with Jain numbers: XXIV for the 24 Tirthankaras, XIV for Trishala’s dreams. A smaller numeral before a bigger one is taken away, so IV is 4 and IX is 9.</li>
<li><b>Grown-up</b> converts binary numbers and answers questions on Jain mathematics: Mahaviracharya’s arithmetic book, huge Jain units like the purva, the palyopama and the rajju, and numbers that are countable, uncountable and infinite.</li></ul>
<p>The digits 0 to 9 we use every day grew from ideas first worked out in India. Jain thinkers loved enormous numbers: a purva is 84 lakh × 84 lakh years, about 70 trillion years.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 220"><rect x="40" y="30" width="220" height="160" rx="10" fill="#f6e2b8" stroke="#8a6a3a" stroke-width="4"/><rect x="40" y="30" width="80" height="20" rx="6" fill="#d9b06a"/>';
  const T=['1','V','X','0','101','IX','8','L','1011','∞'];for(let i=0;i<10;i++){const x=70+(i%5)*40,y=90+Math.floor(i/5)*60;h+=`<text x="${x}" y="${y}" font-size="${T[i].length>2?14:20}" font-weight="800" text-anchor="middle" fill="${i<k?'#3a2a7a':'#d8c8a0'}">${T[i]}</text>`}
  h+='<text x="240" y="200" font-size="36" text-anchor="middle">🔍</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[],last:-1};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function near(a,lo,hi){const o=new Set([a]);while(o.size<4){const v=a+ri(-3,3);if(v>=lo&&v<=hi)o.add(v)}return shuffle([...o])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const hi=S.n<4?5:10;let n;do n=ri(1,hi);while(n===S.last);S.last=n;const os=new Set([n]);while(os.size<3){const v=n+ri(-2,2);if(v>=1&&v<=10)os.add(v)}o=shuffle([...os]);S.q={ans:n,opts:o};
    $('ask').innerHTML='How many fingers?';$('big').innerHTML=hands(n);say('How many fingers can you count?');setOpts(o,'three','big');return}
  if(S.li===1){const top=S.right<5?20:50,n=ri(1,top);const jl=[3,5,6,8,10,12,14,24].filter(v=>v<=top),nn=Math.random()<.45?pick(jl):n;
    if(Math.random()<.5){a=nn;q='What number is this?';$('big').textContent=rom(nn);o=near(nn,1,top)}
    else{const n=nn;a=rom(n);q=`How do you write ${n} in Roman numerals?`+(JN[n]?`<small>${n} for ${JN[n]}</small>`:'');const ws=new Set([a]);const bad=[rom(Math.max(1,n-1)),rom(n+1),n%10===4?rom(n-4)+'IIII':n%10===9?rom(n-9)+'VIIII':rom(n)+'I',n>=10?'I'.repeat(Math.min(n%10||1,4))+'X'.repeat(Math.floor(n/10)):'IIIII'];bad.forEach(b=>{if(ws.size<4&&b!==a)ws.add(b)});o=shuffle([...ws])}}
  else{const r=Math.random();
    if(r<.22){const n=ri(3,31);a=n;q='What number is this in binary?';$('big').textContent=n.toString(2);o=near(n,1,40)}
    else if(r<.36){const n=ri(2,20);a=n.toString(2);q=`How do you write ${n} in binary?`;const ws=new Set([a]);[n+1,n-1,n*2,n+2].forEach(v=>{if(ws.size<4&&v>0)ws.add(v.toString(2))});o=shuffle([...ws])}
    else if(r<.46){const y=pick([1947,1988,2000,2010,2024,2026,2030]);a=ROMY(y);q=`How is the year ${y} written in Roman numerals?`+(y===1988?'<small>The year the Jain Centre in Leicester opened</small>':y===2010?'<small>The year the Jain temple in Antwerp opened</small>':'');o=shuffle([...new Set([a,ROMY(y+1),ROMY(y-10),ROMY(y).replace('M','')||'M'])])}
    else{const B=Math.random()<.65?JQ:QS,left=B.filter(f=>!S.used.includes(f[0])),f=pick(left.length?left:B);S.used.push(f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}}
  S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,'',S.li===1&&typeof a==='string'?'':'')}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Count again, one finger at a time!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<6?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${WORDS[q.ans]} fingers!${JN[q.ans]?` ${WORDS[q.ans]}, like ${JN[q.ans]}.`:''}`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2000)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2200)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super counter!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'clue':'clues'} cracked.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
