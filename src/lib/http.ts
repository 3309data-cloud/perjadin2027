import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { camelize } from "@/lib/case";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string = "error",
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

/** Respons sukses: kunci selalu camelCase (D-21), kolom jsonb (data/config/value/details/payload) tidak diubah. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json(camelize(data), { status });
}

/** Ubah error apa pun menjadi respons JSON yang konsisten. */
export function fail(e: unknown) {
  if (e instanceof HttpError) {
    return NextResponse.json({ error: { code: e.code, message: e.message, ...e.extra } }, { status: e.status });
  }
  if (e instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "validation", message: "Data tidak valid.",
          issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } },
      { status: 422 },
    );
  }
  console.error("[unhandled]", e);
  return NextResponse.json({ error: { code: "internal", message: "Terjadi kesalahan pada server." } }, { status: 500 });
}
