var KEY="strive.data.v2", OLD="strive.tasks.v1", tasks=[], habits=[], exams=[], fin=[], ts=0, filter="today";
function load(){try{var d=JSON.parse(localStorage.getItem(KEY)||"null");
  if(d){tasks=d.tasks||[];habits=d.habits||[];exams=d.exams||[];fin=d.fin||[];ts=d.ts||0}
  else tasks=JSON.parse(localStorage.getItem(OLD)||"[]")}catch(e){}}
function snap(){return {tasks:tasks,habits:habits,exams:exams,fin:fin,ts:ts}}
function save(){ts=Date.now();try{localStorage.setItem(KEY,JSON.stringify(snap()))}catch(e){}push()}
function $(id){return document.getElementById(id)}
function pad(n){return String(n).padStart(2,"0")}
function dstr(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function dueMs(t){if(!t.date)return null;return new Date(t.date+"T"+(t.time||"23:59")).getTime()}
function fmt(t){
  if(!t.date)return "Без срока";
  var today=dstr(new Date()),tom=dstr(new Date(Date.now()+864e5)),d=t.date;
  var w=d===today?"Сегодня":d===tom?"Завтра":d.split("-").reverse().join(".");
  return w+(t.time?", "+t.time:"");
}
function isToday(t){return !t.date||t.date<=dstr(new Date())}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

function render(){
  var tt=tasks.filter(isToday), dn=tt.filter(function(t){return t.done}).length;
  var p=tt.length?Math.round(dn/tt.length*100):0;
  $("pct").textContent=p+"%"; $("fill").style.width=p+"%";
  var items=tasks.filter(function(t){
    return filter==="done"?t.done:filter==="today"?(isToday(t)&&!t.done):!t.done;
  }).sort(function(a,b){return (dueMs(a)||9e15)-(dueMs(b)||9e15)});
  var ul=$("list");
  if(!items.length){
    ul.innerHTML='<div class="empty">'+(filter==="done"?"Пока ничего не выполнено.":filter==="today"?"На сегодня задач нет. Добавь первую выше.":"Список пуст.")+"</div>";
    return;
  }
  ul.innerHTML=items.map(function(t){
    var late=!t.done&&dueMs(t)&&dueMs(t)<Date.now();
    return '<li class="'+(t.done?"done ":"")+(late?"late":"")+'" data-id="'+t.id+'">'
    +'<button class="chk" data-a="chk" aria-label="Отметить выполненной">'+(t.done?"✓":"")+'</button>'
    +'<div class="body"><div class="t">'+esc(t.title)+'</div><div class="m">'+fmt(t)
    +(t.rep?" · повтор":"")+(late?" · просрочено":"")+'</div></div>'
    +'<button class="del" data-a="del" aria-label="Удалить">×</button></li>';
  }).join("");
}

$("f").addEventListener("submit",function(e){
  e.preventDefault();
  var title=$("title").value.trim(); if(!title)return;
  var date=$("date").value, time=$("time").value, rem=+$("rem").value;
  if(time&&!date)date=dstr(new Date());
  tasks.push({id:Date.now()+"",title:title,date:date,time:time,rem:rem,rep:$("rep").value,done:false,fired:false});
  save(); $("f").reset(); render();
  if(rem>=0&&date)askPerm();
});

$("list").addEventListener("click",function(e){
  var b=e.target.closest("button"); if(!b)return;
  var id=b.closest("li").dataset.id, t=tasks.find(function(x){return x.id===id});
  if(b.dataset.a==="del")tasks=tasks.filter(function(x){return x.id!==id});
  if(b.dataset.a==="chk"&&t){
    t.done=!t.done;
    if(t.done&&t.rep&&t.date){
      var d=new Date(t.date+"T00:00"); d.setDate(d.getDate()+(t.rep==="d"?1:7));
      tasks.push({id:Date.now()+"",title:t.title,date:dstr(d),time:t.time,rem:t.rem,rep:t.rep,done:false,fired:false});
    }
  }
  save(); render();
});

$("tabs").addEventListener("click",function(e){
  var b=e.target.closest("button"); if(!b)return;
  filter=b.dataset.f;
  [].forEach.call($("tabs").children,function(x){x.classList.toggle("on",x===b)});
  render();
});

function beep(){
  try{var c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();
  o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.value=.15;o.start();o.stop(c.currentTime+.4)}catch(e){}
}
function toast(msg){
  var t=$("toast"); t.innerHTML="<div>"+esc(msg)+'</div><button type="button">Понятно</button>';
  t.style.display="block"; t.querySelector("button").onclick=function(){t.style.display="none"};
}
function askPerm(){
  try{if("Notification" in window&&Notification.permission==="default")Notification.requestPermission().then(permInfo)}catch(e){}
}
function permInfo(){
  var s="";
  try{s="Notification" in window?(Notification.permission==="granted"?"Уведомления включены":"Уведомления выключены"):"Уведомления не поддерживаются"}catch(e){}
  $("perm").textContent=s;
}
function check(){
  var now=Date.now(), ch=false;
  tasks.forEach(function(t){
    var d=dueMs(t);
    if(t.done||t.fired||t.rem<0||!d||!t.date)return;
    if(now>=d-t.rem*60000){
      t.fired=true; ch=true;
      var msg=(t.rem?"Скоро: ":"Пора: ")+t.title;
      toast(msg); beep();
      try{if("Notification" in window&&Notification.permission==="granted")new Notification("Strive",{body:msg})}catch(e){}
      try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}
    }
  });
  if(ch){save();render()}
}

$("theme").onclick=function(){
  var r=document.documentElement, dark=r.dataset.theme?r.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme=dark?"light":"dark";
};

load(); render(); permInfo(); check();
setInterval(check,15000);
document.addEventListener("visibilitychange",function(){if(!document.hidden){check();render()}});

// Заставка: показываем один раз за сеанс, закрывается сама или по клику
(function(){
  var sp=$("splash"); if(!sp)return;
  var seen=false; try{seen=sessionStorage.getItem("strive.splash")==="1"}catch(e){}
  function close(){sp.classList.add("hide"); setTimeout(function(){sp.remove()},700)}
  if(seen){sp.remove();return}
  try{sessionStorage.setItem("strive.splash","1")}catch(e){}
  sp.addEventListener("click",close);
  setTimeout(close,2900);
})();

/* ===== Вкладки ===== */
$("nav").addEventListener("click",function(e){
  var b=e.target.closest("button"); if(!b)return;
  [].forEach.call($("nav").children,function(x){x.classList.toggle("on",x===b)});
  ["tasks","habits","fin","exams"].forEach(function(v){$("v-"+v).hidden=(v!==b.dataset.v)});
  renderAll();
});
function renderAll(){render();renderHabits();renderFin();renderExams()}

/* ===== Привычки ===== */
var WD=["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
function lastDays(n){var r=[];for(var i=n-1;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);r.push(d)}return r}
function streak(h){var s=0,d=new Date();if(h.days.indexOf(dstr(d))<0)d.setDate(d.getDate()-1);
  while(h.days.indexOf(dstr(d))>=0){s++;d.setDate(d.getDate()-1)}return s}
function renderHabits(){
  var el=$("hlist");
  if(!habits.length){el.innerHTML='<div class="empty">Добавь первую привычку, например «Читать 20 минут».</div>';return}
  el.innerHTML=habits.map(function(h){
    var st=streak(h);
    return '<li class="hab" data-id="'+h.id+'"><div class="body"><div class="t">'+esc(h.name)+'</div>'
    +'<div class="m">'+(st?"🔥 "+st+" дн. подряд":"Серии пока нет")+'</div><div class="days">'
    +lastDays(7).map(function(d){var k=dstr(d),on=h.days.indexOf(k)>=0;
      return '<button class="dy'+(on?" on":"")+'" data-a="day" data-d="'+k+'" aria-label="'+k+'"><span>'+WD[d.getDay()]+'</span>'+(on?"✓":d.getDate())+'</button>'}).join("")
    +'</div></div><button class="del" data-a="del" aria-label="Удалить">×</button></li>'}).join("");
}
$("hf").addEventListener("submit",function(e){
  e.preventDefault();var n=$("hname").value.trim();if(!n)return;
  habits.push({id:Date.now()+"",name:n,days:[]});save();$("hf").reset();renderHabits();
});
$("hlist").addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  var id=b.closest("li").dataset.id,h=habits.find(function(x){return x.id===id});
  if(b.dataset.a==="del")habits=habits.filter(function(x){return x.id!==id});
  if(b.dataset.a==="day"&&h){var i=h.days.indexOf(b.dataset.d);if(i<0)h.days.push(b.dataset.d);else h.days.splice(i,1)}
  save();renderHabits();
});

/* ===== Экзамены ===== */
function daysLeft(d){var x=new Date(d+"T00:00"),n=new Date();n.setHours(0,0,0,0);return Math.round((x-n)/864e5)}
function renderExams(){
  var el=$("elist"),list=exams.slice().sort(function(a,b){return a.date<b.date?-1:1});
  if(!list.length){el.innerHTML='<div class="empty">Добавь экзамен или дедлайн, и я посчитаю дни.</div>';return}
  el.innerHTML=list.map(function(x){
    var n=daysLeft(x.date),lab=n<0?"Уже прошёл":n===0?"Сегодня!":n===1?"Завтра":"Через "+n+" дн.";
    return '<li data-id="'+x.id+'"><div class="cd'+(n>=0&&n<=3?" hot":"")+(n<0?" past":"")+'"><b>'+(n<0?"✓":n)+'</b><span>'+(n<0?"прошёл":"дн.")+'</span></div>'
    +'<div class="body"><div class="t">'+esc(x.name)+'</div><div class="m">'+x.date.split("-").reverse().join(".")+" · "+lab+'</div></div>'
    +'<button class="del" data-a="del" aria-label="Удалить">×</button></li>'}).join("");
}
$("ef").addEventListener("submit",function(e){
  e.preventDefault();var n=$("ename").value.trim(),d=$("edate").value;if(!n||!d)return;
  exams.push({id:Date.now()+"",name:n,date:d});save();$("ef").reset();renderExams();
});
$("elist").addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  var id=b.closest("li").dataset.id;exams=exams.filter(function(x){return x.id!==id});save();renderExams();
});

/* ===== Финансы ===== */
var CUR=" ₽", MONTHS=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"],
  CATS={out:["Еда","Транспорт","Жильё","Учёба","Развлечения","Здоровье","Покупки","Другое"],in:["Стипендия","Зарплата","Подработка","Подарок","Другое"]},
  ftype="out", fmon=dstr(new Date()).slice(0,7);
function money(n){return (Math.round(n*100)/100).toLocaleString("ru-RU")+CUR}
function shiftMon(m,n){var p=m.split("-"),d=new Date(+p[0],+p[1]-1+n,1);return d.getFullYear()+"-"+pad(d.getMonth()+1)}
function monLabel(m){var p=m.split("-");return MONTHS[+p[1]-1]+" "+p[0]}
function sumBy(list,type){return list.filter(function(x){return x.type===type}).reduce(function(s,x){return s+x.amt},0)}
function fillCats(){$("fcat").innerHTML=CATS[ftype].map(function(c){return "<option>"+c+"</option>"}).join("")}
function renderFin(){
  $("fmon").textContent=monLabel(fmon);
  var list=fin.filter(function(x){return x.date.slice(0,7)===fmon});
  var inc=sumBy(list,"in"),exp=sumBy(list,"out"),bal=inc-exp;
  $("fsum").innerHTML=
    '<div class="fs"><span>Доходы</span><b class="pos">'+money(inc)+'</b></div>'
   +'<div class="fs"><span>Расходы</span><b class="neg">'+money(exp)+'</b></div>'
   +'<div class="fs"><span>Баланс</span><b class="'+(bal<0?"neg":"pos")+'">'+money(bal)+'</b></div>';
  var by={};list.forEach(function(x){if(x.type==="out")by[x.cat]=(by[x.cat]||0)+x.amt});
  var cats=Object.keys(by).sort(function(a,b){return by[b]-by[a]});
  $("fcats").innerHTML=cats.length?cats.map(function(c){var p=exp?Math.round(by[c]/exp*100):0;
    return '<div class="cat"><div class="ct"><span>'+esc(c)+'</span><span>'+money(by[c])+' · '+p+'%</span></div><div class="cb"><div style="width:'+p+'%"></div></div></div>'}).join("")
    :'<div class="empty">В этом месяце расходов нет.</div>';
  var ms=[];for(var i=5;i>=0;i--)ms.push(shiftMon(fmon,-i));
  var data=ms.map(function(m){var l=fin.filter(function(x){return x.date.slice(0,7)===m});return {m:m,i:sumBy(l,"in"),o:sumBy(l,"out")}});
  var mx=Math.max.apply(null,data.map(function(d){return Math.max(d.i,d.o)}).concat([1]));
  $("fchart").innerHTML=data.map(function(d){
    return '<div class="col'+(d.m===fmon?" cur":"")+'"><div class="bars"><i class="bi" style="height:'+Math.round(d.i/mx*100)+'%" title="'+money(d.i)+'"></i><i class="bo" style="height:'+Math.round(d.o/mx*100)+'%" title="'+money(d.o)+'"></i></div><span>'+MONTHS[+d.m.split("-")[1]-1].slice(0,3)+'</span></div>'}).join("")
    +'<div class="leg"><span><i class="bi"></i>Доходы</span><span><i class="bo"></i>Расходы</span></div>';
  var ops=list.slice().sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(a.id<b.id?1:-1)});
  $("flist").innerHTML=ops.length?ops.map(function(x){
    return '<li data-id="'+x.id+'"><div class="body"><div class="t">'+esc(x.cat)+(x.note?" · "+esc(x.note):"")+'</div><div class="m">'+x.date.split("-").reverse().join(".")+'</div></div>'
    +'<b class="'+(x.type==="in"?"pos":"neg")+'">'+(x.type==="in"?"+":"−")+money(x.amt)+'</b>'
    +'<button class="del" data-a="del" aria-label="Удалить">×</button></li>'}).join("")
    :'<div class="empty">Операций пока нет. Добавь первую выше.</div>';
}
$("ftype").addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  ftype=b.dataset.t;
  [].forEach.call($("ftype").children,function(x){x.classList.toggle("on",x===b)});
  fillCats();
});
$("fprev").onclick=function(){fmon=shiftMon(fmon,-1);renderFin()};
$("fnext").onclick=function(){fmon=shiftMon(fmon,1);renderFin()};
$("ff").addEventListener("submit",function(e){
  e.preventDefault();
  var amt=parseFloat($("famt").value),date=$("fdate").value;
  if(!(amt>0)||!date)return;
  fin.push({id:Date.now()+"",type:ftype,amt:amt,cat:$("fcat").value,note:$("fnote").value.trim(),date:date});
  fmon=date.slice(0,7);
  save();$("famt").value="";$("fnote").value="";renderFin();
});
$("flist").addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  var id=b.closest("li").dataset.id;fin=fin.filter(function(x){return x.id!==id});save();renderFin();
});
fillCats();$("fdate").value=dstr(new Date());

/* ===== Supabase: вход и синхронизация ===== */
var sb=null,user=null,pushT=null,skipped=false;
try{if(window.supabase&&window.STRIVE_CONFIG&&STRIVE_CONFIG.url.indexOf("http")===0)sb=supabase.createClient(STRIVE_CONFIG.url,STRIVE_CONFIG.key)}catch(e){}
function setSync(s){$("sync").textContent=s}
function showAuth(on){$("auth").style.display=on?"flex":"none"}
function push(){
  if(!sb||!user)return;
  clearTimeout(pushT);
  pushT=setTimeout(function(){
    sb.from("user_data").upsert({user_id:user.id,data:snap(),updated_at:new Date().toISOString()})
      .then(function(r){setSync(r.error?"Ошибка синхронизации":"Синхронизировано")});
  },800);
}
function pull(){
  setSync("Синхронизация…");
  sb.from("user_data").select("data").eq("user_id",user.id).maybeSingle().then(function(r){
    var d=r.data&&r.data.data;
    if(d&&(d.ts||0)>ts){tasks=d.tasks||[];habits=d.habits||[];exams=d.exams||[];fin=d.fin||[];ts=d.ts;
      try{localStorage.setItem(KEY,JSON.stringify(snap()))}catch(e){}setSync("Синхронизировано")}
    else push();
    renderAll();
  });
}
function authDo(kind){
  var em=$("em").value.trim(),pw=$("pw").value;
  if(!em||pw.length<6){$("amsg").textContent="Введи email и пароль от 6 символов";return}
  $("amsg").textContent="Подожди…";
  var p=kind==="up"?sb.auth.signUp({email:em,password:pw}):sb.auth.signInWithPassword({email:em,password:pw});
  p.then(function(r){
    if(r.error){$("amsg").textContent=r.error.message;return}
    if(!r.data.session)$("amsg").textContent="Подтверди email по письму, потом нажми «Войти»";
  });
}
function initAuth(){
  if(!sb){setSync(!window.supabase?"Без аккаунта: библиотека Supabase не загрузилась (интернет/блокировка)":"Без аккаунта: ключи не заполнены в config.js");return}
  $("accbtn").hidden=false;
  $("bin").onclick=function(){authDo("in")};
  $("bup").onclick=function(){authDo("up")};
  $("skip").onclick=function(){skipped=true;showAuth(false)};
  $("accbtn").onclick=function(){if(user)sb.auth.signOut();else showAuth(true)};
  sb.auth.onAuthStateChange(function(ev,s){
    user=(s&&s.user)||null;
    $("accbtn").textContent=user?"Выйти":"Войти";
    if(user){showAuth(false);pull()}
    else{setSync("Не выполнен вход");if(!skipped)showAuth(true)}
  });
}
renderAll();initAuth();
