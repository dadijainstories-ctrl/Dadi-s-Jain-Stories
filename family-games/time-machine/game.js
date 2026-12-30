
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
const TD=[[['🪔','clay oil lamp'],['💡','light bulb']],[['📜','palm-leaf manuscript'],['📱','phone']],[['🐎','horse'],['🚗','car']],[['⛵','sailing ship'],['✈️','aeroplane']],[['🪶','feather pen'],['💻','laptop']],[['🏺','clay pot'],['🥤','plastic cup']],[['🗿','stone statue'],['🤖','robot']],[['🛖','hut'],['🏢','tall building']]];
const EV=[['The life of Parshvanath, the 23rd Tirthankara',-820],['The life of Mahavira',-560],['Chandragupta Maurya goes south with Acharya Bhadrabahu',-300],['King Kharavela’s Hathigumpha inscription',-150],['The Svetambara Agamas are written down at Valabhi',454],['The Bahubali statue at Shravanabelagola is carved',983],['The Vimal Vasahi temple at Dilwara is built',1031],['Acharya Hemachandra writes his great grammar',1140],['The Ranakpur temple is begun',1437],['Shrimad Rajchandra, Gandhi’s Jain guide, is born',1867],['The Jain Centre in Leicester opens',1988],['The Statue of Ahimsa at Mangi-Tungi is completed',2016],['The cities of the Indus Valley, like Mohenjo-daro',-2500],['India becomes independent',1947]];
const BK=[['Mahatma Gandhi turned to one Jain thinker for guidance when he had doubts. Who was he?','Shrimad Rajchandra',['Acharya Hemachandra','Vimal Shah','King Kharavela']],
 ['Which Jain minister built the Vimal Vasahi temple at Dilwara, Mount Abu?','Vimal Shah',['Vastupal','Kumarapala','Chandragupta']],
 ['Which two brothers, Jain ministers, built the Luna Vasahi temple at Dilwara?','Vastupal and Tejpal',['Bahubali and Bharat','Ram and Lakshman','Jambu and Prabhav']],
['What was Mohenjo-daro?','A great city of the Indus Valley civilisation',['A Roman fort','A pyramid in Egypt','A Chinese palace']],['Who had the Taj Mahal built, in memory of his wife?','Shah Jahan',['Ashoka','Akbar','Chandragupta']],
 ['Who is the national hero of the Philippines, a writer and doctor?','José Rizal',['Ferdinand Magellan','Manny Pacquiao','Lapu-Lapu']],['Which leader is called the Father of the Nation in India?','Mahatma Gandhi',['Jawaharlal Nehru','Ashoka','Subhas Chandra Bose']],
 ['Which chief fought Magellan’s men at the Battle of Mactan in 1521?','Lapu-Lapu',['José Rizal','Emilio Aguinaldo','Andrés Bonifacio']],['The Great Wall of China was mainly built to do what?','Protect against invaders from the north',['Hold back the sea','Carry water','Mark a racetrack']],
 ['What does BCE mean in a date like 500 BCE?','Before the Common Era, counting back before year 1',['Big Celebration Era','Before Cars Existed','British Calendar Era']]];
const GR=[['Which Solanki king of Gujarat was guided by Acharya Hemachandra and protected animals in his kingdom?','Kumarapala',['Akbar','Harsha','Kanishka']],
 ['At which city were the Svetambara Agamas written down, around 454 CE?','Valabhi',['Pataliputra','Delhi','Madurai']],
 ['The Bahubali statue at Shravanabelagola was made around 983 CE for which minister?','Chavundaraya',['Vimal Shah','Vastupal','Todar Mal']],
['Which Maurya emperor is said in Jain tradition to have become a monk and gone south with Acharya Bhadrabahu?','Chandragupta Maurya',['Ashoka','Bindusara','Harsha']],
 ['Which Jain king of Kalinga left the famous Hathigumpha inscription near Bhubaneswar?','Kharavela',['Ashoka','Kanishka','Shivaji']],['Nalanda, in Bihar, was famous as what?','A great ancient university',['A port','A fortress','A desert oasis']],
 ['The oldest known written document from the Philippines, from 900 CE, is called what?','The Laguna Copperplate Inscription',['The Rosetta Stone','The Dead Sea Scrolls','The Code of Kalantiaw']],
 ['Mohenjo-daro had a famous large public pool. What is it called?','The Great Bath',['The Royal Lake','The Sun Tank','The Lotus Pond']],['About how long ago did Indus Valley cities like Harappa flourish?','About 4,500 years ago',['About 450 years ago','About 45,000 years ago','About 45 years ago']],
 ['Ashoka turned to peace and Buddhism after which bloody war?','The Kalinga war',['The war of Mactan','The Battle of Plassey','The Trojan war']]];
function say(s){try{if(!K.save.sound||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const an=w=>(/^[aeiou]/.test(w)?'an ':'a ')+w;
const yr=y=>y<0?`${-y} BCE`:`${y} CE`;

const G={key:'time-machine-1',name:'Jain history time machine',
  levels:['Long ago or today?','Which came first?','Dates and Jain dynasties'],
  sub:s=>s.prog>=GOAL?'Your family’s time machine has visited every age':'Every right answer powers the family time machine',
  tally:s=>s.prog>=GOAL?`Your family made ${s.prog} time jumps`:s.prog?`${s.prog} of ${GOAL} time jumps`:'Who’ll make the first time jump?',
  learn:`<ul><li><b>Little one</b> picks which thing is from long ago, like a palm-leaf manuscript or a clay oil lamp, and which is from today.</li><li><b>Big kid</b> decides which of two moments in Jain history came first, like Parshvanath or Mahavira, Dilwara or Ranakpur, and learns about Jain builders and guides like Vimal Shah and Shrimad Rajchandra.</li>
<li><b>Grown-up</b> works with dates across BCE and CE and learns about Jain kings and ministers: Chandragupta Maurya, Kharavela, Kumarapala, Chavundaraya and the council at Valabhi.</li></ul>
<p>BCE means before the Common Era, counted backwards; CE counts forwards. There is no year 0, so from 1 BCE to 1 CE is just one year.</p>
<p>In Jain tradition, Emperor Chandragupta Maurya became a monk and travelled south with Acharya Bhadrabahu to Shravanabelagola, where, over 1,200 years later, minister Chavundaraya had the great Bahubali statue carved.</p>`,
  begin,pause:()=>{},resume:()=>{},stop:()=>finish(),onMenu:art};
const K=makeKit(G);
function art(){const n=Math.min(K.save.prog,GOAL),k=Math.round(n/GOAL*6);let h='<svg viewBox="0 0 300 200"><rect x="90" y="60" width="120" height="90" rx="20" fill="#3b2470"/><circle cx="150" cy="105" r="30" fill="#5ce1e6"/><circle cx="150" cy="105" r="20" fill="#fff"/><line x1="150" y1="105" x2="150" y2="90" stroke="#3b2470" stroke-width="4"/><line x1="150" y1="105" x2="162" y2="110" stroke="#3b2470" stroke-width="4"/>';
  const E=['🏺','🛕','📜','⛵','🚂','🚀'];for(let i=0;i<6;i++)h+=`<text x="${40+i*44}" y="190" font-size="24" text-anchor="middle" opacity="${i<k?1:.18}">${E[i]}</text>`;
  h+='<path d="M70 50l-14-14M230 50l14-14" stroke="#5ce1e6" stroke-width="5" stroke-linecap="round"/></svg>';$('art').innerHTML=h;fit()}
function fit(){const t=$('title').getBoundingClientRect().bottom||120,vis=['menu','over'].map($).find(e=>!e.hidden);
  document.body.style.setProperty('--st',(K.mode==='over'?70:t+4)+'px');document.body.style.setProperty('--ph',((vis&&vis.offsetHeight)||240)+'px')}
addEventListener('resize',fit);

let S=null,tick=0;
const LV=[{time:0,rounds:8},{time:100,lives:3},{time:110,lives:3}];
function begin(i){S={li:i,t:0,score:0,right:0,lives:LV[i].lives||0,n:0,lock:0,streak:0,used:[]};['big','opts'].forEach(k=>$(k).innerHTML='');next();hud()}
function hud(){const L=LV[S.li];K.hud(S.score,L.time?1-S.t/L.time:1-S.n/L.rounds,S.lives,L.lives||0)}
function setOpts(o,bcls,html){$('opts').innerHTML=o.map((x,i)=>`<button class="ob ${bcls||''}" data-i="${i}">${html?html(x):esc(String(x))}</button>`).join('');$('opts').querySelectorAll('.ob').forEach(b=>b.onclick=()=>answer(+b.dataset.i))}
function fresh(list,key){const left=list.filter(f=>!S.used.includes(key(f))),f=pick(left.length?left:list);S.used.push(key(f));return f}
function fill(a,more){const s=new Set([a]);for(const x of shuffle(more))if(s.size<4&&x!==a)s.add(x);return shuffle([...s])}
function next(){S.n++;S.lock=0;S.t0=S.t;$('big').innerHTML='';let q,a,o;
  if(S.li===0){const p=fresh(TD,p=>p[0][1]),old=Math.random()<.6;a=old?p[0]:p[1];o=shuffle([p[0],p[1]]);S.q={ans:a,opts:o,old};$('ask').innerHTML=old?'Which one is from long, long ago?':'Which one do we use today?';$('big').textContent='⏳';
    say(old?'Which one is from long, long ago?':'Which one do we use today?');setOpts(o,'em',x=>`<b>${x[0]}</b>${x[1]}`);return}
  const r=Math.random();
  if(S.li===1&&r<.5||S.li===2&&r<.2){let x,y;do{[x,y]=shuffle(EV)}while(Math.abs(x[1]-y[1])<300);a=x[1]<y[1]?x[0]:y[0];q='Which came first?';$('big').textContent='🕰️';o=shuffle([x[0],y[0]]);if(S.li===2)q='Which came first? (Think carefully about BCE!)'}
  else if(S.li===2&&r<.45){const b=ri(2,12)*50,c=ri(1,10)*50;a=`About ${b+c} years`;q=`About how many years passed between ${b} BCE and ${c} CE?`;$('big').textContent='🧮';o=fill(a,[`About ${Math.abs(b-c)} years`,`About ${b+c+100} years`,`About ${b*2} years`,`About ${c*2+b} years`].filter(x=>!x.includes('About 0 ')))}
  else{const f=fresh(Math.random()<.55?(S.li===1?BK.slice(0,3):GR.slice(0,5)):(S.li===1?BK:GR),f=>f[0]);q=f[0];a=f[1];o=shuffle([f[1],...f[2]]);$('big').textContent=S.li===1?'🏛️':'📜'}
  S.q={ans:a,opts:o};$('ask').innerHTML=esc(q);setOpts(o)}
function answer(i){if(!S||S.lock||K.mode!=='play')return;const q=S.q,ok=q.opts[i]===q.ans,bs=[...$('opts').children];
  if(S.li===0&&!ok){bs[i].classList.remove('no');void bs[i].offsetWidth;bs[i].classList.add('no');K.fx([0,-3],'sine',.07);say('Hmm, think again!');return}
  S.lock=1;bs.forEach((b,j)=>{if(q.opts[j]===q.ans)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  const show=S.li===0?q.ans[1]:q.ans;
  if(ok){S.right++;S.streak++;const m=S.li?Math.min(3,1+Math.floor(S.streak/4)):1,p=S.li===0?1:(10+(S.t-S.t0<8?5:0))*m;S.score+=p;K.great();if(S.li===0)say(q.old?`Yes! People used ${an(show)} long ago.`:`Yes! We use ${an(show)} today.`);else K.toast(`+${p}`,800)}
  else{S.lives--;S.streak=0;K.bad();K.toast(`Answer: ${show}`,2400)}
  hud();setTimeout(()=>{if(!S)return;if(S.li===0&&S.n>=LV[0].rounds||S.li&&S.lives<=0)finish();else next()},ok?(S.li===0?1500:1100):2500)}
function finish(){if(!S)return;const s=S;S=null;try{speechSynthesis?.cancel()}catch(e){}
  K.end({score:s.score,added:s.right,title:s.li===0?'Time traveller!':s.lives<=0?'Out of hearts':'Time’s up!',lines:`${s.right} time ${s.right===1?'jump':'jumps'} made.`});art()}
let last=0;
function loop(ts){const d=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(S&&K.mode==='play'&&LV[S.li].time){S.t+=d;if(S.t>=LV[S.li].time)finish();else if(++tick%6===0)hud()}
  requestAnimationFrame(loop)}
K.boot(()=>{art();requestAnimationFrame(loop)});
new ResizeObserver(fit).observe($('menu'));new ResizeObserver(fit).observe($('over'));
}
