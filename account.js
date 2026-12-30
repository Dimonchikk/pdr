// Вхід, збереження прогресу в акаунті та сторінка статистики.
// app: {st, save, e, num, known, ofSec, top, topicOf, lessons, total, view, refresh, images}
function PDRAccount(app){
 var API=location.hostname==='localhost'?'http://localhost:8766':'https://redmi-files.tail524785.ts.net:8443/api/pdr';
 var st=app.st,e=app.e,me=null,timer=0,busy=null,again=false,state='',FIELDS=['bad','fx','done','tk','ls','sv','us','hist'];
 var get=function(k){try{return localStorage.getItem(k)}catch(x){return null}},put=function(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(x){}};
 try{me=JSON.parse(get('pdr1u'))}catch(x){}
 var MSG={wrong:'Неправильне ім’я або пароль.',name_taken:'Таке ім’я вже зайняте. Обери інше або увійди.',bad_name:'Ім’я: від 3 до 24 літер, цифр або знаків _ . - без пробілів.',bad_password:'Пароль має бути не коротший за 8 символів.',too_many:'Забагато спроб. Спробуй за 15 хвилин.',full:'Нових учнів поки не приймаємо: вільні місця закінчилися.',signed_out:'Вхід на цьому пристрої завершено. Увійди ще раз.',net:'Немає зв’язку із сервером. Перевір інтернет і спробуй ще раз. Без входу сайт працює як завжди.'};
 function call(path,body,token){
  var c=new AbortController(),t=setTimeout(function(){c.abort()},20000),h={'Content-Type':'application/json'};if(token)h.Authorization='Bearer '+token;
  return fetch(API+path,{method:'POST',headers:h,body:JSON.stringify(body||{}),signal:c.signal}).then(function(r){return r.json().then(function(b){if(!r.ok)throw{code:b.error||'server'};return b})}).catch(function(x){throw x&&typeof x.code==='string'?x:{code:'net'}}).finally(function(){clearTimeout(t)})}
 function text(x){if(x.code==='net'&&location.protocol==='file:')return'Вхід працює лише на сайті в інтернеті: dimonchikk.github.io/pdr';return MSG[x.code]||'Сталася помилка на сервері. Спробуй трохи пізніше.'}
 function take(m){FIELDS.forEach(function(k){st[k]=m[k]})}
 function wipe(){take(PDRSync.clean({}));app.save(true)}
 function chip(){var a=document.getElementById('acc');a.textContent=me?me.n:'Увійти';a.setAttribute('aria-label',me?'Мій акаунт: '+me.n:'Увійти')}
 // Відправити прогрес і забрати те, що назбиралося на інших пристроях
 function sync(){
  clearTimeout(timer);if(!me)return Promise.resolve();if(busy){again=true;return busy}
  var who=me,s={cat:'B'};FIELDS.forEach(function(k){s[k]=st[k]});state='Зберігаю…';status();
  busy=call('/sync',{state:s},who.t).then(function(r){if(me!==who)return;take(PDRSync.merge(st,r.state));app.save(true);state='Збережено в акаунті о '+new Date().toLocaleTimeString('uk',{hour:'2-digit',minute:'2-digit'})},
   function(x){if(x.code==='signed_out'&&me===who){me=null;put('pdr1u',null);chip()}state='Не вдалося зберегти в акаунті. '+text(x);throw x}).finally(function(){busy=null;status();if(again){again=false;later(500)}});
  return busy}
 function later(ms){if(!me)return;clearTimeout(timer);timer=setTimeout(function(){sync().catch(function(){})},ms||5000)}
 function status(){var x=document.getElementById('sy');if(x)x.textContent=state}
 function login(mode,band){
  if(me)return account(band);var reg=mode==='new';band(reg?'green':'blue',reg?'Створити акаунт':'Увійти','Акаунт безкоштовний. Він зберігає твої результати, щоб бачити їх на телефоні, планшеті й комп’ютері.');
  app.view.innerHTML='<div class="form"><form id="fm"><label>Ім’я в акаунті<input id="un" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required></label><label>Пароль<input id="pw" name="password" type="password" autocomplete="'+(reg?'new-password':'current-password')+'" minlength="8" maxlength="200" required></label>'+(reg?'<p class="mute">Щонайменше 8 символів. Відновити пароль не можна, бо пошту ми не питаємо, тому запиши його.</p>':'')+'<p id="er" role="alert"></p><div class="row"><button id="sb" class="big">'+(reg?'Створити':'Увійти')+'</button><a class="btn alt big" href="#login'+(reg?'':'-new')+'">'+(reg?'Я вже маю акаунт':'Створити акаунт')+'</a></div></form><p class="mute">Одним акаунтом можна користуватися на 3 пристроях. Вхід на четвертому завершить найдавніший.</p><p class="mute">На сервері автора сайту лежать лише ім’я, зашифрований пароль і результати навчання. Справжнє прізвище не пиши. Акаунт можна будь-коли видалити.</p></div>';
  document.getElementById('fm').onsubmit=function(ev){ev.preventDefault();var b=document.getElementById('sb'),er=document.getElementById('er'),n=document.getElementById('un').value.trim(),p=document.getElementById('pw').value;
   if(!/^[\p{L}\p{N}_.\-]{3,24}$/u.test(n.normalize('NFC'))){er.textContent=MSG.bad_name;return}
   b.disabled=true;er.textContent='';
   call(reg?'/register':'/login',{name:n,password:p}).then(function(r){
    var o=get('pdr1o');if(o&&o!==r.name){wipe()} // прогрес іншого учня не змішуємо
    me={n:r.name,t:r.token};put('pdr1u',JSON.stringify(me));put('pdr1o',r.name);chip();
    return sync().catch(function(){}).then(function(){if(/^#login/.test(location.hash))location.hash='#stats'})
   },function(x){er.textContent=text(x);b.disabled=false})}}
 function account(band){band('blue',e(me.n),'Налаштування акаунта');
  app.view.innerHTML='<div class="form"><p id="sy" class="row" role="status"></p><div class="row"><a class="btn" href="#stats">Мій кабінет</a><button class="alt" id="lo">Вийти</button></div><p id="er" role="alert"></p><details><summary>Видалити акаунт</summary><p>Акаунт і всі результати зникнуть із сервера назавжди. Прогрес у цьому браузері теж буде стерто.</p><form id="fm"><input type="text" name="username" autocomplete="username" value="'+e(me.n)+'" hidden><label>Пароль<input id="pw" type="password" autocomplete="current-password" required></label><div class="row"><button class="bad">Видалити назавжди</button></div></form></details></div>';
  status();var er=document.getElementById('er'),off=function(){me=null;put('pdr1u',null);put('pdr1o',null);wipe();state='';chip();location.hash='#home'};
  document.getElementById('lo').onclick=function(ev){var b=ev.currentTarget,t=me.t;b.disabled=true;er.textContent='';(busy||Promise.resolve()).catch(function(){}).then(function(){again=false;return sync()}).then(function(){call('/logout',{},t).catch(function(){});off()},function(x){if(!me){app.refresh();return}er.textContent='Не вийшло зберегти результати перед виходом, тому вихід скасовано. '+text(x);b.disabled=false})};
  document.getElementById('fm').onsubmit=function(ev){ev.preventDefault();er.textContent='';call('/delete',{password:document.getElementById('pw').value},me.t).then(off,function(x){er.textContent=x.code==='wrong'?'Неправильний пароль. Акаунт не видалено.':text(x)})}}
 var KN={exam:'Іспит',ticket:'Білет',topic:'Тема',lesson:'Урок',mistakes:'Помилки',marathon:'Марафон','new':'Нові для тебе',hard:'Складні питання',saved:'Збережені питання'};
 function tname(k){return/^\d/.test(k)?k+'. '+app.top[k].t:app.top[k].t}
 // Спроби інших категорій зі старої версії сайту лишаються в акаунті, але тут не показуємо
 function mine(){return st.hist.filter(function(h){return h.k==='exam'?h.c==='B':h.k==='ticket'||h.k==='learn'?h.x.charAt(0)==='B':h.k==='topic'?app.top[h.x]||app.top[app.topicOf(h.x)]:h.k==='lesson'?app.lessons.some(function(l){return l.id===h.x}):true})}
 function name(h){return h.k==='learn'?'Білет '+h.x.slice(1)+' без часу':h.k==='ticket'?'Білет '+h.x.slice(1):h.k==='exam'?'Іспит':h.k==='topic'?tname(app.top[h.x]?h.x:app.topicOf(h.x)):h.k==='lesson'?'Урок: '+((app.lessons.find(function(l){return l.id===h.x})||{}).t||h.x):KN[h.k]}
 function when(t){return new Date(t).toLocaleString('uk',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
 function dur(s){return s<60?s+' с':s<3600?Math.floor(s/60)+' хв':(s/3600).toFixed(1).replace('.',',')+' год'}
 function sum(){var r={n:0,ok:0,s:0,ex:0,pass:0,sec:{}};mine().forEach(function(h){r.n+=h.n;r.ok+=h.ok;r.s+=h.s;if(h.k==='exam'||h.k==='ticket'){r.ex++;if(h.n-h.ok<3)r.pass++}Object.keys(h.r).forEach(function(s){var k=app.topicOf(s),a=r.sec[k]=r.sec[k]||[0,0];a[0]+=h.r[s][0];a[1]+=h.r[s][1]})});var D={},d=new Date(),k=function(x){return x.getFullYear()+'-'+x.getMonth()+'-'+x.getDate()};st.hist.forEach(function(h){D[k(new Date(h.t))]=1});r.days=0;if(!D[k(d)])d.setDate(d.getDate()-1);while(D[k(d)]){r.days++;d.setDate(d.getDate()-1)}return r}
 function tiles(){var r=sum();return'<div class="nums c"><div><b>'+app.cnt(st.done)+'</b>з '+app.total+' питань знаєш</div><div><b>'+(r.ex?r.pass+' з '+r.ex:'0')+'</b>іспитів і білетів складено</div><div><b>'+(r.n?Math.round(r.ok/r.n*100)+'%':'0%')+'</b>правильних відповідей</div><div><b>'+r.days+'</b>'+app.num(r.days,'день','дні','днів')+' поспіль</div><div><b>'+dur(r.s)+'</b>за тестами</div></div>'}
 function invite(){return me?'':'<div class="call mint"><div><h2>Збережи свої результати</h2><p>Зараз вони лише в цьому браузері. З безкоштовним акаунтом вони будуть на всіх твоїх пристроях.</p></div><div class="row"><a class="btn big k" href="#login-new">Створити акаунт</a><a class="btn big" href="#login" style="background:none;color:inherit;border-color:currentColor">Увійти</a></div></div>'}
 // Без інтернету: сам сайт зберігає sw.js, тут докачуємо всі малюнки
 function offline(){return'<div class="call sky"><div><h2>Навчання без інтернету</h2><p id="ot">'+(window.caches&&location.protocol==='https:'?'Збережи сайт на цей пристрій, і він працюватиме навіть під час відключень світла. Потрібно близько 20 МБ.':'Збереження для роботи без інтернету доступне на сайті dimonchikk.github.io/pdr')+'</p></div>'+(window.caches&&location.protocol==='https:'?'<div class="row"><button class="btn big k" id="of">Зберегти на пристрій</button></div>':'')+'</div>'}
 function wire(){var b=document.getElementById('of'),t=document.getElementById('ot');if(!b)return;
  var urls=app.images.map(function(n){return'img/'+n+'.webp'});
  var missing=function(c){return c.keys().then(function(ks){var h={};ks.forEach(function(k){h[k.url]=1});return urls.filter(function(u){return!h[new URL(u,location.href).href]})})};
  var ready=function(){t.textContent='Готово: усе збережено, сайт працює без інтернету на цьому пристрої. Відкривай його за тією самою адресою.';b.hidden=true};
  caches.open('pdr-img-1').then(function(c){
   missing(c).then(function(m){if(!m.length&&navigator.serviceWorker&&navigator.serviceWorker.controller)ready()});
   b.onclick=function(){b.disabled=true;if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
    missing(c).then(function(m){var all=urls.length,n=all-m.length,show=function(){t.textContent='Зберігаю: '+Math.round(n/all*100)+'%'};show();
     var next=function(){var u=m.shift();return u?c.add(u).then(function(){n++;show();return next()}):Promise.resolve()};
     return Promise.all([next(),next(),next(),next()])}).then(function(){var f=document.getElementById('fonts').href;return fetch(f).then(function(r){return r.text()}).then(function(x){return Promise.all((x.match(/https:[^)]+/g)||[]).map(function(u){return fetch(u)}))}).catch(function(){})})
    .then(function(){return Promise.race([navigator.serviceWorker?navigator.serviceWorker.ready:Promise.reject('sw'),new Promise(function(_,no){setTimeout(function(){no('sw')},15000)})])}).then(ready,function(x){t.textContent=x==='sw'?'Цей браузер не вміє відкривати сайти без інтернету. Відкрий сайт у Chrome, Safari або Firefox.':'Не все вдалося зберегти. Перевір інтернет і місце на пристрої та натисни ще раз: продовжимо з того самого місця.';b.disabled=false})}},function(){b.hidden=true;t.textContent='Цей браузер не дозволяє зберігати сайт. Спробуй звичайний режим, не приватний.'})}
 function chart(L){
  return'<h2>Останні іспити й білети</h2><p class="mute">Правильних відповідей із 20. Щоб скласти, треба щонайменше 18.</p><div class="ch" role="group" aria-label="Стовпчики результатів, від давнішого до новішого">'+[0,10,20].map(function(v){return'<i style="bottom:'+v*5+'%"><span>'+v+'</span></i>'}).join('')+'<div class="bars">'+L.map(function(h,i){return'<button type="button" data-i="'+i+'" aria-label="'+e(name(h)+', '+when(h.t)+': '+h.ok+' з '+h.n+(h.n-h.ok<3?', складено':', не складено'))+'"><span style="height:'+Math.max(1,h.ok/h.n*100)+'%">'+(i===L.length-1?'<em>'+h.ok+'</em>':'')+'</span></button>'}).join('')+'</div><u><span>18</span></u></div><p class="tip" id="tip" aria-live="polite"></p>'}
 function stats(band){
  var M=mine(),H=M.slice().reverse(),r=sum(),L=M.filter(function(h){return h.k==='exam'||h.k==='ticket'}).slice(-20),
   W=Object.keys(r.sec).filter(function(k){return app.top[k]&&r.sec[k][1]>=5&&r.sec[k][0]<r.sec[k][1]}).map(function(k){return[k,r.sec[k][0],r.sec[k][1],r.sec[k][0]/r.sec[k][1]]}).sort(function(a,b){return a[3]-b[3]}).slice(0,8),all=false;
  band('violet',me?'Кабінет: '+e(me.n):'Мій кабінет','Твої результати, слабкі теми й історія тестів.');
  app.view.innerHTML=(me?'<div class="row"><span class="mute" id="sy" role="status"></span><a class="btn alt" href="#login">Акаунт і вихід</a></div>':invite())+(H.length?tiles():'<h2>Тут з’являться твої результати</h2><p>Пройди перший тест, і ми покажемо, що ти вже знаєш.</p><a class="btn big" href="#tests">До тестів</a>')+(L.length?chart(L):'')+
   (H.length?'<h2>Що варто підтягнути</h2>'+(W.length?'<div class="wk">'+W.map(function(w){var p=Math.round(w[3]*100);return'<a href="#topics-'+w[0]+'"><span>'+e(tname(w[0]))+'</span><b>'+p+'%</b><span class="mt"><i style="width:'+p+'%"></i></span><small class="mute">Правильно '+w[1]+' з '+w[2]+'</small></a>'}).join('')+'</div>':'<p>Слабких тем поки не видно. Тема з’явиться тут, коли в ній буде щонайменше 5 відповідей і хоч одна помилка.</p>')+'<h2>Прогрес за темами</h2><details class="rd"><summary>Показати всі теми</summary><div class="wk">'+Object.keys(app.top).filter(function(k){return/^\d/.test(k)||k===st.cat}).map(function(k){var Lq=app.ofSec(app.top[k].s),d=app.known(Lq),p=Math.round(d/Lq.length*100);return'<a href="#topics-'+k+'"><span>'+e(tname(k))+'</span><b>'+p+'%</b><span class="mt"><i style="width:'+p+'%"></i></span><small class="mute">Знаєш '+d+' з '+Lq.length+'</small></a>'}).join('')+'</div></details><h2>Історія</h2><div class="tb"><table><thead><tr><th>Коли</th><th>Що</th><th>Результат</th><th>Час</th></tr></thead><tbody id="hs"></tbody></table></div><div class="row" id="mr"></div>':'')+offline();wire();
  status();
  var rows=function(){document.getElementById('hs').innerHTML=(all?H:H.slice(0,15)).map(function(h){var x=h.k==='exam'||h.k==='ticket';return'<tr><td>'+when(h.t).replace(', ','<br>')+'</td><td>'+e(name(h))+'</td><td><b>'+h.ok+' з '+h.n+'</b>'+(x?(h.n-h.ok<3?'<br>Складено':'<br>Не складено'):'')+'</td><td>'+dur(h.s)+'</td></tr>'}).join('');document.getElementById('mr').innerHTML=!all&&H.length>15?'<button class="alt" id="al">Показати всі '+H.length+'</button>':'';var b=document.getElementById('al');if(b)b.onclick=function(){all=true;rows()}};
  if(H.length)rows();
  var tip=document.getElementById('tip');if(tip){var show=function(i){var h=L[i];tip.innerHTML='<b>'+h.ok+' з '+h.n+(h.n-h.ok<3?', складено':', не складено')+'</b> '+e(name(h))+', '+when(h.t);app.view.querySelectorAll('.bars button').forEach(function(b,k){b.classList.toggle('on',k===i)})};
   app.view.querySelectorAll('.bars button').forEach(function(b,i){b.onmouseenter=b.onfocus=b.onclick=function(){show(i)}});show(L.length-1)}}
 chip();
 return{sum:sum,login:login,stats:stats,tiles:tiles,invite:invite,sync:sync,later:later,name:function(){return me&&me.n}}}
