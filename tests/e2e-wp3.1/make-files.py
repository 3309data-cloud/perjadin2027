# Membuat berkas impor uji (CSV 500 baris ber-BOM & titik koma, XLSX, berkas buruk) di /tmp/w31
import openpyxl
hdr = "NIP/Kode Sobat;Nama;Status;Pangkat/Gol"
L = [hdr]
L += [f"T-{i:04d};Mitra Baru {i:04d};Mitra;" for i in range(1, 481)]                 # 480 baru        (baris 2..481)
L += [f"P-{i:03d};Nama Diubah {i:02d};Mitra;" for i in range(1, 11)]                  # 10 diperbarui   (482..491)
for i in range(11, 16):                                                               # 5 tidak berubah (492..496)
    pns = i % 2 == 1; L.append(f"P-{i:03d};Petugas {i:03d};{'PNS' if pns else 'Mitra'};{'III/a' if pns else ''}")
L += ["T-9001;;Mitra;", "T-0001;Duplikat Dalam Berkas;Mitra;", "1.99001E+17;Rusak Oleh Excel;PNS;III/a"]  # galat (497, 498, 499)
L += [";;;", ";;;"]                                                                  # baris kosong di ujung (dipangkas)
open("/tmp/w31/imp500.csv", "w", encoding="utf-8").write("\ufeff" + "\r\n".join(L) + "\r\n")
open("/tmp/w31/header-only.csv", "w").write("NIP/Kode Sobat;Nama;Status;Pangkat/Gol\n")
open("/tmp/w31/big.csv", "w").write("NIP/Kode Sobat,Nama\n" + "\n".join(f"B-{i},Besar {i}" for i in range(3001)) + "\n")
open("/tmp/w31/lama.xls", "wb").write(b"\xd0\xcf\x11\xe0 palsu"); open("/tmp/w31/dok.pdf", "wb").write(b"%PDF-1.4")
wb = openpyxl.Workbook(); ws = wb.active
ws.append(["NIP/Kode Sobat", "Nama", "Status", "Pangkat/Gol"])
ws.append(["199001012015011009", "Excel Teks", "PNS", "III/b"])
ws.append([1.99001012015011e17, "Excel Rusak", "PNS", None])
ws.append([4455, "Excel Angka Kecil", "Mitra", None])
wb.save("/tmp/w31/petugas.xlsx")
