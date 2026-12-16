import { devOnly } from "../Guard";
import { AdminShell } from "@/components/layout";
import { Badge, Card, Progress, Table } from "@/components/ui";

export const metadata = { title: "Pratinjau kerangka admin" };
const ROWS = [
  { n: "Budi Santoso", id: "199001012015011001", q: 5, s: 3, d: 1 },
  { n: "Sari Wulandari", id: "S-0021", q: 5, s: 5, d: 0 },
  { n: "Agus Pratama", id: "S-0034", q: 5, s: 0, d: 0 },
  { n: "Dewi Lestari", id: "198805212012122002", q: 4, s: 6, d: 0 },
] as const;

export default function Page() {
  devOnly();
  return (
    <AdminShell userSlot={<Badge tone="info">Administrator</Badge>}>
      <h1 className="text-title font-bold">Monitoring jatah</h1>
      <p className="mt-1 text-ink-soft">Survei Ekonomi Rumah Tangga 2026 · 2 Nov – 18 Des 2026</p>
      <Card className="mt-5">
        <div className="flex items-baseline justify-between"><span className="font-bold">Seluruh petugas</span><span className="font-bold">14 dari 19 laporan</span></div>
        <Progress className="mt-2" value={14} max={19} label="Total laporan terkirim 14 dari jatah 19" />
      </Card>
      <div className="mt-5">
        <Table>
          <thead><tr><th>Petugas</th><th>Jatah</th><th className="w-1/3">Terkirim</th><th>Status</th></tr></thead>
          <tbody>{ROWS.map((r) => (
            <tr key={r.id}>
              <td><div className="font-bold">{r.n}</div><div className="text-sm text-ink-soft">{r.id}</div></td>
              <td>{r.q}</td>
              <td><Progress value={r.s} max={r.q} label={`${r.n}: ${r.s} dari ${r.q}`} /></td>
              <td>{r.s > r.q ? <Badge tone="danger">Melebihi {r.s - r.q}</Badge> : r.s === r.q ? <Badge tone="ok">Selesai</Badge> : r.s === 0 ? <Badge>Belum mulai</Badge> : <Badge tone="info">Sisa {r.q - r.s}</Badge>}</td>
            </tr>))}
          </tbody>
        </Table>
      </div>
    </AdminShell>
  );
}
