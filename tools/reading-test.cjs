const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

(async () => {
 const browser=await chromium.launch({channel:"chrome"});
 try {
  const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.addInitScript(()=>{
    if(!localStorage.closer)localStorage.closer=JSON.stringify({
      setupComplete:true,plan:{goal:1,readTime:5,dates:[],appId:"",appName:""},
      saved:{"MAR.1.17":{note:"My calling"},"PSA.23.1":{note:""}}
    });
    window.Closer={
      night:false,isDark(){return this.night},apps(){return '[]'},used(){return 0},configure(){},
      enabled(){return true},shortsEnabled(){return false},usageAllowed(){return true},
      report(){return "{}"},speak(text){this.spoken=text;return true},stop(){},
      loadUsage(id){setTimeout(()=>receiveUsage(id,JSON.stringify({
        today:7200000,days:6,average:9200000,apps:{},timeline:[0,60000,900000,0,3600000,1800000,18000000,7200000]
      })),15)}
    };
  });
  const click=id=>p.locator('[data-act="'+id+'"]:visible').first().click();
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(pathToFileURL(resolve(__dirname,"../web/index.html")).href);
  await click("plan");
  assert.equal(await p.evaluate(()=>scrollY),0);
  assert.equal(await p.locator(".verse-line").count(),5);
  await click("listen");
  assert(await p.evaluate(()=>Closer.spoken===Object.values(verse("MAR.1")).slice(15,20).join(" ")));
  await click("listen");
  await click("read:MAR.1.17");
  await p.locator(".target").waitFor();
  await click("back");
  assert(await p.locator(".reflection").isVisible());
  await click("planDone");
  await click("editPlan");
  await p.selectOption("#reading-goal","2");
  await p.selectOption("#plan-time","2");
  await click("savePlan");
  assert.equal(await p.evaluate(()=>state.plan.dates.length),0);
  await click("editPlan");
  await p.selectOption("#reading-goal","1");
  await click("savePlan");
  assert.equal(await p.evaluate(()=>state.plan.dates.length),1);
  await click("plan");
  assert.equal(await p.locator(".verse-line").count(),1);
  assert.equal(await p.locator('[data-act="planDone"]').count(),0);
  await click("bible");
  await click("shelf:new");
  assert.equal(await p.locator(".book-list button").count(),27);
  await click("shelf:old");
  assert.equal(await p.locator(".book-list button").count(),39);
  await p.fill("#query","Jn 3:16");
  await p.press("#query","Enter");
  await p.locator(".target").waitFor();
  await click("font");
  await click("spacing:2");await click("resize:2");await click("close");
  assert.equal(await p.evaluate(()=>state.leading),2);
  await click("back");
  assert.equal(await p.inputValue("#query"),"Jn 3:16");
  await p.fill("#query","love");
  await click("more");
  const row=p.locator(".result").nth(31);
  const id=await row.locator(".link").getAttribute("data-act");
  await row.locator(".link").click();
  await click("back");
  assert.equal(await p.locator(".result").count(),40);
  assert.equal(await row.locator(".link").getAttribute("data-act"),id);
  assert(await p.evaluate(()=>scrollY>200));
  await click("saved");
  await click("savedFilter:notes");
  assert.equal(await p.locator(".result").count(),1);
  await p.fill("#saved-query","CALLING");
  await click("note:MAR.1.17");
  await p.fill("#private-note","My new thought <script>");
  await p.evaluate(()=>previous());
  await click("keepNote:MAR.1.17");
  assert.equal(await p.inputValue("#private-note"),"My new thought <script>");
  await p.keyboard.press("Escape");
  await click("saveDraftNote:MAR.1.17");
  await click("allSaved");
  assert.match(await p.innerText("#saved-results"),/My new thought <script>/);
  await click("focus");
  await click("balance:week");
  await click("inspectTime:0");
  assert.match(await p.innerText("#inspect-day"),/1 min/);
  await click("inspectTime:2");
  assert.match(await p.innerText("#inspect-day"),/No data/);
  await click("older");assert.equal(await p.locator(".column-chart").count(),0);
  await click("newer");assert.equal(await p.locator(".column-chart button").count(),7);
  await fit();
  await p.setViewportSize({width:320,height:620});
  await p.evaluate(()=>{Closer.night=true;matchAppearance();state.size=36;state.leading=2;});
  await fit();
  await p.evaluate(()=>go("reader","1TH.1.1"));
  await fit();
  await p.evaluate(()=>go("reader","PSA.119.105"));
  await p.locator(".target").waitFor();
  await click("today");
  assert.equal(await p.evaluate(()=>resumeRef()),"PSA.119.105");
  await p.reload();
  assert.equal(await p.evaluate(()=>resumeRef()),"PSA.119.105");
  const checks=await p.evaluate(()=>{
   const failures=[];
   for(let goal=0;goal<plans.length;goal++)for(const readTime of [2,5,10]){
     state.plan={goal,dates:[],readTime};
     for(const [ref] of plans[goal][1]){
       arg=ref;
       const chapter=ref.split(".").slice(0,2).join(".");
       const article=document.createElement("main");
       article.innerHTML=devotion();
       const rows=article.querySelectorAll(".verse-line");
       const expected=readTime===2?1:readTime===10?Object.keys(verse(chapter)).length:null;
       if(!article.querySelector('[data-act="note:'+ref+'"]')||!rows.length||(expected&&rows.length!==expected))
         failures.push([goal,readTime,ref]);
     }
   }
   return failures;
  });
  assert.deepEqual(checks,[]);
  assert.deepEqual(errors,[]);
  console.log("PASS: 84 plan readings, read aloud, search history, note recovery, weekly phone chart, reading preferences and resume.");
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
