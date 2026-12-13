# Panduan desain Wealth Tracker

Arah A, "private bank yang tenang": latar putih netral (angka banyak, mata tidak cepat lelah), satu hijau tua sebagai aksen, angka yang besar dan rapi, tanpa hiasan. Aplikasi ini harus terasa seperti buku besar pribadi, bukan dasbor trading.

## Token

Semua warna hanya lewat token di `src/app/globals.css` (terang dan gelap mengikuti sistem). Jangan menulis hex di komponen, kecuali panel merek di halaman masuk yang memang selalu hijau.

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `page` | #ffffff | #0e0f0d | latar halaman; di mode terang kartu dipisah oleh garis, bukan warna |
| `surface` | #ffffff | #161714 | kartu, dialog |
| `sunk` | #f5f5f4 | #1c1d1a | baris grup, isian sekunder |
| `ink` / `muted` | #141414 / #5c5c59 | #f2f0ea / #a8a69f | teks utama / pendukung |
| `line` / `control` | #e7e7e4 / #8a8a86 | #2a2b27 / #6e6b64 | garis / batas kontrol |
| `accent` | #1f4d3a | #7fc4a0 | satu-satunya warna aksi |
| `positive` / `negative` / `warning` | #2f6b3f / #a63d2f / #8a5e0e | #7fc48a / #f09a8a / #e7b65a | status, selalu disertai ikon atau teks |
| `series-1..6` | hijau, biru, terakota, emas, ungu, abu | versi terang | kelas aset dan grafik |

Teks di atas `accent` memakai `text-on-accent`, bukan `text-white`.

## Huruf

- **Geist** untuk antarmuka dan angka (`tabular-nums`). Isi 15px, label 13px, catatan 12px. Input minimal 16px di ponsel.
- **Instrument Serif** (`font-display`) hanya untuk judul halaman, sapaan, angka utama (kekayaan bersih, skor, uang bebas), dan judul dialog.
- Label kecil berhuruf kapital memakai kelas `eyebrow`.

## Uang

- Selalu lewat `<Money>`: "Rp" kecil dan redup, angka tabular, minus memakai "−", sen IDR disembunyikan kecuali `precise`.
- `signed` untuk perubahan, `display` untuk angka utama.
- `<Delta>` untuk naik/turun dengan panah, teks tersembunyi untuk pembaca layar, dan `inverse` untuk pengeluaran. Persen di bawah 0,05% tidak ditampilkan.
- Bulan berjalan belum lengkap, jadi dibandingkan dengan total bulan lalu, bukan dengan persen naik/turun.
- Mode privat: atribut `data-privat` di `<html>` mengaburkan semua `.money`. Tombol mata di header, pintasan H, tersimpan di `localStorage`.
- Isian uang menerima singkatan: 35rb, 250k, 1,5jt, 2m (miliar).

## Komponen

`PageHeader`, `SectionTitle`, `StatCards` + `Stat`, `Badge`, `Meter`, `Empty`, `Disclosure`, `Loading` (varian overview, list, form), `Money`, `Delta`, `Modal`, `ActionForm`, `Field`, `Select`, `ChipGroup`, `DeleteButton`, `NetWorthHero`, `AllocationBar`, `CashflowBars`.

Kelas: `card` (rounded-2xl, garis tipis, tanpa bayangan), `btn`, `btn-line`, `btn-quiet`, `btn-danger`, `chip`, `segmented`, `rows`, `input`, `link`, `label`, `eyebrow`.

## Pola

- **Daftar aset dan transaksi:** satu kartu, dikelompokkan (kelas aset, tanggal) dengan baris grup berlatar `sunk`, baris dipisah garis tipis.
- **Pilihan sedikit** (jenis, rekening, kategori, rentang grafik): `chip` atau `segmented`, bukan dropdown.
- **Tambah/ubah:** lewat `Modal`. Di ponsel tampil sebagai lembar dari bawah, di layar lebar sebagai kartu di tengah. Hapus selalu lewat `DeleteButton`.
- **Form:** label terlihat, error di bawah kolom dengan warna `negative`, isian tidak hilang saat gagal, tombol simpan menunjukkan proses.
- **Status:** ikon + teks, tidak pernah warna saja.
- **Grafik:** garis atau batang tipis, satu warna aksen untuk data yang sedang dilihat, sisanya redup. Selalu ada legenda dan tabel nilai untuk pembaca layar.
- **Pengaturan:** kartu dua kolom, judul dan penjelasan di kiri, isian di kanan.

## Navigasi dan pintasan

- Sidebar dikelompokkan Keuangan, Rencana, Alat, dengan menu akun di bawah.
- Ponsel: 4 menu bawah + tombol Catat di tengah. Sisanya di halaman Lainnya.
- Ctrl/⌘ K membuka pencarian menu dan aksi, N membuka Catat, H menyembunyikan saldo. Pintasan huruf tidak aktif saat sedang mengetik.

## Gerak

Masuk halaman memakai `rise`, `rise-2`, `rise-3` (320 ms, `--ease-out`). Dialog 200 ms. Semua gerak mati saat `prefers-reduced-motion`.

## Aksesibilitas

Kontras teks 4,5:1, garis kontrol 3:1, target sentuh 40 sampai 44px, fokus terlihat, tidak meluap di lebar 320px dan teks 200%.

## Logo

Huruf W dalam kotak hijau tua, lengan kanannya naik lebih tinggi dari kiri: kekayaan yang tumbuh. Ada di `Logo` (ui.tsx), `app/icon.svg`, `app/apple-icon.png`, dan `public/icon-512.png`. Ikon PNG dibuat dari SVG yang sama; ubah ketiganya bersamaan.

## Pengguna baru

- Akun kosong melihat layar sambutan di Ringkasan: satu form rekening (jenis, nama, saldo hari ini), tautan impor CSV, dan apa yang akan mereka lihat sesudahnya. Tidak ada tur atau pop-up.
- Setelah rekening pertama, Ringkasan menampilkan "Lengkapi gambaran keuangan Anda": 5 langkah (rekening, transaksi, investasi, utang jika ada, tujuan). Kartu hilang sendiri saat semua selesai, dan bisa ditutup (cookie `wt-setup`).
- Jangan pakai autoFocus pada form sambutan: di ponsel keyboard langsung menutupi layar.
