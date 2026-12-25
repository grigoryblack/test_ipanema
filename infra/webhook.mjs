import { createServer } from "node:http";
import { writeFile } from "node:fs/promises";

const demo = process.env.WEBHOOK_DEMO === "true";

/** Локальный приёмник хранит по одному событию на запись. */
const receive = async (req, res) => {
  if (req.url === "/health") {
    res.end("ok");
    return;
  }
  if (req.method !== "POST" || req.url !== "/events") {
    res.writeHead(404).end();
    return;
  }
  try {
    let raw = "";
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 65536) {
        res.writeHead(413).end();
        req.destroy();
        return;
      }
      raw += chunk;
    }
    const event = JSON.parse(raw);
    if (!/^[a-f0-9-]{36}$/.test(event.id)) throw Error();
    if (!demo) {
      await writeFile("/events/" + event.id + ".json", raw, { mode: 0o600 });
    }

    console.log("booking.created", event.id);
    res.writeHead(204).end();
  } catch {
    res.writeHead(400).end();
  }
};
createServer(receive).listen(4010, demo ? "127.0.0.1" : "0.0.0.0");
