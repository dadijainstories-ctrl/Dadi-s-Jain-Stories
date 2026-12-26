(function(){var h=document.documentElement,at=document.currentScript.dataset;
function saved(){var m=document.cookie.match(/(?:^|; )lang=([a-z]{2})(?:;|$)/);return m&&at[m[1]]!==undefined?m[1]:''}
function keep(l){document.cookie='lang='+l+'; path=/; max-age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}
function go(l){location.replace(new URL(at[l]||'./',location.href.split(/[?#]/)[0]).href+location.hash)}
function check(){var l=saved();if(!l)return;if(l===h.lang)keep(l);else{h.style.visibility='hidden';go(l)}}
check();addEventListener('pageshow',function(e){if(e.persisted)check()});
document.addEventListener('DOMContentLoaded',function(){var s=document.getElementById('lang');if(!s)return;s.value=h.lang;
s.addEventListener('change',function(){keep(s.value);go(s.value)})})})();
