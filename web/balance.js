// Phone history is only held in memory. A saved profile has the chosen average and rules.
let snapshot=null, usageTicket=0, queuedPlan=false, pendingAverage=false, appSpent={};
const hasUsage=()=>!!native?.usageAllowed?.();
function loadApps(){
 if(native)apps=JSON.parse(native.apps());
 appSpent=native?JSON.parse(native.appUsage?.()||"{}"):state.spent||{};
}
function fetchUsage(){
 const id=++usageTicket;
 if(!hasUsage()){
  snapshot=null;
  if(setup?.step===5)$("#app-picks").innerHTML=appPicks();
  return;
 }
 native.loadUsage(id);
}
function receiveUsage(id,raw){
 if(id!==usageTicket||!hasUsage())return;
 snapshot=JSON.parse(raw);
 if(setup){
  if(setup.step===0){
   if(pendingAverage&&snapshot.average)applyAverage();
   pendingAverage=false;
   $("#usage-prompt").innerHTML=usagePrompt();
  }
  if(setup.step===5)$("#app-picks").innerHTML=appPicks();
  if(setup.step===7)updatePermissionButtons();
 }else if(page==="focus"){
   if($("#phone-summary"))$("#phone-summary").innerHTML=phoneSummary();
   if($("#phone-week"))$("#phone-week").innerHTML=phoneWeek();
   refreshAppRows();
 }else if(page==="today"&&$("#phone-today"))$("#phone-today").textContent=phoneToday();
}
function phoneToday(){
 return snapshot?.today!=null?span(snapshot.today)+" in apps today":"";
}
function averageTitle(){
 return snapshot?.days?span(snapshot.average)+" daily average · "+snapshot.days+" prior "+(snapshot.days===1?"day":"days"):"";
}
function usagePrompt(){
 if(!native)return "";
 if(!hasUsage())return btn("usage",icon("clock",18)+"Use my phone’s screen time","soft wide");
 if(!snapshot)return '<small>Reading your phone’s activity…</small>';
 if(!snapshot.days)return '<small>No previous days available yet. Enter an estimate below.</small>';
 return `<div class="row usage-offer"><small>${averageTitle()}</small>${btn("useAverage",setup.imported?"Applied "+icon("check",15):"Use average","link")}</div>`;
}
function applyAverage(){
 if(!snapshot?.days||setup?.step!==0)return;
 const mins=Math.min(1440,Math.round(snapshot.average/60000));
 setup.hours=Math.floor(mins/60);setup.minutes=mins%60;setup.imported=true;
 $("#setup-hours").value=setup.hours;$("#setup-minutes").value=setup.minutes;
 $(".setup-error").textContent="";saveDraft();
 $("#usage-prompt").innerHTML=usagePrompt();
}
function usageDialog(){
 popup("See your screen time",`<p>With Usage access, Closer estimates time in the foreground for today and up to seven previous days. It uses app names and timestamps to show your top apps and daily average.</p>
 <p>Phone activity stays on this device. Your chosen average and limits are saved. Closer keeps daily session totals and today’s entertainment time for apps with limits.</p>
 <p>Choose Closer in Android’s Usage access settings. You can turn access off there anytime or use an estimate instead.</p>
 ${native?btn("grantUsage","Open usage settings","primary wide"):""}${btn("close","Go back","rest")}`);
}
const ruleFor=a=>(setup?.rules||state.apps)[a.id]??a.category;
const caps=()=>setup?.caps||state.caps;
const todayMs=a=>snapshot?.apps?.[a.id]?.[0]||0;
const totalMs=a=>snapshot?.apps?.[a.id]?.[1]||0;
function topApps(){
 return apps.filter(a=>totalMs(a)>0).sort((a,b)=>totalMs(b)-totalMs(a)).slice(0,3);
}
function suggestedApps(){
 const use=setup?.uses||[];
 const rank=a=>/^(youtube|chatgpt)$/i.test(a.name)?0:
   (use.includes(0)&&ruleFor(a)===2)||(use.includes(3)&&/game/i.test(a.name))?1:
   ruleFor(a)===1?2:ruleFor(a)===2?3:4;
 return [...apps].sort((a,b)=>rank(a)-rank(b));
}
function featuredApps(){
 const list=[...topApps(),...suggestedApps()];
 return [...new Set(list)].slice(0,3);
}
const appIcons=new Map();
function appBadge(a){
 if(!$("#browse-results")&&native?.appIcon&&!appIcons.has(a.id))appIcons.set(a.id,native.appIcon(a.id));
 const png=appIcons.get(a.id);
 if(png)return `<img alt="" class="app-badge" src="data:image/png;base64,${png}">`;
 const letter=Array.from(a.name.trim())[0]||"•";
 return `<span class="app-badge type-${ruleFor(a)}" aria-hidden="true">${esc(letter)}</span>`;
}
function appInfo(a){
 const cap=caps()[a.id];
 const detail=ruleFor(a)===0?"Free":cap?cap+" min cap":"Shared time";
 return `${appBadge(a)}<span class="app-label"><b>${esc(a.name)}</b><small>${groups[ruleFor(a)]} · ${detail}</small></span>`;
}
function appPick(a){
 const recorded=snapshot?.apps;
 const duration=recorded?`<small class="app-time">${span(todayMs(a))}<br>today</small>`:"";
 return btn("tune:"+a.id,appInfo(a)+duration+icon("right",16),"app-pick");
}
function appPicks(){
 const top=topApps(),selected=top.length?top:featuredApps();
 const more=apps.filter(a=>!selected.includes(a)&&(caps()[a.id]||/^(youtube|chatgpt)$/i.test(a.name)));
 return `<div class="row"><b>${top.length?"Most used recently":native?"Suggested apps":"Example apps"}</b>${btn("browseApps","All apps "+icon("right",16),"link")}</div>
 <div class="app-bundle">${selected.map(appPick).join("")||"<p>No apps found yet.</p>"}</div>
 ${more.length?`<div class="mini-picks">${more.map(a=>btn("tune:"+a.id,esc(a.name)+(caps()[a.id]?" · "+caps()[a.id]+"m":""),"soft")).join("")}</div>`:""}
 <small>${top.length?"Ranked over available days, including today. ":""}Only entertainment counts toward a cap. Useful apps stay free.</small>
 <div class="free-bible">${icon("bible",18)} Bible · All 66 books are always free</div>`;
}
function phoneSummary(){
 if(!native)return "";
 const data=snapshot?.apps;
 return `<section class="box phone-box"><div class="row"><h2>Phone activity</h2>${btn("usage",hasUsage()?"Manage":"Set up","soft")}</div>
 ${data?`<strong>${phoneToday()}</strong><div>${averageTitle()}</div>
 <p>Estimated foreground time. Android’s totals can differ. Your most used apps are ranked across the available days.</p>
 ${topApps().map(appPick).join("")}`:`<p>${hasUsage()?(snapshot?.unavailable?"Android hasn’t returned your activity yet.":"Reading your activity…"):"Allow Usage access to see total phone time, your daily average and your three most used apps."}</p>`}</section>`;
}
function browseApps(){
 popup("Choose an app",`<label class="search">${icon("search")}<input id="app-query" type="search" placeholder="Search your apps" aria-label="Search your apps"></label><div id="browse-results"></div>${btn("close","Done","rest")}`);
 browseResults("");
}
function browseResults(value){
 $("#browse-results").innerHTML=apps.filter(a=>a.name.toLowerCase().includes(value.toLowerCase())).map(appPick).join("")||"<p>No matching apps.</p>";
}
function tuneApp(id){
 const a=apps.find(a=>a.id===id);
 if(!a)return;
 const cat=ruleFor(a),cap=caps()[a.id];
 popup(esc(a.name),`${snapshot?.apps?`<p>${span(todayMs(a))} today · ${span(totalMs(a))} across available days</p>`:""}
 <label>How do you use this app?<select id="app-kind">${groups.map((g,i)=>`<option value="${i}" ${i===cat?"selected":""}>${g}</option>`).join("")}</select></label>
 <div id="cap-editor" ${cat===0?"hidden":""}><p>For entertainment, the smaller of this limit and your remaining daily allowance applies. Leave blank to share the full allowance.</p>
 <label>Daily entertainment minutes<input id="app-cap" type="number" min="1" max="1440" inputmode="numeric" value="${cap||""}" placeholder="Shared allowance"></label>
 <div class="mini-picks">${[10,15,30,60].map(m=>btn("setCap:"+m,m+"m","soft")).join("")}${btn("setCap","Shared","soft")}</div></div>
 <p id="kind-info">${categoryInfo(cat)}</p>
 ${btn("saveApp:"+id,"Save choice","primary wide")}${btn("close","Cancel","rest")}`);
}
function categoryInfo(cat){
 return ["Opens freely, without check-ins.","Choose an intention each time. Faith, study and personal tasks stay free.","A check-in starts an entertainment session."][cat];
}
function refreshAppRows(){
 if($("#apps"))$("#apps").innerHTML=appList(appSearch);
}
function saveApp(id){
 const cat=Number($("#app-kind").value),input=$("#app-cap");
 if(cat&&input.value&&!input.reportValidity())return;
 if(!setup&&state.session?.name===id)endSession();
 const rules=setup?.rules||state.apps;
 rules[id]=cat;
 if(!cat||!input.value)delete caps()[id];else caps()[id]=input.valueAsNumber;
 modal.close();
 if(setup){saveDraft();$("#app-picks").innerHTML=appPicks();}
 else {config();rerender()}
}
document.addEventListener("input",e=>{
 if(e.target.id==="app-query")browseResults(e.target.value);
});
document.addEventListener("change",e=>{
 if(e.target.id==="app-kind"){
   $("#cap-editor").hidden=e.target.value==="0";
   $("#kind-info").textContent=categoryInfo(Number(e.target.value));
 }
});
function previewLeft(id){
 sync();
 const cap=state.caps[id];
 return cap?Math.min(left(),Math.max(0,cap*60000-(state.spent[id]||0))):left();
}

let balanceSection="summary",appSearch="",cappedOnly=false;
function selectBalance(id){
 balanceSection=id;
 render();
 scrollTo(0,0);
}
function phoneWeek(){
 if(!Array.isArray(snapshot?.timeline)||reportWeek)return "";
 const week=snapshot.timeline.slice(-7);
 const max=Math.max(...week,1);
 return `<section class="box phone-week"><div class="row"><h2>Time in apps</h2>${icon("focus")}</div>
 <small>Past seven days, including today</small>
 <div class="column-chart">${week.map((ms,index)=>{
   const day=new Date(keyAt(index-6)+"T12:00:00").toLocaleDateString("en",{weekday:"short"});
   return `<button data-act="inspectTime:${index}" aria-pressed="${index===6}" aria-label="${day}, ${ms?span(ms):"no data"}"><i><span style="height:${ms?Math.max(3,100*ms/max):0}%"></span></i>${day}</button>`;
 }).join("")}</div>
 <div id="inspect-day" class="row" aria-live="polite">${inspectDay(6)}</div>
 <p>Estimated from Android activity. Missing days are left blank.</p></section>`;
}
function inspectDay(i){
 const when=new Date(keyAt(i-6)+"T12:00:00").toLocaleDateString("en",{weekday:"long",month:"short",day:"numeric"});
 const ms=snapshot.timeline.slice(-7)[i];
 return `<span>${when}</span><b>${ms?span(ms):"No data"}</b>`;
}
function focus(){
 loadApps();
 const headerBlock=header("Screen time","Daily balance")+
  switcher([["summary","Overview"],["apps","App limits"],["week","Weekly"]],balanceSection,"balance","Screen time views")+
  '<div id="active"></div>';
 if(balanceSection==="week")return headerBlock+'<div id="phone-week">'+phoneWeek()+'</div>'+weekly();
 const on=native?.enabled();
 const service=native?`<section class="panel info service-banner"><div class="row"><span>${icon(on?"check":"focus",19)} ${on?"Check-ins on":"Check-ins off"}</span>${btn("access",on?"Manage":"Set up","link")}</div>${on?"":"<small>Turn on check-ins to apply limits outside Closer.</small>"}</section>`:
   '<section class="panel info service-banner"><b>Desktop preview</b><small>Use Try under App limits to test a timed session. Keep this tab open for check-ins.</small></section>';
 if(balanceSection==="apps")return headerBlock+service+`<h2 class="section-title">Your apps</h2>
 <p>Tap a name to set an entertainment limit. Useful apps open freely. Mixed apps ask your intention first.</p>
 ${searchField("filter","Find an app",appSearch)}
 ${switcher([["all","All apps"],["capped","With limits"]],cappedOnly?"capped":"all","appFilter","Filter apps")}
 <section class="box" id="apps">${appList(appSearch)}</section>${btn("reset","Restore suggested categories","rest")}`;
 return headerBlock+`<section class="box allowance">
 <div class="journey"><div class="ring"><div>${icon("focus",30)}</div></div><div class="grow"><h2 class="remaining"></h2><div class="muted">${state.limit} min of entertainment per day</div></div>${btn("budget","Edit","soft")}</div>
 <div class="line"></div><div class="row"><h3>Accountability</h3>${btn("mode",state.mode+icon("down",16),"soft")}</div>
 <p>${["Take five extra minutes after a reminder.","Pause for 15 seconds before taking extra time.","Stop when the allowance runs out."][modes.indexOf(state.mode)]} Resets at midnight.</p></section>
 ${service}<div id="phone-summary">${phoneSummary()}</div>${controls()}`;
}
