import assert from "node:assert/strict";
import { ymd } from "/home/claude/perjadin/src/lib/schemas/common.ts";
import { safeNextPath } from "/home/claude/perjadin/src/lib/auth/redirect.ts";
for (const ok of ["2026-12-14", "2028-02-29", "2026-01-01"]) assert.ok(ymd.safeParse(ok).success, ok);
for (const bad of ["2026-13-99", "2026-02-30", "2027-02-29", "26-1-1", "2026-12-14T00:00", "", "2026-00-10"]) assert.ok(!ymd.safeParse(bad).success, bad);
assert.equal(safeNextPath("/admin/kegiatan?x=1"), "/admin/kegiatan?x=1");
for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "javascript:alert(1)", "", null, undefined, "/a\r\nSet-Cookie:x"]) assert.equal(safeNextPath(bad as any), "/beranda", String(bad));
assert.equal(safeNextPath("//x", "/"), "/");
console.log("ymd (kalender nyata) + safeNextPath (open-redirect) OK");
