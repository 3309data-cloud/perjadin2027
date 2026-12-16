"use client";
import { useState } from "react";
import { Alert, Badge, Button, Input, Select, Stepper, Textarea } from "@/components/ui";
import { PetugasShell } from "@/components/layout";

export function PetugasPreview() {
  const [kec, setKec] = useState("");
  const [desa, setDesa] = useState("");
  return (
    <PetugasShell userSlot={<Badge tone="info">Budi Santoso</Badge>}
      footer={<><Button variant="secondary" className="flex-1">Kembali</Button><Button className="flex-[2]">Lanjut</Button></>}>
      <Stepper steps={["Kegiatan & tanggal", "Tujuan", "Lokasi", "Foto", "Tinjau & kirim"]} current={2} />
      <h1 className="mb-4 mt-5 text-title font-bold">Lokasi kunjungan</h1>
      <div className="grid gap-4">
        <Alert tone="info" title="Sisa jatah Anda 2 dari 5">Survei Ekonomi Rumah Tangga 2026</Alert>
        <Select label="Kecamatan" required value={kec} onChange={(e) => { setKec(e.target.value); setDesa(""); }} placeholder="Pilih kecamatan">
          <option value="banjarsari">Banjarsari</option><option value="laweyan">Laweyan</option>
        </Select>
        <Select label="Desa/kelurahan" value={desa} onChange={(e) => setDesa(e.target.value)} disabled={!kec} placeholder={kec ? "Pilih desa" : "Pilih kecamatan dulu"}>
          <option value="a">Kadipiro</option><option value="b">Nusukan</option>
        </Select>
        <Textarea label="Urutan kegiatan" required rows={5} placeholder={"07.00–08.00 Koordinasi dengan perangkat desa\n08.00–12.00 Pencacahan"} />
        <Input label="Pejabat dan tempat yang dikunjungi" placeholder="Kepala Desa Kadipiro" />
      </div>
    </PetugasShell>
  );
}
