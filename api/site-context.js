"use strict";

const { site } = require("./agent-search.js");

function setStatus(res, code) {
  if (typeof res.status === "function") res.status(code);
  else res.statusCode = code;
}

module.exports = function handler(req, res) {
  const method = String(req.method || "GET").toUpperCase();
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("API-Version", "1");
  res.setHeader("Vary", "Accept, Accept-Encoding");
  res.setHeader("RateLimit-Policy", '"public-site-context";q=60;w=60');
  res.setHeader("RateLimit", '"public-site-context";r=59;t=60');
  res.setHeader(
    "Link",
    '</.well-known/api-catalog>; rel="api-catalog", </openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json", </llms.txt>; rel="alternate"; type="text/markdown"'
  );

  if (method === "OPTIONS") {
    setStatus(res, 204);
    return res.end();
  }
  if (method !== "GET" && method !== "HEAD") {
    res.setHeader("Content-Type", "application/problem+json; charset=utf-8");
    setStatus(res, 405);
    return res.end(JSON.stringify({ title: "Method Not Allowed", status: 405 }));
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  setStatus(res, 200);
  if (method === "HEAD") return res.end();
  return res.end(
    JSON.stringify({
      name: site.name,
      organization: site.organization,
      tagline: site.tagline,
      description: site.description,
      languages: site.languages,
      contactEmail: site.contactEmail,
      endpoints: {
        mcp: "/mcp",
        a2a: "/a2a",
        search: "/.well-known/search?q={query}",
        llms: "/llms.txt",
        apiCatalog: "/.well-known/api-catalog",
        agentSkills: "/.well-known/agent-skills/index.json",
      },
    })
  );
};
