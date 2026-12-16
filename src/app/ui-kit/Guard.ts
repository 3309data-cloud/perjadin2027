import { notFound } from "next/navigation";
/** Halaman pratinjau komponen hanya untuk pengembangan; di produksi menjadi 404. */
export function devOnly() { if (process.env.NODE_ENV === "production") notFound(); }
