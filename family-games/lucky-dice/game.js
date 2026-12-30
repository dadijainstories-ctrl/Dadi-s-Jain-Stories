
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
const WORDS=['one','two','three','four','five','six'];
const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[28,28],[50,50],[72,72]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[28,28],[72,28],[50,50],[28,72],[72,72]],6:[[28,26],[72,26],[28,50],[72,50],[28,74],[72,74]]};
const die=n=>`<svg viewBox="0 0 100 100" aria-label="A dice showing ${n}"><rect x="6" y="6" width="88" height="88" rx="18" fill="#fff" stroke="#127a5e" stroke-width="5"/>${PIPS[n].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#0e2a22"/>`).join('')}</svg>`;
function bag(r,b){const all=shuffle([...Array(r).fill('#e53935'),...Array(b).fill('#1e88e5')]);let h=`<svg viewBox="0 0 160 150"><path d="M40 40q-30 50-14 90 10 16 54 16t54-16c16-40-14-90-14-90z" fill="#c8a06a" stroke="#8a6a3a" stroke-width="4"/><path d="M44 40q36-18 72 0" fill="none" stroke="#8a6a3a" stroke-width="6"/>`;
  all.forEach((c,i)=>{const x=50+(i%5)*15,y=70+Math.floor(i/5)*16;h+=`<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="#0003"/>`});return h+'</svg>'}
function spinner(parts){const n=parts.length;let h='<svg viewBox="-55 -55 110 110">';parts.forEach((c,i)=>{const a0=i/n*Math.PI*2-Math.PI/2,a1=(i+1)/n*Math.PI*2-Math.PI/2;h+=`<path d="M0 0L${50*Math.cos(a0)} ${50*Math.sin(a0)}A50 50 0 0 1 ${50*Math.cos(a1)} ${50*Math.sin(a1)}Z" fill="${c}" stroke="#fff" stroke-width="2"/>`});
  return h+'<path d="M0 0L0 -38" stroke="#0e2a22" stroke-width="4" stroke-linecap="round"/><circle r="5" fill="#0e2a22"/></svg>'}
const JQ=[['A bag holds one card for each of the 24 Tirthankaras. What is the chance of picking Mahavira?','1/24',['1/12','1/2','24']],
 ['20 of the 24 Tirthankaras reached moksha at Sammed Shikharji. Pick one Tirthankara at random. What is the chance they reached moksha there?','5/6',['1/6','4/5','1/20']],
 ['A spinner shows the 8 auspicious symbols, all the same size. What is the chance of landing on the kalash?','1/8',['1/4','1/2','7/8']],
 ['The first 5 lines of the Navkar Mantra each bow to a different kind of great soul. Pick one of those 5 lines at random. What is the chance it bows to the Siddhas?','1/5',['1/4','1/9','4/5']],
 ['Svetambara Paryushan lasts 8 days and ends on Samvatsari. Pick one of the 8 days at random. What is the chance it is Samvatsari?','1/8',['1/7','1/2','7/8']],
 ['One tradition counts 14 dreams of Queen Trishala. Pick one dream at random. What is the chance it is the white elephant?','1/14',['1/7','1/16','13/14']],
 ['A dice has a lion, Mahavira’s sign, on just 1 of its 6 faces. In 60 rolls, about how many lions would you expect?','10',['6','20','1']],
 ['Pick one of the 5 great vows at random. What is the chance it is ahimsa or satya?','2/5',['1/5','1/2','3/5']]];
const SCALE=['Certain','Likely','Even chance','Unlikely','Impossible'];
const DIEQ=[['rolling a number smaller than 7','Certain'],['rolling a 0','Impossible'],['rolling an even number','Even chance'],['rolling a 6','Unlikely'],['rolling a number bigger than 1','Likely'],['rolling a 7','Impossible'],['rolling an odd number','Even chance'],['rolling a 1 or a 2','Unlikely'],['rolling 3 or more','Likely']];
const gcd=(a,b)=>b?gcd(b,a%b):a,frac=(a,b)=>{const g=gcd(a,b);return b/g===1?String(a/g):`${a/g}/${b/g}`};
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

const G={key:'lucky-dice-1',name:'Chance with the Tirthankaras',
  levels:['Count the dots','Likely or unlikely?','Chances as fractions'],
  sub:s=>s.prog>=GOAL?'Your family are chance champions':'Every right answer moves the family counter round the board',
  tally:s=>s.prog>=GOAL?`Your family moved ${s.prog} squares`:s.prog?`${s.prog} of ${GOAL} squares moved`:'Who’ll roll first?',
  learn:`<ul><li><b>Little one</b> counts the dots on a dice, as if rolling for Gyan Chaupar, the old Indian game of good and bad deeds that Jains played and that became snakes and ladders.</li>
<li><b>Big kid</b> decides whether something is certain, likely, an even chance, unlikely or impossible, using pouches of mala beads, spinners and dice.</li>
<li><b>Grown-up</b> works out chances as fractions with Jain numbers: 1 in 24 for one Tirthankara, 20 of the 24 at Sammed Shikharji, 1 in 8 for a symbol of the Ashtamangala, 1 in 14 for one of Trishala’s dreams.</li></ul>
<p>Chance as a fraction is the number of ways to win over the number of equally likely results. A dice has 6 faces, so the chance of rolling a 6 is 1/6. Dice have no memory: after five heads in a row, the next coin toss is still a 1/2 chance of heads.</p>
<p>Jain teaching warns against gambling, so this game is about understanding chance, never about betting.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),pos=Math.round(n/GOAL*19);let h='<svg viewBox="0 0 300 220"><rect x="20" y="10" width="260" height="200" rx="14" fill="#fff" stroke="#127a5e" stroke-width="4"/>';
  const C=['#e53935','#1e88e5','#43a047','#fdd835'];const P=[];for(let i=0;i<6;i++)P.push([40+i*44,30]);for(let i=1;i<5;i++)P.push([260,30+i*40]);for(let i=1;i<6;i++)P.push([260-i*44,190]);for(let i=1;i<5;i++)P.push([40,190-i*40]);
  P.forEach((p,i)=>h+=`<rect x="${p[0]-16}" y="${p[1]-14}" width="32" height="28" rx="5" fill="${C[i%4]}" opacity=".35"/>`);const c=P[Math.min(pos,P.length-1)];h+=`<circle cx="${c[0]}" cy="${c[1]}" r="11" fill="#127a5e" stroke="#fff" stroke-width="3"/>`;
  h+=`<g transform="translate(104 70) scale(.9)">${die(5).replace(/<\/?svg[^>]*>/g,'')}</g>`;$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:90,lives:3},{time:90,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,last:0};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,lab,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${lab(x)}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';
  if(S.li===0){let n;do n=ri(1,6);while(n===S.last);S.last=n;const os=new Set([n]);while(os.size<3)os.add(ri(1,6));const o=shuffle([...os]);S.q={ans:n,opts:o};
    $('ask').innerHTML='How many dots?<small>Roll the dice for Gyan Chaupar, the old game of good and bad deeds</small>';$('big').innerHTML=die(n);say('How many dots can you see?');setOpts(o,x=>x,'three','big');return}
  let q,a,o,pic=0;
  if(S.li===1){const r=Math.random();
    if(r<.4){const tot=ri(4,10);let rd=ri(0,tot);if(Math.random()<.15)rd=0;if(Math.random()<.15)rd=tot;if(tot%2===0&&Math.random()<.2)rd=tot/2;const bl=tot-rd;$('big').innerHTML=bag(rd,bl);
      a=rd===tot?'Certain':rd===0?'Impossible':rd>bl?'Likely':rd<bl?'Unlikely':'Even chance';q=`This pouch has ${rd} red and ${bl} blue beads for making a mala. Without looking, picking a red one is…`;o=SCALE}
    else if(r<.7){const d=pick(DIEQ);q=`When you roll the Gyan Chaupar dice, ${d[0]} is…`;a=d[1];o=SCALE}
    else{const sets=[];const gs=shuffle([1,2,3,4,5,6]).slice(0,3);const best=Math.max(...gs);gs.forEach(g=>{const p=shuffle([...Array(g).fill('#43a047'),...Array(8-g).fill(pick(['#fdd835','#1e88e5','#e53935']))]);sets.push({g,p})});
      q='Which festival spinner is most likely to land on green?';S.q={ans:sets.findIndex(s=>s.g===best),opts:[0,1,2]};$('ask').innerHTML=q;setOpts(sets,x=>spinner(x.p),'three');S.q.opts=[0,1,2];return}}
  else{const r=Math.random();
    if(r<.38){const f=pick(JQ.filter(x=>x[0]!==S.lastQ));S.lastQ=f[0];q=f[0];a=f[1];o=[f[1],...f[2]]}
    else if(r<.46){a='1/6';q='In Gyan Chaupar, the Jain game that became snakes and ladders, say you need a 6 to start. What is the chance of rolling a 6 on one dice?';o=['1/6','1/2','1/3','6']}
    else if(r<.54){const k=pick([[2,'an even number',3],[3,'a number less than 4',3],[4,'a number greater than 4',2],[5,'a 1 or a 6',2],[6,'a prime number (2, 3 or 5)',3]]);a=frac(k[2],6);q=`What is the chance of rolling ${k[1]} on one dice?`;o=[a,frac(k[2]+1,6),frac(1,6),frac(k[2],12)]}
    else if(r<.62){const s=pick([[7,6],[2,1],[12,1],[6,5],[8,5],[10,3],[11,2]]);a=frac(s[1],36);q=`Roll two dice. What is the chance that they add up to ${s[0]}?`;o=[a,frac(s[1]+1,36),frac(1,11),frac(1,6)===a?frac(1,12):frac(1,6)]}
    else if(r<.68){const n=pick([2,3,4]);a=`1/${2**n}`;q=`Toss a coin ${n} times. What is the chance of heads every time?`;o=[a,`1/${2*n}`,'1/2',`${n}/${2**n}`]}
    else if(r<.74){a='1/2';q='A fair coin lands heads five times in a row. What is the chance of heads on the next toss?';o=['1/2','1/6','Less than 1/2','More than 1/2']}
    else if(r<.84){const rd=ri(2,6),bl=ri(2,6),gr=ri(1,4),t=rd+bl+gr;a=frac(rd,t);q=`A pouch has ${rd} red, ${bl} blue and ${gr} green mala beads. What is the chance of picking red?`;o=[a,frac(rd,rd+bl),frac(1,3),frac(bl,t)]}
    else if(r<.93){const p=pick([2,3,4,5,6,10]),n=pick([12,24,30,60,120]);if(n%p)return next();a=String(n/p);q=`Each spin of a spinner has a 1 in ${p} chance of landing on gold. In ${n} spins, about how many golds would you expect?`;o=[a,String(n/p+p),String(p),String(n-p)]}
    else{a='11/36';q='Roll two dice. What is the chance that at least one of them shows a 6?';o=['11/36','1/3','1/6','12/36']}}
  o=[...new Set(o)];if(o!==SCALE)o=S.li===1?o:shuffle(o);S.q={ans:a,opts:o};$('ask').innerHTML=q;setOpts(o,x=>esc(x))}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Count again, one dot at a time!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${WORDS[q.ans-1]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(typeof q.ans==='number'&&S.li===1?'The green-est spinner is marked':`Answer: ${q.ans}`,2200)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?1100:2400)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Super counting!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'square':'squares'} moved on the family board.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
