// Прогрес учня: перевірка й об'єднання двох копій. Той самий файл працює на сайті й на сервері (server/sync.js).
var PDRSync=(function(){
 var QK=/^\d{1,2}(\.\d{1,2})?\.\d{1,3}$/,TK=/^[ABCDET]\d{1,3}$/,LK=/^[a-z0-9_-]{1,30}$/i,HID=/^[a-z0-9]{6,24}$/,KIND=/^(exam|ticket|topic|lesson|mistakes|marathon|new|hard|saved|learn)$/,SEC=/^\d{1,2}(\.\d{1,2})?$/,MAXH=500;
 function num(x,max){x=Number(x);return isFinite(x)&&x>=0?Math.min(Math.floor(x),max):0}
 function map(o,re,cap,max){var r={},n=0;if(o&&typeof o==='object')Object.keys(o).forEach(function(k){var v;if(n<cap&&re.test(k)&&(v=num(o[k],max))){r[k]=v;n++}});return r}
 function hist(a){var seen={},out=[];(Array.isArray(a)?a:[]).forEach(function(h){
   if(!h||typeof h!=='object'||!HID.test(h.i)||!KIND.test(h.k)||seen[h.i])return;var all=num(h.n,3000),ok=num(h.ok,3000);if(!all||ok>all)return;seen[h.i]=1;
   var r={};if(h.r&&typeof h.r==='object')Object.keys(h.r).slice(0,80).forEach(function(s){var v=h.r[s];if(SEC.test(s)&&Array.isArray(v))r[s]=[num(v[0],3000),num(v[1],3000)]});
   out.push({i:h.i,t:num(h.t,9e12),k:h.k,x:String(h.x==null?'':h.x).slice(0,30),c:/^[ABCDET]$/.test(h.c)?h.c:'B',ok:ok,n:all,s:num(h.s,86400),r:r})});
  return out.sort(function(a,b){return a.t-b.t}).slice(-MAXH)}
 function clean(s){s=s&&typeof s==='object'?s:{};return{cat:/^[ABCDET]$/.test(s.cat)?s.cat:'',bad:map(s.bad,QK,4000,9e12),fx:map(s.fx,QK,4000,9e12),done:map(s.done,QK,4000,9e12),sv:map(s.sv,QK,4000,9e12),us:map(s.us,QK,4000,9e12),tk:map(s.tk,TK,2000,2),ls:map(s.ls,LK,300,1),hist:hist(s.hist)}}
 function top(a,b){var r={};[a,b].forEach(function(o){Object.keys(o).forEach(function(k){r[k]=Math.max(r[k]||0,o[k])})});return r}
 // a — новіша копія (з пристрою), b — збережена
 function merge(a,b){a=clean(a);b=clean(b);var m={cat:a.cat||b.cat,bad:top(a.bad,b.bad),fx:top(a.fx,b.fx),done:top(a.done,b.done),ls:top(a.ls,b.ls),sv:top(a.sv,b.sv),us:top(a.us,b.us),tk:{},hist:hist(a.hist.concat(b.hist))};
  Object.keys(m.fx).forEach(function(k){if(m.bad[k]&&m.fx[k]>=m.bad[k])delete m.bad[k]});
  Object.keys(m.us).forEach(function(k){if(m.sv[k]&&m.us[k]>=m.sv[k])delete m.sv[k]});
  var last={};m.hist.forEach(function(h){if(h.k==='ticket')last[h.x]=h.n-h.ok<3?1:2});
  Object.keys(Object.assign({},a.tk,b.tk)).forEach(function(k){m.tk[k]=!b.tk[k]?a.tk[k]:!a.tk[k]?b.tk[k]:a.tk[k]===b.tk[k]?a.tk[k]:last[k]||1});
  return m}
 return{clean:clean,merge:merge}})();
if(typeof module!=='undefined')module.exports=PDRSync;
