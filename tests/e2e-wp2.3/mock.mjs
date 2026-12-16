import http from "node:http"; import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync("/tmp/seed.json", "utf8"));
const cmp = (row, k, v) => { if (v.startsWith("eq.")) return String(row[k]) === v.slice(3); return true; };
const orMatch = (row, expr) => expr.replace(/^\(|\)$/g, "").split(",").every(() => true) && expr.replace(/^\(|\)$/g, "").split(",").some((part) => {
  const [col, op, ...rest] = part.split("."); const pat = rest.join(".");
  const re = new RegExp("^" + pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i"); return op === "ilike" && re.test(String(row[col] ?? "")); });
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); const t = u.pathname.split("/").pop(); let body = "";
  req.on("data", (c) => body += c); req.on("end", () => {
    const send = (s, b) => { res.writeHead(s, { "Content-Type": "application/json", "Content-Range": "0-0/*" }); res.end(b === undefined ? "" : JSON.stringify(b)); };
    if (u.pathname === "/__state") return send(200, rows);
    if (t === "officers" && req.method === "GET") {
      let out = rows.filter((r) => [...u.searchParams].every(([k, v]) => ["select", "order", "limit"].includes(k) ? true : k === "or" ? orMatch(r, v) : cmp(r, k, v)));
      if (u.searchParams.get("order")?.startsWith("full_name")) out = [...out].sort((a, b) => a.full_name.localeCompare(b.full_name));
      return send(200, out.slice(0, Number(u.searchParams.get("limit") ?? 1000)));
    }
    if (t === "officers" && req.method === "PATCH") { const id = u.searchParams.get("id")?.slice(3); const r = rows.find((x) => x.id === id); if (r) Object.assign(r, JSON.parse(body)); return send(204); }
    if (t === "app_settings") return send(200, [{ value: false }]);
    if (t === "audit_log") return send(201);
    send(404, { code: "PGRST205", message: "mock: tidak ada " + t });
  });
}).listen(54321, () => console.log("mock siap"));
