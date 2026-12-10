// 공통 유틸: 금액 포맷, 내비게이션 활성 표시, 입력 변경 시 자동 재계산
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
// 값이 바뀌면 계산기를 다시 돌린다(페이지에 calc()가 정의된 경우).
function runCalc(){ if(typeof window.calc==='function'){ try{ window.calc(); }catch(e){} } }
function autoCalc(){
  var els=document.querySelectorAll('main input, main select');
  for(var i=0;i<els.length;i++){
    (function(el){
      var type=(el.getAttribute('type')||'').toLowerCase();
      var ev=(type==='radio'||type==='checkbox'||el.tagName==='SELECT')?'change':'input';
      el.addEventListener(ev, runCalc, false);
    })(els[i]);
  }
}
document.addEventListener('DOMContentLoaded', function(){ setActiveNav(); autoCalc(); });
if(typeof window!=='undefined'){ window.Common={fmt:fmt, fmtNum:fmtNum, num:num, val:val}; }
})();
