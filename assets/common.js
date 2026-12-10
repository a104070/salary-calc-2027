// 공통 유틸: 금액 포맷, 내비게이션 활성 표시
(function(){
'use strict';
function fmt(n){ n=Math.round(+n||0); return n.toLocaleString('ko-KR')+'원'; }
function fmtNum(n){ return Math.round(+n||0).toLocaleString('ko-KR'); }
function num(id){ var el=document.getElementById(id); return el? (+el.value||0):0; }
function val(id){ var el=document.getElementById(id); return el? el.value:''; }
function setActiveNav(){
  var p=(location.pathname.split('/').pop()||'index.html');
  document.querySelectorAll('nav.main a').forEach(function(a){ if(a.getAttribute('href')===p) a.classList.add('active'); });
}
document.addEventListener('DOMContentLoaded', setActiveNav);
if(typeof window!=='undefined'){ window.Common={fmt:fmt, fmtNum:fmtNum, num:num, val:val}; }
})();
