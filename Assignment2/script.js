const wsUri = location.protocol === "file:"
  ? "ws://127.0.0.1:8080/"
  : `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/`;

const output = document.querySelector("#output");
const lawn = document.querySelector("#lawn");
const countEl = document.querySelector("#count");

const CIRCLE_SIZE = 48;              // keep in sync with .visitor in style.css
const MIN_DISTANCE = 70;             // how far apart new groups try to be (px)
const GROUP_WINDOW = 60 * 60 * 1000; // 1 hour. Use 60 * 1000 (1 min) to test
const GROUP_SPACING = 58;            // px between members of a group
const MAX_VISIBLE = 50;              // oldest offline visitors hide past this
const COLORS = ["#F2C94C", "#E07A8B", "#5DA9E9", "#F28C38", "#9B6FD1", "#FFFFFF", "#C94F3D"];

let websocket;
let pingInterval;

/* ---------- log (from the MDN example) ---------- */

function writeToScreen(message) {
  const p = document.createElement("p");
  p.textContent = message;
  output.prepend(p);
  while (output.children.length > 6) output.lastChild.remove(); // keep it short
}

function sendMessage(message) {
  writeToScreen(`SENT: ${message.length > 40 ? message.slice(0, 40) + "…" : message}`);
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

  countEl.textContent = list.filter((v) => v.online).length;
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