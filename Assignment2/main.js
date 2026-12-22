const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const PORT = process.env.PORT || 8080;
const FADE_TIME = 60 * 60 * 1000;

// visitor list

let visitors = {};

function forgetOld() {
  const now = Date.now();
  for (const id in visitors) {
    const v = visitors[id];
    if (!v.online && v.left && now - v.left > FADE_TIME) delete visitors[id];
  }
}
setInterval(forgetOld, 60 * 1000)

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};
const PRIVATE = ["main.js"];

const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/") url = "/index.html";
  if (url === "/favicon.ico") {
    res.writeHead(204); // no icon yet
    return res.end();
  }

  const file = path.join(__dirname, path.normalize(url));
  const type = TYPES[path.extname(file).toLowerCase()];
  const insideFolder = file.startsWith(__dirname + path.sep);

  if (!insideFolder || !type || PRIVATE.includes(path.relative(__dirname, file))) {
    res.writeHead(404);
    return res.end("Not found");
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
});

// when visitor arrives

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
  forgetOld();
  send(client, { type: "welcome", visitors: Object.values(visitors) });

  socket.on("data", (chunk) => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    readFrames(client);
  });
  socket.on("close", () => disconnect(client));
  socket.on("error", () => disconnect(client));
});

// reading and writing messages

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

    const num = (n) => (n == null || n === "" || !Number.isFinite(Number(n)) ? null : Number(n));
    const text = (t) => (t == null ? null : String(t).slice(0, 40));
    const from = existing || v;

    visitors[v.id] = {
      id: v.id,
      color: text(from.color),
      x: num(from.x),
      y: num(from.y),
      groupId: text(from.groupId),
      joined: existing ? existing.joined : Date.now(),
      online: true,
      left: null,
      // picnic blanket (only for people who share one)
      blanketId: text(from.blanketId),
      seat: num(from.seat),
      firstSeat: num(from.firstSeat),
      bx: num(from.bx),
      by: num(from.by),
      bangle: num(from.bangle),
      rotate: num(from.rotate),
    };

    client.visitorId = v.id;
    console.log(`RECEIVED: join ${v.id}`);
    broadcast({ type: "update", visitor: visitors[v.id] });
  }
}

function disconnect(client) {
  if (!clients.has(client)) return;
  clients.delete(client);
  console.log("DISCONNECTED");

  const id = client.visitorId;
  // the same person can have the site open in more than one tab:
  // they only "leave" when their last tab closes
  const stillHere = [...clients].some((c) => c.visitorId === id);
  if (id && visitors[id] && !stillHere) {
    visitors[id].online = false;
    visitors[id].left = Date.now(); // they fade out, and are deleted in an hour
    broadcast({ type: "update", visitor: visitors[id] });
  }
}

server.listen(PORT, () => {
  console.log(`Lawn running at http://127.0.0.1:${PORT}`);
});


// to test, 
// Run it: node main.js