import { CalendarRange, Gauge, History, LayoutDashboard, type LucideIcon, MapPinned, Settings, Tag, Users, FileText } from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; adminOnly?: boolean }

/** Menu admin (MASTERPLAN §8). `adminOnly` = disembunyikan dari ketua tim (penjagaan sebenarnya di middleware + halaman). Halaman diisi bertahap per WP; tautan yang belum ada akan 404 sampai WP-nya selesai. */
export const adminNav: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/monitoring", label: "Monitoring jatah", icon: Gauge },
  { href: "/admin/laporan", label: "Laporan", icon: FileText },
  { href: "/admin/kegiatan", label: "Kegiatan", icon: CalendarRange },
  { href: "/admin/petugas", label: "Petugas", icon: Users, adminOnly: true },
  { href: "/admin/wilayah", label: "Wilayah", icon: MapPinned, adminOnly: true },
  { href: "/admin/tujuan", label: "Tujuan kegiatan", icon: Tag, adminOnly: true },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings, adminOnly: true },
  { href: "/admin/audit", label: "Riwayat aktivitas", icon: History, adminOnly: true },
];
