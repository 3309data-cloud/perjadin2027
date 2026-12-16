import { NextResponse, type NextRequest } from "next/server";
import { isAdminOnlyPath, isStaff } from "@/lib/auth/permissions";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/token";

/**
 * Penjaga halaman (bukan API — API menjaga dirinya lewat requireSession).
 * /admin/**  → wajib admin/ketua tim dengan scope full (halaman khusus admin: lihat ADMIN_ONLY_PATHS).   /beranda, /laporan/** → wajib sesi apa pun.
 * /ganti-password → wajib sesi full. Sesi bertanda "wajib ganti password" hanya boleh ke /ganti-password.
 * Tanpa sesi → "/?next=<tujuan>" (halaman pilih nama). Gagal tertutup bila SESSION_SECRET kosong.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const secret = process.env.SESSION_SECRET;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token && secret ? await verifySession(token, secret) : null;

  const toLogin = (reason?: "admin" | "password") => {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    url.searchParams.set("next", pathname + search);
    if (reason) url.searchParams.set("reason", reason);
    return NextResponse.redirect(url);
  };

  if (!session) return toLogin(pathname === "/ganti-password" ? "password" : undefined);
  if (session.mustChangePassword && pathname !== "/ganti-password") {
    const url = req.nextUrl.clone();
    url.pathname = "/ganti-password";
    url.search = "";
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname === "/ganti-password" && session.scope !== "full") return toLogin("password");
  if (pathname.startsWith("/admin")) {
    if (!isStaff(session.role) || session.scope !== "full") return toLogin("admin");
    if (isAdminOnlyPath(pathname) && session.role !== "admin") {      // ketua tim ke halaman khusus admin → kembali ke dashboard-nya
      const url = req.nextUrl.clone(); url.pathname = "/admin/dashboard"; url.search = "";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/beranda/:path*", "/laporan/:path*", "/ganti-password"] };
