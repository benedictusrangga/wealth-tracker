import Link from "next/link";
import { ArrowRight, ArrowDown, Wallet, ArrowLeftRight, CalendarDays, Target } from "lucide-react";
import { Logo, Disclosure } from "@/components/ui";
import { NetWorthHero } from "@/components/net-worth";
import "./marketing.css";

const features = [
  [Wallet, "Aset dan investasi", "Lihat saldo rekening, emas, saham, dan aset lain dalam rupiah. Bandingkan nilai pasar dengan modal Anda."],
  [ArrowLeftRight, "Arus kas", "Telusuri pengeluaran per kategori dan bandingkan dengan bulan lalu. Transfer antarrekening tetap terpisah dari belanja."],
  [CalendarDays, "Utang dan cicilan", "Periksa sisa pokok dan tanggal jatuh tempo sebelum menentukan berapa yang bisa ditabung."],
  [Target, "Tujuan keuangan", "Alokasikan aset untuk dana darurat atau rumah pertama. Lihat berapa lagi yang perlu Anda sisihkan setiap bulan."],
] as const;
const questions = [
  ["Apakah saya harus menghubungkan rekening bank?", "Tidak. Tambahkan saldo sendiri, lalu catat transaksi atau impor mutasi dari CSV atau Excel. Anda tidak perlu memberikan kata sandi bank."],
  ["Bagaimana kekayaan bersih dihitung?", "Total nilai aset dikurangi total utang. Aset yang dialokasikan untuk tujuan tetap dihitung satu kali. Jika harga atau kurs belum tersedia, jumlah yang ditampilkan bisa belum lengkap."],
  ["Di mana data saya disimpan?", "Data keuangan disimpan di Supabase dengan pembatasan akses per akun. Saat Anda menggunakan fitur AI, masukan seperti foto struk atau ringkasan keuangan dapat dikirim ke Google Gemini. Periksa hasil pembacaan sebelum menyimpan."],
  ["Bisakah saya mengambil salinan data?", "Ya. Buka Pengaturan untuk mengekspor data Anda. Riwayat impor juga tersedia di menu Impor Data jika Anda perlu membatalkan satu impor."],
];
// Contoh untuk halaman publik saja.
const series = Array.from({ length: 184 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  value: i === 183 ? 486750000 : Math.round(356 + i*.69 + 6*Math.sin(i*.37) + 9*Math.sin(i*.12) + 3*Math.sin(i*1.8)) * 1000000,
}));
function Brand() {
  return <Link href="/mulai" className="signature"><Logo size={32}/>Wealth Tracker</Link>;
}
function Start() {
  return <Link className="btn" href="/daftar">Mulai gratis <ArrowRight size={18} aria-hidden/></Link>;
}
export default function Introduction() {
  return <div className="intro">
    <header><Brand/><nav aria-label="Tentang produk"><a href="#fitur">Fitur</a><a href="#cara">Cara kerja</a><Link href="/kalkulator">Kalkulator</Link><a href="#faq">FAQ</a></nav>
      <div className="flex items-center gap-5"><Link href="/masuk">Masuk</Link><Link className="btn" href="/daftar">Daftar gratis</Link></div>
    </header>
    <main>
      <section className="vista">
        <h1>Seluruh keuangan Anda,<br/><em>dalam satu pandangan.</em></h1>
        <p>Pantau kekayaan bersih, arus kas, utang, dan progres tujuan keuangan pribadi Anda di satu tempat.</p>
        <div className="flex flex-wrap justify-center gap-3"><Start/><a className="btn-line" href="#contoh">Lihat contoh <ArrowDown size={16} aria-hidden/></a></div>
        <div id="contoh">
          <div className="sample"><span className="signature"><Logo size={22}/>Ringkasan</span><span>Data contoh</span></div>
          <NetWorthHero series={series} netWorth={486750000} assets={561750000} liabilities={75000000} issues={0}/>
        </div>
      </section>
      <section className="chapter" id="fitur">
        <div><p className="eyebrow">Fitur</p><h2>Dari belanja harian hingga rumah pertama.</h2></div>
        <div>{features.map(([Icon,title,copy])=><article key={title}><Icon aria-hidden/><div><h3>{title}</h3><p>{copy}</p></div></article>)}</div>
      </section>
      <section id="cara"><div className="chapter">
        <div><p className="eyebrow">Cara kerja</p><h2>Mulai dari satu rekening.</h2><Link className="link" href="/kalkulator">Coba kalkulator bunga majemuk</Link></div>
        <ol>{["Daftar dan masukkan saldo rekening hari ini.", "Catat pemasukan dan pengeluaran atau impor mutasi bank.", "Tambahkan utang dan target tabungan untuk melihat sisa uang yang bisa digunakan."].map((step,i)=><li key={step}><b>0{i+1}</b>{step}</li>)}</ol>
      </div></section>
      <section className="chapter" id="faq"><div><p className="eyebrow">FAQ</p><h2>Pertanyaan umum</h2></div>
        <div>{questions.map(([q,a])=><Disclosure key={q} small title={q}><p>{a}</p></Disclosure>)}</div>
      </section>
      <section className="closing"><h2>Berapa kekayaan bersih Anda hari ini?</h2><Start/></section>
    </main>
    <footer><Brand/><a href="#fitur">Fitur</a><a href="#cara">Cara kerja</a><a href="#faq">FAQ</a><Link href="/kalkulator">Kalkulator</Link><Link href="/masuk">Masuk</Link></footer>
  </div>;
}
