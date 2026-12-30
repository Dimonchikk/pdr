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
// 100 питань, де легко помилитися. Оцінка за формою питання: схожі між собою відповіді, числа, винятки, багато варіантів.
PDR.hard=function(Q,cat){
 var words=function(s){return s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]};
 var close=function(a,b){var A=new Set(words(a)),B=new Set(words(b)),n=0;A.forEach(function(w){if(B.has(w))n++});return n/(A.size+B.size-n||1)};
 return [].concat.apply([],PDR.pools(Q,cat)).map(function(i){var q=Q[i],best=0;q.o.forEach(function(o,k){if(k!==q.a)best=Math.max(best,close(o,q.o[q.a]))});
  var p=best*3+(q.o.length>3?0.6:0)+(q.o.length>4?0.4:0);if(q.o.filter(function(o){return/\d/.test(o)}).length>1)p+=0.8;if(/крім|не дозволя|заборон|помил|поруш|неправильн/i.test(q.q))p+=0.8;p+=Math.min(1,words(q.o.join(' ')).length/90);if((q.m||[]).length)p+=0.3;return[i,p]
 }).sort(function(a,b){return b[1]-a[1]||a[0]-b[0]}).slice(0,100).map(function(x){return x[0]})};
// Сайт лише для категорії B: спільні розділи 1–39 і розділи 44–47. Питання й уроки інших категорій лишаються у файлах даних, але сайт їх не показує.
PDR.only=function(s){var n=parseInt(s,10);return n<40||n>=PDR.cats.B[0]&&n<=PDR.cats.B[1]};
if(typeof PDR_Q!=='undefined'){
 PDR_Q=PDR_Q.filter(function(q){return PDR.only(q.s)});
 Object.keys(PDR_TITLES).forEach(function(s){if(!PDR.only(s))delete PDR_TITLES[s]});
 PDR_LESSONS=PDR_LESSONS.filter(function(l){return l.s.every(PDR.only)});
}
if(typeof module!=='undefined')module.exports=PDR;
