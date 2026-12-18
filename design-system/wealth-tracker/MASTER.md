# Panduan desain Wealth Tracker

Latar gading mengurangi silau. Hijau hutan menandai navigasi dan aksi. Angka utama memakai Geist dengan digit tabular agar kolom mudah dibandingkan. Ilustrasi lembah dan Instrument Serif memberi halaman publik nuansa tenang.

## Token

Semua warna hanya lewat token di `src/app/globals.css` (terang dan gelap mengikuti sistem). Jangan menulis hex di komponen, kecuali panel merek di halaman masuk yang memang selalu hijau.

Nilai warna lengkap ada di globals.css. Permukaan utama memakai #f6f6ef dan #ffffff pada tema terang, #0d1917 dan #152522 pada tema gelap. Untuk aplikasi, lihat [tema ruang kerja](workspace.md) dan token di src/app/(app)/workspace.css. Halaman pengantar memakai palet terang tetap.

Teks di atas `accent` memakai `text-on-accent`, bukan `text-white`.

## Huruf

- **Geist** untuk antarmuka dan angka (`tabular-nums`). Isi 15px, label 13px, catatan 12px. Input minimal 16px di ponsel.
- **Instrument Serif** (`font-display`) untuk judul pengantar, judul dialog dan beberapa bagian editorial.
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

Tiga daun memisahkan pertumbuhan menjadi tahapan yang terbaca pada ukuran kecil. Pilihan ini lebih mudah dikenali pada ukuran ikon dibanding alternatif berupa garis kontur dan halaman buku. Beri ruang kosong minimal seperempat lebar simbol di semua sisi. Ukuran minimal simbol 16 px, versi horizontal 140 px. Gunakan public/brand/mark.svg dan lockup.svg (#104e42) pada latar terang, inverse.svg (#fffaf0) pada latar gelap dan mono.svg untuk satu warna. Pertahankan proporsi. Samakan Logo di ui.tsx, icon.svg, apple-icon.png dan icon-512.png saat mengubah bentuk.

## Pengguna baru

- Akun kosong melihat layar sambutan di Ringkasan: satu form rekening (jenis, nama, saldo hari ini), tautan impor CSV, dan apa yang akan mereka lihat sesudahnya. Tidak ada tur atau pop-up.
- Setelah rekening pertama, Ringkasan menampilkan "Lengkapi gambaran keuangan Anda": 5 langkah (rekening, transaksi, investasi, utang jika ada, tujuan). Kartu hilang sendiri saat semua selesai, dan bisa ditutup (cookie `wt-setup`).
- Jangan pakai autoFocus pada form sambutan: di ponsel keyboard langsung menutupi layar.

## Inventaris dan verifikasi

Sebelumnya pengunjung langsung diarahkan ke halaman masuk. Panel angka dan daftar sama-sama berlatar putih, navigasi kurang menonjol dan pratinjau impor terbatas pada sepuluh baris. Kini ringkasan dan grafik menyatu, bagian utama berbeda warna, dan seluruh baris valid dapat diperiksa.

| Rute | Lingkup | Pemeriksaan browser lokal |
| --- | --- | --- |
| /mulai | Pengantar, contoh interaktif, FAQ, tautan daftar | Tampil, rentang grafik dan tabel diuji |
| /masuk, /daftar, /lupa-sandi | Formulir dengan identitas baru | Tampil tanpa pengiriman |
| /ubah-sandi | Tata letak autentikasi | Pengalihan tamu |
| /kalkulator | Asumsi, proyeksi, tabel, simpan ke tujuan | Validasi, penghitungan ulang, dialog pencarian dan Escape |
| / | Sambutan, saldo pertama, tren, arus kas dan prioritas | Pengalihan tamu ke /mulai |
| /aset | Rekening, modal, harga, kurs, untung rugi | Pengalihan tamu |
| /arus-kas, /catat | Pencarian, filter, kategori, transfer, input AI | Pengalihan tamu |
| /utang, /tujuan | Pokok, bunga, jatuh tempo, sisa target, alokasi | Pengalihan tamu |
| /impor | Pemetaan, validasi, pratinjau, duplikat, pembatalan | Pengalihan tamu |
| /saran, /berita | Skor, prioritas, asisten, perbandingan kartu dan kabar aset | Pengalihan tamu |
| /pengaturan | Navigasi bagian, profil, kategori, ekspor JSON | Pengalihan tamu |
| /lainnya, /siapkan | Menu ponsel dan panduan penyiapan dengan komponen bersama | Pengalihan tamu |

Tidak ada perubahan pada callback autentikasi, ekspor, kebijakan RLS, penyimpanan pribadi, atau perhitungan keuangan. Transfer dan pembelian aset tetap dipisahkan dari belanja, pembayaran pokok dari bunga, serta alokasi tujuan dari total aset. Pertahankan tanda data tidak lengkap saat harga atau kurs belum tersedia.

Tinjauan visual pada 375, 768, 1280 dan 1440 px menemukan tombol masuk terpotong dan ilustrasi bertumpuk dengan tombol utama. Penyesuaian jarak dan navigasi diperiksa ulang. Lihat mobile.jpg, calculator.jpg, auth.jpg dan desktop.jpg. Pemeriksaan akun aktif, alur tulis, tema gelap dan audit kontras menyeluruh masih diperlukan.
