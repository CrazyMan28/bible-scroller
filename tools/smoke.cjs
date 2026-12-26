// Run with Node and playwright-core installed. Uses an isolated Chrome profile.
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(3500);
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      pathToFileURL(path.resolve(__dirname, "../web/index.html")).href,
    );
    const click = (act) =>
      p
        .locator('[data-act="' + act + '"]:visible')
        .first()
        .click();
    const ok = async (s) =>
      await p.locator(s).first().waitFor({ state: "visible" });
    const fits = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    assert(
      await p.evaluate(
        () =>
          books.length === 66 &&
          books.flatMap((k) => Object.keys(scripture[k])).length === 1189 &&
          Object.values(topics).every((t) =>
            t.slice(1).every((ref) => verse(ref)),
          ) &&
          !!verse(daily()),
      ),
    );
    await fits();
    await click("welcome:skip");
    await p.locator(".hero .mark").click();
    await click("saved");
    await p.locator(".note").click();
    await p.fill("textarea", "A private thought <script>");
    await p.locator("dialog .primary").click();
    await p.reload();
    await click("saved");
    assert.match(await p.innerText(".note"), /private thought <script>/);
    await click("bible");
    await p.fill("#query", "John 3:16");
    await click("read:JOH.3.16");
    await ok(".target");
    assert(
      await p
        .locator(".target")
        .evaluate((el) => el.getBoundingClientRect().top < innerHeight - 80),
    );
    await click("note:JOH.3.16");
    await click("store:JOH.3.16");
    await click("font");
    await click("resize:2");
    await click("close");
    await click("finish:JOH.4");
    await ok(".passage");
    await fits();
    await click("today");
    await ok(".streak");
    assert.equal(await p.evaluate(() => stats().current), 1);
    assert.deepEqual(
      await p.evaluate(() => {
        const s = stats([-6, -5, -4, -2, -1, -1].map((n) => keyAt(n)));
        return [s.current, s.longest, stats([keyAt(-2)]).current];
      }),
      [2, 3, 0],
    );
    await click("streak");
    await click("undoRead");
    await click("log");
    await p.reload();
    assert.equal(await p.evaluate(() => stats().days.length), 1);
    await click("widget");
    assert.equal(
      await p.innerText(".widgetDemo p"),
      await p.evaluate(() => verse(daily())),
    );
    await click("close");
    await click("topic:peace");
    await ok(".result");
    await click("bible");
    await p.fill("#query", "love");
    await click("more");
    assert.equal(await p.locator(".result").count(), 40);
    await click("focus");
    await fits();
    await click("budget");
    await p.fill("#limit", "1");
    await click("apply");
    await click("balance:apps");
    await click("test:YouTube");
    await click("why:Study or work");
    await click("start");
    await ok("#active button");
    await p.evaluate(() => {
      state.session.end = Date.now() - 1;
    });
    await ok("dialog[open] .choices");
    await click("close");
    assert.equal(await p.evaluate(() => used()), 0);
    await click("balance:summary");
    await click("shorts");
    await ok("dialog[open]");
    await click("close");
    await click("balance:week");
    await click("older");
    await click("newer");
    assert.equal(await p.locator(".barrow").count(), 7);
    await click("balance:apps");
    await click("test:Games");
    await click("start");
    await p.evaluate(() => {
      state.session.from = Date.now() - 60001;
      state.session.end = Date.now() - 1;
    });
    await ok("[data-act=extra]");
    assert(await p.evaluate(() => state.records[keyAt()].fun >= 60000));
    assert(await p.isDisabled("[data-act=extra]"));
    await click("close");
    await click("balance:summary");
    await click("mode");
    await click("set:Firm");
    await click("balance:week");
    await click("report");
    await ok(".reportTable");
    await click("close");
    await click("balance:apps");
    await click("test:Games");
    await click("start");
    assert.equal(await p.locator("[data-act=extra]").count(), 0);
    await click("close");
    await click("balance:summary");
    await click("mode");
    await click("set:Gentle");
    await click("balance:apps");
    await click("test:Games");
    await click("start");
    await click("extra");
    await click("end");
    await p.selectOption("select[data-id=YouTube]", "0");
    await p.reload();
    await click("focus");
    await click("balance:apps");
    assert.equal(await p.inputValue("select[data-id=YouTube]"), "0");
    await p.evaluate(() => {
      state.day = "2000-01-01";
      refreshTime();
    });
    assert.equal(await p.evaluate(() => left()), 60000);
    for (const width of [320, 390, 768, 960, 1440]) {
      await p.setViewportSize({ width, height: 840 });
      for (const section of ["focus", "bible", "today"]) {
        await click(section);
        await fits();
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS: offline reader, search, notes, bookmarks, timer, check-ins, allowance, modes, persistence, day rollover and 5 widths",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
