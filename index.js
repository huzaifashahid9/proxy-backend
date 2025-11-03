import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const REMOTE_BASE_RAW =
  process.env.REMOTE_API_BASE || "http://trvlnxtgateway.parikshan.net/api";
const REMOTE_BASE = REMOTE_BASE_RAW.replace(/\/+$/, "");

// API Key
const API_KEY =
  process.env.API_KEY ||
  "CUST01010101MqkRi0o1s5Qd0Fk6JGWoFxhMlbhjeGIeyhBTZBPLNkeQNOyd9acb";

app.post("/api/Availability", async (req, res) => {
  try {
    const upstreamUrl = `${REMOTE_BASE}/Availability`;

    // Match Postman headers exactly
    const headers = {
      "Content-Type": "application/json",
      Accept: "*/*",
      "User-Agent": "PostmanRuntime/7.37.0",
      "Cache-Control": "no-cache",
      "Postman-Token": "test", // optional placeholder
      Connection: "keep-alive",
      "Accept-Encoding": "gzip, deflate, br",
      apikey: API_KEY,
    };
    console.log("➡️  Proxying to:", upstreamUrl);
    console.log("📦 Payload:", req.body);

    const upstreamRes = await fetch(upstreamUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(req.body),
    });

    const text = await upstreamRes.text();

    try {
      const data = JSON.parse(text);
      res.status(upstreamRes.status).json(data);
    } catch {
      res.status(upstreamRes.status).send(text);
    }
  } catch (error) {
    console.error("❌ Proxy error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.all(/^\/api\/(.*)/, async (req, res) => {
  try {
    const rest = req.params[0] || "";
    const upstreamUrl = `${REMOTE_BASE}/${rest}`;
    console.log(`➡️  Forwarding: ${req.method} ${upstreamUrl}`);

    // Copy headers but strip problematic ones
    const {
      host,
      connection,
      "content-length": cl,
      "accept-encoding": ae,
      ...incoming
    } = req.headers;
    const headers = {
      ...incoming,
      Accept: "*/*",
      "User-Agent": "NodeProxy/1.0",
      Connection: "keep-alive",
      apikey: API_KEY,
    };

    const options = { method: req.method, headers };

    if (req.method !== "GET" && req.method !== "HEAD" && req.body) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(req.body);
    }

    const upstreamRes = await fetch(upstreamUrl, options);
    const text = await upstreamRes.text();

    try {
      const data = JSON.parse(text);
      res.status(upstreamRes.status).json(data);
    } catch {
      if (upstreamRes.headers.get("content-type")) {
        res.set("content-type", upstreamRes.headers.get("content-type"));
      }
      res.status(upstreamRes.status).send(text);
    }
  } catch (error) {
    console.error("❌ Generic proxy error:", error);
    res.status(502).json({ error: "Bad Gateway", detail: error.message });
  }
});

app.listen(port, () => {
  console.log(`🚀 Proxy server running at: http://localhost:${port}`);
  console.log(`🔁 Forwarding /api/* → ${REMOTE_BASE}`);
});
