# Rencana Wealth Tracker

Status (2026-12-03): semua tahap MVP selesai dikodekan. Migrasi 1 dan 2 sudah ada di Supabase.

## 1. Keputusan

| Hal | Keputusan |
|---|---|
| Penggunaan | Prototipe pribadi, skema siap banyak pengguna |
| Framework | Next.js 16.5 (App Router), TypeScript, Tailwind 4 |
| Database dan login | Supabase Free, migrasi SQL tersimpan di repo |
| Bahasa, mata uang | Indonesia, IDR sebagai mata uang utama, zona Asia/Jakarta |
| Saran keuangan | Berbasis aturan, tanpa AI |
| Biaya | Rp0. Layanan berbayar harus disetujui dulu |

## 2. Menu

| Menu | Isi MVP |
|---|---|
| Ringkasan | Net worth, tren, pie chart, arus kas bulan ini, skor kesehatan |
| Aset | Forex, saham global, saham Indonesia, crypto, emas, kas/bank; harga dan P/L |
| Arus Kas | Pemasukan, pengeluaran per kategori, tabungan, savings rate |
| Utang & Cicilan | Sisa utang, cicilan, jatuh tempo |
| Tujuan | Rumah, mobil, nikah, pendidikan, pensiun |
| Kalkulator | Bunga majemuk (bagian 5) |
| Saran | Skor, 3-5 aksi, kartu kredit terbaik |
| Berita | Sesuai aset yang dimiliki |
| Impor Data | CSV dan Excel |
| Pengaturan | Profil, kategori, ekspor data |

## 3. Aturan hitung

Semua hasil dikonversi ke IDR. Nilai asli dan mata uangnya tetap disimpan.

| Angka | Aturan |
|---|---|
| Net worth | Total aset - total utang |
| P/L belum terealisasi | Nilai pasar - modal sisa; modal memakai biaya rata-rata, termasuk fee |
| Pengeluaran | Belanja + bunga dan biaya pinjaman |
| Tabungan | Pemasukan - pengeluaran |
| Savings rate | Tabungan / pemasukan; kosong jika pemasukan 0 |
| Uang bebas bulan ini | Pemasukan - pengeluaran (termasuk bunga) - pokok cicilan dibayar - cicilan bulan ini yang belum dibayar - rencana setoran tujuan (penuh) |

Pencegahan hitung ganda:
- Transfer antarrekening bukan pemasukan atau pengeluaran.
- Membeli aset memindahkan kas menjadi aset, bukan pengeluaran.
- Belanja kartu kredit dicatat saat belanja; membayar tagihan adalah transfer.
- Cicilan dipisah: pokok mengurangi utang, bunga menjadi pengeluaran.
- Uang di aset yang dialokasikan ke tujuan tidak ditambahkan lagi ke net worth.

Harga yang gagal diperbarui memakai harga terakhir dan diberi tanggal. Harga atau kurs yang tidak ada ditandai "belum lengkap", tidak dianggap nol.

## 4. Skema data

| Tabel | Pemilik | Migrasi |
|---|---|---|
| profiles, categories, accounts | Pengguna | 1 |
| transactions, import_batches | Pengguna | 2 |
| holdings, asset_transactions, net_worth_snapshots | Pengguna | 2 |
| liabilities, liability_payments | Pengguna | 2 |
| goals, goal_allocations | Pengguna | 2 |

Tanpa tabel: harga, kurs, dan berita memakai cache; skor dan aksi dihitung langsung; data kartu kredit ada di `src/lib/cards.ts`; harga terakhir dan harga manual disimpan di `holdings`.

- Setiap baris milik pengguna punya `user_id` dan Row Level Security (RLS).
- Relasi antar tabel ikut memeriksa pemilik, sehingga data tidak bisa menunjuk milik orang lain.
- Uang dan jumlah unit memakai `numeric`, bukan angka pecahan biner.
- `households` (mode pasangan) ditunda ke fase lanjutan.

## 5. Kalkulator bunga majemuk

Acuan: https://bennix.id/compound-interest-calculator/. Fungsi dan rumusnya dibuat ulang dengan kode dan desain sendiri, tanpa merek, watermark, atau iframe mereka.

| Input | Aturan |
|---|---|
| Investasi awal | Rp, lebih dari 0 |
| Kontribusi bulanan | Rp, minimal 0 |
| Jangka waktu | 1-50 tahun |
| Pertumbuhan per tahun | Lebih dari 0% sampai 50% |
| Frekuensi compounding | Tahunan, kuartalan, bulanan, harian |

Output: nilai akhir, total bunga, total kontribusi, rata-rata pertumbuhan bulanan, rincian pertumbuhan modal dan kontribusi, return, grafik, tabel tahunan.

Rumus acuan, dengan P = modal, C = kontribusi bulanan, r = bunga tahunan, n = frekuensi, t = tahun:

```
Nilai akhir = P(1 + r/n)^(nt) + (12C/n) x [((1 + r/n)^(nt) - 1) / (r/n)]
```

- Setoran digabung per periode compounding dan masuk di akhir periode. Pada mode tahunan, setoran tidak berbunga dalam tahun berjalan.
- "Return" adalah pertumbuhan terhadap total setoran, bukan return per tahun. Label kita: "Total pertumbuhan".
- "Harian" memakai 365 hari.

Tambahan kita:
- Simpan hasil sebagai Tujuan (selesai).
- Isi modal dari aset pengguna (selesai).
- Bandingkan beberapa skenario (bagian dari simulator "what if", setelah MVP).
- Inflasi dan pajak opsional (setelah MVP).
- PDF ditunda sampai fase laporan.

Kalkulator masuk Tahap 1 karena tidak memerlukan database.

## 6. Tahap 1: Fondasi

1. Pasang `@supabase/supabase-js`, `@supabase/ssr`, dan alat tes.
2. Siapkan migrasi `profiles`, `accounts`, `categories` beserta RLS dan kategori bawaan.
3. Buat daftar, masuk, keluar, dan reset kata sandi dalam bahasa Indonesia.
4. Lindungi halaman: `proxy.ts` memperbarui sesi, tetapi izin tetap diperiksa di lapisan data dan RLS.
5. Buat kerangka menu desktop dan ponsel, mode terang dan gelap.
6. Buat format Rupiah, tanggal, dan validasi input.
7. Buat CRUD rekening kas/bank.
8. Buat kalkulator bunga majemuk.

Teknis: Cache Components aktif, jadi bagian yang membaca sesi berada di dalam `<Suspense>`. Data pribadi tidak disimpan di cache server bersama.

Selesai jika:
- Lint, tes, dan build lolos.
- Tanpa login, halaman pribadi tidak bisa dibuka.
- Dua akun uji tidak bisa membaca, mengubah, atau menunjuk data satu sama lain.
- Hasil kalkulator cocok dengan rumus acuan untuk keempat frekuensi.
- Alur utama nyaman di lebar 375 px.

## 7. Tahap 2-8 (kode selesai)

| Tahap | Hasil | Selesai jika |
|---|---|---|
| 2. Input | Entri cepat, impor CSV lalu Excel | Ada pratinjau, deteksi duplikat, dan pembatalan impor |
| 3. Wealth | Aset, pie chart, net worth, tren | Total sama dengan jumlah rincian |
| 4. Harga | Harga otomatis, cache, P/L | Sumber mati tidak merusak halaman |
| 5. Arus kas | Cicilan, savings rate, uang bebas | Kasus hitung ganda di bagian 3 lolos tes |
| 6. Tujuan | Target dan progres | Alokasi tidak melebihi nilai aset |
| 7. Saran | Skor, aksi, kartu | Setiap saran menampilkan alasan dan angkanya |
| 8. Berita | Feed per aset | Kuota gratis tidak terlampaui |

Setelah MVP: rebalancing, proyeksi dan what-if, dana darurat, dividen, reksa dana/SBN/deposito/properti, alert, peringatan konsentrasi, urutan bayar utang, ringkasan pasar, artikel, API exchange, baca screenshot.

Fase lanjutan: pajak, mode pasangan, PDF/email, asuransi, WhatsApp/push, referral, konsultasi.

## 8. Risiko

| Risiko | Penanganan |
|---|---|
| Supabase Free dijeda setelah 1 minggu tidak aktif | Aktifkan lagi dari dashboard |
| Kehilangan data | Ekspor data berkala |
| Harga IDX gratis tidak stabil dan lisensinya tidak jelas | Harga manual sejak awal |
| Lisensi data saat dikomersialkan | Putuskan vendor sebelum rilis publik |
| Saran dianggap nasihat investasi | Pakai kata "pertimbangkan", tampilkan disclaimer, cek aturan OJK sebelum rilis publik |

## 9. Integrasi AI (Gemini) — 2026-12-07

- Modul server `src/lib/ai.ts` (`@google/genai`): coba model berurutan gemini-3.8-flash → 3.5-flash → 2.5-flash, batas 40 permintaan/jam per pengguna. Key: `GOOGLE_GEMINI_API_KEY` (sementara memakai key Renatheblossom).
- Aksi di `src/app/(app)/ai/actions.ts`: ekstraksi transaksi (teks bebas, foto struk, mutasi foto/PDF), asisten tanya-jawab (Saran), ringkasan berita (Berita).
- Hasil AI selalu ditinjau pengguna dulu, lalu disimpan lewat `importRows` sehingga bisa dibatalkan di Riwayat impor.
- Sebelum rilis publik: key sendiri + paket berbayar (paket gratis boleh dipakai Google untuk pelatihan).
