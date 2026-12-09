// SEASONS
const GRADUATION = "2027-05-27";
const CEREMONY_START = "10:00";
const CEREMONY_END = "13:00";
const SCHOOL_STARTS = "2027-09-08";
const CLASS_YEAR = 2027;

const GREEN_WHITE = { background: "#8db955", text: "#ffffff", past: "#ffffff", current: "#ffffff", future: "#ffffff" };

const SEASONS = [
  {
    id: "fall",
    number: "01",
    starts: "2026-09-09",
    colors: { background: "#6b8e5a", text: "#ffffff", past: "#ffffff", current: "#ffffff", future: "#2f2f2f" },
    description:
      "Fall is the start of the new semester, the last of firsts for seniors. The leaves are changing. Graduation seems very far away...",
  },
  {
    id: "winter",
    number: "02",
    starts: "2026-12-12",
    colors: { background: "#e5e5e5", text: "#5da9e9", past: "#5da9e9", current: "#5da9e9", future: "#2f2f2f" },
    description:
      "Snow days and holidays! Getting cozy for our last winter in college. We have arrived in the year we graduate.",
  },
  {
    id: "spring",
    number: "03",
    starts: "2027-04-05",
    colors: { background: "#8db955", text: "#ffffff", past: "#ffffff", current: "#f4b6c2", future: "#ffffff" },
    description:
      "The weather is warming and the snow has melted away to reveal the green ready for frolicking once more.",
  },
  {
    id: "commencement",
    number: "04",
    starts: "2027-05-27",
    description: "Today is graduation.",
    // Graduation day time based
    beforeCeremony: {
      colors: { background: "#8db955", text: "#ffffff", past: "#ffffff", current: "#2f2f2f", future: "#ffffff" },
      headline: "Today...",                       // + "… hours remaining" underneath
    },
    duringCeremony: {
      colors: { background: "#7b2e1a", text: "#f2c94c", past: "rgba(227,179,65,0.81)", current: "#f28c38", future: "rgba(227,179,65,0.81)" },
      headline: "Commencement",
    },
    afterCeremony: {
      colors: GREEN_WHITE,
      headline: "Graduated",
    },
  },
  {
    id: "summer",
    number: "05",
    starts: "2027-05-28",
    colors: GREEN_WHITE,
    headline: "Summer Break",                     // + "… days till school" underneath
    description:
      "The countdown is gone for graduation, but another one begins for a new round of seniors. The cycle begins every year.",
  },
];

function toDate(text) {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function atTime(day, text) {
  const [h, m] = text.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
}
function addYears(date, years) {
  return new Date(date.getFullYear() + years, date.getMonth(), date.getDate());
}
const DAY = 24 * 60 * 60 * 1000;
const daysBetween = (from, to) => Math.round((to - from) / DAY); 
// daylight savings


// ?date=2027-01-15&time=21:00 for testing
function pageDate() {
  const link = new URLSearchParams(location.search);
  const real = new Date();
  const day = link.get("date") ? toDate(link.get("date")) : real;
  const time = link.get("time") || `${real.getHours()}:${real.getMinutes()}`;
  return atTime(day, time);
}

function showSeason() {
  const now = pageDate();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  let years = 0;
  while (today >= addYears(toDate(SCHOOL_STARTS), years)) years++;
  const day = (text) => addYears(toDate(text), years);

  document.querySelector(".pill").textContent = `Class of ${CLASS_YEAR + years}`;
  document.title = `Last Year — Class of ${CLASS_YEAR + years}`;

  // season: last whose start date passed
  let index = 0;
  SEASONS.forEach((s, i) => {
    if (today >= toDate(s.starts)) index = i;
  });
  const season = SEASONS[index];

  let colors = season.colors;
  let headline = season.headline || "";
  let subline = "";

  if (season.id === "commencement") {
    let part;
    if (now < atTime(now, CEREMONY_START)) part = season.beforeCeremony;
    else if (now < atTime(now, CEREMONY_END)) part = season.duringCeremony;
    else part = season.afterCeremony;
    colors = part.colors;
    headline = part.headline;

    if (part === season.beforeCeremony) {
      const minutes = Math.ceil((atTime(now, CEREMONY_START) - now) / 60000);
      const hours = Math.ceil(minutes / 60);
      subline = minutes < 60 ? `${minutes} minutes remaining` : hours === 1 ? "1 hour remaining" : `${hours} hours remaining`;
    }
  }

  if (season.id === "summer") {
    const n = daysBetween(today, toDate(SCHOOL_STARTS));
    subline = n > 1 ? `${n} days till school` : n === 1 ? "1 day till school" : "";
  }
// match with css
  for (const [name, value] of Object.entries(colors)) {
    document.documentElement.style.setProperty(`--${name === "background" ? "bg" : name}`, value);
  }

  const days = daysBetween(today, toDate(GRADUATION));
  const title = days > 1 ? `${days} days left` : days === 1 ? "1 day left" : "";
  const longDate = now.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();

  document.getElementById("eyebrow").textContent = `${season.number} — ${season.id}`;
  document.getElementById("title").textContent = title;
  document.getElementById("title").hidden = headline !== "" || title === "";
  document.getElementById("date").textContent = `${longDate} —`;
  document.getElementById("description").textContent = season.description;
  document.getElementById("viewing").textContent = `Viewing:  ${time} ${weekday}, ${longDate}`;

  document.getElementById("headline").hidden = headline === "";
  document.getElementById("headline-main").textContent = headline;
  document.getElementById("headline-sub").textContent = subline;
  document.getElementById("headline-sub").hidden = subline === "";

  const next = SEASONS[index + 1];
  //  new school yr
  const seasonStart = index === 0 && years > 0 ? addYears(toDate(SCHOOL_STARTS), years - 1) : day(season.starts);
  const seasonEnd = next ? day(next.starts) : day(SCHOOL_STARTS);
  const progress = (now - seasonStart) / (seasonEnd - seasonStart);

  document.querySelectorAll(".step").forEach((step, i) => {
    step.classList.toggle("done", i < index);
    step.classList.toggle("current", i === index);
  });
  document.querySelectorAll(".line").forEach((line, i) => {
    line.classList.toggle("done", i < index);
    line.classList.toggle("progress", i === index);
    line.style.setProperty("--progress", Math.min(100, Math.max(0, progress * 100)) + "%");
  });
}

// update every 30 sec
showSeason();
setInterval(showSeason, 30 * 1000);

// WEBSOCKET VISITORS
const wsUri = location.protocol === "file:"
  ? "ws://127.0.0.1:8080/"
  : `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/`;

const lawn = document.querySelector("#lawn");

const CIRCLE_SIZE = 48;              
const MIN_DISTANCE = 70;             // how far apart new groups try to be (px)
const GROUP_WINDOW = 60 * 60 * 1000; // 1 hour. Use 60 * 1000 (1 min) to test
const GROUP_SPACING = 58;            // px between members of a group
const MAX_VISIBLE = 50;              // oldest offline visitors hide past this
const COLORS = ["#F2C94C", "#E07A8B", "#5DA9E9", "#F28C38", "#9B6FD1", "#FFFFFF", "#C94F3D"];

let websocket;
let pingInterval;

/* Log (MDN example) */

function writeToScreen(message) {
  console.log(message);
}

function sendMessage(message) {
  writeToScreen(`SENT: ${message}`);
  websocket.send(message);
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomId = () => Math.random().toString(36).slice(2, 10);
const toPixels = (v) => ({
  x: (v.x / 100) * window.innerWidth,
  y: (v.y / 100) * window.innerHeight,
});
const toPercent = (px, py) => ({
  x: (px / window.innerWidth) * 100,
  y: (py / window.innerHeight) * 100,
});

// random
function findOpenSpot(others) {
  const pad = CIRCLE_SIZE * 1.5;
  let spot;
  for (let i = 0; i < 60; i++) {
    const px = pad + Math.random() * (window.innerWidth - pad * 2);
    const py = pad + Math.random() * (window.innerHeight - pad * 2);
    spot = toPercent(px, py);
    const tooClose = others.some((o) => {
      const a = toPixels(o);
      return Math.hypot(a.x - px, a.y - py) < MIN_DISTANCE * 2;
    });
    if (!tooClose) break;
  }
  return spot;
}

// Join a recent group, or start a new one
function placeVisitor(everyone) {
  const now = Date.now();
  const recent = everyone
    .filter((v) => now - v.joined < GROUP_WINDOW)
    .sort((a, b) => b.joined - a.joined);

  if (recent.length === 0) {
    return { groupId: randomId(), ...findOpenSpot(everyone) };
  }

  const groupId = recent[0].groupId;
  const members = everyone.filter((v) => v.groupId === groupId);
  const anchor = toPixels(members[0]);

  // spiral outward with the "golden angle" so members spread evenly
  const n = members.length;
  const angle = n * 2.39996;
  const r = GROUP_SPACING * Math.sqrt(n);
  const px = Math.min(Math.max(anchor.x + Math.cos(angle) * r, CIRCLE_SIZE), window.innerWidth - CIRCLE_SIZE);
  const py = Math.min(Math.max(anchor.y + Math.sin(angle) * r, CIRCLE_SIZE), window.innerHeight - CIRCLE_SIZE);

  return { groupId, ...toPercent(px, py) };
}

const myId = randomId();

const visitors = {}; // everyone the server has told us about

function draw() {
  // newest first; always show people online, then fill up to MAX_VISIBLE
  const list = Object.values(visitors).sort((a, b) => b.joined - a.joined);
  const shown = new Set(list.filter((v, i) => v.online || i < MAX_VISIBLE).map((v) => v.id));

  for (const v of list) {
    let el = lawn.querySelector(`[data-id="${v.id}"]`);

    if (!shown.has(v.id)) {
      if (el) el.remove();
      continue;
    }

    if (!el) {
      el = document.createElement("div");
      el.className = "visitor";
      el.dataset.id = v.id;
      lawn.appendChild(el);
    }

    el.style.setProperty("--color", v.color);
    el.style.left = v.x + "%";
    el.style.top = v.y + "%";
    el.classList.toggle("offline", !v.online);
    el.title = "Joined " + new Date(v.joined).toLocaleString();
  }
}

/* websocket*/

function connect() {
  websocket = new WebSocket(wsUri);

  websocket.onopen = (e) => {
    writeToScreen("CONNECTED");
    // keep the connection alive, like the MDN example
    pingInterval = setInterval(() => {
      sendMessage("ping");
    }, 5000);
  };

  websocket.onclose = (e) => {
    writeToScreen("DISCONNECTED — is `node main.js` running? Retrying…");
    clearInterval(pingInterval);
    setTimeout(connect, 2000);
  };

  websocket.onmessage = (e) => {
    if (e.data === "pong") {
      writeToScreen("RECEIVED: pong");
      return;
    }

    const msg = JSON.parse(e.data);

    // First message: everyone who has been on the lawn → place me
    if (msg.type === "welcome") {
      writeToScreen(`RECEIVED: welcome (${msg.visitors.length} on file)`);
      for (const v of msg.visitors) visitors[v.id] = v;

      // keep my spot if the connection dropped and came back
      const me = visitors[myId] || {
        id: myId,
        color: pick(COLORS),
        joined: Date.now(),
        ...placeVisitor(Object.values(visitors)),
      };
      sendMessage(JSON.stringify({ type: "join", visitor: me }));
      draw();
    }

    // Someone joined, reconnected, or left
    if (msg.type === "update") {
      writeToScreen(`RECEIVED: ${msg.visitor.online ? "arrived" : "left"} ${msg.visitor.id}`);
      visitors[msg.visitor.id] = msg.visitor;
      draw();
    }
  };

  websocket.onerror = (e) => {
    writeToScreen("ERROR: could not connect");
  };
}

connect();