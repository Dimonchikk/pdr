// Спільна логіка: добір питань для іспиту й білетів. Схема іспиту: 10 ПДР + 4 безпека + 4 будова + 2 домедична допомога.
var PDR={
 cats:{A:[40,43,'A1, A'],B:[44,47,'B1, B'],C:[48,51,'C1, C'],D:[52,55,'D1, D'],E:[56,59,'BE, C1E, CE, D1E, DE'],T:[60,63,'T']},
 pools:function(Q,cat){var c=PDR.cats[cat],p=[[],[],[],[]];Q.forEach(function(q,i){var s=parseInt(q.s,10);
  if(s<=34)p[0].push(i);else if(s===37)p[3].push(i);else if(s<=39)p[1].push(i);else if(s>=c[0]&&s<=c[1])p[2].push(i)});return p},
 rnd:function(seed){return function(){seed=(seed+0x6D2B79F5)|0;var t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}},
 mix:function(a,r){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a},
 need:[10,4,4,2],
 exam:function(Q,cat){return [].concat.apply([],PDR.pools(Q,cat).map(function(p,k){return PDR.mix(p,Math.random).slice(0,PDR.need[k])}))},
 tickets:function(Q,cat){var P=PDR.pools(Q,cat).map(function(p,k){return PDR.mix(p,PDR.rnd(1306+k))}),n=0;
  P.forEach(function(p,k){n=Math.max(n,Math.ceil(p.length/PDR.need[k]))});var out=[];
  for(var t=0;t<n;t++){var one=[];P.forEach(function(p,k){for(var j=0;j<PDR.need[k];j++)one.push(p[(t*PDR.need[k]+j)%p.length])});out.push(one)}return out}
};
if(typeof module!=='undefined')module.exports=PDR;
