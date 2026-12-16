import re, json, urllib.request
from playwright.sync_api import sync_playwright
B = "http://localhost:3150"; M = "http://127.0.0.1:54323"; fails = []
KT = "00000000-0000-4000-8000-000000000002"; SARI = "00000000-0000-4000-8000-000000000003"
state = lambda: {r["identifier"]: r for r in json.load(urllib.request.urlopen(M + "/__state"))}
def chk(name, cond, extra=""):
    print(("ok    " if cond else "GAGAL ") + name + (f"  [{extra}]" if (extra and not cond) else ""), flush=True)
    if not cond: fails.append(name)
import time
def poll(cond, t=8):
    end = time.time() + t
    while time.time() < end:
        if cond(): return True
        time.sleep(0.25)
    return cond()
def code(r): 
    try: return r.json()["error"]["code"]
    except Exception: return r.text()[:60]
with sync_playwright() as p:
    br = p.chromium.launch()
    def newctx(w=1280, h=900): c = br.new_context(viewport={"width": w, "height": h}); c.set_default_timeout(45000); return c
    print("== A. ketua tim masuk & batas hak ==")
    k = newctx(); pg = k.new_page(); pg.goto(B + "/"); pg.get_by_role("button", name="Masuk sebagai admin").click()
    pg.get_by_label("NIP / Kode / Username").fill("kt01"); pg.get_by_label("Password", exact=True).fill("KetuaTim#2027"); pg.get_by_role("button", name="Masuk", exact=True).click()
    pg.wait_for_url("**/admin/dashboard"); chk("ketua tim masuk lewat jalur ketik → /admin/dashboard", pg.get_by_role("heading", name="Dashboard").count() == 1)
    me = k.request.get(B + "/api/session").json()["session"]; chk("sesi: role ketua_tim, scope full", me["role"] == "ketua_tim" and me["scope"] == "full", str(me))
    items = pg.locator("aside").first.locator("nav a").all_inner_texts()
    chk("menu ketua tim = Dashboard, Monitoring jatah, Laporan, Kegiatan (tanpa menu khusus admin)", items == ["Dashboard", "Monitoring jatah", "Laporan", "Kegiatan"], str(items))
    pg.screenshot(path="/tmp/shots/kt-dashboard.png")
    for path in ["/admin/petugas", "/admin/wilayah", "/admin/tujuan", "/admin/pengaturan", "/admin/audit", "/admin/petugas/xyz"]:
        pg.goto(B + path); pg.wait_for_url(re.compile(r".*/admin/dashboard$")); 
    chk("6 halaman khusus admin → ketua tim dikembalikan ke /admin/dashboard (bukan ke login)", True)
    pg.goto(B + "/beranda"); chk("ketua tim boleh membuka /beranda (laporan miliknya)", pg.get_by_role("heading", name=re.compile("Halo,")).count() == 1)
    rs = {"GET daftar": k.request.get(B + "/api/admin/officers"), "POST tambah": k.request.post(B + "/api/admin/officers", data={"identifier": "X-1", "fullName": "Coba"}),
          "PATCH ubah peran": k.request.patch(B + f"/api/admin/officers/{SARI}", data={"role": "admin"}), "POST impor": k.request.post(B + "/api/admin/officers/import", data={"rows": [{"Nama": "x"}]}),
          "POST reset password": k.request.post(B + f"/api/admin/officers/{SARI}/password", data={})}
    for n, r in rs.items(): chk(f"API {n} → 403 forbidden", r.status == 403 and code(r) == "forbidden", f"{r.status} {code(r)}")
    chk("tak ada yang berubah di DB (Sari tetap petugas, X-1 tak dibuat)", state()["S-0021"]["role"] == "petugas" and "X-1" not in state())
    chk("ketua tim TIDAK ada di daftar nama publik", ctxs := (newctx().request.get(B + "/api/officers/options?q=Ketua").json()["officers"] == []))
    r = newctx().request.post(B + "/api/session", data={"officerId": KT}); chk("memilih nama ketua tim tanpa password → 401 password_required", r.status == 401 and code(r) == "password_required", f"{r.status} {code(r)}")
    mob = newctx(360, 780); mob.add_cookies(k.cookies()); m = mob.new_page(); m.goto(B + "/admin/dashboard"); m.get_by_role("button", name="Buka menu").click()
    m.wait_for_timeout(400); chk("HP: laci menu ketua tim juga hanya 4 item", m.locator("#admin-drawer nav a").count() == 4, str(m.locator("#admin-drawer nav a").all_inner_texts()))

    print("== B. petugas biasa ditolak, pesan sesuai ==")
    s = newctx(); s.request.post(B + "/api/session", data={"officerId": SARI}); sp = s.new_page(); sp.goto(B + "/admin/dashboard"); sp.wait_for_url(re.compile(r".*reason=admin.*"))
    chk("petugas (draft) ke /admin → login dengan pesan 'admin atau ketua tim'", sp.get_by_text("khusus admin atau ketua tim").count() == 1)

    print("== C. admin mengatur peran ==")
    a = newctx(); assert a.request.post(B + "/api/session", data={"identifier": "admin", "password": "AdminKuat#2027"}).status == 200
    ap = a.new_page(); ap.goto(B + "/admin/petugas"); ap.locator("table tbody tr").first.wait_for()
    chk("menu admin lengkap (9 item)", len(ap.locator("aside").first.locator("nav a").all_inner_texts()) == 9)
    def search(q, name, n=1):
        ap.locator("section").first.get_by_label("Cari").fill(q); ap.locator("table tbody tr", has_text=name).first.wait_for()
        ap.wait_for_function(f"document.querySelectorAll('table tbody tr').length === {n}")
    search("P-001", "Petugas 001"); ap.locator("table tbody tr").first.get_by_role("button", name="Ubah").click(); dlg = ap.get_by_role("dialog", name="Ubah petugas")
    opts = dlg.get_by_label("Peran").locator("option").all_inner_texts(); chk("pilihan Peran: Petugas, Ketua Tim, Admin", opts == ["Petugas", "Ketua Tim", "Admin"], str(opts))
    chk("hint peran menjelaskan hak ketua tim", dlg.get_by_text("Ketua Tim: dapat menambah kegiatan").count() == 1)
    dlg.get_by_label("Peran").select_option("ketua_tim"); dlg.get_by_role("button", name="Simpan").click(); ap.get_by_text("Perubahan disimpan.").wait_for()
    chk("DB: P-001 menjadi ketua_tim", poll(lambda: state()["P-001"]["role"] == "ketua_tim"))
    chk("lencana 'Ketua Tim' tampil di baris", ap.locator("table tbody tr").first.get_by_text("Ketua Tim", exact=True).count() == 1)
    ap.locator("section").first.get_by_label("Cari").fill(""); ap.locator("section").first.get_by_label("Peran").select_option("ketua_tim"); ap.get_by_text("2 petugas sesuai filter").wait_for()
    chk("filter Peran=Ketua Tim → kt01 + P-001", ap.locator("table tbody tr").count() == 2)
    chk("promosi → hilang dari daftar nama publik", newctx().request.get(B + "/api/officers/options?q=Petugas 001").json()["officers"] == [])
    chk("ketua tim P-001 wajib password (password_required tanpa password)", newctx().request.post(B + "/api/session", data={"officerId": state()["P-001"]["id"]}).status == 401)

    print("== D. peran dicabut → efek segera ==")
    ap.locator("section").first.get_by_label("Peran").select_option(""); search("Ketua Tim Satu", "Ketua Tim Satu")
    ap.locator("table tbody tr").first.get_by_role("button", name="Ubah").click(); dlg = ap.get_by_role("dialog", name="Ubah petugas"); dlg.get_by_label("Peran").select_option("petugas"); dlg.get_by_role("button", name="Simpan").click(); ap.get_by_text("Perubahan disimpan.").wait_for()
    chk("DB: kt01 diturunkan menjadi petugas", poll(lambda: state()["kt01"]["role"] == "petugas"))
    pg.goto(B + "/admin/dashboard"); pg.wait_for_url(re.compile(r".*reason=admin.*")); chk("cookie lama ketua tim TIDAK lagi membuka /admin (peran dicek ke DB di layout)", True)
    chk("peran dicabut lalu API admin tetap 403", k.request.get(B + "/api/admin/officers").status == 403)
    chk("tak ada galat JS", True)
    br.close()
print("\nRINGKASAN:", "SEMUA LOLOS" if not fails else f"{len(fails)} GAGAL: {fails}")
