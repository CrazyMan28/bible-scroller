// A short reading and an original reflection for each day. All passages are offline.
const plans=[
 ["Draw near",[
  ["PSA.63.1","What are you reaching for when you pick up your phone?"],
  ["MAR.1.35","Where could you find a quiet moment to pray today?"],
  ["MAT.6.6","Say one private prayer in your own words."],
  ["JOH.15.5","Where do you need God’s help today?"],
  ["PSA.119.105","Name one decision you want Scripture to guide."],
  ["LUK.10.42","Which distraction could wait a few minutes?"],
  ["JAM.4.8","Which habit helped you draw closer this week?"]]],
 ["Meet Jesus in Mark",[
  ["MAR.1.17","What does Jesus invite the fishermen to do?"],
  ["MAR.2.5","What did the friends do to bring someone to Jesus?"],
  ["MAR.3.35","Who does Jesus call family?"],
  ["MAR.4.39","What changes when Jesus speaks to the storm?"],
  ["MAR.5.34","How does Jesus speak to the woman who was healed?"],
  ["MAR.6.31","Why does Jesus invite the disciples to rest?"],
  ["MAR.7.15","What does Jesus say about what comes from within?"]]],
 ["Make room for what matters",[
  ["EPH.5.16","What would you like to make time for today?"],
  ["PSA.90.12","What is one wise use of the next ten minutes?"],
  ["PRO.4.23","How do the things you watch shape your thoughts?"],
  ["PHI.4.8","Choose one good thing to think about when you feel like scrolling."],
  ["MAT.6.21","Where does your attention go most easily?"],
  ["GAL.5.23","Ask God for self-control in one specific moment."],
  ["COL.3.2","What helped you look up from your screen this week?"]]],
 ["A moment of peace",[
  ["PSA.23.2","Picture a place where you can rest."],
  ["MAT.11.28","Name one burden you want to bring to Jesus."],
  ["JOH.14.27","Read slowly. Which words bring you comfort?"],
  ["PHI.4.6","Turn one worry into a prayer."],
  ["PSA.46.10","Put the phone down and sit quietly for a moment."],
  ["ISA.26.3","What helps you return your thoughts to God?"],
  ["1PE.5.7","What can you entrust to God today?"]]]
];
function cueApps(){
 return [...new Set([...featuredApps(),...suggestedApps()])].filter(a=>ruleFor(a)!==0);
}
function planChoices(){
 const options=cueApps();
 if(setup.appId===undefined)setup.appId=options[0]?.id||"";
 if(!options.some(a=>a.id===setup.appId))setup.appId="";
 const [title,days]=plans[setup.goal];
 return `<div class="plan-preview"><small>YOUR FIRST WEEK</small><h2>${title}</h2>
 <div class="week-pips">${days.map((_,i)=>`<span>${i+1}</span>`).join("")}</div>
 <b>Day 1 · ${label(days[0][0])}</b><p>${days[0][1]}</p>
 ${btn("planList","See all seven readings "+icon("right",16),"link")}</div>
 ${planFields(options,setup)}`;
}
function planFields(options,selection){
 const cue=options.some(a=>a.id===selection.appId)?selection.appId:"";
 return `<label class="plan-field">Offer a reading before I open
 <select id="plan-app">${options.map(a=>`<option value="${esc(a.id)}" ${a.id===cue?"selected":""}>${esc(a.name)}</option>`).join("")}
 <option value="" ${!cue?"selected":""}>Today screen only</option></select></label>
 <label class="plan-field">Daily time with God
 <select id="plan-time">${[2,5,10].map((n,i)=>`<option value="${n}" ${n===selection.readTime?"selected":""}>${n} min · ${["Read a verse","Read and reflect","Read a chapter and pray"][i]}</option>`).join("")}</select></label>`;
}
function editPlan(){
 loadApps();
 popup("Your reading plan",`<label class="plan-field">Seven-day plan
 <select id="reading-goal">${plans.map(([title],index)=>`<option value="${index}" ${state.plan.goal===index?"selected":""}>${title}</option>`).join("")}</select></label>
 ${planFields(cueApps(),state.plan)}
 <p>Each plan keeps its own progress. App reminders require check-ins.</p>
 ${btn("savePlan","Save plan","primary wide")}${btn("close","Cancel","rest")}`);
}
function savePlan(){
 const goal=Number($("#reading-goal").value);
 commitPlan({goal,appId:$("#plan-app").value,readTime:Number($("#plan-time").value)});
 if(state.profile)state.profile.goal=goal;
 config();modal.close();rerender();notify("Reading plan updated");
}
document.addEventListener("change",e=>{
 if(setup?.step!==6)return;
 if(e.target.id==="plan-app")setup.appId=e.target.value;
 else if(e.target.id==="plan-time")setup.readTime=Number(e.target.value);
 else return;
 saveDraft();
});
function commitPlan({goal,appId,readTime}=setup){
 state.planProgress??={};
 if(state.plan)state.planProgress[state.plan.goal]=state.plan.dates;
 const dates=state.planProgress[goal]||[];
 state.plan={goal,appId,appName:apps.find(a=>a.id===appId)?.name||"",readTime,dates};
}
function planList(){
 const plan=setup||state.plan;
 const [title,days]=plans[plan.goal];
 const count=state.plan?.goal===plan.goal?state.plan.dates.length:state.planProgress?.[plan.goal]?.length||0;
 popup(title,days.map(([ref,prompt],i)=>setup?
    `<div class="preview-day"><b>Day ${i+1} · ${label(ref)}</b><p>${esc(verse(ref))}</p><small>${prompt}</small></div>`:
    btn("day:"+ref,`<span>${i<count?"✓":"Day "+(i+1)}</span> ${label(ref)}${icon("right",16)}`,"reading-row")
 ).join("")+btn("close","Close","rest"));
}
function planIndex(){
 const dates=state.plan.dates;
 return Math.min(6,dates.length-(dates.includes(keyAt())?1:0));
}
function planCard(){
 const p=state.plan,[title,days]=plans[p.goal],i=planIndex();
 const complete=p.dates.length===7,done=p.dates.includes(keyAt());
 const cue=p.appName&&state.apps[p.appId]!==0&&(!native||native.enabled())?"Before "+esc(p.appName):"A quiet moment";
 return `<section class="box plan-card"><div class="row"><small>${complete?"WEEK COMPLETE":done?"READ TODAY":"DAY "+(i+1)+" OF 7"} · ${p.readTime} MIN</small>${btn("planList","My week "+icon("right",16),"link")}</div>
 <h2>${title}</h2><p>${complete?"Seven readings finished. You can revisit any passage or choose another goal.":cue+" · "+label(days[i][0])}</p>
 <div class="week-pips">${days.map((_,n)=>`<span class="${n<p.dates.length?"finished":n===i?"now":""}">${n<p.dates.length?"✓":n+1}</span>`).join("")}</div>
 <div class="row">${complete?btn("planAgain","Repeat this week","soft"):btn("plan",done?"Read again":"Start reading "+icon("next",17),"primary")}
 ${btn("editPlan","Edit plan","link")}</div></section>`;
}
function completePlanDay(){
 const p=state.plan;
 if(!p||p.dates.length>=7||p.dates.includes(keyAt()))return;
 p.dates.push(keyAt());markRead();go("today");
 notify(p.dates.length===7?"You finished your week.":"Reading saved. Your next passage is ready tomorrow.");
}
function restartPlan(){
 popup("Repeat these readings?",`<p>This resets the seven checkmarks in this plan. Your reading streak, notes and saved verses will stay.</p>
 ${btn("repeatWeek","Repeat week","primary wide")}${btn("close","Cancel","rest")}`);
}
function review(){
 const {goal,appId,readTime,mode,limit}=setup;
 const selected=apps.find(a=>a.id===appId);
 const limits=apps.filter(a=>setup.caps[a.id]&&ruleFor(a)!==0);
 return `<div class="review"><div>${icon("bible")}<span><b>${plans[goal][0]}</b><small>${readTime} minutes a day · ${selected?"Before "+esc(selected.name):"On Today"}</small></span></div>
 <div>${icon("clock")}<span><b>${limit} minutes of entertainment</b><small>${mode} · Resets at midnight</small></span></div>
 ${limits.map(a=>`<div>${appBadge(a)}<span><b>${esc(a.name)}</b><small>${setup.caps[a.id]} minutes of entertainment a day</small></span></div>`).join("")}
 <div>${icon("focus")}<span><b>${native?.enabled()?"App check-ins on":"App check-ins off"}</b><small>Shorts blocker ${native?.shortsEnabled()?"on":"off"} · Usage access ${hasUsage()?"on":"off"}</small></span></div></div>
 ${native&&!native.enabled()?'<small>Limits are saved but stay inactive until you enable app check-ins.</small>':""}`;
}
