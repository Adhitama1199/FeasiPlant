# FeasiPlant — Screening Awal Pabrik Kimia

Prototipe web **FeasiPlant** berdasarkan alur 19 langkah, desain UI/UX Figma v1, kalibrasi data **Pra-Rancangan Pabrik DME 27.000 Ton/Tahun**, dan laporan PDF bergaya **Technical Specification (TS)**.

---

## 1. Cara Menjalankan di Komputer Lokal (1 Klik)
Cukup klik dua kali file:
- `JALANKAN_LOKAL.bat`

Browser akan otomatis terbuka ke `http://localhost:3000`.

---

## 2. Cara Menaikkan ke Internet agar Bisa Diakses Juri (100% Gratis / Rp 0)
Proyek ini dirancang sebagai satu kesatuan aplikasi **Next.js** sehingga bisa di-deploy gratis ke **Vercel** tanpa kartu kredit dan tanpa server tidur:

1. Buat akun gratis di [GitHub](https://github.com) dan buat repository baru bernama `feasiplant`.
2. Upload isi folder `feasiplant` ini ke repository tersebut (kecuali folder `node_modules` dan `.next` — sudah otomatis diabaikan lewat `.gitignore`).
3. Buka [Vercel](https://vercel.com), login menggunakan akun GitHub, klik **Add New Project**, lalu pilih repository `feasiplant`.
4. *(Opsional)* Di bagian **Environment Variables**, isi:
   - `GEMINI_API_KEY`: API key gratis dari [Google AI Studio](https://aistudio.google.com/apikey) agar narasi kesimpulan **Abira** ditulis secara dinamis oleh Gemini. *(Jika dikosongkan, sistem tetap berjalan lancar menggunakan mode deterministik anti-gagal).*
   - `GROQ_API_KEY`: Cadangan API key gratis dari [Groq Console](https://console.groq.com/keys).
5. Klik **Deploy**. Dalam ~1 menit kamu akan mendapat link publik (misalnya `https://feasiplant.vercel.app`) yang siap dibagikan ke juri!

---

## 3. Skenario Demo Siap Pakai (Tombol Cepat di Layar 01)
1. **DME 27.000 TPA (Basis RP):** Menampilkan angka neraca massa, konversi `86,55%`, peringatan validitas *Berčič & Levec (1992)* vs jendela katalis `Al₂O₃·SiO₂` (`285 °C`, `12 bar`), BFD dengan recycle metanol, TCI Kelas 5 (`Rp 98,55 M` titik tengah), lokasi KIE Bontang, dan laporan PDF gaya TS.
2. **DME 50.000 TPA (310 °C, 2 bar):** Contoh kondisi yang masuk rentang *Berčič & Levec (1992)* + penskalaan kapasitas ke 50.000 TPA (bisa dibandingkan berdampingan lewat tombol **Bandingkan** di kanan atas!).
3. **Uji Penolakan — Asetat Anhidrida:** Mendemokan momen *"Abira bilang tidak"* (`02b`) karena termasuk prekursor diawasi ketat di Indonesia.
4. **Uji Penolakan — Kimia Tidak Terbukti:** Mendemokan penolakan otomatis pada klaim yang melanggar kekekalan unsur/termodinamika.
