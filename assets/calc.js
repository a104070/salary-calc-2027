// 2027 월급·생활 계산소 — 순수 계산 함수 (화면 코드와 분리, 외부 의존 없음)
(function(){
'use strict';
var RATES={
  minWage:{2026:10320,2027:10700},
  monthlyMinWage:{2026:2156880,2027:2236300},
  pension:{2026:0.0475,2027:0.05},
  pensionCap:6590000, pensionFloor:410000,
  health:0.03595,
  ltc:{2026:0.1314,2027:0.139},
  employment:0.009,
  weeksPerMonth:4.345, hoursPerMonth:209
};
function floor10(x){return Math.floor(x/10)*10;}
function clamp(v,lo,hi){return Math.min(Math.max(v,lo),hi);}
function childDeduction(n){n=+n||0;if(n<=0)return 0;if(n===1)return 20830;if(n===2)return 45830;return 45830+33330*(n-2);}
// 근사식: 연 환산 근로소득공제·기본공제 방식 (간이세액표 데이터가 없을 때만 사용)
function approxAnnualTax(monthlyTaxable, familyCount){
  var annual=monthlyTaxable*12, ded;
  if(annual<=5000000) ded=annual*0.7;
  else if(annual<=15000000) ded=3500000+(annual-5000000)*0.4;
  else if(annual<=45000000) ded=7500000+(annual-15000000)*0.15;
  else if(annual<=100000000) ded=12000000+(annual-45000000)*0.05;
  else ded=14750000+(annual-100000000)*0.02;
  // 연금·건강·장기요양·고용보험료 공제(연 환산)도 반영해 과세표준을 낮춘다
  var w=annual/12;
  var pensionBase=Math.min(Math.max(w,410000),6590000);
  var social=0.05*pensionBase*12 + 0.03595*w*12*(1+0.139) + 0.009*w*12;
  var base=Math.max(0, annual-ded-1500000*(familyCount||1)-social);
  var tax=0;
  if(base<=14000000) tax=base*0.06;
  else if(base<=50000000) tax=840000+(base-14000000)*0.15;
  else if(base<=88000000) tax=6240000+(base-50000000)*0.24;
  else if(base<=150000000) tax=15360000+(base-88000000)*0.35;
  else if(base<=300000000) tax=37060000+(base-150000000)*0.38;
  else if(base<=500000000) tax=94060000+(base-300000000)*0.40;
  else if(base<=1000000000) tax=174060000+(base-500000000)*0.42;
  else tax=384060000+(base-1000000000)*0.45;
  // 근로소득세액공제(한도 포함)
  var credit=(tax<=1300000)?tax*0.55:(715000+(tax-1300000)*0.3);
  var cap=(annual<=33000000)?740000:(annual<=70000000)?660000:(annual<=120000000)?500000:200000;
  credit=Math.min(credit,cap);
  return floor10(Math.max(0,tax-credit)/12);
}
function isWithholdingApproximate(monthlyTaxable){
  var t=(typeof window!=='undefined'&&window.WITHHOLDING_TABLE)||[];
  return !t || t.length===0 || monthlyTaxable>10000000;
}
function getWithholdingTax(monthlyTaxableWon, familyCount){
  monthlyTaxableWon=Math.floor(+monthlyTaxableWon||0); familyCount=clamp(Math.round(+familyCount||1),1,11);
  if(monthlyTaxableWon<=0) return 0;
  var t=(typeof window!=='undefined'&&window.WITHHOLDING_TABLE)||[];
  if(t && t.length){
    var inThousands=Math.floor(monthlyTaxableWon/1000);
    for(var i=0;i<t.length;i++){
      var row=t[i];
      if(inThousands>=row[0] && inThousands<row[1]) return row[2][familyCount-1]||0;
    }
  }
  return approxAnnualTax(monthlyTaxableWon, familyCount);
}
function calcSalary(o){
  var year=(o.year===2026)?2026:2027;
  var monthlyGross;
  if(o.inputType==='annual'){ monthlyGross=Math.floor((+o.amount||0)/((o.includeSeverance)?13:12)); }
  else { monthlyGross=Math.floor(+o.amount||0); }
  var taxable=Math.max(0, Math.floor(monthlyGross-(+o.meal||0)));
  // 국민연금: 기준소득월액 상·하한 안에서 요율 적용, 10원 미만 버림
  var pension=floor10(clamp(taxable,RATES.pensionFloor,RATES.pensionCap)*RATES.pension[year]);
  var health=floor10(taxable*RATES.health);
  var ltc=floor10(health*RATES.ltc[year]);
  var employment=floor10(taxable*RATES.employment);
  var baseTax=getWithholdingTax(taxable, o.family||1);
  var incomeTax=floor10(Math.max(0,(baseTax-childDeduction(o.children||0))*(+o.ratePct||100)/100));
  var localTax=floor10(incomeTax*0.10);
  var totalDed=pension+health+ltc+employment+incomeTax+localTax;
  var net=monthlyGross-totalDed;
  return {year:year, monthlyGross:monthlyGross, taxable:taxable, pension:pension, health:health, ltc:ltc, employment:employment, baseTax:baseTax, childDeduction:childDeduction(o.children||0), incomeTax:incomeTax, localTax:localTax, totalDeduction:totalDed, net:net, annualNet:net*12, annualDeduction:totalDed*12, approximate:isWithholdingApproximate(taxable)};
}
function calcSeverance(total3, days3, serviceDays){
  var avgRaw=(+total3||0)/(+days3||91);
  var sev=Math.round(avgRaw*30*((+serviceDays||0)/365));
  return {avgDaily:Math.floor(avgRaw), severance:sev, serviceDays:+serviceDays||0, eligible:(+serviceDays||0)>=365};
}
function calcWeekly(year, hourly, weeklyHours, workDays){
  year=(year===2026)?2026:2027; hourly=+hourly||0; weeklyHours=+weeklyHours||0;
  var holidayHours=0;
  if(weeklyHours>=15) holidayHours=Math.min(8,(weeklyHours/40)*8);
  var holidayPay=Math.floor(holidayHours*hourly);
  var weeklyTotal=Math.floor(weeklyHours*hourly)+holidayPay;
  var monthlyHours=Math.round((weeklyHours+holidayHours)*RATES.weeksPerMonth);
  var monthly=Math.floor(monthlyHours*hourly);
  return {year:year, minWage:RATES.minWage[year], hourly:hourly, holidayHours:holidayHours, holidayPay:holidayPay, weeklyTotal:weeklyTotal, monthly:monthly, belowMin:hourly<RATES.minWage[year]};
}
function calcUnemployment(avgMonthly, age, insYears, insMonths, dailyHours, year, disabled){
  year=(year===2026)?2026:2027;
  var avgDaily=(+avgMonthly||0)*3/91;
  var raw=Math.floor(avgDaily*0.6);
  var lower=Math.floor(RATES.minWage[year]*(+dailyHours||8)*0.8);
  var upper=68100, daily;
  // 상한 먼저 적용 후, 하한보다 낮으면 하한(2027년은 하한 68,480원 > 상한 68,100원 역전)
  daily=Math.min(raw, upper);
  if(daily<lower) daily=lower;
  var totalMonths=(+insYears||0)*12+(+insMonths||0);
  var longTerm=(+age||0)>=50||!!disabled, days;
  if(totalMonths<12) days=120;
  else if(totalMonths<36) days=longTerm?180:150;
  else if(totalMonths<60) days=longTerm?210:180;
  else if(totalMonths<120) days=longTerm?240:210;
  else days=longTerm?270:240;
  return {avgDaily:Math.floor(avgDaily), raw60:raw, lower:lower, upper:upper, daily:daily, days:days, total:daily*days, inverted:(year===2027)};
}
function calcAnnualLeave(serviceYears){
  var y=+serviceYears||0, days;
  if(y<1){ days=Math.min(11, Math.floor(y*12)); }
  else if(y<3){ days=15; }
  else { days=Math.min(25, 15+Math.floor((y-1)/2)); }
  return {serviceYears:y, days:days};
}
function calcLeavePay(hourly, unusedDays){ return Math.floor((+hourly||0)*8*(+unusedDays||0)); }
function calcRealHourly(o){
  var monthly=+o.monthly||0;
  var nominal=Math.floor(monthly/RATES.hoursPerMonth);
  var wk=+o.weeklyHours||40;
  var holiday=wk>=15?Math.min(8,(wk/40)*8):0;   // 주휴시간 포함 기준으로 정규 월 시간 산정
  var regular=(wk===40)?RATES.hoursPerMonth:Math.round((wk+holiday)*RATES.weeksPerMonth);
  var commute=(+o.commuteMin||0)/60*(+o.workDays||22);
  var prep=(+o.prepMin||0)/60;
  var total=regular+(+o.overtime||0)+commute+prep;
  var real=total>0?Math.floor(monthly/total):0;
  var withCommute=(regular+(+o.overtime||0)+commute)>0?Math.floor(monthly/(regular+(+o.overtime||0)+commute)):0;
  var loss=nominal>0?((1-real/nominal)*100):0;
  return {nominal:nominal, real:real, withCommute:withCommute, totalHours:Math.round(total*10)/10, annualHours:Math.round(total*12*10)/10, lossRate:Math.round(loss*10)/10};
}
function calcSubscription(items){
  var monthly=0, yearly=0, keepMonthly=0, keepYearly=0;
  var rows=(items||[]).map(function(it){
    var m=(it.cycle==='year')?(+it.amount||0)/12:(+it.amount||0);
    var y=(it.cycle==='year')?(+it.amount||0):(+it.amount||0)*12;
    monthly+=m; yearly+=y;
    if(it.keep){keepMonthly+=m; keepYearly+=y;}
    return {name:it.name, category:it.category||'', amount:+it.amount||0, cycle:it.cycle, monthly:Math.round(m), yearly:Math.round(y), keep:!!it.keep};
  });
  return {rows:rows, monthly:Math.round(monthly), yearly:Math.round(yearly), daily:Math.round(yearly/365), keepMonthly:Math.round(keepMonthly), keepYearly:Math.round(keepYearly), saveMonthly:Math.round(monthly-keepMonthly), saveYearly:Math.round(yearly-keepYearly)};
}
if(typeof window!=='undefined'){ window.Calc={RATES:RATES, floor10:floor10, childDeduction:childDeduction, getWithholdingTax:getWithholdingTax, isWithholdingApproximate:isWithholdingApproximate, calcSalary:calcSalary, calcSeverance:calcSeverance, calcWeekly:calcWeekly, calcUnemployment:calcUnemployment, calcAnnualLeave:calcAnnualLeave, calcLeavePay:calcLeavePay, calcRealHourly:calcRealHourly, calcSubscription:calcSubscription}; }
if(typeof module!=='undefined'){ module.exports={RATES:RATES, floor10:floor10, childDeduction:childDeduction, getWithholdingTax:getWithholdingTax, isWithholdingApproximate:isWithholdingApproximate, calcSalary:calcSalary, calcSeverance:calcSeverance, calcWeekly:calcWeekly, calcUnemployment:calcUnemployment, calcAnnualLeave:calcAnnualLeave, calcLeavePay:calcLeavePay, calcRealHourly:calcRealHourly, calcSubscription:calcSubscription}; }
})();
