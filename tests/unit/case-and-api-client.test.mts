import http from "node:http";
import assert from "node:assert/strict";
import { camelize } from "/home/claude/perjadin/src/lib/case.ts";
import { api, ApiError, errorMessage, setUnauthenticatedHandler } from "/home/claude/perjadin/src/lib/client/api.ts";

// --- camelize ---
const out = camelize({ report_id: "1", stop_id: null, nested: { file_name: "a", list: [{ drive_file_id: "x" }] },
  data: { keep_me: 1 }, value: { a_b: 2 }, created_at: "2026-01-01T00:00:00Z" }) as any;
assert.deepEqual(Object.keys(out).sort(), ["createdAt","data","nested","reportId","stopId","value"]);
assert.equal(out.nested.list[0].driveFileId, "x");
assert.deepEqual(out.data, { keep_me: 1 });   // jsonb tidak disentuh
assert.deepEqual(out.value, { a_b: 2 });
assert.equal(out.stopId, null);
console.log("camelize OK");

// --- api client vs server tiruan ---
let flaky = 0, unauth = 0;
const srv = http.createServer((req, res) => {
  const send = (s: number, b: string, t = "application/json") => { res.writeHead(s, { "Content-Type": t }); res.end(b); };
  if (req.url === "/ok") return send(200, JSON.stringify({ hello: "dunia" }));
  if (req.url === "/echo") { let d = ""; req.on("data", c => d += c); req.on("end", () => send(200, JSON.stringify({ got: JSON.parse(d), ct: req.headers["content-type"] }))); return; }
  if (req.url === "/dup") return send(409, JSON.stringify({ error: { code: "duplicate_report", message: "Sudah ada.", existingReportId: "r1" } }));
  if (req.url === "/val") return send(422, JSON.stringify({ error: { code: "validation", message: "Data tidak valid.", issues: [{ path: "reportDate", message: "Wajib" }] } }));
  if (req.url === "/413") return send(413, "Request Entity Too Large", "text/plain");
  if (req.url === "/503html") return send(503, "<html>sibuk</html>", "text/html");
  if (req.url === "/500html") return send(500, "<html>boom</html>", "text/html");
  if (req.url === "/401") { unauth++; return send(401, JSON.stringify({ error: { code: "unauthenticated", message: "Pilih nama." } })); }
  if (req.url === "/flaky") { flaky++; return flaky < 3 ? send(503, JSON.stringify({ error: { code: "x", message: "sibuk" } })) : send(200, "{}"); }
  if (req.url === "/slow") return void setTimeout(() => send(200, "{}"), 500);
  if (req.url === "/garbage") return send(200, "bukan json", "text/html");
  send(404, "{}");
});
await new Promise<void>(r => srv.listen(0, r));
const base = `http://127.0.0.1:${(srv.address() as any).port}`;
const err = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as ApiError; } throw new Error("harus gagal"); };

assert.deepEqual(await api(base + "/ok"), { hello: "dunia" });
const echo: any = await api(base + "/echo", { method: "POST", body: { a: 1 } });
assert.deepEqual(echo.got, { a: 1 }); assert.equal(echo.ct, "application/json");
let e = await err(api(base + "/dup", { method: "POST" }));
assert.ok(e instanceof ApiError); assert.equal(e.code, "duplicate_report"); assert.equal(e.status, 409); assert.equal(e.extra.existingReportId, "r1");
e = await err(api(base + "/val", { method: "POST" })); assert.equal(e.issues?.[0].path, "reportDate");
e = await err(api(base + "/413", { method: "POST" })); assert.equal(e.code, "too_large");
e = await err(api(base + "/500html", { method: "POST" })); assert.equal(e.code, "server"); assert.ok(!e.retryable);   // 500 = bug, tidak diulang
  e = await err(api(base + "/503html", { method: "POST", retries: 0 })); assert.equal(e.code, "server"); assert.ok(e.retryable);
let called = 0; setUnauthenticatedHandler(() => called++);
e = await err(api(base + "/401")); assert.equal(e.code, "unauthenticated"); assert.equal(called, 1); assert.equal(unauth, 1);
assert.deepEqual(await api(base + "/flaky"), {}); assert.equal(flaky, 3);  // GET: 2x coba ulang lalu berhasil
flaky = 0; e = await err(api(base + "/flaky", { method: "POST" })); assert.equal(flaky, 1);  // POST: tanpa coba ulang
e = await err(api(base + "/slow", { timeoutMs: 100, retries: 0 })); assert.equal(e.code, "timeout");
e = await err(api(base + "/garbage")); assert.equal(e.code, "bad_response");
const ac = new AbortController(); const p = err(api(base + "/slow", { signal: ac.signal, retries: 0 })); setTimeout(() => ac.abort(), 50);
assert.equal((await p).code, "aborted");
srv.close(); srv.closeAllConnections?.();
e = await err(api(base + "/ok", { retries: 0 })); assert.equal(e.code, "network"); assert.match(errorMessage(e), /koneksi/);
assert.equal(errorMessage(new Error("x"), "cadangan"), "cadangan");
console.log("api client OK (13 skenario)");
