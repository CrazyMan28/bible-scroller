const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const url = pathToFileURL(resolve(__dirname, "../web/index.html")).href;

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const errors = [];
    const p = await browser.newPage({viewport:{width:390,height:844}, colorScheme:"light"});
    p.on("pageerror", e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    const action = id => p.locator('[data-act="'+id+'"]:visible').first().click();
    const step = id => action("welcome:"+id);
    const next = () => step("next");
    const fits = async () => assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const check = async n => {
      await p.locator('.intro[data-step="'+n+'"]').waitFor();
      await fits();
    };
    const data = () => p.evaluate(()=>JSON.parse(localStorage.closer));
    await p.goto(url);
    await check(0);
    await p.locator(".model canvas:not([data-art])").waitFor();
    assert.equal(await p.locator("aside").isVisible(),false);
    assert.equal(await p.locator("html").getAttribute("data-theme"),"light");
    await p.fill("#setup-hours","24");
    await next();
    assert.match(await p.innerText(".setup-error"),/24 hours/);
    await step("h6");
    await p.emulateMedia({colorScheme:"dark",reducedMotion:"reduce"});
    await p.waitForSelector("html[data-theme=dark]");
    assert.equal(await p.inputValue("#setup-hours"),"6");
    await next();
    await check(1);
    await next();
    assert.match(await p.innerText(".setup-error"),/activity/);
    await step("u0");
    await step("u2");
    await p.reload();
    await check(1);
    assert.equal(await p.locator(".pick[aria-pressed=true]").count(),2);
    await next();
    await check(2);
    assert.equal(await p.innerText("#life-value"),"20 years");
    await p.fill("#setup-years","72");
    assert.equal(await p.innerText("#life-value"),"18 years");
    await step("back");
    await next();
    assert.equal(await p.inputValue("#setup-years"),"72");
    await next();
    await check(3);
    await next();
    assert.match(await p.innerText(".setup-error"),/goal/);
    await step("g1");
    await next();
    await check(4);
    await step("m2");
    await p.fill("#setup-limit","40");
    await next();
    await check(5);
    await action("browseApps");
    await p.fill("#app-query","ChatGPT");
    await p.locator('#browse-results [data-act="tune:ChatGPT"]').click();
    await action("setCap:15");
    await action("saveApp:ChatGPT");
    await next();
    await check(6);
    await p.selectOption("#plan-app","ChatGPT");
    await p.selectOption("#plan-time","2");
    await action("planList");
    assert.equal(await p.locator(".preview-day").count(),7);
    await action("close");
    await next();
    await check(7);
    for(const id of ["access","shorts"]){
      await action(id);
      assert.equal(await p.locator('[data-act="allow"]').count(),0);
      await action("close");
    }
    await next();
    await check(8);
    assert.match(await p.innerText(".review"),/ChatGPT/);
    await next();
    await p.locator(".hero").waitFor();
    const state=await data();
    assert.deepEqual(state.profile,{hours:6,minutes:0,years:72,uses:[0,2],goal:1});
    assert.equal(state.mode,"Firm");
    assert.equal(state.limit,40);
    assert.equal(state.caps.ChatGPT,15);
    assert.equal(state.plan.readTime,2);
    assert.equal(state.plan.appId,"ChatGPT");
    assert.equal(state.setupDraft,undefined);
    await p.reload();
    await action("plan");
    await p.locator(".passage").waitFor();
    assert.equal(await p.evaluate(()=>arg),"MAR.1.17");
    assert(await p.evaluate(()=>plans.every(([,days])=>days.length===7&&days.every(([ref])=>!!verse(ref)))));
    await action("planDone");
    assert.equal((await data()).plan.dates.length,1);
    await action("focus");
    await action("balance:apps");
    await action("test:ChatGPT");
    await action("why:Entertainment");
    await p.fill("#minutes","45");
    await action("start");
    const s=(await data()).session;
    assert.equal(s.end-s.from,15*60000);
    await action("end");
    await action("settings");
    await action("setup");
    await check(0);
    await step("h1");
    await step("skip");
    assert.equal((await data()).profile.hours,6);

    // Model an Android upgrade with old settings, reduced motion and no WebGL.
    await p.addInitScript(()=>{
      if(!localStorage.migrated){
        localStorage.closer=JSON.stringify({mode:"Gentle",limit:35,saved:{"MAR.1.1":{note:"Keep"}}});
        localStorage.migrated="yes";
      }
      window.WebGL2RenderingContext=undefined;
      window.Closer={
        access(){this.launched=true}, enabled(){return !!this.on}, shortsEnabled(){return false},
        isDark(){return !!this.night}, animationsEnabled(){return false},
        configure(groups,limit,mode){this.rules=[groups,limit,mode]}, used(){return 0},
        usageAllowed(){return !!this.granted},usageSettings(){this.granted=true},
        loadUsage(ticket){setTimeout(()=>receiveUsage(ticket,JSON.stringify({
          today:3600000,days:5,average:15000000,apps:{yt:[300000,600000],chat:[10000,500000],music:[0,1000],game:[70000,200000]}
        })),5)},
        apps(){return JSON.stringify([{name:"ChatGPT",category:1,id:"chat"},{name:"YouTube",category:1,id:"yt"},{name:"Music",category:0,id:"music"},{name:"Game",category:2,id:"game"}])}, report(){return "{}"}
      };
    });
    await p.setViewportSize({width:320,height:640});
    await p.reload();
    await p.locator(".still canvas[data-art]").waitFor();
    await check(0);
    assert.equal(await p.locator("html").getAttribute("data-theme"),"light");
    await action("usage");
    await action("grantUsage");
    await p.evaluate(()=>resumeApp());
    await p.waitForSelector(".usage-offer");
    assert.equal(await p.inputValue("#setup-hours"),"4");
    assert.equal(await p.inputValue("#setup-minutes"),"10");
    await next();
    await check(1);
    await step("u1");
    await next();
    await check(2);
    await next();
    await check(3);
    await step("g2");
    await next();
    await check(4);
    assert.equal(await p.inputValue("#setup-limit"),"35");
    await next();
    await check(5);
    assert.deepEqual(await p.locator(".app-bundle b").allTextContents(),["YouTube","ChatGPT","Game"]);
    await next();
    await check(6);
    await next();
    await check(7);
    await action("access");
    assert.equal(await p.evaluate(()=>!!Closer.launched),false);
    await action("allow");
    assert(await p.evaluate(()=>Closer.launched));
    await p.evaluate(()=>{Closer.on=true;Closer.night=true;resumeApp()});
    assert.match(await p.innerText('[data-act="access"]'),/Manage/);
    assert.match(await p.innerText('[data-act="shorts"]'),/Set up/);
    assert.equal(await p.locator("html").getAttribute("data-theme"),"dark");
    await action("shorts");
    await action("close");
    await p.evaluate(()=>openDailyVerse());
    await next();
    await check(8);
    await next();
    await p.locator(".passage").waitFor();
    assert(await p.evaluate(()=>arg===daily()));
    assert.deepEqual(await p.evaluate(()=>Closer.rules),["{}",35,0]);
    assert.equal((await data()).saved["MAR.1.1"].note,"Keep");
    assert.deepEqual(errors,[]);
    console.log("Setup, themes, projection, migration, optional permissions and widget opening passed.");
  } finally {await browser.close()}
})();
