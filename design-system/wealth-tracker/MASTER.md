# Panduan desain Wealth Tracker

Dasar: ui-ux-pro-max, gaya Minimalism & Swiss (variance 4, motion 2, density 6).

- **Warna:** hanya token di `src/app/globals.css`; navy untuk net worth, biru untuk aksi. Warna kelas aset tetap (`CLASS_COLORS`). Tanpa emas sebagai aksen dan tanpa efek kaca.
- **Font:** IBM Plex Sans 400/500/600, angka `tabular-nums`, isi minimal 14px, input 16px.
- **Komponen:** `PageHeader`, `SectionTitle`, `StatCards`, `Stat`, `Badge`, `Meter`, `Empty`, `Modal`, `ActionForm`, `DeleteButton`.
- **Form:** label terlihat, error di bawah kolom, isian tidak hilang saat gagal. Tambah/ubah lewat `Modal`, hapus selalu lewat `DeleteButton`.
- **Status:** ikon + teks, tidak pernah warna saja.
- **Grafik:** celah 2px, legenda, tooltip, dan tabel nilai.
- **Aksesibilitas:** kontras teks 4,5:1, garis kontrol 3:1, target 44px, fokus terlihat, reduced-motion, tidak meluap di 320px dan teks 200%.
- **Navigasi HP:** maksimal 5 menu bawah, isi diberi jarak aman.
