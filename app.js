(function () {
  const out = document.getElementById("output");
  if (!out) return;

  const checks = {
    mcp: () =>
      fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
      }),
    "mcp-tools": () =>
      fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
      }),
    a2a: () =>
      fetch("/a2a", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "message/send",
          params: { message: { role: "user", parts: [{ kind: "text", text: "endpoints" }] } },
        }),
      }),
    search: () => fetch("/.well-known/search?q=endpoints"),
    markdown: () => fetch("/", { headers: { Accept: "text/markdown" } }),
    context: () => fetch("/api/v1/site-context"),
  };

  document.querySelectorAll("[data-check]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.getAttribute("data-check");
      out.textContent = `Running ${key}...`;
      try {
        const res = await checks[key]();
        const ct = res.headers.get("content-type") || "unknown";
        const body = await res.text();
        let formatted = body;
        if (ct.includes("json")) {
          try { formatted = JSON.stringify(JSON.parse(body), null, 2); } catch {}
        }
        out.textContent = `HTTP ${res.status} | Content-Type: ${ct}\n\n${formatted}`;
      } catch (err) {
        out.textContent = `Request failed: ${err.message}`;
      }
    });
  });
})();
