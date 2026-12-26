"use strict";
const $ = (s) => document.querySelector(s);
const native = window.Closer;
const books = Object.keys(scripture);
const names =
  "Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation".split(
    "|",
  );
const book = (b) => names[books.indexOf(b)];
const label = (ref) => {
  let [b, c, v] = ref.split(".");
  return book(b) + " " + c + (v ? ":" + v : "");
};
const verse = (ref) => ref.split(".").reduce((x, k) => x[k], scripture);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const defaults = {
  saved: {},
  done: [],
  read: [],
  last: "MAR.1",
  size: 21,
  apps: {},
  caps: {},
  spent: {},
  limit: 60,
  mode: "Balanced",
  day: "",
  used: 0,
};
const state = {
  ...defaults,
  ...JSON.parse(localStorage.getItem("closer") || "{}"),
};
const persist = () => localStorage.setItem("closer", JSON.stringify(state));
const dateKey = () => keyAt();
function daily() {
  const today = new Date(),
    d =
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) /
      86400000;
  const refs =
    "PSA.46.10 MAT.11.28 PRO.3.5 PSA.23.2 JOH.14.27 PHI.4.13 1PE.5.7 PSA.119.105 MAT.5.9 1CO.16.14 ISA.40.31 PSA.27.1 JOS.1.9 JOH.15.12 MAT.6.33 PSA.56.3 ROM.12.12 LAM.3.23 MAT.5.16 GAL.5.22 PSA.34.8 JOH.8.12 HEB.11.1 1JO.4.19 JER.29.11 ROM.15.13 PSA.118.24 ISA.41.10 MAT.7.7 JAM.1.5 COL.3.14 PSA.121.2 EPH.4.32 PSA.55.22 ROM.8.28 PHI.4.6".split(
      " ",
    );
  return refs[(d + refs.length - 4) % refs.length];
}
const ico = {
  today: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  bible: "M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5Q16 3 12 6v14",
  focus: "M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M10 18h4M9 2v2h6V2",
  saved: "M6 3h12q1 0 1 1v17l-7-4-7 4V4q0-1 1-1Z",
  settings:
    "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  sun: "M2 17h20M5 21h14M6 17a6 6 0 1 1 12 0M12 3v4m-9 2 3 2m15-2-3 2",
  next: "M5 12h14m-6-6 6 6-6 6",
  right: "m9 6 6 6-6 6",
  back: "m14 5-7 7 7 7",
  x: "M6 6l12 12M6 18 18 6",
  check: "m4 12 5 5L20 6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  calendar: "M3 6q0-1 1-1h16q1 0 1 1v14H3zM3 10h18M8 3v4m8-4v4",
  note: "M4 20l1-5L17 3l4 4-12 12-5 1M14 6l4 4",
  play: "M6 4v16l14-8z",
  stop: "M5 5h14v14H5z",
  down: "m6 9 6 6 6-6",
  leaf: "M4 20Q5 12 15 8M6 16C0 7 13 3 21 3c0 11-4 18-15 13Z",
};
const icon = (name, n = 21, filled = false) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ico[name]}"/></svg>`;
const btn = (action, body, cls = "", aria = "") =>
  `<button class="${cls}" data-act="${esc(action)}" ${aria ? 'aria-label="' + esc(aria) + '"' : ""}>${body}</button>`;
const ill = (kind) => `<canvas aria-hidden="true" data-art="${kind}"></canvas>`;
const brand = `<div class="brand"><img alt="" src="mark.svg">Closer</div>`;
const modal = $("dialog");
function popup(title, html) {
  if (modal.querySelector("#toast")) document.body.appendChild($("#toast"));
  modal.setAttribute("aria-labelledby","dialog-title");
  modal.innerHTML = `<div class="row"><h2 id="dialog-title">${title}</h2>${btn("close", icon("x"), "circle", "Close")}</div>${html}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
let timeout;
function notify(s) {
  const toast = $("#toast");
  (modal.open ? modal : document.body).appendChild(toast);
  toast.textContent = s;
  toast.className = "show";
  clearTimeout(timeout);
  timeout = setTimeout(() => (toast.className = ""), 2400);
}
modal.addEventListener("close", () => {
  if (modal.querySelector("#toast")) document.body.appendChild($("#toast"));
});
const topics = {
  peace: ["Peace", "PSA.23.2", "JOH.14.27", "PHI.4.7", "MAT.11.28", "ISA.26.3"],
  trust: ["Trust", "PRO.3.5", "PSA.56.3", "JER.17.7", "PSA.37.5", "MAT.6.26"],
  courage: [
    "Courage",
    "JOS.1.9",
    "ISA.41.10",
    "PSA.27.1",
    "2TI.1.7",
    "DEU.31.6",
  ],
  joy: ["Joy", "PSA.118.24", "ROM.15.13", "PHI.4.4", "PSA.16.11", "JOH.15.11"],
};
const guidance = [
  "John prepares the way for Jesus. Notice how Jesus makes time to pray even as people crowd around him. What could you make room for today?",
  "Four friends make a path through a roof. What do their actions show about faith and friendship?",
  "Jesus heals on the Sabbath. When does doing good take courage?",
  "Jesus teaches through stories about seeds and soil. What competes for your attention when you listen?",
  "Notice how Jesus makes time for a woman in a crowd while on his way to help a child. Who might need your attention?",
  "The disciples see a hungry crowd. What do they have to offer, and what does Jesus do with it?",
  "Jesus speaks about what comes from the heart. Which words of yours would you like to change?",
  "Peter recognizes Jesus as the Christ. What does Jesus say following him will mean?",
  "A father brings both faith and doubt to Jesus. What honest words could you bring today?",
  "Listen to the question Jesus asks Bartimaeus. How would you answer him?",
  "Jesus enters Jerusalem on a donkey. What kind of king do people expect?",
  "Jesus speaks of loving God and loving your neighbor. What might that look like before the day ends?",
  "Jesus urges his listeners to stay awake. What would it mean to pay attention today?",
  "Read the prayer in Gethsemane slowly. How does Jesus express both sorrow and trust?",
  "Notice who stays near the cross. What do you want to say to God as you read?",
  "The women arrive at the tomb expecting loss. What do they hear, and how do they respond?",
];
const nav = {
  today: "Today",
  bible: "Bible",
  focus: "Screen time",
  saved: "Saved",
};
let page = "today",
  arg = "",
  historyStack = [],
  sessionApp = "",
  purpose = "",
  duration = 10,
  playing = false;
function go(route, value = "", back = false) {
  if(page==="reader")recordPlace();
  clearTimeout(searchTimer);
  if($("#query"))searchState.text=$("#query").value;
  if(!back&&route==="bible"&&page==="bible")searchState={text:"",section:"all",shown:20};
  if (modal.open) modal.close();
  if (!back) {
    if (nav[route]) historyStack = [];
    else historyStack.push([page, arg, scrollY]);
  }
  hush();
  page = route;
  arg = value;
  window.scrollTo(0, 0);
  render();
}
function previous() {
  if (modal.open) {
    closeDialog();
    return true;
  }
  if (setup) return backSetup();
  if(page==="focus"&&balanceSection!=="summary"){selectBalance("summary");return true;}
  if (historyStack.length) {
    let [route, a, y] = historyStack.pop();
    go(route, a, true);
    window.scrollTo(0, y);
    return true;
  }
  if (page !== "today") {
    go("today");
    return true;
  }
  return false;
}
function header(title, sub = "") {
  return `<div class="row heading"><div>${sub ? '<div class="eyebrow">' + sub + "</div>" : ""}<h1>${title}</h1></div>${btn("settings", icon("settings"), "circle", "Settings")}</div>`;
}
function render() {
  if(setup)return;
  document.body.dataset.page=page;
  const selected = ["reader", "topic"].includes(page) ? "bible" : page==="devotion"?"today":page;
  $("aside").innerHTML =
    brand +
    `<nav>${Object.entries(nav)
      .map(([id, title]) =>
        btn(id, icon(id) + title, id === selected ? "current" : ""),
      )
      .join("")}</nav>` +
    btn(
      "settings",
      icon("settings") + "Settings",
      "settings " + (page === "settings" ? "current" : ""),
    );
  $("main").innerHTML =
    `<div class="mobile row">${brand}<div class="row">${page==="today"?streakLink():""}${page==="settings"?btn("back",icon("x"),"circle","Close settings"):btn("settings", icon("settings"), "circle", "Settings")}</div></div>` +
    { today, bible, reader, devotion, topic, focus, saved, settings }[page]();
  $("aside .current")?.setAttribute("aria-current","page");
  if(page==="bible"&&searchState.text.trim())searchText(false);
  landscapes();
  refreshTime();
  if (page === "reader" && arg.split(".")[2])
    $(".passage .target")?.scrollIntoView({ block: "center" });
  if(page==="reader"||page==="devotion")requestAnimationFrame(readingProgress);
}
const saveBtn = (ref) =>
  btn(
    "save:" + ref,
    icon("saved", 21, !!state.saved[ref]),
    "circle mark",
    "" + (state.saved[ref] ? "Remove bookmark" : "Save verse"),
  );
function today() {
  const now = new Date(),
    hour = now.getHours(),
    ref = daily(),
    [b, c] = state.last.split(".");
  const date = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const caption = b === "MAR" ? "The Gospel of Mark" : book(b);
  return `${header("Good " + (hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"), icon("sun", 19) + date)}
  <section class="hero">${ill("lake")}<div class="shade"></div>
    <div class="row"><div class="eyebrow">${icon("bible", 19)} Verse of the day</div>${saveBtn(ref)}</div>
    <blockquote class="${verse(ref).length > 114 ? "long" : ""}">${esc(verse(ref))}</blockquote>
    <div class="ref">${label(ref)} <span>· &nbsp;WEB</span></div>
    ${btn("read:" + ref, "Read chapter " + icon("next", 18), "paper")}
  </section>
  ${state.plan?planCard():setupHint()}
  <div class="pair">
    <section class="box"><div class="row"><h2>${state.started ? "Continue reading" : "Start reading"}</h2>${btn("bible", icon("right", 20), "link", "Browse the Bible")}</div>
      ${btn("read:" + resumeRef(), `<div class="thumb">${ill("mark")}</div><div class="grow"><strong>${caption}</strong><div class="muted">Chapter ${c}${resumeRef()===state.last?" of "+Object.keys(scripture[b]).length:" · Verse "+resumeRef().split(".")[2]}</div><div class="textlink">${state.started ? "Continue" : "Begin journey"} ${icon("next", 17)}</div></div>`, "journey")}
    </section>
    <section class="box"><div class="row"><h2>Screen time</h2>${btn("focus", icon("right", 20), "link", "Screen time settings")}</div>
      ${btn("focus", `<div class="ring"><div>${icon("focus", 30)}</div></div><div class="grow"><strong class="remaining"></strong><div class="muted">Daily entertainment · ${state.limit} min</div><div id="phone-today">${phoneToday()}</div><div class="textlink">Manage limits ${icon("next", 17)}</div></div>`, "journey")}
    </section>
  </div>
  ${streakPanel()}
  <h2 class="section-title">Explore by topic</h2>${topicCards()}
  ${btn("widget", icon("plus", 16) + "Daily verse widget", "rest")}`;
}
function topicCards() {
  return (
    '<div class="topics">' +
    Object.entries(topics)
      .map(([id, [title]]) =>
        btn(
          "topic:" + id,
          ill(id) + "<span>" + title + icon("next", 18) + "</span>",
          "topic",
        ),
      )
      .join("") +
    "</div>"
  );
}
function verseCard(ref, notes = false) {
  return `<section class="box result"><div class="row">${btn("read:" + ref, label(ref) + icon("right", 16), "link")}${saveBtn(ref)}</div>
   ${btn("read:" + ref, esc(verse(ref)), "scripture")}${notes ? btn("note:" + ref, icon("note", 16) + esc(state.saved[ref].note || "Add a note"), "note") : ""}</section>`;
}
function topic() {
  const [title, ...refs] = topics[arg];
  return (
    btn("back", icon("back", 17) + "Back", "link") +
    header(title, "Verses for reflection") +
    refs.map((ref) => verseCard(ref)).join("")
  );
}
function chapters(b) {
  popup(
    book(b),
    '<p>Choose a chapter</p><div class="chapters">' +
      Object.keys(scripture[b])
        .map((c) =>
          btn(
            "read:" + b + "." + c,
            c,
            state.done.includes(b + "." + c) ? "complete" : "soft",
          ),
        )
        .join("") +
      "</div>",
  );
}
function adjacent(b, c, by) {
  let i = books.indexOf(b),
    n = Number(c) + by;
  if (n < 1)
    return i
      ? books[i - 1] + "." + Object.keys(scripture[books[i - 1]]).length
      : null;
  if (!scripture[b][n]) return i < 65 ? books[i + 1] + ".1" : null;
  return b + "." + n;
}

const groups = ["Useful", "Mixed use", "Distracting"];
const modes = ["Gentle", "Balanced", "Firm"];
const reasons = [
  "Faith & worship",
  "Study or work",
  "Personal task",
  "Entertainment",
];
const examples = [
  ["YouTube", 1],
  ["ChatGPT", 1],
  ["Bible", 0],
  ["Browser", 1],
  ["Messages", 0],
  ["Phone", 0],
  ["Maps", 0],
  ["Games", 2],
  ["Social media", 2],
];
let apps = native
  ? []
  : examples.map(([name, category]) => ({ id: name, name, category }));
const group = (a) => state.apps[a.id] ?? a.category;
function config() {
  if (native)
    native.configure(
      JSON.stringify(state.apps),
      state.limit,
      modes.indexOf(state.mode),
      JSON.stringify(state.caps),
      state.plan?.appId||"",
    );
  persist();
}
function sync() {
  if (state.day !== dateKey()) {
    state.day = dateKey();
    state.used = 0;
    state.spent = {};
    if (state.session) {
      const midnight = new Date().setHours(0, 0, 0, 0);
      if (state.session.from < midnight) {
        addSession({
          ...state.session,
          end: Math.min(midnight, state.session.end),
        });
        state.session.from = midnight;
      }
    }
    persist();
  }
}
function used() {
  sync();
  return native
    ? Number(native.used())
    : state.used +
        (state.session?.fun
          ? Math.max(
              0,
              Math.min(Date.now(), state.session.end) - state.session.from,
            )
          : 0);
}
const left = () => Math.max(0, state.limit * 60000 - used());
function refreshTime() {
  if(!state.session&&page!=="today"&&page!=="focus")return;
  let remain = left();
  document
    .querySelectorAll(".remaining")
    .forEach((e) => (e.textContent = Math.ceil(remain / 60000) + " min left"));
  document
    .querySelectorAll(".ring")
    .forEach((e) =>
      e.style.setProperty("--p", remain / (state.limit * 600) + "%"),
    );
  const active = $("#active");
  if (active && state.session) {
    const s = state.session;
    active.innerHTML = `<div class="row panel"><span>${esc(s.name)} · ${s.purpose} · ${Math.max(0, Math.ceil((s.end - Date.now()) / 1000))}s left</span>${btn("end", "End session", "soft")}</div>`;
  }
}
function appList(filter = "") {
  return (
    apps
      .filter((a) => a.name.toLowerCase().includes(filter.toLowerCase())&&(!cappedOnly||state.caps[a.id]))
      .sort(
        (a, b) =>
          Number(!!state.caps[b.id])-Number(!!state.caps[a.id]) ||
          (group(b) % 2) - (group(a) % 2) ||
          group(b) - group(a) ||
          a.name.localeCompare(b.name),
      )
      .map(
        (
          a,
        ) => `<div class="appRow"><span class="dot g${group(a)}"></span>${btn("tune:"+a.id,`<span>${esc(a.name)}<small>${snapshot?.apps?span(todayMs(a))+" today · ":""}${group(a)===0?"Free":state.caps[a.id]?span(appSpent[a.id]||0)+" / "+state.caps[a.id]+"m":"Set limit"}</small></span>`,"app-edit")}
 <select aria-label="Category for ${esc(a.name)}" data-id="${esc(a.id)}">${groups.map((g, i) => `<option value="${i}" ${group(a) === i ? "selected" : ""}>${g}</option>`).join("")}</select>
 ${native ? "" : btn("test:" + a.id, "Try", "link")}</div>`,
      )
      .join("") || `<p>${cappedOnly&&!filter?"No individual limits yet. Select All apps, then tap an app name.":"No matching apps."}</p>`
  );
}
function settings() {
  return (
    header("Settings", "Personal preferences") +
    `<section class="box options">
 ${btn("setup","Personalize Closer"+icon("right"))}
 ${btn("font", "Reading preferences · " + state.size + " px" + icon("right"))}
 ${btn("widget", "Daily verse widget" + icon("right"))}
 ${btn("shorts", "Block YouTube Shorts" + icon("right"))}
 ${btn("budget", "Entertainment · " + state.limit + " min a day" + icon("right"))}
 ${btn("mode", "Accountability · " + state.mode + icon("right"))}
 ${btn("focus:apps", "App limits and check-ins" + icon("right"))}
 </section><section class="box"><div class="row"><h2>About Closer</h2><span class="version">${native?.versionName?.()?esc(native.versionName()):"Preview"}</span></div><p>The complete World English Bible Updated (WEB), public domain, from eBible.org. All 66 books are available offline. Reading guides are separate reflections.</p>
 <p>Your notes, bookmarks, reading progress and limits stay on this device. No account is required. Read aloud uses your device’s speech engine.</p><p>Typefaces · DM Sans and Source Serif 4</p></section>`
  );
}
function intention(id, again = false) {
  const a = apps.find((a) => a.id === id);
  if (group(a) === 0) return notify(a.name + " opens without a check-in.");
  if (state.session) return notify("End the current session first.");
  sessionApp = id;
  purpose = group(a) === 2 ? "Entertainment" : "";
  popup(
    again ? "Still here on purpose?" : esc(a.name),
    `<p>${purpose ? "This uses your entertainment time." : "What brings you here?"}</p>
 ${purpose ? "" : '<div class="choices">' + reasons.map((r) => btn("why:" + r, r, "soft")).join("") + "</div>"}
 <label>Minutes <input type="number" id="minutes" min="1" max="180" value="${duration}"></label>
 ${btn("start", "Start timed session", "primary wide")}${btn("rest", icon("leaf") + "Put my phone down", "rest")}`,
  );
}
let wait;
function begin(extra = false) {
  clearInterval(wait);
  if (!purpose) return notify("Choose an intention first.");
  let fun = purpose === "Entertainment",
    available = previewLeft(sessionApp);
  if (!extra) {
    duration = Math.floor(Number($("#minutes").value));
    if (!(duration >= 1 && duration <= 180))
      return notify("Choose 1 to 180 minutes.");
  }
  if (fun && !available && !extra) return outOfTime();
  const from = Date.now();
  state.session = {
    from,
    end:
      from +
      Math.min(
        extra ? 300000 : duration * 60000,
        fun && !extra ? available : Infinity,
      ),
    name: sessionApp,
    purpose,
    fun,
  };
  persist();
  modal.close();
  render();
}
function outOfTime() {
  purpose = "Entertainment";
  const firm = state.mode === "Firm",
    balanced = state.mode === "Balanced";
  popup(
    "Time for a pause",
    `<p>You’ve reached your entertainment limit here. Take a breath or spend a moment with Scripture.</p>${state.plan?.appId===sessionApp?btn("plan","Read my Bible plan","primary wide"):""}${btn("daily", "Read today’s verse", "primary wide")}${firm ? "" : btn("extra", "Take 5 more minutes", "soft wide")}${btn("close", "Finish", "rest")}`,
  );
  if (balanced) {
    const button = $("[data-act=extra]");
    button.disabled = true;
    let n = 15;
    clearInterval(wait);
    wait = setInterval(() => {
      button.textContent = --n ? "Pause · " + n + "s" : "Take 5 more minutes";
      if (!n) {
        button.disabled = false;
        clearInterval(wait);
      }
    }, 1000);
  }
}
function endSession(check = false) {
  sync();
  let s = state.session;
  if (!s) return;
  addSession(s);
  if (s.fun) state.used += Math.max(0, Math.min(Date.now(), s.end) - s.from);
  if(s.fun&&state.caps[s.name])state.spent[s.name]=(state.spent[s.name]||0)+Math.max(0,Math.min(Date.now(),s.end)-s.from);
  delete state.session;
  persist();
  if (page === "focus") render();
  else refreshTime();
  if (check) {
    sessionApp = s.name;
    if (s.fun && !previewLeft(s.name)) outOfTime();
    else intention(s.name, true);
  }
}
let utterance;
function hush() {
  if (playing) {
    if (native) native.stop();
    else window.speechSynthesis?.cancel();
  }
  playing = false;
  if ($(".listen")) {
    $(".listen").innerHTML = icon("play", 18);
    $(".listen").setAttribute("aria-label","Read aloud");
  }
}
function listen() {
  if (playing) return hush();
  const text = Array.from(document.querySelectorAll(".verse-line span"), el=>el.textContent).join(" ");
  if (native) {
    if (!native.speak(text))
      return notify("Install an English speech voice to listen.");
  } else if (window.speechSynthesis) {
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.onend = () => {
      if (playing) hush();
    };
    utterance.onerror = (e) => {
      if (playing) {
        hush();
        notify("Unable to play this voice.");
      }
    };
    speechSynthesis.speak(utterance);
  } else return notify("Read aloud is unavailable on this device.");
  playing = true;
  $(".listen").innerHTML = icon("stop", 17);
  $(".listen").setAttribute("aria-label","Stop audio");
}
function rerender() {
  const y = scrollY;
  render();
  scrollTo(0, y);
}
function bookmark(ref, remove, note = "") {
  if (remove) delete state.saved[ref];
  else state.saved[ref] = { note };
  persist();
  modal.close();
  if (page === "bible" && $("#query").value) searchText(false);
  else rerender();
  notify(remove ? "Bookmark removed" : "Saved to your verses");
}
function action(val, el) {
  const [cmd, id] = val.split(":");
  if(cmd==="balance")return selectBalance(id);
  if(cmd==="inspectTime"){
    document.querySelectorAll(".column-chart button").forEach(b=>b.setAttribute("aria-pressed",String(b===el)));
    $("#inspect-day").innerHTML=inspectDay(Number(id));return;
  }
  if(cmd==="appFilter"){cappedOnly=id==="capped";return rerender();}
  if(cmd==="focus"){
    balanceSection=id||"summary";
    if(page!=="focus"){appSearch="";cappedOnly=false;reportWeek=0;}
    fetchUsage();
  }
  if (nav[cmd] || cmd === "settings" || cmd === "topic") return go(cmd, id);
  switch (cmd) {
    case "setup":return startSetup(true);
    case "usage":return usageDialog();
    case "grantUsage":
      modal.close();pendingAverage=setup?.step===0;return native?.usageSettings();
    case "useAverage":return applyAverage();
    case "browseApps":return browseApps();
    case "tune":return tuneApp(id);
    case "setCap":$("#app-cap").value=id||"";return;
    case "saveApp":return saveApp(id);
    case "plan":return openPlan();
    case "day":return go("devotion",id);
    case "planList":return planList();
    case "planDone":return completePlanDay();
    case "planAgain":return restartPlan();
    case "repeatWeek":state.plan.dates=[];persist();modal.close();return rerender();
    case "editPlan":return editPlan();
    case "savePlan":return savePlan();
    case "welcome":return setupAction(id);
    case "hideHint":state.hideHint=true;persist();return rerender();
    case "shorts":
      return shortsDialog();
    case "widget":
      return widgetDialog();
    case "pin":
      if (native?.pinVerse()) modal.close();
      else notify("Use Widgets on the Android home screen.");
      return;
    case "report":
      return reportDetails();
    case "older":
      reportWeek = Math.min(3, reportWeek + 1);
      return rerender();
    case "newer":
      reportWeek = Math.max(0, reportWeek - 1);
      return rerender();
    case "streak":
      return explainStreak();
    case "undoRead":
      state.read = state.read.filter((k) => k !== keyAt());
      persist();
      modal.close();
      return rerender();
    case "log":
      markRead();
      modal.close();
      rerender();
      return notify("Reading saved for today");
    case "read":
      return go("reader", id);
    case "back":
      return previous();
    case "close":
      return closeDialog();
    case "discardNote":return modal.close();
    case "keepNote":return editNote(id,unsavedNote);
    case "saveDraftNote":return bookmark(id,false,unsavedNote.trim());
    case "more":
      return more();
    case "chapters":
      return chapters(id);
    case "save":
      if($("#private-note")&&$("#private-note").value!==(state.saved[id]?.note||""))return closeDialog();
      if (state.saved[id]?.note)
        return popup(
          "Remove this verse?",
          `<p>Your note will also be removed.</p>${btn("remove:" + id, "Remove verse and note", "primary wide")}`,
        );
      return bookmark(id, !!state.saved[id]);
    case "remove":
      return bookmark(id, true);
    case "note":return editNote(id);
    case "store":
      return bookmark(id, false, $("textarea").value.trim());
    case "finish":
    case "rest":
      if (page === "reader") markRead();
      if (page === "reader" && !state.done.includes(state.last)) {
        state.done.push(state.last);
        persist();
      }
      if (cmd === "finish" && id) {
        go("reader", id, true);
        return;
      }
      hush();
      return popup(
        "A quiet moment",
        `<p class="scripture">What would you like to bring to God today?</p><p>You can put your phone down now. Your place is saved.</p>${btn("today", "Return to Today", "primary wide")}`,
      );
    case "listen":
      return listen();
    case "font":return readingPreferences();
    case "resize":return changeType(Number(id));
    case "spacing":return changeType(0,Number(id));
    case "shelf":return selectShelf(id);
    case "allSaved":savedState.text="";savedState.notes=false;return rerender();
    case "savedFilter":savedState.notes=id==="notes";return rerender();
    case "budget":
      return popup(
        "Daily entertainment",
        `<p>Choose your free daily allowance. Reading is always available.</p><label>Minutes per day<input id="limit" type="number" min="1" max="1440" value="${state.limit}"></label>${btn("apply", "Save allowance", "primary wide")}`,
      );
    case "apply": {
      const n = Number($("#limit").value);
      if (!Number.isInteger(n) || n < 1 || n > 1440)
        return notify("Choose 1 to 1,440 minutes.");
      if (state.session?.fun) endSession();
      state.limit = n;
      break;
    }
    case "mode":
      return popup(
        "Accountability",
        modes
          .map((m, i) =>
            btn(
              "set:" + m,
              `<b>${m}</b>${["Allow a five-minute extension.", "Wait 15 seconds before extending.", "Finish when the allowance runs out."][i]}`,
              "option " + (state.mode === m ? "soft" : ""),
            ),
          )
          .join(""),
      );
    case "set":
      state.mode = id;
      break;
    case "reset":
      return popup(
        "Restore categories?",
        `<p>This removes individual limits and resets app categories. Your shared allowance and Bible plan stay in place.</p>${btn("restore", "Restore suggestions", "primary wide")}${btn("close","Cancel","rest")}`,
      );
    case "restore":
      endSession();
      state.apps = {};
      state.caps = {};
      cappedOnly=false;appSearch="";
      break;
    case "access":
      return popup(
        "Optional app check-ins",
        `<p>Android Accessibility access lets Closer notice when you switch apps and display a timed check-in over selected apps.</p><p>Closer uses the app identifier and elapsed time locally. It does not read screen text or messages. Your choices stay on this device. You can turn access off in Android settings at any time.</p><p>On Android, choose Closer check-ins under Installed apps or Downloaded apps.</p>${native ? btn("allow", "Open accessibility settings", "primary wide") : ""}${btn("close", native ? "Cancel" : "Close", "rest")}`,
      );
    case "allow":
      modal.close();
      return native?.access();
    case "test":
      return intention(id);
    case "why":
      purpose = id;
      document
        .querySelectorAll(".choices button")
        .forEach((b) => b.classList.toggle("selected", b === el));
      return;
    case "start":
      return begin();
    case "end":
      return endSession();
    case "extra":
      return begin(true);
    case "daily":
      return go("reader", daily());
    default:
      return;
  }
  config();
  modal.close();
  rerender();
}
document.addEventListener("click", (e) => {
  let el = e.target.closest("button[data-act]");
  if (el) action(el.dataset.act, el);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "filter") {appSearch=e.target.value;refreshAppRows();}
  if (e.target.id === "query") {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if ($("#query")) searchText();
    }, 140);
  }
});
document.addEventListener("change", (e) => {
  const id = e.target.dataset.id;
  if (id) {
    if (state.session?.name === id) endSession();
    state.apps[id] = Number(e.target.value);
    if(!state.apps[id])delete state.caps[id];
    config();
    refreshAppRows();
    notify("Category updated");
  }
});
function resumeApp() {
  matchAppearance();
  fetchUsage();
  if (setup) {
    updatePermissionButtons();
    // Android may finish binding the selected service just after onResume.
    if (setup.step===7) setTimeout(updatePermissionButtons,1000);
    if (setup.step===0)$("#usage-prompt").innerHTML=usagePrompt();
    return;
  }
  if ((page === "focus"||page==="today") && !modal.open) rerender();
  refreshTime();
}
let todayKey = dateKey();
setInterval(() => {
  if (todayKey !== dateKey()) {
    todayKey = dateKey();
    fetchUsage();
    if (!modal.open&&(page === "today" || page === "focus"||page==="devotion")) rerender();
  }
  if (setup) return;
  if (state.session && Date.now() >= state.session.end && !modal.open) endSession(true);
  refreshTime();
}, 1000);
fetchUsage();
if (!state.setupComplete||state.setupDraft) startSetup(!!state.setupDraft?.editing);
else {config();render();}
