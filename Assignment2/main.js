const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const PORT = process.env.PORT || 8080;
const DATA_FILE = path.join(__dirname, "visitors.json");

/* ---------- visitor list ---------- */

let visitors = {};
try {
  visitors = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
} catch {
  visitors = {};
}
// Nobody is connected when the server starts
for (const id in visitors) visitors[id].online = false;

function save() {
  fs.writeFile(DATA_FILE, JSON.stringify(visitors, null, 2), () => {});
}

/* ---------- files the browser can ask for ---------- */

const FILES = {
  "/": ["index.html", "text/html"],
  "/index.html": ["index.html", "text/html"],
  "/style.css": ["style.css", "text/css"],
  "/script.js": ["script.js", "text/javascript"],
};

const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url === "/favicon.ico") {
    res.writeHead(204); // no icon yet
    return res.end();
  }
  const file = FILES[url];
  if (!file) {
    res.writeHead(404);
    return res.end("Not found");
  }
  fs.readFile(path.join(__dirname, file[0]), (err, data) => {
    if (err) {
      res.writeHead(500);
      return res.end("Error");
    }
    res.writeHead(200, { "Content-Type": file[1] + "; charset=utf-8" });
    res.end(data);
  });
});

/* ---------- WebSocket: a visitor arrives ---------- */

const clients = new Set(); // { socket, visitorId, buffer }

server.on("upgrade", (req, socket) => {
  const key = req.headers["sec-websocket-key"];
  const accept = crypto
    .createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");

  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
      "Upgrade: websocket\r\n" +
      "Connection: Upgrade\r\n" +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  console.log("CONNECTED");
  const client = { socket, visitorId: null, buffer: Buffer.alloc(0) };
  clients.add(client);

  // Tell the newcomer about everyone who has been on the lawn
  send(client, { type: "welcome", visitors: Object.values(visitors) });

  socket.on("data", (chunk) => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    readFrames(client);
  });
  socket.on("close", () => disconnect(client));
  socket.on("error", () => disconnect(client));
});

/* websocket */

function readFrames(client) {
  let buf = client.buffer;

  while (buf.length >= 2) {
    const opcode = buf[0] & 0x0f;
    const masked = (buf[1] & 0x80) !== 0;
    let len = buf[1] & 0x7f;
    let offset = 2;

    if (len === 126) {
      if (buf.length < 4) break;
      len = buf.readUInt16BE(2);
      offset = 4;
    } else if (len === 127) {
      if (buf.length < 10) break;
      len = Number(buf.readBigUInt64BE(2));
      offset = 10;
    }

    const maskLen = masked ? 4 : 0;
    if (buf.length < offset + maskLen + len) break; // wait for the rest

    let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
    if (masked) {
      const mask = buf.subarray(offset, offset + 4);
      payload = Buffer.from(payload.map((b, i) => b ^ mask[i % 4]));
    }
    buf = buf.subarray(offset + maskLen + len);

    if (opcode === 0x1) handleMessage(client, payload.toString("utf8")); // text
    else if (opcode === 0x8) return client.socket.end();                  // close
    else if (opcode === 0x9) writeFrame(client.socket, payload, 0xa);     // ping → pong
  }

  client.buffer = buf;
}

function writeFrame(socket, payload, opcode = 0x1) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  let header;
  if (data.length < 126) {
    header = Buffer.from([0x80 | opcode, data.length]);
  } else if (data.length < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(data.length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(data.length), 2);
  }
  if (!socket.destroyed) socket.write(Buffer.concat([header, data]));
}

function send(client, message) {
  writeFrame(client.socket, typeof message === "string" ? message : JSON.stringify(message));
}

function broadcast(message) {
  for (const c of clients) send(c, message);
}

/* ---------- what the lawn does with messages ---------- */

function handleMessage(client, text) {
  // Keep-alive from the browser, like the MDN example
  if (text === "ping") return send(client, "pong");

  let msg;
  try {
    msg = JSON.parse(text);
  } catch {
    return;
  }

  // A visitor joins (or reconnects after a dropped connection)
  if (msg.type === "join" && msg.visitor && typeof msg.visitor.id === "string") {
    const v = msg.visitor;
    const existing = visitors[v.id];

    visitors[v.id] = {
      id: v.id,
      color: existing ? existing.color : String(v.color),
      x: existing ? existing.x : Number(v.x),
      y: existing ? existing.y : Number(v.y),
      groupId: existing ? existing.groupId : String(v.groupId),
      joined: existing ? existing.joined : Date.now(),
      online: true,
    };

    client.visitorId = v.id;
    console.log(`RECEIVED: join ${v.id}`);
    save();
    broadcast({ type: "update", visitor: visitors[v.id] });
  }
}

function disconnect(client) {
  if (!clients.has(client)) return;
  clients.delete(client);
  console.log("DISCONNECTED");

  const id = client.visitorId;
  if (id && visitors[id]) {
    visitors[id].online = false;
    save();
    broadcast({ type: "update", visitor: visitors[id] });
  }
}

server.listen(PORT, () => {
  console.log(`Lawn running at http://127.0.0.1:${PORT}`);
});