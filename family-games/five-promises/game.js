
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
const KIND='😊 Kind',UNK='😟 Not kind';
const TD=[['🐕💧','Giving water to a thirsty dog',1],['🐜👟','Stamping on ants',0],['🧸🤝','Sharing your toys',1],['🐈✋','Pulling a cat’s tail',0],['🌱💦','Watering a little plant',1],['🖍️😠','Grabbing a crayon without asking',0],
 ['👵🍎','Helping Dadi carry the fruit',1],['🐦🪨','Throwing stones at birds',0],['🤗😢','Hugging a sad friend',1],['🌸✂️','Pulling up flowers just for fun',0],['🙏','Saying sorry when you bump someone',1],['🗣️😡','Shouting mean words',0]];
const V=['Ahimsa: do no harm','Satya: tell the truth','Asteya: take only what is given','Brahmacharya: self-control','Aparigraha: don’t hold on to too much'];
const SC=[['Walking around a line of ants on the path',0],['Covering the water pot so insects don’t fall in',0],['Not saying hurtful words to a classmate',0],['Leaving the flowers on the plant instead of picking them for fun',0],
 ['Owning up that you broke the vase',1],['Telling a friend, kindly, that you lost their book',1],['Keeping a promise you made to your sister',1],
 ['Giving back the extra change the shopkeeper gave by mistake',2],['Asking before you borrow a friend’s pencil',2],['Handing in a wallet you found on the bus',2],
 ['Stopping at one sweet even though you want five',3],['Switching off the screen at the time you agreed',3],['Staying calm and not snapping when you’re hungry',3],
 ['Giving away toys you no longer play with',4],['Buying only what you need at the market',4],['Being happy with your old school bag instead of wanting a new one',4]];
const QS=[['Lay Jains keep the five vows in a smaller, everyday form. What are these small vows called?','Anuvratas',['Mahavratas','Samayikas','Tirthas']],
 ['Jain monks and nuns keep the five vows completely. What are these great vows called?','Mahavratas',['Anuvratas','Agamas','Stupas']],
 ['Which vow do Jains see as the root of all the others?','Ahimsa',['Satya','Asteya','Aparigraha']],
 ['Parshvanath taught four of the vows. Who added brahmacharya as the fifth?','Mahavira',['Rishabhadeva','Neminath','Gautam Swami']],
 ['Which Jain thinker and poet was a mentor to Mahatma Gandhi?','Shrimad Rajchandra',['Hemachandra','Kundakunda','Haribhadra']],
 ['The story of the blind men and the elephant explains which Jain idea?','Anekantavada, that truth has many sides',['Aparigraha, owning little','Moksha, freedom of the soul','Karma, actions have results']],
 ['In Jain teaching, true speech should also be what?','Kind and not hurtful',['As loud as possible','Spoken only to elders','Written down first']],
 ['Why do some Jain monks and nuns carry a soft broom called a rajoharan?','To gently move tiny creatures out of their way',['To clean the temple floor for guests','As a sign of rank','To keep away bad luck']],
 ['Why do some Jain monks and nuns cover their mouth with a cloth called a muhpatti?','To avoid harming tiny living beings with their breath',['To keep warm','To stay silent forever','To hide their face']],
 ['Aparigraha is often translated into English as what?','Non-possessiveness',['Non-violence','Truthfulness','Fasting']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}

const G={key:'five-promises-1',name:'Five promises',
  levels:['Kind or not kind?','Which promise?','The vows in depth'],
  sub:s=>s.prog>=GOAL?'Your family filled the promise garden':'Every right answer plants a flower in the promise garden',
  tally:s=>s.prog>=GOAL?`Your family planted ${s.prog} flowers`:s.prog?`${s.prog} of ${GOAL} flowers planted`:'Who’ll plant the first flower?',
  learn:`<ul><li><b>Little one</b> decides whether everyday acts are kind or not kind.</li><li><b>Big kid</b> matches everyday choices to the five Jain promises, called vratas.</li><li><b>Grown-up</b> answers questions on the vows, their history and the ideas around them.</li></ul>
<p>The five vratas are <b>ahimsa</b>, doing no harm; <b>satya</b>, telling the truth kindly; <b>asteya</b>, taking only what is given; <b>brahmacharya</b>, self-control; and <b>aparigraha</b>, not holding on to too much.</p>
<p>Monks and nuns keep them completely, as mahavratas, or great vows. Families keep them in an everyday form, as anuvratas, or small vows.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10);let h='<svg viewBox="0 0 300 200"><rect x="0" y="140" width="300" height="60" fill="#a7d98a"/>';
  const F=['🌸','🌼','🌷','🌺','🌻'];for(let i=0;i<10;i++){const x=30+i*26,y=150+(i%2)*14;h+=`<text x="${x}" y="${y}" font-size="26" text-anchor="middle" opacity="${i<k?1:.2}">${i<k?F[i%5]:'🌱'}</text>`}
  h+='<text x="150" y="100" font-size="60" text-anchor="middle">🖐️</text><text x="150" y="122" font-size="13" font-weight="800" text-anchor="middle" fill="#7a2a4a" font-family="Nunito,sans-serif">five promises</text></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const f=fresh(TD,f=>f[1]);a=f[2]?KIND:UNK;S.q={ans:a,opts:[KIND,UNK],f};$('ask').innerHTML=esc(f[1]);$('big').textContent=f[0];say(f[1]+'. Is that kind?');setOpts([KIND,UNK],'two','big');return}
  if(S.li===1||Math.random()<.4){const f=fresh(SC,f=>f[0]);a=V[f[1]];q=`${f[0]}. Which promise is that?`;o=S.li===1?V.slice():shuffle(V).filter(x=>x!==a).slice(0,3).concat(a);o=S.li===1?o:shuffle(o)}
  else{const f=fresh(QS,f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]])}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say(q.f[2]?'Think again. Does it help?':'Think again. Could it hurt someone?');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.f[2]?'Yes, that is kind!':'Yes, that is not kind. We can choose better!');else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Kind heart!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} ${s.right===1?'flower':'flowers'} planted.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
