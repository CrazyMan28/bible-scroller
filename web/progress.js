// Use local calendar days even across daylight-saving transitions.
function keyAt(offset = 0, now = new Date()) {
  const d = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset,
    12,
  );
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function stats(dates = state.read) {
  const days = Array.from(new Set(dates)).sort();
  let current = 0,
    longest = 0,
    length = 0,
    last = 0;
  for (const key of days) {
    const n = Date.parse(key) / 86400000;
    length = n === last + 1 ? length + 1 : 1;
    longest = Math.max(longest, length);
    last = n;
  }
  if (days.at(-1) === keyAt() || days.at(-1) === keyAt(-1)) current = length;
  return { current, longest, days };
}
function markRead() {
  if (!state.read.includes(keyAt())) state.read.push(keyAt());
  persist();
}
function streakLink(){
  const days=stats().current;
  return btn("streak",icon("calendar",16)+(days?days+(days===1?" day":" days"):"Reading log"),"streak-link","Reading streak, "+days+" days");
}
function streakPanel() {
  const { current, longest, days } = stats();
  const chips = Array.from({ length: 7 }, (_, i) => {
    const key = keyAt(i - 6),
      hit = days.includes(key);
    return `<div class="day" aria-label="${key} ${hit ? "read" : "open"}"><small>${new Date(key + "T12:00:00").toLocaleDateString("en", { weekday: "short" })}</small><span class="${hit ? "hit" : ""}">${hit ? icon("check", 16) : Number(key.slice(-2))}</span></div>`;
  }).join("");
  return `<section class="box streak"><div class="row"><h2>Reading streak</h2>${btn("streak", icon("calendar", 17) + " " + current + " " + (current === 1 ? "day" : "days"), "soft")}</div>
 <div class="seven">${chips}</div><div class="row"><small>Best · ${longest} ${longest === 1 ? "day" : "days"}</small>${days.includes(keyAt()) ? "<b>Read today</b>" : btn("log", "I read today " + icon("check", 17), "link")}</div></section>`;
}
function explainStreak() {
  const { current, longest, days } = stats();
  popup(
    "Your reading streak",
    `<p>${current} days in your current streak · ${longest} best · ${days.length} total reading days</p><p>Finish a chapter, choose Pause and pray after reading, or mark a reading yourself. Audio and paper Bibles count too. Each local day counts once.</p><p>Yesterday’s streak stays active until tonight. A missed day leaves your place and best streak intact.</p>${btn(days.includes(keyAt()) ? "undoRead" : "log", days.includes(keyAt()) ? "Undo today’s reading" : "I read today", "soft wide")}`,
  );
}
function addSession(session) {
  const end = Math.min(Date.now(), session.end);
  state.records ??= {};
  let time = session.from;
  while (time < end) {
    const stamp = new Date(time);
    const key = keyAt(0, stamp);
    const next = Math.min(
      end,
      new Date(
        stamp.getFullYear(),
        stamp.getMonth(),
        stamp.getDate() + 1,
      ).getTime(),
    );
    state.records[key] ??= { fun: 0, task: 0 };
    state.records[key][session.fun ? "fun" : "task"] += next - time;
    time = next;
  }
  for (const k of Object.keys(state.records))
    if (k < keyAt(-27)) delete state.records[k];
}
function span(ms) {
  const mins = Math.floor(ms / 60000);
  if (!mins) return ms > 0 ? "<1 min" : "0 min";
  return mins < 60
    ? mins + " min"
    : Math.floor(mins / 60) + "h " + (mins % 60) + "m";
}
let reportWeek = 0;
function weekly() {
  const data = native
    ? JSON.parse(native.report())
    : JSON.parse(JSON.stringify(state.records || {}));
  if (!native) {
    const key = keyAt();
    data[key] ??= { fun: 0, task: 0 };
    data[key].fun = used();
    if (state.session && !state.session.fun)
      data[key].task += Math.max(
        0,
        Math.min(Date.now(), state.session.end) - state.session.from,
      );
  }
  const rows = Array.from({ length: 7 }, (_, i) => {
    const date = keyAt(i - 6 - 7 * reportWeek);
    const { fun = 0, task = 0 } = data[date] || {};
    return { date, fun, task, total: fun + task };
  });
  const max = Math.max(1, ...rows.map((r) => r.total));
  const sum = (k) => rows.reduce((acc, r) => acc + r[k], 0);
  const format = (date, opts) =>
    new Date(date + "T12:00:00").toLocaleDateString(
      "en-US",
      opts || { day: "numeric", month: "short" },
    );
  const title = format(rows[0].date) + " – " + format(rows[6].date);
  const bars = rows
    .map(
      (r) =>
        `<div class="barrow"><span>${format(r.date, { weekday: "short" })}</span><div class="track"><i style="width:${(100 * r.task) / max}%"></i><i style="width:${(100 * r.fun) / max}%"></i></div><b>${span(r.total)}</b></div>`,
    )
    .join("");
  return `<section class="box weekly"><div class="row"><h2>Timed sessions</h2>${btn("report", "Details " + icon("right", 16), "link")}</div>
 <div class="row period">${reportWeek < 3 ? btn("older", icon("back", 17), "circle", "Earlier week") : "<span></span>"}<b>${title}</b>${reportWeek ? btn("newer", icon("right", 17), "circle", "Later week") : "<span></span>"}</div>
 <strong>${span(sum("total"))} tracked</strong>
 <div class="legend"><span>Purposeful · ${span(sum("task"))}</span><span>Entertainment · ${span(sum("fun"))}</span></div>
 ${bars}
 <p class="muted">${sum("total") ? "Only timed sessions count. Useful apps stay private." : "Start a timed session to see activity here."}</p></section>`;
}
function reportDetails() {
  const data = native ? JSON.parse(native.report()) : state.records || {};
  let lines = "";
  for (let i = -6; i <= 0; i++) {
    let key = keyAt(i - reportWeek * 7),
      { task = 0, fun = 0 } = data[key] || {};
    if (key === keyAt() && !native) {
      fun = used();
      if (state.session && !state.session.fun)
        task += Math.max(
          0,
          Math.min(Date.now(), state.session.end) - state.session.from,
        );
    }
    lines += `<tr><td>${key.slice(5)}</td><td>${span(task)}</td><td>${span(fun)}</td></tr>`;
  }
  popup(
    "Tracked sessions",
    `<table class="reportTable"><thead><tr><th>Day</th><th>Purposeful</th><th>Entertainment</th></tr></thead><tbody>${lines}</tbody></table><p>These are sessions timed by Closer. A zero means no time recorded. The report covers the last four weeks in seven-day groups.</p>`,
  );
}
function controls() {
  const on = native?.shortsEnabled();
  return `<section class="box specials"><div class="row"><h3>YouTube Shorts</h3>${btn("shorts", on ? "On · Manage" : native ? "Set up" : "How it works", "soft")}</div>
 <p>Leave the Shorts player while keeping regular videos available.</p>
 <div class="line"></div><div class="row"><h3>Daily verse widget</h3>${btn("widget", native ? "Add widget" : "Preview", "soft")}</div></section>`;
}
function widgetDialog() {
  const id = daily();
  popup(
    "Daily verse widget",
    `<div class="widgetDemo"><small>CLOSER · VERSE OF THE DAY</small><p>${esc(verse(id))}</p>${label(id)} · WEB</div><p>On Android, press and hold an empty part of your home screen, select Widgets and choose Closer. Resize it to see more text. Tap it to read the passage.</p>${native ? btn("pin", "Add to home screen", "primary wide") : ""}`,
  );
}
function shortsDialog() {
  popup(
    "Block YouTube Shorts",
    `<p>The separate <b>Closer Shorts blocker</b> accessibility service looks for visible player elements in the official YouTube app and presses Back when it detects Shorts.</p><p>Android grants access to window contents. Closer checks YouTube view identifiers locally and saves no text, images or viewing history. YouTube updates can affect detection. It does not cover browser videos.</p><p>Choose this service in Accessibility settings to enable or disable it. For uninterrupted long videos, set YouTube to Useful.</p>${native ? btn("allow", "Open accessibility settings", "primary wide") : ""}${btn("close", "Close", "rest")}`,
  );
}
