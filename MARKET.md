# Data pasar bersama

Mode `direct` mempertahankan pengambilan data lama. Mode `shared` membaca Supabase dari server setelah aplikasi memuat portofolio pengguna dengan RLS. Harga manual tetap milik masing-masing pengguna. Browser tidak menerima kunci server, daftar permintaan, jumlah pemilik, atau data mentah kurs.

## Aktivasi

1. Terapkan [migrasi](supabase/migrations/20261218000001_market.sql) setelah dua migrasi awal. Uji di proyek terpisah terlebih dahulu.
2. Di server aplikasi, tetapkan `SUPABASE_SERVICE_ROLE_KEY` milik proyek yang sama dengan URL Supabase aplikasi. Buat `MARKET_CRON_SECRET` acak, minimal 32 karakter. Gunakan rahasia berbeda dari kunci Supabase.
3. Atur `MARKET_SOURCES` dengan daftar sumber yang diizinkan, dipisahkan koma. Contoh konfigurasi lengkap `yahoo,indodax,fx,rss,ai`. Daftar kosong menonaktifkan pengambilan. Pastikan hak akses otomatis, penyimpanan, pemrosesan, dan penayangan bersama untuk setiap sumber sebelum mengaktifkannya. [Ketentuan Yahoo](https://legal.yahoo.com/sg/id/yahoo/terms/otos/index.html) membatasi akses otomatis, termasuk untuk penggunaan pribadi. Endpoint chart tidak resmi dapat berubah. Periksa juga ketentuan penerbit berita dan penyedia lain.
4. Untuk AI gunakan `MARKET_FREE_GEMINI_KEY` khusus dari proyek Google AI Studio **tanpa billing** dengan akses gratis ke Gemini 3.5 Flash-Lite. Pastikan kuota tersedia di [AI Studio](https://aistudio.google.com/docs/pricing). Kode tidak bisa memeriksa status billing proyek. Jangan gunakan kunci berbayar. Tanpa kunci, tautan tetap tampil. Kunci asisten pribadi tidak digunakan oleh job. Aktifkan `ai` bersama `rss` hanya untuk judul yang boleh dikirim ke layanan gratis.
5. Atur `IDX_HOLIDAYS` dengan tanggal libur bursa dalam format YYYY-MM-DD dipisahkan koma. Perbarui setiap tahun. Aktifkan `MARKET_MODE=shared` dan deploy ulang. Pastikan semua sumber yang diperlukan portofolio tersedia. Jika sumber dinonaktifkan, pembacaan hanya memakai cache yang tersisa dan harga terakhir pengguna.
6. Jalankan [SQL penjadwalan](supabase/market-cron.sql) untuk mengaktifkan pg_cron dan pg_net, menyimpan URL produksi di Vault, dan membuat jadwal nonaktif. Sesuaikan kedua URL untuk domain lain. Simpan `market_cron_secret` di Vault dengan nilai yang sama dengan rahasia cron di Vercel. Setelah memverifikasi endpoint POST, jalankan perintah aktivasi yang dikomentari di akhir skrip. Menjalankan ulang skrip tidak mengubah jadwal yang sudah ada. Lihat [dokumentasi Supabase](https://supabase.com/docs/guides/functions/schedule-functions).
7. Cek status HTTP dan jumlah `claimed` serta `failed` per kelompok di respons pg_net. Status 401 menandakan mode atau rahasia salah, 503 menandakan gangguan worker. Status 200 dapat memuat kegagalan parsial. Cek harga dan berita di aplikasi setelah siklus pertama. Untuk kembali ke mode lama hentikan jadwal lalu deploy dengan `MARKET_MODE=direct`.

## Jadwal dan biaya

Setiap 15 menit worker memeriksa posisi bersaldo positif. Harga hanya diminta untuk aset otomatis. Satu permintaan per instrumen per periode sukses. Satu keranjang kurs USD mendukung seluruh konversi termasuk rekening dan arus kas. Batas dipakai bersama per hari UTC.

| Sumber | Jadwal | Batas per eksekusi / hari |
| --- | --- | --- |
| Yahoo dan Indodax | IDX setelah 17.30 WIB, lainnya snapshot harian UTC | 6 / 240 |
| ExchangeRate-API Open | Harian UTC | 1 / 3 |
| Google News RSS | Tiap 6 jam, maksimal 5 tautan per topik | 3 / 160 |
| Gemini | Judul baru, maksimal 300 karakter masukan berita dan 512 token keluaran per panggilan | 2 / 12 |

Kuota vendor bisa lebih rendah. Biaya infrastruktur bergantung pada pemakaian proyek. Anggaran tidak mencakup fitur AI pribadi. Setelah gagal harga dan RSS dicoba kembali setelah 30 menit lalu 2 jam, maksimal tiga kali per periode. Hasil RSS kosong menunggu periode berikutnya. Instrumen baru menunggu pekerjaan berikutnya dan sisa kuota. Untuk IDX saat sesi berjalan, hasil intraday ditolak hingga sesi berakhir. Jika akhir pekan atau tanggal libur terdaftar, harga sesi terakhir tetap berlaku. Saham jarang diperdagangkan bisa ditandai lama. Saham global memakai kode Yahoo lengkap termasuk akhiran bursa. Harga emas merupakan proksi futures GC=F per gram. Crypto memakai observasi Indodax IDR dan waktu pengambilan karena waktu transaksi tidak tersedia. Mode bersama tidak berpindah otomatis ke bursa lain.

Artikel dan analisis disimpan 14 hari, ditampilkan selama 7 hari. URL RSS dinormalisasi tanpa parameter pelacakan umum. Dua URL perantara berbeda masih bisa merujuk berita yang sama. Relevansi mengikuti topik pencarian. AI hanya mengategorikan dan memparafrase judul. Naikkan versi konfigurasi di `policy.ts` bila prompt atau skema berubah. Reservasi hash URL, versi judul dan konfigurasi dipertahankan agar panggilan tidak berulang, termasuk saat timeout. Dalam kasus itu tautan tetap tersedia tanpa analisis. Harga terakhir yang tidak diperbarui dibersihkan setelah 90 hari. Riwayat anggaran dan reservasi non-AI dibersihkan setelah 30 hari.

