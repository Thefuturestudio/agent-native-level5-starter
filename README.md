# Agent-Native Level 5 Starter

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FThefuturestudio%2Fagent-native-level5-starter)

**Live Demo:** [https://agent-native-level5-starter.vercel.app](https://agent-native-level5-starter.vercel.app)

A minimal, zero-dependency, zero-environment-variable Vercel starter template implementing a **Level-5 Agent-Native Website** out of the box.

Built and open-sourced under MIT by **[The Future Studio](https://thefuturestudio.online/developers/)**.

## Included Out of the Box

| Layer | Route | What It Does |
|---|---|---|
| **Level 1** | `/robots.txt`, `/llms.txt` | Explicit `Content-Signal` permissions + compact Markdown overview |
| **Level 2** | `/` (`Accept: text/markdown`) | Serves semantic HTML to browsers and Markdown to AI agents with RFC 8288 `Link` + `Vary: Accept` headers |
| **Level 3** | `/.well-known/api-catalog`, `/.well-known/agent-skills/index.json` | RFC 9727 linkset + SHA-256 verified `SKILL.md` discovery |
| **Level 4** | `/mcp`, `/.well-known/mcp/server-card.json`, `/a2a`, `/.well-known/agent-card.json` | Stateless Streamable HTTP MCP (`2025-06-18`) + read-only A2A (`0.3.0`) JSON-RPC |
| **Level 5** | DNSSEC + DNS-AID (`_mcp._agents`, `_a2a._agents`) | Blueprint below to bind cryptographic DNS discovery on your custom domain |

## Local Verification

```bash
git clone https://github.com/Thefuturestudio/agent-native-level5-starter.git
cd agent-native-level5-starter
npm test
```

## Customize for Your Brand (2 Minutes)

1. Edit [`config/site.json`](config/site.json) with your site title, organization name, and public page index.
2. Update [`llms.txt`](llms.txt) and `.well-known/*.json` with your custom domain.
3. Click **Deploy with Vercel** above — no build step or API keys required.

## Reaching Level 5 (DNSSEC + DNS-AID)

After attaching your custom domain in Vercel:
1. Enable **DNSSEC** at your DNS host (e.g., Cloudflare) and publish the DS record at your registrar (confirm `AD: true` via `https://dns.google/resolve?name=yourdomain.com&type=DS`).
2. Add `HTTPS` DNS records for `_mcp._agents.yourdomain.com`, `_a2a._agents.yourdomain.com`, and `_index._agents.yourdomain.com` pointing to `yourdomain.com` (`priority 1`, `alpn="h2"`).
3. Verify your deployment with [`agent-ready-level5-checklist`](https://github.com/Thefuturestudio/agent-ready-level5-checklist).

## License

MIT — Copyright (c) 2026 The Future Studio Agency, LLC.
