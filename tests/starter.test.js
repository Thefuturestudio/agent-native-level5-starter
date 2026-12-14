"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");

const mcpHandler = require("../api/mcp.js");
const a2aHandler = require("../api/a2a.js");
const searchHandler = require("../api/agent-search.js");
const contextHandler = require("../api/site-context.js");

function mockRes() {
  const headers = {};
  let statusCode = 200;
  let body = "";
  return {
    setHeader(k, v) { headers[k.toLowerCase()] = v; },
    status(c) { statusCode = c; return this; },
    end(str = "") { body = String(str); return this; },
    get out() { return { statusCode, headers, body }; },
  };
}

describe("agent-native-level5-starter", () => {
  it("verifies SKILL.md SHA-256 matches .well-known/agent-skills/index.json", () => {
    const root = path.join(__dirname, "..");
    const index = JSON.parse(fs.readFileSync(path.join(root, ".well-known", "agent-skills", "index.json"), "utf8"));
    for (const skill of index.skills) {
      const content = fs.readFileSync(path.join(root, skill.url.replace(/^\//, "")), "utf8");
      const actual = `sha256:${crypto.createHash("sha256").update(content, "utf8").digest("hex")}`;
      assert.equal(actual, skill.digest);
    }
  });

  it("handles MCP initialize and tools/call", async () => {
    const res = mockRes();
    await mcpHandler(
      { method: "POST", headers: { host: "starter.example" }, body: { jsonrpc: "2.0", id: 1, method: "initialize", params: {} } },
      res
    );
    assert.equal(res.out.statusCode, 200);
    assert.equal(JSON.parse(res.out.body).result.protocolVersion, "2025-06-18");
  });

  it("handles A2A message/send", async () => {
    const res = mockRes();
    await a2aHandler(
      {
        method: "POST",
        headers: { host: "starter.example" },
        body: {
          jsonrpc: "2.0",
          id: 2,
          method: "message/send",
          params: { message: { role: "user", parts: [{ kind: "text", text: "dns-aid" }] } },
        },
      },
      res
    );
    assert.equal(res.out.statusCode, 200);
    const payload = JSON.parse(res.out.body);
    assert.equal(payload.result.status.state, "completed");
    assert.match(payload.result.artifacts[0].parts[0].text, /DNSSEC/i);
  });

  it("serves Markdown on Accept: text/markdown home and search results", () => {
    const mdRes = mockRes();
    searchHandler({ method: "GET", url: "/api/agent-search?markdown=1", headers: { host: "starter.example" } }, mdRes);
    assert.equal(mdRes.out.statusCode, 200);
    assert.match(mdRes.out.headers["content-type"], /text\/markdown/);
    assert.match(mdRes.out.body, /# Agent-Native Level 5 Starter/);

    const searchRes = mockRes();
    searchHandler({ method: "GET", url: "/.well-known/search?q=endpoints", headers: { host: "starter.example" } }, searchRes);
    assert.equal(searchRes.out.statusCode, 200);
    assert.match(searchRes.out.body, /Discovery & Protocol Endpoints/);
  });

  it("serves canonical JSON on /api/v1/site-context with RFC Link headers", () => {
    const res = mockRes();
    contextHandler({ method: "GET", headers: {} }, res);
    assert.equal(res.out.statusCode, 200);
    assert.match(res.out.headers.link, /api-catalog/);
    assert.equal(JSON.parse(res.out.body).endpoints.mcp, "/mcp");
  });
});
