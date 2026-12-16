// Sekali jalan: mendapatkan GOOGLE_REFRESH_TOKEN + membuat folder root "Perjadin" di Drive.
// Pakai:  npm run google:auth   (membaca GOOGLE_CLIENT_ID/SECRET dari .env.local)
import http from "node:http";
import { google } from "googleapis";

const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) { console.error("Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di .env.local dulu."); process.exit(1); }

const PORT = 53682;
const redirect = `http://localhost:${PORT}/oauth2callback`;
const oauth = new google.auth.OAuth2(id, secret, redirect);
const url = oauth.generateAuthUrl({
  access_type: "offline", prompt: "consent",
  scope: ["https://www.googleapis.com/auth/drive.file"], // hanya file/folder yang dibuat aplikasi ini
});

console.log("\nBuka URL ini di browser, login dengan akun Gmail pemilik Drive:\n\n" + url + "\n");

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, redirect);
  if (u.pathname !== "/oauth2callback") { res.end(); return; }
  const code = u.searchParams.get("code");
  try {
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) {
      res.end("Refresh token tidak diterima. Cabut akses di https://myaccount.google.com/permissions lalu ulangi.");
      console.error("\nTidak ada refresh_token. Cabut akses aplikasi di myaccount.google.com/permissions lalu jalankan ulang.");
      process.exit(1);
    }
    oauth.setCredentials(tokens);
    const drive = google.drive({ version: "v3", auth: oauth });
    const folder = await drive.files.create({
      requestBody: { name: process.env.ROOT_FOLDER_NAME ?? "Perjadin", mimeType: "application/vnd.google-apps.folder" },
      fields: "id",
    });
    res.end("Berhasil! Kembali ke terminal.");
    console.log("\n✅ Salin dua baris ini ke .env.local dan ke Vercel Environment Variables:\n");
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
    console.log(`GOOGLE_DRIVE_ROOT_FOLDER_ID=${folder.data.id}\n`);
  } catch (e) {
    res.end("Gagal: " + e.message); console.error(e);
  } finally { server.close(); }
});
server.listen(PORT, () => console.log(`Menunggu otorisasi di ${redirect} ...`));
