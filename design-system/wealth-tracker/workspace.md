# Pemeriksaan ruang kerja

- / — hierarki saldo, tren, periode, arus kas, saran, alokasi dan sambutan
- /aset — rekening dan posisi, modal, harga cadangan dan kurs
- /arus-kas, /catat — perbandingan, pencarian, kategori, formulir, transfer dan AI
- /utang, /tujuan — pokok, bunga, status, alokasi dan sisa target
- /saran — skor, tindakan, asisten, perbandingan kartu
- /kalkulator — asumsi, grafik, tabel dan proyeksi
- /impor — unggahan, pemetaan, pratinjau, validasi dan riwayat
- /berita — topik, judul dan ringkasan
- /pengaturan — profil, akun, kategori, privasi dan ekspor
- /lainnya, /siapkan — navigasi ponsel dan bantuan konfigurasi
- /mulai, /masuk, /daftar, /lupa-sandi, /ubah-sandi — pertahankan desain publik dan autentikasi


## Tema dan pemeriksaan

Token ruang kerja di src/app/(app)/workspace.css berlaku hanya di dalam .workspace. Pilihan Terang, Gelap dan Ikuti sistem disimpan per peramban dengan kunci wt-theme. Tanpa pilihan tersimpan, skema mengikuti sistem. Warna permukaan netral memisahkan navigasi, isi dan dialog. Hijau menandai aksi, sedangkan perubahan nilai juga memakai tanda dan arah.

Semua rute aplikasi di atas diperiksa dengan data sintetis di layanan lokal sementara. Lebar yang diuji mencakup 375, 768, 1280 dan 1440 piksel. Pengujian meliputi pemilihan dan pemulihan tema, fokus dialog, pembatalan hapus, validasi transaksi, status penyimpanan, tabel arus kas dan harga yang tidak tersedia. Tidak ada pengujian tulis di produksi.

Pada pemeriksaan pertama, label tema menutup menu sebelum pilihan diterapkan, tombol Catat muncul dua kali di tablet, dan nilai bulanan sulit dibandingkan. Perbaikan mencakup area sentuh penuh, penataan aksi, serta tabel bulanan yang dapat dibuka.

Tangkapan layar dashboard, phone, assets dan cash memakai akhiran light atau dark. Pemeriksaan ini tidak menggantikan pengujian dengan layanan Supabase sesungguhnya, perubahan tema OS saat aplikasi terbuka atau audit aksesibilitas lengkap.
