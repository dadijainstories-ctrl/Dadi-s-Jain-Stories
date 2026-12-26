document.querySelectorAll('.player button').forEach(function(b){b.addEventListener('click',function(){
var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.v+'?autoplay=1&rel=0';
f.title=b.getAttribute('aria-label');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;
b.parentNode.replaceChild(f,b);});});
(function(){function get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function name(k,t){var c=document.querySelector('a.card[href="stories/'+encodeURIComponent(k)+'/"] h3');return c?c.textContent:t}
var me=document.body.dataset.story,favs=get('djt_favs')||{};
if(me){put('djt_last',{slug:me,title:document.body.dataset.title});
var fb=document.getElementById('fav');if(fb){var sync=function(){var on=!!favs[me];fb.textContent=on?document.body.dataset.lSaved:document.body.dataset.lSave;fb.setAttribute('aria-pressed',on)};
sync();fb.hidden=false;fb.addEventListener('click',function(){if(favs[me])delete favs[me];else favs[me]=document.body.dataset.title;put('djt_favs',favs);sync()});}}
var cont=document.getElementById('continue'),last=get('djt_last');
if(cont&&last&&last.slug){var a=document.createElement('a');a.className='btn ghost';a.href='stories/'+encodeURIComponent(last.slug)+'/';
a.textContent=document.body.dataset.lContinue+name(last.slug,last.title);cont.appendChild(a)}
var sv=document.getElementById('saved'),keys=Object.keys(favs);
if(sv&&keys.length){var ul=sv.querySelector('ul');keys.forEach(function(k){var li=document.createElement('li'),a=document.createElement('a');
a.href='stories/'+encodeURIComponent(k)+'/';a.textContent=name(k,favs[k]);li.appendChild(a);ul.appendChild(li)});sv.hidden=false}
var bs=document.querySelectorAll('.langs button');function setLang(l){var ok=false;
document.querySelectorAll('.story[data-lang]').forEach(function(d){if(d.dataset.lang===l)ok=true});if(!ok)return;
document.querySelectorAll('.story[data-lang]').forEach(function(d){d.hidden=d.dataset.lang!==l});
bs.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.lang===l)});}
if(bs.length){var pl=get('djt_lang');if(pl)setLang(pl);
bs.forEach(function(b){b.addEventListener('click',function(){setLang(b.dataset.lang);put('djt_lang',b.dataset.lang)})})}})();
