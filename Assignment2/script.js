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


// which figure visitors appear as, and the season (for picnic blankets).
// showSeason() sets these; draw() uses them.
let currentLook = "person";
let currentSeason = "fall";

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

  document.getElementById("class-year").textContent = `Class of ${CLASS_YEAR + years}`;
  document.title = `Last Year — Class of ${CLASS_YEAR + years}`;

  // season: last whose start date passed
  let index = 0;
  SEASONS.forEach((s, i) => {
    if (today >= day(s.starts)) index = i;
  });
  const season = SEASONS[index];

  const look = season.id === "winter" ? "snowman" : season.id === "commencement" ? "cap" : "person";
  if (look !== currentLook || season.id !== currentSeason) {
    currentLook = look;
    currentSeason = season.id;
    setTimeout(() => draw(), 0); // redraw everyone as the new figure
  }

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
    const n = daysBetween(today, day(SCHOOL_STARTS));
    subline = n > 1 ? `${n} days till school` : n === 1 ? "1 day till school" : "";
  }
// match with css
  for (const [name, value] of Object.entries(colors)) {
    document.documentElement.style.setProperty(`--${name === "background" ? "bg" : name}`, value);
  }

  const days = daysBetween(today, day(GRADUATION));
  const title = days > 1 ? `${days} days left` : days === 1 ? "1 day left" : "";
  const longDate = now.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  document.getElementById("eyebrow").textContent = `${season.number} — ${season.id}`;
  document.getElementById("title").textContent = title;
  document.getElementById("title").hidden = headline !== "" || title === "";
  // date line: today — the day it's counting down to
  const fullDate = (d) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  let dateLine;
  if (season.id === "commencement") dateLine = longDate;                                       // the day itself
  else if (season.id === "summer") dateLine = `${longDate} — ${fullDate(day(SCHOOL_STARTS))}`; // till school starts
  else dateLine = `${longDate} — ${fullDate(day(GRADUATION))}`;                                // till commencement
  document.getElementById("date").textContent = dateLine;
  document.getElementById("description").textContent = season.description;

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


const GROUP_WINDOW = 10 * 60 * 1000;  // arrive within 10 minutes
const BLANKET_WINDOW = 3 * 60 * 1000; // arrive within 3 minutes
const FADE_TIME = 60 * 60 * 1000;     // a faded figure disappears 1 hour after that person leaves
const MAX_VISIBLE = 50;               
const BLANKET_SEATS = [-70, 0, 70];  // 3 people per blanket
const CAP_SCALE = 1.6;       

// How much room each figure needs
const ROOM = { person: 58, snowman: 82, cap: 22 * CAP_SCALE + 6, blanket: 125 };
const GROUP_GAP = 80; 
const SPACING = { person: 10, snowman: 60, cap: 70 };
const SPIRAL_SPACING = { person: 95, snowman: 120, cap: 85 };
const BLANKET_SEASONS = ["fall", "spring"];
const hasBlankets = () => BLANKET_SEASONS.includes(currentSeason);

const HAIR_COLORS = ["#c9a15a", "#2b1d14", "#1a1a1a", "#7b2e1a"];
const SKIN_COLORS = ["#e9b98f", "#f2c7a5", "#7a4e2d", "#b9805a"];
const CLOTHES_COLORS = ["#f2c94c", "#5da9e9", "#9b6fd1", "#ffffff", "#f28c38", "#2f2f2f", "#6b8e5a"];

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

const randomId = () => Math.random().toString(36).slice(2, 10);
const figmaPx = () => Math.max(0.7, Math.min(innerWidth, 1.6 * innerHeight) / 1440); //used conversion here!!!
const toPixels = (v) => ({ x: (v.x / 100) * innerWidth, y: (v.y / 100) * innerHeight });
const toPercent = (p) => ({ x: (p.x / innerWidth) * 100, y: (p.y / innerHeight) * 100 });

function offset(from, dx, dy, angle) {
  const a = (angle * Math.PI) / 180, p = figmaPx();
  return {
    x: from.x + (dx * Math.cos(a) - dy * Math.sin(a)) * p,
    y: from.y + (dx * Math.sin(a) + dy * Math.cos(a)) * p,
  };
}

//who is own lawn 

const visitors = {}; 

function shownVisitors() {
  const now = Date.now();
  return Object.values(visitors)
    .filter((v) => v.online || (v.left && now - v.left < FADE_TIME))
    .sort((a, b) => b.joined - a.joined)
    .filter((v, i) => v.online || i < MAX_VISIBLE);
}

function blanketOf(v) {
  if (v.blanketId) return v.blanketId;
  if (Object.values(visitors).some((o) => o.blanketId === "bl-" + v.id)) return "bl-" + v.id;
  return null;
}

function blanketInfo(id, list) {
  const maker = list.find((o) => o.blanketId === id && o.bx != null);
  if (!maker) return null;
  const members = list.filter((o) => blanketOf(o) === id);
  return {
    id, x: maker.bx, y: maker.by, angle: maker.bangle,
    seats: members.map((o) => (o.seat != null ? o.seat : maker.firstSeat)),
    members,
  };
}

//avoid center
function textZones() {
  const p = figmaPx(), W = innerWidth, H = innerHeight;
  const topBar = { left: 0, top: 0, right: W, bottom: 95 * p };
  const bottomLeft = { left: 0, top: H - 360 * p, right: 560 * p, bottom: H };
  const counts = { left: W - 300 * p, top: H - 50 * p, right: W, bottom: H };

  const info = document.querySelector(".event-info").getBoundingClientRect();
  bottomLeft.top = Math.min(bottomLeft.top, info.top - 20 * p);
  bottomLeft.right = Math.max(bottomLeft.right, info.right + 30 * p);
  const viewing = document.querySelector("#viewing").getBoundingClientRect();
  if (viewing.width > 0) counts.left = Math.min(counts.left, viewing.left - 20 * p);

  const zones = [topBar, bottomLeft, counts];

  const headline = document.querySelector("#headline");
  if (!headline.hidden) {
    const r = headline.getBoundingClientRect();
    zones.push({
      left: Math.min(W / 2 - 360 * p, r.left - 30 * p), top: H / 2 - 100 * p,
      right: Math.max(W / 2 + 360 * p, r.right + 30 * p), bottom: H / 2 + 100 * p,
    });
  }
  return zones;
}

function obstacles(except = []) {
  const p = figmaPx(), list = shownVisitors(), out = [];
  for (const v of list) {
    if (except.includes(v.id)) continue;
    out.push({ ...toPixels(v), r: ROOM[currentLook] * p });
    if (v.bx != null && hasBlankets()) out.push({ ...toPixels({ x: v.bx, y: v.by }), r: ROOM.blanket * p, blanket: v.blanketId });
  }
  return out;
}

function isClear(pt, r, others, extra = 0) {
  if (pt.x < r || pt.y < r || pt.x > innerWidth - r || pt.y > innerHeight - r) return false;
  for (const z of textZones()) {
    const dx = Math.max(z.left - pt.x, 0, pt.x - z.right);
    const dy = Math.max(z.top - pt.y, 0, pt.y - z.bottom);
    if (Math.hypot(dx, dy) < r) return false;
  }
  return others.every((o) => Math.hypot(o.x - pt.x, o.y - pt.y) >= r + o.r + extra);
}

function findOpenSpot() {
  const p = figmaPx(), r = ROOM[currentLook] * p, others = obstacles();
  for (const extra of [GROUP_GAP * p, 0]) {
    for (let i = 0; i < 400; i++) {
      const pt = { x: Math.random() * innerWidth, y: Math.random() * innerHeight };
      if (isClear(pt, r, others, extra + SPACING[currentLook] * p)) return pt;
    }
  }
  return null; // the lawn is full
}

function findSpotNear(center) {
  const p = figmaPx(), r = ROOM[currentLook] * p, others = obstacles();
  const turn = Math.random() * Math.PI * 2;
  const gap = SPACING[currentLook] * p;
  for (let dist = r * 2 + gap; dist < 700 * p; dist += 15 * p) {
    for (let k = 0; k < 16; k++) {
      const a = turn + (k / 16) * Math.PI * 2;
      const pt = { x: center.x + Math.cos(a) * dist, y: center.y + Math.sin(a) * dist };
      if (isClear(pt, r, others, gap)) return pt;
    }
  }
  return findOpenSpot();
}

function blanketFits(c, angle, others) {
  const p = figmaPx();
  const edge = [[-115, -75], [115, -75], [-115, 75], [115, 75], [0, -75], [0, 75], [-115, 0], [115, 0], [0, 0]];
  if (!edge.every(([dx, dy]) => isClear(offset(c, dx, dy, angle), 4 * p, []))) return false;

  const a = (-angle * Math.PI) / 180;
  return others.every((o) => {
    if (o.blanket) return Math.hypot(o.x - c.x, o.y - c.y) >= 2 * ROOM.blanket * p * 0.9; // blankets don't overlap
    // the other person's position, measured along the blanket's own sides
    const lx = ((o.x - c.x) * Math.cos(a) - (o.y - c.y) * Math.sin(a)) / p;
    const ly = ((o.x - c.x) * Math.sin(a) + (o.y - c.y) * Math.cos(a)) / p;
    const outside = Math.hypot(Math.max(Math.abs(lx) - 115, 0), Math.max(Math.abs(ly) - 75, 0));
    return outside * p >= o.r * 0.6;
  });
}

function roomiestSpot() {
  const p = figmaPx(), r = ROOM[currentLook] * p;
  const taken = shownVisitors().map(toPixels);
  let best = null, bestDist = -1;
  for (let i = 0; i < 600; i++) {
    const pt = { x: Math.random() * innerWidth, y: Math.random() * innerHeight };
    if (!isClear(pt, r, [])) continue;
    const d = taken.length ? Math.min(...taken.map((t) => Math.hypot(t.x - pt.x, t.y - pt.y))) : Infinity;
    if (d > bestDist) { best = pt; bestDist = d; }
  }
  return best || { x: innerWidth * 0.75, y: innerHeight * 0.3 };
}

// groups spread naturally using golden angle
function spiralSpot(anchor, n) {
  const p = figmaPx(), r = ROOM[currentLook] * p, step = SPIRAL_SPACING[currentLook] * p;
  const list = shownVisitors();
  const taken = list.map(toPixels); // spots other figures already use
  const blankets = hasBlankets()
    ? list.filter((v) => v.bx != null).map((v) => toPixels({ x: v.bx, y: v.by }))
    : [];
  for (let k = n; k < n + 120; k++) {
    const angle = k * 2.39996;
    const dist = step * Math.sqrt(k);
    const pt = { x: anchor.x + Math.cos(angle) * dist, y: anchor.y + Math.sin(angle) * dist };
    if (!isClear(pt, r, [])) continue; // touches text or the screen edge
    if (taken.some((t) => Math.hypot(t.x - pt.x, t.y - pt.y) < step * 0.85)) continue; // too close to someone
    if (blankets.some((b) => Math.hypot(b.x - pt.x, b.y - pt.y) < (ROOM.blanket + ROOM.person * 0.5) * p)) continue; // on a blanket
    return pt;
  }
  return null;
}

//new visitor
function placeVisitor() {
  const now = Date.now();
  const list = shownVisitors();
  const recent = list.filter((v) => now - v.joined < GROUP_WINDOW);

  // start new group after 10
  if (recent.length === 0) {
    const spot = findOpenSpot() || roomiestSpot();
    return { groupId: randomId(), ...toPercent(spot) };
  }

  const last = recent[0];

  // last 3 share blanket
  if (now - last.joined < BLANKET_WINDOW && hasBlankets()) {
    const onBlanket = blanketOf(last);
    const info = onBlanket && blanketInfo(onBlanket, list);
    const flip = Math.random() < 0.5 ? 0 : 180;

    if (info && info.seats.length < BLANKET_SEATS.length) {
      const seat = BLANKET_SEATS.findIndex((_, i) => !info.seats.includes(i));
      const pt = offset(toPixels(info), BLANKET_SEATS[seat], Math.random() * 12 - 6, info.angle);
      return { groupId: last.groupId, blanketId: info.id, seat, rotate: info.angle + flip, ...toPercent(pt) };
    }

    if (!onBlanket) {
      const lying = last.rotate != null ? last.rotate : traitsFor(last.id).angle;
      const others = obstacles([last.id]);
      for (const turn of [0, 90, 30, -30, 60, -60, 120, -120, 150, -150]) {
        const angle = lying + turn;
        for (const firstSeat of [0, 2, 1]) {
          const center = offset(toPixels(last), -BLANKET_SEATS[firstSeat], 0, angle);
          if (!blanketFits(center, angle, others)) continue;
          const seat = firstSeat === 1 ? 0 : 1; // the seat next to the first person
          const pt = offset(center, BLANKET_SEATS[seat], Math.random() * 12 - 6, angle);
          const c = toPercent(center);
          return {
            groupId: last.groupId, blanketId: "bl-" + last.id, seat, firstSeat,
            bx: c.x, by: c.y, bangle: angle, rotate: angle + flip, ...toPercent(pt),
          };
        }
      }
    }
  }

  // last 10 close
  const members = list.filter((v) => v.groupId === last.groupId).sort((a, b) => a.joined - b.joined);
  const spiral = spiralSpot(toPixels(members[0]), members.length);
  if (spiral) return { groupId: last.groupId, ...toPercent(spiral) };
  const group = list.filter((v) => v.groupId === last.groupId).map(toPixels);
  const center = {
    x: group.reduce((s, g) => s + g.x, 0) / group.length,
    y: group.reduce((s, g) => s + g.y, 0) / group.length,
  };
  const spot = findSpotNear(center) || roomiestSpot();
  return { groupId: last.groupId, ...toPercent(spot) };
}

function traitsFor(id) {
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  rand(); rand();
  const from = (list) => list[Math.floor(rand() * list.length)];

  const shirt = from(CLOTHES_COLORS);
  let pants = from(CLOTHES_COLORS);
  if (pants === shirt) pants = CLOTHES_COLORS[(CLOTHES_COLORS.indexOf(shirt) + 1) % CLOTHES_COLORS.length];

  return {
    hair: from(HAIR_COLORS),
    skin: from(SKIN_COLORS),
    shirt,
    pants,
    angle: Math.floor(rand() * 360),         
    snowballs: rand() < 0.5 ? 2 : 3,         
    facing: rand() < 0.5 ? "left" : "right",
    eyes: rand() < 0.5, 
    nose: rand() < 0.5,
    capAngle: Math.floor(rand() * 360),  
  };
}

const FIGURES = {
  person: (t, v) => ({
    w: 60, h: 124, rotate: v.rotate != null ? v.rotate : t.angle,
    svg: `<svg viewBox="0 0 60 124" xmlns="http://www.w3.org/2000/svg">
      <rect x="16" y="12" width="38" height="108" rx="18" fill="#000" fill-opacity=".16"/>
      <rect x="20" y="62" width="9" height="48" rx="4.5" fill="${t.pants}"/>
      <rect x="31" y="62" width="9" height="48" rx="4.5" fill="${t.pants}"/>
      <ellipse cx="24.5" cy="111" rx="5.5" ry="7" fill="#fff"/>
      <ellipse cx="35.5" cy="111" rx="5.5" ry="7" fill="#fff"/>
      <rect x="7" y="30" width="9" height="34" rx="4.5" fill="${t.shirt}"/>
      <rect x="44" y="30" width="9" height="34" rx="4.5" fill="${t.shirt}"/>
      <circle cx="11.5" cy="64.5" r="4.5" fill="${t.skin}"/>
      <circle cx="48.5" cy="64.5" r="4.5" fill="${t.skin}"/>
      <rect x="15" y="27" width="30" height="40" rx="11" fill="${t.shirt}"/>
      <ellipse cx="30" cy="17" rx="10" ry="11" fill="${t.skin}"/>
      <ellipse cx="30" cy="10.5" rx="10" ry="7.5" fill="${t.hair}"/>
    </svg>`,
  }),

  snowman: (t) => {
    const three = t.snowballs === 3;
    const w = three ? 139 : 85;
    const h = three ? 174 : 99;
    const head = three ? { x: 93, y: 25 } : { x: 54, y: 25 };
    const balls = three
      ? `<ellipse cx="60" cy="162.5" rx="60" ry="11.5" fill="#5b7fb5"/>
         <ellipse cx="93" cy="25" rx="27" ry="25" fill="#d9d9d9"/>
         <ellipse cx="92.5" cy="68" rx="31.5" ry="31" fill="#d9d9d9"/>
         <ellipse cx="93" cy="128.5" rx="46" ry="45.5" fill="#d9d9d9"/>`
      : `<ellipse cx="32.5" cy="87.5" rx="32.5" ry="11.5" fill="#5b7fb5"/>
         <ellipse cx="54" cy="25" rx="27" ry="25" fill="#d9d9d9"/>
         <ellipse cx="53.5" cy="68" rx="31.5" ry="31" fill="#d9d9d9"/>`;
    const eyes = t.eyes
      ? `<circle cx="${head.x - 5}" cy="${head.y - 8}" r="2.6" fill="#2f2f2f"/>
         <circle cx="${head.x + 7}" cy="${head.y - 8}" r="2.6" fill="#2f2f2f"/>`
      : "";
    const nose = t.nose
      ? `<polygon points="${head.x},${head.y - 3} ${head.x},${head.y + 5} ${head.x + 18},${head.y + 2}" fill="#dd642f"/>`
      : "";
    const flip = t.facing === "left" ? `transform="translate(${w} 0) scale(-1 1)"` : "";
    return {
      w, h, rotate: 0,
      svg: `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><g ${flip}>${balls}${eyes}${nose}</g></svg>`,
    };
  },

  cap: (t) => ({
    w: 44 * CAP_SCALE, h: 46 * CAP_SCALE, rotate: t.capAngle,
    svg: `<svg viewBox="0 0 44 46" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="8" width="34" height="34" rx="3" fill="#000" fill-opacity=".18"/>
      <rect x="4" y="4" width="34" height="34" rx="3" fill="#151515"/>
      <circle cx="21" cy="21" r="3" fill="#e3b341"/>
      <rect x="21" y="20" width="3" height="22" rx="1.5" fill="#e3b341"/>
      <circle cx="22.5" cy="42" r="4" fill="#e3b341"/>
    </svg>`,
  }),
};

const BLANKET_SVG = `<svg viewBox="0 0 236 158" xmlns="http://www.w3.org/2000/svg">
  <rect x="6" y="8" width="230" height="150" rx="6" fill="#000" fill-opacity=".12"/>
  <rect x="0" y="0" width="230" height="150" rx="6" fill="#5b7fb5"/>
  <rect x="41.4" y="0" width="8" height="150" fill="#f2e7c9"/>
  <rect x="55.2" y="0" width="8" height="150" fill="#f2e7c9"/>
  <rect x="174.8" y="0" width="8" height="150" fill="#f2e7c9"/>
  <rect x="188.6" y="0" width="8" height="150" fill="#f2e7c9"/>
</svg>`;

// this browser remembers its figure: come back within an hour = same figure
let myId;
try {
  myId = localStorage.getItem("lawn-id");
} catch {}
if (!myId) myId = randomId();

//   past hour = everyone on the lawn
//   here now  = everyone with the page open right now
function showCounts() {
  const now = Date.now();
  const all = Object.values(visitors);
  const pastHour = all.filter((v) => v.online || (v.left && now - v.left < FADE_TIME)).length;
  const active = all.filter((v) => v.online).length;
  document.getElementById("viewing").textContent =
    `${pastHour} ${pastHour === 1 ? "visitor" : "visitors"} in the past hour  ·  ${active} here now`;
}

function draw() {
  showCounts();
  const list = shownVisitors();
  const shown = new Set(list.map((v) => v.id));

  // remove figures that are gone 
  lawn.querySelectorAll(".visitor").forEach((el) => {
    if (!shown.has(el.dataset.id)) el.remove();
  });

  // blankets (fall + spring only)
  const blankets = new Set();
  if (hasBlankets()) {
    for (const v of list) if (v.bx != null) blankets.add(v.blanketId);
  }
  lawn.querySelectorAll(".blanket").forEach((el) => {
    if (!blankets.has(el.dataset.id)) el.remove();
  });
  for (const id of blankets) {
    const info = blanketInfo(id, list);
    let el = lawn.querySelector(`.blanket[data-id="${id}"]`);
    if (!el) {
      el = document.createElement("div");
      el.className = "blanket";
      el.dataset.id = id;
      el.innerHTML = BLANKET_SVG;
      lawn.prepend(el); 
    }
    el.style.left = info.x + "%";
    el.style.top = info.y + "%";
    el.style.setProperty("--rot", info.angle + "deg");
    el.classList.toggle("offline", info.members.every((m) => !m.online));
  }

  for (const v of list) {
    let el = lawn.querySelector(`.visitor[data-id="${v.id}"]`);

    if (!el) {
      el = document.createElement("div");
      el.className = "visitor";
      el.dataset.id = v.id;
      lawn.appendChild(el);
    }

    if (el.dataset.look !== currentLook) {
      const figure = FIGURES[currentLook](traitsFor(v.id), v);
      el.innerHTML = figure.svg;
      el.style.setProperty("--w", figure.w);
      el.style.setProperty("--h", figure.h);
      if (el.dataset.look) {
        el.style.animation = "none";
        el.offsetWidth;
        el.style.animation = "";
      }
      el.dataset.look = currentLook;
    }

    let rotate = FIGURES[currentLook](traitsFor(v.id), v).rotate;
    const blanketMaker = hasBlankets() && list.find((o) => o.blanketId === "bl-" + v.id && o.bx != null);
    if (currentLook === "person" && blanketMaker) rotate = blanketMaker.bangle;
    el.style.setProperty("--rot", rotate + "deg");

    el.style.left = v.x + "%";
    el.style.top = v.y + "%";
    el.classList.toggle("offline", !v.online);
  }
}

setInterval(draw, 30 * 1000);
showCounts(); 

function connect() {
  websocket = new WebSocket(wsUri);

  websocket.onopen = (e) => {
    writeToScreen("CONNECTED");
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

    // First message: everyone on the lawn → place me
    if (msg.type === "welcome") {
      writeToScreen(`RECEIVED: welcome (${msg.visitors.length} on the lawn)`);
      for (const v of msg.visitors) visitors[v.id] = v;

      // my figure is gone (first visit, or deleted after an hour) → new random figure
      if (!visitors[myId]) myId = randomId();
      try {
        localStorage.setItem("lawn-id", myId);
      } catch {}

      // back on my own figure if it's still on the lawn, otherwise placed as someone new
      const me = visitors[myId] || {
        id: myId,
        color: traitsFor(myId).shirt,
        joined: Date.now(),
        ...placeVisitor(),
      };
      sendMessage(JSON.stringify({ type: "join", visitor: me }));
      draw();
    }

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