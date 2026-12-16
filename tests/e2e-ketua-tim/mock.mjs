import http from "node:http"; import fs from "node:fs"; import crypto from "node:crypto";
const rows = JSON.parse(fs.readFileSync((process.env.SEED ?? "/tmp/w31/seed.json"), "utf8"));
let maxUrl = 0, requests = 0;
const DEF = { status: null, rank_group: null, role: "petugas", is_active: true, failed_attempts: 0, locked_until: null, must_change_password: true };
const like = (pat, val) => new RegExp("^" + pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i").test(String(val ?? ""));
const orMatch = (r, expr) => expr.replace(/^\(|\)$/g, "").split(",").some((part) => { const [col, op, ...rest] = part.split("."); return op === "ilike" && like(rest.join("."), r[col]); });
const matches = (r, [k, v]) => {
  if (["select", "order", "limit", "offset"].includes(k)) return true;
  if (k === "or") return orMatch(r, v);
  if (v.startsWith("eq.")) return String(r[k]) === v.slice(3);
  if (v.startsWith("neq.")) return String(r[k]) !== v.slice(4);
  if (v.startsWith("in.(")) return v.slice(4, -1).split(",").map((x) => x.replace(/^"|"$/g, "")).includes(String(r[k]));
  if (v === "not.is.null") return r[k] != null;
  return true;
};
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); const t = u.pathname.split("/").pop(); let body = "";
  maxUrl = Math.max(maxUrl, req.url.length); if (u.pathname.startsWith("/rest")) requests++;
  req.on("data", (c) => body += c); req.on("end", () => {
    const send = (s, b, hdr = {}) => { res.writeHead(s, { "Content-Type": "application/json", ...hdr }); res.end(b === undefined ? "" : JSON.stringify(b)); };
    const obj = (req.headers.accept || "").includes("vnd.pgrst.object"), prefer = req.headers.prefer || "";
    const rep = (list, status) => obj ? (list.length === 1 ? send(status, list[0]) : send(406, { code: "PGRST116", details: `The result contains ${list.length} rows`, message: "JSON object requested, multiple (or no) rows returned" })) : send(status, list);
    const filt = () => rows.filter((r) => [...u.searchParams].every((kv) => matches(r, kv)));
    if (u.pathname === "/__state") return send(200, rows);
    if (u.pathname === "/__stats") return send(200, { maxUrl, requests });
    if (t === "officers" && req.method === "GET") {
      let out = filt(); const total = out.length;
      if (u.searchParams.get("order")?.startsWith("full_name")) out = [...out].sort((a, b) => a.full_name.localeCompare(b.full_name));
      const off = Number(u.searchParams.get("offset") ?? 0), lim = Number(u.searchParams.get("limit") ?? 100000);
      out = out.slice(off, off + lim);
      const hdr = prefer.includes("count=exact") ? { "Content-Range": out.length ? `${off}-${off + out.length - 1}/${total}` : `*/${total}` } : {};
      return obj ? rep(out, 200) : send(200, out, hdr);
    }
    if (t === "officers" && req.method === "POST") {
      const items = [].concat(JSON.parse(body)); const made = [];
      for (const it of items) {
        if (rows.some((r) => r.identifier === it.identifier) || made.some((r) => r.identifier === it.identifier))
          return send(409, { code: "23505", message: 'duplicate key value violates unique constraint "officers_identifier_key"' });
        made.push({ id: crypto.randomUUID(), ...DEF, ...it });
      }
      rows.push(...made);
      return prefer.includes("return=representation") ? rep(made, 201) : send(201);
    }
    if (t === "officers" && req.method === "PATCH") {
      const hit = filt(); hit.forEach((r) => Object.assign(r, JSON.parse(body)));
      return prefer.includes("return=representation") ? rep(hit, 200) : send(204);
    }
    if (t === "app_settings") return send(200, [{ value: false }]);
    if (t === "audit_log") return send(201);
    send(404, { code: "PGRST205", message: "mock: tidak ada " + t });
  });
}).listen(Number(process.env.PORT ?? 54322), () => console.log("mock siap"));
