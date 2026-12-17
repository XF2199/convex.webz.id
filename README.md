# CONVEX — versi Vercel (perbaikan format + popup + verifikasi API)

## Isi paket
- `index.html` — frontend CONVEX dengan popup pemilih format dan tutorial.
- `api/formats.js` — mengambil pasangan format resmi dari PDFConversionAPI `/v2/info`.
- `api/status.js` — memverifikasi API key melalui `/v2/usage` tanpa melakukan konversi dan tanpa mengirimkan nilai key ke browser.
- `api/convert.js` — fungsi konversi Vercel yang membaca secret dari Environment Variables.
- `package.json` — dependency upload multipart.

## Instalasi
1. Unggah SEMUA isi folder ini ke root repository GitHub.
2. Di Vercel, import repository tersebut (atau tunggu deployment otomatis dari GitHub).
3. Buka Vercel → Project → Settings → Environment Variables.
4. Tambahkan `PDFCONVERSIONAPI_KEY` dengan value API key baru dari PDFConversionAPI. Pilih Production (dan Preview bila diperlukan).
5. Save, lalu Redeploy deployment agar variabel tersedia.
6. Buka domain Vercel. Status di kartu API akan berubah menjadi `API aktif` setelah key benar-benar diverifikasi.

## Pemilih format
Daftar pasangan konversi diperoleh dari endpoint publik `GET https://api.pdfconversionapi.com/v2/info` melalui backend CONVEX. Picker menampilkan konversi satu-file yang berupa konversi file-ke-file dan menghindari tool PDF seperti compress/merge sebagai format tujuan.

## Batas dan unduhan
- Ukuran upload dibatasi 4 MB agar muat dalam batas request body Vercel Functions pada konfigurasi standar.
- CONVEX meminta `StoreFile=true`, sehingga provider mengembalikan URL unduhan dan bukan base64 besar. Tautan unduhan provider berlaku 3 jam.
- Ketersediaan konversi tetap mengikuti daftar provider, batas akun, serta validitas file yang diunggah.

## Keamanan
- API key tidak disimpan di HTML, browser, atau repository.
- Revoke/replace key lama yang pernah terekspos. Gunakan key baru hanya di Environment Variables Vercel.
- Endpoint status hanya mengembalikan status valid/missing/invalid; tidak pernah mengembalikan nilai API key.
