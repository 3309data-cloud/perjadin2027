// Konversi snake_case (kolom DB) → camelCase (JSON API, MASTERPLAN D-21). Murni, tanpa dependensi.

type CamelCase<S extends string> = S extends `${infer H}_${infer T}` ? `${H}${Capitalize<CamelCase<T>>}` : S;

export type Camelize<T> = T extends readonly (infer U)[]
  ? Camelize<U>[]
  : T extends Date
    ? T
    : T extends object
      ? { [K in keyof T as K extends string ? CamelCase<K> : K]: Camelize<T[K]> }
      : T;

/** Kolom jsonb berisi kunci bebas milik pengguna/dokumen → isinya TIDAK diubah. */
const PRESERVE = new Set(["data", "config", "value", "details", "payload"]);

const toCamel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

function isPlain(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== "object") return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

export function camelize<T>(value: T): Camelize<T> {
  return walk(value) as Camelize<T>;
}

function walk(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(walk);
  if (!isPlain(v)) return v;
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v)) out[toCamel(k)] = PRESERVE.has(k) ? val : walk(val);
  return out;
}
