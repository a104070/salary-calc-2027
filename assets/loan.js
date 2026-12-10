// 대출 상환 스케줄 생성 (순수 함수)
(function(){
'use strict';
function buildLoanSchedule(principal, annualRate, months, method, grace){
  principal=+principal||0; annualRate=+annualRate||0; months=Math.round(+months||0); grace=Math.round(+grace||0);
  var i=annualRate/100/12, n=months-grace, bal=principal, rows=[], totalInterest=0, totalPaid=0;
  var equalMonthly=0;
  if(method==='equal' && n>0){ equalMonthly = i===0 ? principal/n : principal*i*Math.pow(1+i,n)/(Math.pow(1+i,n)-1); }
  for(var m=1;m<=months;m++){
    var interest=Math.round(bal*i), principalPay=0, payment=0;
    if(m<=grace){ payment=interest; }
    else if(method==='equal'){ payment=Math.round(equalMonthly); principalPay=payment-interest; if(m===months) principalPay=bal; }
    else if(method==='principal'){ principalPay=Math.round(principal/n); if(m===months) principalPay=bal; payment=principalPay+interest; }
    else { payment=interest; if(m===months) payment=interest+bal; principalPay=(m===months)?bal:0; }
    if(principalPay>bal) principalPay=bal;
    bal=Math.max(0, bal-principalPay);
    totalInterest+=interest; totalPaid+=payment;
    rows.push({month:m, payment:payment, principal:principalPay, interest:interest, balance:bal});
  }
  var byYear={}; rows.forEach(function(r){ var y=Math.ceil(r.month/12); byYear[y]=byYear[y]||{year:y,payment:0,interest:0,principal:0}; byYear[y].payment+=r.payment; byYear[y].interest+=r.interest; byYear[y].principal+=r.principal; });
  return {rows:rows, byYear:Object.keys(byYear).map(function(k){return byYear[k];}), totalInterest:totalInterest, totalPaid:totalPaid, firstPayment:rows.length?rows[0].payment:0, lastPayment:rows.length?rows[rows.length-1].payment:0};
}
function compareLoanMethods(principal, annualRate, months, grace){
  var a=buildLoanSchedule(principal,annualRate,months,'equal',grace);
  var b=buildLoanSchedule(principal,annualRate,months,'principal',grace);
  return {equalTotalInterest:a.totalInterest, principalTotalInterest:b.totalInterest, diff:a.totalInterest-b.totalInterest};
}
if(typeof window!=='undefined'){ window.LoanCalc={buildLoanSchedule:buildLoanSchedule, compareLoanMethods:compareLoanMethods}; }
if(typeof module!=='undefined'){ module.exports={buildLoanSchedule:buildLoanSchedule, compareLoanMethods:compareLoanMethods}; }
})();
