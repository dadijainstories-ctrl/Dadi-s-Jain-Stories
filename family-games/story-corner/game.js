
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
const TD=[{t:'The little ant',pic:'🐜 🌧️ 🍃',s:'An ant fell into a puddle. Riya saw it. She gently held out a leaf, and the ant climbed on. Now the ant was safe and dry.',q:[['What did Riya use to help the ant?','🍃','a leaf',['🥄','🧦']],['Who fell into the puddle?','🐜','the ant',['🐘','🐟']]]},
 {t:'Sharing the umbrella',pic:'☔ 👧 👦',s:'It started to rain. Aarav had no umbrella. His friend Meera smiled and shared her big umbrella, and they walked home together.',q:[['What did Meera share?','☂️','her umbrella',['🍩','🎈']],['What was falling from the sky?','💧','rain',['⭐','🍎']]]},
 {t:'Dadi’s laddoos',pic:'👵 🟡 🟡 🟡',s:'Dadi made three laddoos. Grandpa, Aarav and Riya each got one. Everyone said thank you, and Dadi smiled.',q:[['What did Dadi make?','🟡','laddoos',['🍕','🍦']],['How did Dadi feel?','😊','happy',['😢','😠']]]},
 {t:'The thirsty bird',pic:'🐦 ☀️ 💧',s:'On a hot day, a little bird looked thirsty. Grandpa filled a bowl with water and put it in the shade. The bird drank and sang a happy song.',q:[['What did Grandpa give the bird?','💧','water',['🍔','🧸']],['Where did Grandpa put the bowl?','🌳','in the shade',['🔥','🚗']]]}];
const BK=[{t:'Shalibhadra',s:'Long ago, a poor shepherd boy named Sangam saved up for one bowl of kheer. Just as he sat down to eat, a hungry monk came by, and Sangam happily gave him all of it. In his next life he was born as Shalibhadra, so rich that he had fresh clothes and jewels every single day. One day King Shrenik came to visit, and Shalibhadra realised that even he had someone above him. He chose to give up his riches, a little at a time, and became a monk.',
  q:[['What did Sangam give to the monk?','His bowl of kheer',['His sheep','A gold coin','His shoes']],['Why was Shalibhadra born so rich?','Sangam gave his food with a happy heart',['He found buried treasure','The king gave him money','He sold his sheep']],['What made Shalibhadra want to give up his riches?','He saw that even he had someone above him',['He lost all his jewels','He did not like the king’s visit','His house burned down']]]},
 {t:'Rohineya the thief',s:'Rohineya was a clever thief. His father told him never to listen to Mahavira. One day a thorn stuck in his foot near where Mahavira was teaching. While he pulled it out, he could not help hearing a few words: the feet of gods never touch the ground, and gods never blink. Later Rohineya was caught. Abhaykumar dressed people up as gods to trick him into confessing, but Rohineya saw them blink and stand on the ground, so he knew it was a trick. He realised that a few words from Mahavira had saved him, so he stopped stealing and became Mahavira’s follower.',
  q:[['Why did Rohineya hear Mahavira’s words?','He stopped to pull a thorn from his foot',['He went to the temple every day','His father took him there','He was hiding from the rain']],['How did Rohineya know the gods were not real?','They blinked and stood on the ground',['They were too tall','They spoke a strange language','They had no crowns']],['What did Rohineya do in the end?','He stopped stealing and followed Mahavira',['He stole even more','He ran away to the forest','He became a king']]]},
 {t:'Sulasa’s faith',s:'Sulasa was a woman with deep, steady faith. A wandering ascetic named Ambad wanted to test her. He used his powers to appear as great gods outside the city, and even as a new Tirthankara giving a sermon. Crowds rushed to see him, but Sulasa stayed calm. She knew Mahavira was the 24th and last Tirthankara of this time. Ambad saw that nothing could shake her, and Mahavira praised Sulasa’s steady faith.',
  q:[['What did Ambad want to do?','Test Sulasa’s faith',['Steal Sulasa’s jewels','Build a temple','Become a king']],['Why wasn’t Sulasa fooled by the new Tirthankara?','She knew Mahavira was the 24th and last of this time',['She was asleep','She could not walk','Her friends told her it was a show']],['What did Mahavira praise Sulasa for?','Her steady faith',['Her cooking','Her riches','Her singing']]]},
 {t:'Elachi Kumar',s:'Elachi Kumar was a rich young man who fell in love with an acrobat’s daughter. To marry her, he learned to dance on a high rope. One day, while dancing on the rope for a king, he looked down and saw a monk calmly refusing a sweet offered by a lovely woman. Elachi Kumar felt ashamed of how much he wanted things. Right there on the rope, he let go of all his wants and gained perfect knowledge.',
  q:[['What did Elachi Kumar learn to do?','Dance on a high rope',['Ride an elephant','Cook sweets','Paint pictures']],['What did he see from the rope?','A calm monk saying no to a sweet',['A tiger in the crowd','A storm coming','The king falling asleep']],['What did Elachi Kumar let go of?','All his wants',['The rope','The king’s gold','His shoes']]]}];
const GR=[{t:'Mrigavati',s:'Mrigavati was a nun who studied under Chandanbala. One evening she stayed listening to Mahavira until late, and came back after dark. Chandanbala gently told her off. Mrigavati did not argue or sulk. She sat at Chandanbala’s feet and sincerely asked for forgiveness again and again. As she let go of every trace of pride, perfect knowledge, kevala jnana, dawned in her. Seeing this, Chandanbala too asked forgiveness, and she also gained perfect knowledge.',
  q:[['What was Mrigavati’s mistake?','Coming back after dark',['Missing a meal','Losing her book','Talking too loudly']],['What led to Mrigavati’s perfect knowledge?','Sincerely asking forgiveness and letting go of pride',['Arguing until she won','Running away','Getting a reward from the king']],['What does kevala jnana mean?','Perfect, complete knowledge',['A kind of temple','A festival meal','A long journey']],['Which Jain practice does this story remind us of?','Asking forgiveness, as in Micchami Dukkadam',['Lighting fireworks','Fasting only on birthdays','Collecting coins']]]},
 {t:'Shalibhadra and Dhanna',s:'When Shalibhadra decided to become a monk, he began leaving his thirty-two wives one by one, one each day. His sister Subhadra cried when she heard. Her husband Dhanna laughed and said, “Giving up a little each day is not real courage.” Subhadra replied, “Saying is easy, doing is hard.” Dhanna stood up at once, gave up everything that very day, and called Shalibhadra to come with him. Together they became monks.',
  q:[['How was Shalibhadra giving things up?','One wife each day',['All at once','Only on festivals','Never at all']],['What did Subhadra’s reply teach Dhanna?','Saying is easy, doing is hard',['Money is everything','Never trust a monk','Always laugh at others']],['What does this story show about change?','Once you see what is right, act on it fully',['Change is always slow','It is better never to change','Only kings can change']]]},
 {t:'Rohineya’s lesson',s:'Rohineya only heard a few words of Mahavira’s teaching, and only by accident, yet those words saved his life and changed it. Jain teachers tell this story to show that even a little true knowledge, heard with an open mind, can turn a life around.',
  q:[['What is the main lesson of Rohineya’s story?','Even a little true teaching can change a life',['Thieves are always caught','Never pull out a thorn','Gods always blink']],['Rohineya’s father told him not to listen. What does the story suggest?','Listen with an open mind',['Never listen to anyone','Always do the opposite of your parents','Cover your ears in public']]]}];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

const G={key:'story-corner-1',name:'Story corner',
  levels:['Tiny kind stories','Read the Jain story','What does it mean?'],
  sub:s=>s.prog>=GOAL?'Your family has filled Dadi’s whole story shelf':'Every right answer adds a book to Dadi’s story shelf',
  tally:s=>s.prog>=GOAL?`Your family answered ${s.prog} story questions`:s.prog?`${s.prog} of ${GOAL} books on the shelf`:'Who’ll read the first story?',
  learn:`<ul><li><b>Little one</b> listens to a tiny story about kindness, read aloud, and picks the answer from pictures.</li><li><b>Big kid</b> reads the stories of Shalibhadra, Rohineya the thief, Sulasa and Elachi Kumar, then answers questions about what happened.</li>
<li><b>Grown-up</b> reads the stories of Mrigavati, Shalibhadra and Dhanna, and Rohineya, then thinks about what each one means.</li></ul>
<p>Tap “Read to me” to hear any story aloud. Good readers ask “what happened?”, then “why?”, then “what does it teach me?”. The three levels practise exactly that.</p>
<p>After a story, ask each other: what would you have done?</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*10),c=['#b5651d','#6d8f3a','#c0392b','#2e86c1','#8e44ad'];let h='<svg viewBox="0 0 300 200"><rect x="40" y="150" width="220" height="10" fill="#8f4a12"/><rect x="40" y="80" width="220" height="10" fill="#8f4a12"/>';
  for(let i=0;i<10;i++){const sh=i<5?0:1,x=55+(i%5)*40,y=sh?100:30;h+=`<rect x="${x}" y="${y}" width="26" height="50" rx="3" fill="${i<k?c[i%5]:'#f1dcc0'}"/>`}$('art').innerHTML=h+'</svg>';fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null;
const LV=[{rounds:8},{rounds:10,lives:3},{rounds:9,lives:3}];
function begin(i){S={li:i,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,st:null,qi:0,order:shuffle([...(i===0?TD:i===1?BK:GR)])};newStory();next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,1-S.n/L.rounds,S.lives,L.lives||0)}
function newStory(){S.st=S.order.shift()||pick(S.li===0?TD:S.li===1?BK:GR);S.qi=0;
  $('story').innerHTML=`<h3><span>${esc(S.st.t)}</span><button id="readme">🔊 Read to me</button></h3>${S.st.pic?`<div class="pic">${S.st.pic}</div>`:''}<div>${esc(S.st.s)}</div>`;
  $('readme').onclick=()=>say(S.st.t+'. '+S.st.s);$('story').scrollTop=0;if(S.li===0)say(S.st.s)}
function setOpts(o,cls,bcls){$('opts').className=cls||'';$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function next(){if(S.qi>=S.st.q.length)newStory();const f=S.st.q[S.qi++];S.n++;S.lock=0;
  if(S.li===0){const o=shuffle([f[1],...f[3]]);S.q={ans:f[1],opts:o,f};$('ask').textContent=f[0];setTimeout(()=>{if(S&&S.q&&S.q.f===f)say(f[0])},S.qi===1?6500:200);setOpts(o,'three','em');return}
  const o=shuffle([f[1],...f[2]]);S.q={ans:f[1],opts:o};$('ask').textContent=f[0];setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Not quite. Listen again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:10*m;S.score+=p;K.great();if(S.li===0)say(`Yes! ${q.f[2]}!`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${q.ans}`,2800)}
  hud();setTimeout(()=>{if(!S)return;if(S.n>=LV[S.li].rounds||S.li&&S.lives<=0)finish();else next()},ok?1400:2900)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Great listener!':s.lives<=0?'Out of hearts':'Story finished!',lines:`${s.right} story ${s.right===1?'question':'questions'} answered.`});art()}
K.boot(()=>{art()});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
