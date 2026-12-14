"use strict";

const fs = require("node:fs");
const path = require("node:path");

const site = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "config", "site.json"), "utf8"));
const llmsText = fs.readFileSync(path.join(__dirname, "..", "llms.txt"), "utf8");

function searchPages(rawQuery) {
  const query = String(rawQuery || "").trim().toLowerCase();
  if (!query) return { query: "", totalMatches: 0, results: [] };
  const terms = query.split(/[^a-z0-9]+/).filter((t) => t.length > 1);
  const scored = [];
  for (const page of site.pages || []) {
    const hay = `${page.path} ${page.title} ${page.description} ${page.snippet}`.toLowerCase();
    let score = hay.includes(query) ? 5 : 0;
    for (const term of terms) {
      if (hay.includes(term)) score += 2;
    }
    if (score > 0) scored.push({ ...page, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return { query, totalMatches: scored.length, results: scored };
}

function formatSearchMarkdown(result, origin) {
  const lines = [
    "---",
    "agent:",
    `  endpoint: "${origin}/.well-known/search?q={query}"`,
    '  method: "GET"',
    "---",
    "",
    `# Search Results for "${result.query}"`,
    "",
  ];
  if (!result.results.length) {
    lines.push("No matching pages found.");
    return lines.join("\n");
  }
  for (const item of result.results) {
    lines.push(`## [${item.title}](${origin}${item.path})`);
    lines.push(`- ${item.description}`);
    lines.push(`> ${item.snippet}`, "");
  }
  return lines.join("\n");
}

function originFromReq(req) {
  const host = String((req.headers && (req.headers["x-forwarded-host"] || req.headers.host)) || "localhost:3000")
    .split(",", 1)[0]
    .trim();
  const proto = String((req.headers && req.headers["x-forwarded-proto"]) || "https").split(",", 1)[0].trim();
  return `${proto === "http" ? "http" : "https"}://${host}`;
}

function setStatus(res, code) {
  if (typeof res.status === "function") res.status(code);
  else res.statusCode = code;
}

function handler(req, res) {
  const origin = originFromReq(req);
  const urlObj = new URL(req.url || "/", origin);
  const isMarkdownHome = urlObj.searchParams.get("markdown") === "1";

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Vary", "Accept, Accept-Encoding");
  res.setHeader("RateLimit-Policy", '"public-agent-search";q=120;w=60');
  res.setHeader("RateLimit", '"public-agent-search";r=119;t=60');

  if (isMarkdownHome) {
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader("Link", '</.well-known/api-catalog>; rel="api-catalog", </llms.txt>; rel="alternate"; type="text/markdown"');
    setStatus(res, 200);
    return res.end(llmsText);
  }

  const q = urlObj.searchParams.get("q") || "";
  const accept = String((req.headers && req.headers.accept) || "").toLowerCase();
  const result = searchPages(q);

  if (accept.includes("application/json")) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    setStatus(res, 200);
    return res.end(JSON.stringify(result));
  }

  res.setHeader("Content-Type", "text/markdown; charset=utf-8");
  setStatus(res, 200);
  return res.end(formatSearchMarkdown(result, origin));
}

module.exports = handler;
module.exports.searchPages = searchPages;
module.exports.formatSearchMarkdown = formatSearchMarkdown;
module.exports.site = site;
