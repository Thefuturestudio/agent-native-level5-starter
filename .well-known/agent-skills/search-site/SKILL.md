# Search Site Skill

Use `GET /.well-known/search?q=<query>` or the MCP tool `search_site` at `POST /mcp` to search public pages on this site.

## Guidelines
- Prefer `Accept: text/markdown` for compact Markdown output with YAML front matter.
- Use `GET /api/v1/site-context` for canonical organization metadata instead of scraping HTML.
