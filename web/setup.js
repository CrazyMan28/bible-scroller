let setup=null, chapel=null, queuedVerse=false;
const phoneUses=["Social media","Messaging","Videos","Games","Work or study","Reading","Other"];
const goals=[
 ["Spend more time with God","Read today’s passage","daily","sun"],
 ["Understand the Bible","Begin the guide through Mark","read:MAR.1","bible"],
 ["Spend less time scrolling","Review your app categories","focus","focus"],
 ["Find a moment of peace","Explore verses about peace","topic:peace","leaf"],
];
const helpOptions=[
 ["Give me gentle reminders","I can take five extra minutes."],
 ["Make me pause","Wait 15 seconds before extending."],
 ["Hold me to my limit","No extra entertainment time."],
];
const questions=[
 ["How much screen time do you have?","Estimate your daily average, including work and entertainment. You can check Digital Wellbeing on your phone."],
 ["What do you do on your phone?","Choose all that apply. You can fine-tune the category for each app later."],
 ["How many years would you spend on your phone at this rate?",""],
 ["What do you want out of Closer?","Choose what matters most to you right now."],
 ["How can we help you get off your phone?","Choose what happens when your daily entertainment time runs out."],
 ["Choose your permissions","Both features are optional. You can read the entire Bible without granting access."],
];
function openDailyVerse(){if(setup)queuedVerse=true;else go("reader",daily());}
function startSetup(editing){
 hush();
 const draft=editing?null:state.setupDraft;
 setup={step:0,hours:3,minutes:30,years:80,uses:[],goal:null,
  ...state.profile,...draft,editing,limit:draft?.limit??state.limit,mode:draft?.mode??state.mode};
 document.body.classList.add("setting-up");
 $("aside").innerHTML="";
 $("main").innerHTML=`<div class="intro">
 <div class="intro-head row">${brand}${btn("welcome:skip",editing?"Cancel":"Skip setup","link")}</div>
 <div class="intro-grid">
 <div class="sky" aria-hidden="true"><div class="halo"></div><div class="sun-disc"></div><div class="island-shadow"></div><div class="model"></div></div>
 <div class="intro-form">
 <div class="measure"><div class="rail"></div><span></span></div>
 <div id="step-content"></div>
 </div></div></div>`;
 showStep();
 const scene=$('.model');
 function load(){
   if(!scene.isConnected)return;
   try {
     if(!window.WebGL2RenderingContext || !window.createChapel)throw Error("Static view");
     chapel=window.createChapel(scene);chapel.step(setup.step);
   } catch {
     scene.parentNode.classList.add('still');
     scene.innerHTML=ill("lake");landscapes();
   }
 }
 if(window.createChapel)load();
 else {
  const script=document.createElement("script");
  script.src="chapel.min.js";script.onload=load;script.onerror=load;document.head.appendChild(script);
 }
}
function saveDraft(){
 if(!setup.editing){state.setupDraft={...setup};persist()}
}
function setupChoice(id,title,sub,on,ico){
 return `<button class="pick" data-act="welcome:${id}" aria-pressed="${on}">${ico?icon(ico,22):''}<span>${title}${sub?'<small>'+sub+'</small>':''}</span><i>${icon("check",16)}</i></button>`;
}
function quantity(key,title,min,max){
 return `<label class="quantity"><input type="number" inputmode="numeric" min="${min}" max="${max}" required id="setup-${key}" data-field="${key}" value="${setup[key]}" aria-label="${title}"><span>${title}</span></label>`;
}
function lifetimeYears(hours,minutes,lifespan){return (hours*60+minutes)*lifespan/1440}
function updateEstimate(){
 const {hours,minutes,years}=setup;
 const n=lifetimeYears(hours,minutes,years);
 $("#life-value").textContent=(n>0&&n<.1?"Under 0.1":Number(n.toFixed(1)))+" "+(Number(n.toFixed(1))===1?"year":"years");
 $("#life-caption").textContent=`This estimate assumes ${hours} h ${minutes} min of phone use every day throughout a ${years}-year life.`;
 $(".lifetime i").style.width=(hours*60+minutes)/14.4+"%";
}
function stepBody(n){
 switch(n){
 case 0:return `<div class="time-entry">${quantity('hours','Hours',0,24)}<b>:</b>${quantity('minutes','Minutes',0,59)}</div>
 <div class="presets">${[1,2,4,6,8].map(h=>btn('welcome:h'+h,h+'h','suggest')).join('')}</div>`;
 case 1:return '<div class="pick-grid">'+phoneUses.map((title,i)=>setupChoice('u'+i,title,null,setup.uses.includes(i))).join('')+'</div>';
 case 2:return `<div class="life-box"><strong id="life-value" aria-live="polite"></strong><div class="lifetime"><i></i></div><div id="life-caption"></div></div><div class="row number-line"><label for="setup-years">Example lifespan</label>${quantity('years','Years',1,120)}</div>`;
 case 3:return goals.map(([title,,,glyph],i)=>setupChoice('g'+i,title,null,setup.goal===i,glyph)).join('');
 case 4:return helpOptions.map(([title,sub],i)=>setupChoice('m'+i,title,sub,setup.mode===modes[i])).join('')+
 `<div class="row number-line"><label for="setup-limit">Free entertainment per day</label>${quantity('limit','Minutes',1,1440)}</div>`;
 case 5:return `<div class="access-card"><div class="row"><h3>App check-ins</h3>${btn("access","Set up","soft")}</div>
 <p>Notice app switches and show timed reminders. Only your app choice and time are used.</p></div>
 <div class="access-card"><div class="row"><h3>Block YouTube Shorts</h3>${btn("shorts","Set up","soft")}</div>
 <p>Check for visible Shorts player controls in YouTube and go back when they appear.</p></div>
 <p class="access-info">${native?"Android opens Accessibility settings for each service. Return here after you make a choice.":"This preview cannot request Android access. Open Closer on Android for phone controls."}</p>`;
 }
}
function updatePermissionButtons(){
 if(setup?.step!==5)return;
 for(const [id,active] of [["access",native?.enabled()],["shorts",native?.shortsEnabled()]]){
  const b=$('.access-card [data-act="'+id+'"]');
  b.textContent=!native?"Details":active?"On · Manage":"Set up";
  b.setAttribute("aria-label",b.textContent+" "+(id==="access"?"app check-ins":"Shorts blocker"));
 }
}
function showStep(){
 const n=setup.step;
 const [title,help]=questions[n];
 $('.intro').dataset.step=n;
 $('.rail').innerHTML=questions.map((_,i)=>'<i class="'+(i<=n?'filled':'')+'"></i>').join('');
 $('.measure span').textContent=`${n+1} of ${questions.length}`;
 $('#step-content').innerHTML=`<div class="reveal"><h1 tabindex="-1">${title}</h1>${help?'<p>'+help+'</p>':''}
 <div class="answer">${stepBody(n)}</div>
 <div class="setup-error" role="alert"></div>
 <div class="advance">${n?btn("welcome:back",icon("back"),"soft","Previous question"):''}
 ${btn('welcome:next',(n===5?'Finish setup':'Continue')+icon('next',19),'primary')}</div>
 ${n===0?'<small class="privacy">Your answers stay on this device.</small>':''}</div>`;
 if(n===2)updateEstimate();
 updatePermissionButtons();chapel?.step(n);
 $('#step-content h1').focus({preventScroll:true});
 window.scrollTo(0,0);
}
function backSetup(){
 if(setup.step>0){setup.step--;saveDraft();showStep();return true}
 if(setup.editing){finishSetup(false);return true}
 return false;
}
function finishSetup(apply){
 const editing=setup.editing;
 if(apply){
  const {hours,minutes,years,goal,uses,mode,limit}=setup;
  state.profile={hours,minutes,years,goal,uses};
  state.mode=mode;state.limit=limit;state.hideHint=false;
 }
 delete state.setupDraft;
 state.setupComplete=true;config();
 chapel?.dispose();chapel=null;setup=null;
 document.body.classList.remove("setting-up");
 if(queuedVerse){queuedVerse=false;go("reader",daily());}
 else if(editing&&!apply){render();window.scrollTo(0,0)}
 else go("today");
}
function setupHint(){
 if(!state.profile||state.hideHint)return "";
 const [,title,act,glyph]=goals[state.profile.goal];
 const priority=state.profile.uses.includes(2)?"Review video app limits":state.profile.uses.includes(0)?"Review social media limits":title;
 return `<div class="panel welcome-hint row">${btn(act,icon(glyph)+(act==='focus'?priority:title)+icon("next",16))}${btn("hideHint",icon('x',18),'','Dismiss suggestion')}</div>`;
}
function validateStep(){
 for(const el of document.querySelectorAll('[data-field]')){
   const val=el.valueAsNumber;
   if(!Number.isInteger(val)||val<Number(el.min)||val>Number(el.max))
    return 'Enter '+el.getAttribute('aria-label').toLowerCase()+' from '+el.min+' to '+el.max+'.';
 }
 if(setup.step===0&&setup.hours===24&&setup.minutes>0)return "A day has at most 24 hours.";
 if(setup.step===1&&!setup.uses.length)return "Choose at least one activity.";
 if(setup.step===3&&setup.goal===null)return "Choose a goal to continue.";
 return "";
}
document.addEventListener("input",e=>{
 if(!setup||!e.target.dataset.field)return;
 const el=e.target;
 if(el.validity.valid)setup[el.dataset.field]=el.valueAsNumber;
 if(setup.step===2&&el.validity.valid)updateEstimate();
 if(el.validity.valid)saveDraft();
 $('.setup-error').textContent='';
});
function setupAction(id){
 if(!setup)return;
 if(id==='skip')return finishSetup(false);
 if(id==='back')return backSetup();
 if(id==='next'){
   const err=validateStep();
   if(err){$('.setup-error').textContent=err;return}
   if(setup.step===5)return finishSetup(true);
   setup.step++;saveDraft();showStep();return;
 }
 const n=Number(id.slice(1)),type=id.charAt(0);
 if(type==='h'){
  setup.hours=n;setup.minutes=0;
  $('#setup-hours').value=n;$('#setup-minutes').value=0;
 }
 if(type==='u')setup.uses=setup.uses.includes(n)?setup.uses.filter(i=>i!==n):[...setup.uses,n];
 if(type==='g')setup.goal=n;
 if(type==='m')setup.mode=modes[n];
 document.querySelectorAll('.answer .pick').forEach(b=>{
   const item=b.dataset.act.split(':')[1];
   const selected=type==='u'?setup.uses.includes(Number(item.slice(1))):item===id;
   b.setAttribute('aria-pressed',String(selected));
 });
 $('.setup-error').textContent='';saveDraft();
}
