"use strict";

const crypto = require("node:crypto");
const { searchPages, formatSearchMarkdown, site } = require("./agent-search.js");

const A2A_PROTOCOL_VERSION = "0.3.0";

function setStatus(res, code) {
  if (typeof res.status === "function") res.status(code);
  else res.statusCode = code;
}

function readJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (typeof req.body === "string") {
    try { return Promise.resolve(JSON.parse(req.body)); } catch { return Promise.resolve(null); }
  }
  if (typeof req.on !== "function") return Promise.resolve(null);
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))));
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch { resolve(null); }
    });
    req.on("error", () => resolve(null));
  });
}

module.exports = async function handler(req, res) {
  const method = String(req.method || "GET").toUpperCase();
  const host = String((req.headers && (req.headers["x-forwarded-host"] || req.headers.host)) || "localhost:3000").split(",", 1)[0].trim();
  const proto = String((req.headers && req.headers["x-forwarded-proto"]) || "https").split(",", 1)[0].trim();
  const origin = `${proto === "http" ? "http" : "https"}://${host}`;

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Accept, Content-Type, A2A-Version");
  res.setHeader("A2A-Protocol-Version", A2A_PROTOCOL_VERSION);

  if (method === "OPTIONS") {
    setStatus(res, 204);
    return res.end();
  }

  if (method === "GET") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 200);
    return res.end(
      JSON.stringify({
        name: `${site.name} Agent`,
        protocolVersion: A2A_PROTOCOL_VERSION,
        url: `${origin}/a2a`,
        skills: ["search_site", "get_site_context"],
      })
    );
  }

  const body = await readJsonBody(req);
  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 400);
    return res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid JSON-RPC 2.0 A2A request" } }));
  }

  if (body.method !== "message/send" && body.method !== "SendMessage") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 200);
    return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id ?? null, error: { code: -32601, message: `Method not found: ${body.method}` } }));
  }

  const parts = (body.params && body.params.message && Array.isArray(body.params.message.parts) && body.params.message.parts) || [];
  const text = parts.map((p) => p && p.text).filter(Boolean).join(" ").trim() || "endpoints";
  const result = searchPages(text);
  const markdown = formatSearchMarkdown(result, origin);

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  setStatus(res, 200);
  return res.end(
    JSON.stringify({
      jsonrpc: "2.0",
      id: body.id ?? null,
      result: {
        id: `task-${crypto.randomUUID()}`,
        status: { state: "completed" },
        artifacts: [
          {
            artifactId: "search-results",
            parts: [{ kind: "text", text: markdown }],
          },
        ],
      },
    })
  );
};
