# Scan NF

Aplikasi scan QR kehadiran siswa — 100% statis (HTML + CSS + JavaScript), tanpa backend, tanpa Google Apps Script/Sheets. Siap di-deploy ke GitHub Pages.

## Struktur
```
index.html  style.css  app.js
data/atur.json   # jadwal KBM per kelas + caption WhatsApp (per hari)
data/db.json     # data siswa (QR = "idNF - namaLengkap")
data/log.json    # log awal (boleh kosong: [])
.github/workflows/deploy.yml
```

## Format data
- **atur.json**: `kodeLokasi, namaLokasi, kelas, jadwalKBM ("Senin,Selasa"), waktuMulai ("15:00"), caption, status, keterangan (HADIR/KONFIRMASI), hari, kodeLokasiCaption`.
  - Baris jadwal: isi `kelas`, `jadwalKBM`, `waktuMulai`.
  - Baris caption: isi `caption`, `status` ("Ortu"), `keterangan`, `hari` (kosongkan `hari` untuk caption default semua hari).
  - Placeholder caption: `{nama} {panggilan} {kelas} {hari} {tanggal} {jam} {status}`.
- **db.json**: `no, kodeLokasi, idNF, namaLengkap, namaPanggilan, sekolah, kelas, gender, agama, waSiswa, waIbu, waAyah`.
- **log.json**: `timestamp, kodeLokasi, idNF, namaLengkap, kelas, keterangan, tepatWaktuTerlambat, catatan, idUniq`.

Kode lokasi contoh: `NF01`. QR siswa berisi teks seperti `NF0001 - Aisyah Putri Rahma`.

## Penyimpanan log
Setiap scan/izin/sakit disimpan di `localStorage` perangkat (`nf_log`). Gunakan ikon kamera → **Ekspor log.json** untuk mengunduh gabungan log. Ganti `data/log.json` di repo dengan file itu bila ingin membagikannya ke perangkat lain.

## Deploy ke GitHub Pages
1. Buat repo baru di GitHub, lalu unggah semua isi folder ini ke branch `main`.
2. Buka **Settings → Pages**, pada *Source* pilih **GitHub Actions**.
3. Setiap `git push` ke `main`, workflow `deploy.yml` otomatis mempublikasikan situs.
4. Buka `https://<username>.github.io/<nama-repo>/`.

Kamera memerlukan HTTPS (otomatis di GitHub Pages) dan izin kamera dari browser.

## Uji lokal
```
python3 -m http.server 8000
```
Lalu buka `http://localhost:8000` (kamera diizinkan di localhost). Jangan buka via `file://` karena `fetch` JSON akan gagal.

## Catatan
- Library pembaca QR: [jsQR](https://github.com/cozmo/jsQR) dimuat dari CDN jsDelivr.
- Jumlah "Belum" = siswa yang kelasnya berjadwal KBM hari ini dan belum tercatat hadir.
