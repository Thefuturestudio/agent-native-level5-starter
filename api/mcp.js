"use strict";

const { searchPages, formatSearchMarkdown, site } = require("./agent-search.js");

const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = Object.freeze({
  name: "agent-native-level5-starter",
  title: site.name,
  version: "1.0.0",
});

const TOOLS = Object.freeze([
  {
    name: "search_site",
    title: "Search Site",
    description: "Search public pages and return ranked Markdown snippets.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", minLength: 1, maxLength: 512 },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "get_site_context",
    title: "Get Site Context",
    description: "Return canonical site metadata and discovery endpoints.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
]);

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

function handleRpc(msg, origin) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return { jsonrpc: "2.0", id: msg && msg.id ? msg.id : null, error: { code: -32600, message: "Invalid Request" } };
  }
  const { id, method, params } = msg;
  if (method.startsWith("notifications/")) return null;
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  if (method === "tools/call") {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    if (name === "get_site_context") {
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(site, null, 2) }], structuredContent: site, isError: false },
      };
    }
    if (name === "search_site") {
      const resData = searchPages(args.query || "");
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: formatSearchMarkdown(resData, origin) }],
          structuredContent: resData,
          isError: false,
        },
      };
    }
    return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${name}` } };
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

module.exports = async function handler(req, res) {
  const method = String(req.method || "GET").toUpperCase();
  const host = String((req.headers && (req.headers["x-forwarded-host"] || req.headers.host)) || "localhost:3000").split(",", 1)[0].trim();
  const proto = String((req.headers && req.headers["x-forwarded-proto"]) || "https").split(",", 1)[0].trim();
  const origin = `${proto === "http" ? "http" : "https"}://${host}`;

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Accept, Content-Type, MCP-Protocol-Version, Mcp-Session-Id");
  res.setHeader("MCP-Protocol-Version", PROTOCOL_VERSION);
  res.setHeader("RateLimit-Policy", '"public-mcp";q=120;w=60');
  res.setHeader("RateLimit", '"public-mcp";r=119;t=60');

  if (method === "OPTIONS") {
    setStatus(res, 204);
    return res.end();
  }
  if (method === "GET") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 200);
    return res.end(
      JSON.stringify({
        serverInfo: SERVER_INFO,
        protocolVersion: PROTOCOL_VERSION,
        transport: { type: "streamable-http", endpoint: `${origin}/mcp` },
        tools: TOOLS.map(({ name, description }) => ({ name, description })),
      })
    );
  }
  if (method !== "POST") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 405);
    return res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Method Not Allowed" } }));
  }

  const body = await readJsonBody(req);
  if (!body) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 400);
    return res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }));
  }

  const reply = handleRpc(body, origin);
  if (reply === null) {
    setStatus(res, 202);
    return res.end();
  }
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  setStatus(res, 200);
  return res.end(JSON.stringify(reply));
};
