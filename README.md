<div align="center">

# 🏫 Sistem Informasi & Portal Web SDN Duri Kosambi 04 Pagi
### By Muhamad Farel Febrian

<p align="center">
  <strong>Platform Digital Terpadu untuk Informasi Akademik, Profil Sekolah, dan Efisiensi Administrasi Data Pendidikan</strong>
</p>

![Status](https://img.shields.io/badge/Status-Active%20Development-success?style=for-the-badge)
![Version](https://img.shields.io/badge/Version-1.0.0-blue?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
![Instansi](https://img.shields.io/badge/Instansi-SDN%20Duri%20Kosambi%2004%20Pagi-red?style=for-the-badge)
![Maintainer](https://img.shields.io/badge/By-Muhamad%20Farel%20Febrian-black?style=for-the-badge)

<p align="center">
  <a href="https://sdndk04pg.ai.studio/">🌐 Live Website</a> •
  <a href="#-fitur-utama">✨ Fitur Utama</a> •
  <a href="#-panduan-instalasi-lokal">🚀 Instalasi</a> •
  <a href="#-panduan-kontribusi">🤝 Kontribusi</a> •
  <a href="#-kontak--pengembang">📩 Kontak</a>
</p>

</div>

---

## 📋 Daftar Isi

1. [Tentang Aplikasi](#-tentang-aplikasi)
2. [Latar Belakang & Tujuan](#-latar-belakang--tujuan)
3. [Keunggulan Utama](#-keunggulan-utama)
4. [Fitur Utama](#-fitur-utama)
5. [Teknologi & Arsitektur](#-teknologi--arsitektur)
6. [Struktur Direktori](#-struktur-direktori)
7. [Panduan Instalasi Lokal](#-panduan-instalasi-lokal)
8. [Konfigurasi Environment (.env)](#-konfigurasi-environment-env)
9. [Peran & Hak Akses Pengguna](#-peran--hak-akses-pengguna)
10. [Alur Kerja Administrasi Data](#-alur-kerja-administrasi-data)
11. [Standar Keamanan & Privasi Data](#-standar-keamanan--privasi-data)
12. [Roadmap Pengembangan](#-roadmap-pengembangan)
13. [Riwayat Pembaruan (Changelog)](#-riwayat-pembaruan-changelog)
14. [Panduan Kontribusi](#-panduan-kontribusi)
15. [Pertanyaan yang Sering Diajukan (FAQ)](#-pertanyaan-yang-sering-diajukan-faq)
16. [Lisensi & Penghargaan](#-lisensi--penghargaan)
17. [Kontak & Pengembang](#-kontak--pengembang)

---

## 📖 Tentang Aplikasi

**Sistem Informasi & Portal Web SDN Duri Kosambi 04 Pagi** adalah aplikasi web terpadu yang dirancang khusus untuk mendukung transformasi digital di lingkungan **SDN Duri Kosambi 04 Pagi**, Cengkareng, Jakarta Barat. 

Aplikasi ini menggabungkan dua fungsi utama dalam satu platform modern:
1. **Portal Informasi Publik:** Media resmi sekolah bagi orang tua/wali murid, peserta didik, alumni, dan masyarakat umum untuk mengakses profil, pengumuman, berita kegiatan, serta direktori Guru & Tenaga Kependidikan (GTK).
2. **Sistem Bantu Administrasi Sekolah:** Antarmuka pengelolaan internal untuk memudahkan operator sekolah dalam memetakan rombongan belajar (rombel), memantau statistik siswa per tahun ajaran, serta menyusun data GTK secara terstruktur.

🔗 **Akses Langsung:** [https://sdndk04pg.ai.studio/](https://sdndk04pg.ai.studio/)

---

## 🎯 Latar Belakang & Tujuan

Pengelolaan informasi sekolah secara manual sering kali menimbulkan keterlambatan penyampaian pengumuman, kesulitan dalam pencarian data kelas, serta beban kerja administrasi yang berulang. Aplikasi ini dikembangkan untuk menjawab tantangan tersebut dengan tujuan:

- **Digitalisasi Layanan Informasi:** Menghadirkan pusat informasi resmi sekolah yang dapat diakses 24 jam sehari, 7 hari seminggu dari mana saja.
- **Transparansi & Akuntabilitas:** Menyajikan data profil sekolah, struktur organisasi, visi-misi, serta program unggulan secara terbuka dan akurat.
- **Efisiensi Operasional Operator Sekolah:** Mempercepat proses pengelolaan data peserta didik, pengelompokan kelas/rombel, dan pendataan GTK yang selaras dengan kebutuhan administrasi harian (seperti Dapodik dan SiTuntas).
- **Modernisasi Citra Sekolah:** Memberikan pengalaman pengguna (UX) yang bersih, cepat, responsif, dan profesional di semua perangkat.

---

## 💡 Keunggulan Utama

| Keunggulan | Deskripsi |
| :--- | :--- |
| **📱 Responsif Penuh** | Tampilan otomatis menyesuaikan ukuran layar smartphone, tablet, laptop, maupun monitor desktop. |
| **⚡ Ringan & Cepat** | Dioptimalkan agar tetap ringan diakses bahkan dengan koneksi internet seluler. |
| **🗂️ Data Terstruktur** | Mendukung pengelompokan peserta didik per tahun ajaran dan rombel secara rapi. |
| **🔒 Berorientasi Privasi** | Dirancang dengan prinsip keamanan data agar informasi sensitif tetap terlindungi. |
| **🛠️ Mudah Dikembangkan** | Struktur kode modular sehingga mudah ditambah fitur baru di masa mendatang. |

---

## ✨ Fitur Utama

### 1. Portal Publik (Wali Murid, Siswa & Masyarakat)
- **Beranda Interaktif:** Menampilkan hero banner, sambutan Kepala Sekolah, statistik ringkas (jumlah siswa, GTK, dan rombel), serta sorotan berita terbaru.
- **Profil Sekolah Lengkap:** Sejarah singkat, visi & misi, tujuan pendidikan, identitas sekolah, status akreditasi, serta daftar fasilitas sarana dan prasarana.
- **Struktur Organisasi:** Bagan dan daftar susunan kepengurusan sekolah beserta pembagian tugas.
- **Direktori GTK (Guru & Tenaga Kependidikan):** Daftar pendidik dan staf kependidikan lengkap dengan jabatan, bidang tugas, dan penugasan wali kelas.
- **Papan Berita & Pengumuman:** Informasi terkini mengenai jadwal ujian, kalender pendidikan, hari libur, lomba, ekstrakurikuler, dan info PPDB/SPMB.
- **Galeri Dokumentasi:** Kumpulan foto kegiatan belajar mengajar, upacara bendera, perayaan hari besar, dan prestasi siswa.
- **Kontak & Peta Lokasi:** Alamat lengkap di Duri Kosambi, Cengkareng, Jakarta Barat, jam operasional pelayanan, serta akses peta lokasi.

### 2. Panel Administrasi / Operator Sekolah
- **Dashboard Statistik:** Ringkasan visual jumlah total peserta didik, distribusi siswa per rombel, jumlah GTK, dan total publikasi konten.
- **Manajemen Data Siswa & Rombel:** Pendataan peserta didik berdasarkan Tahun Ajaran aktif (contoh: TA 2026/2027) dengan pemetaan kelas terstruktur (1A–1D, 2A–2B, 3A–3C, 4A–4B, 5A–5B, 6A–6D).
- **Manajemen Data GTK:** Tambah, perbarui, dan kelola data pendidik serta penetapan wali kelas.
- **Dukungan Import & Export Spreadsheet:** Mempermudah pengolahan dan pencadangan data massal menggunakan format `.xlsx` atau `.csv`.
- **Manajemen Konten (CMS):** Pengelolaan artikel berita, pengumuman penting, dan galeri foto tanpa perlu menyentuh kode sumber (*source code*).

---

## 🛠 Teknologi & Arsitektur

| Kategori | Teknologi |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, JavaScript (ES6+), Tailwind CSS / Bootstrap |
| **Framework / Platform** | AI Studio Web App / React / Next.js |
| **Backend & Database** | Node.js / MySQL / Supabase *(sesuaikan jika perlu)* |
| **Deployment & Hosting** | [sdndk04pg.ai.studio](https://sdndk04pg.ai.studio/) (SSL/HTTPS) |
| **Version Control** | Git & GitHub |

---

## 📂 Struktur Direktori

```text
Muhamad-Farel-Febrian/
├── public/                     # Aset statis publik
│   ├── images/                 # Logo sekolah, banner, dan aset visual
│   └── favicon.ico             # Ikon tab browser
├── src/
│   ├── components/             # Komponen UI modular (Navbar, Footer, Card, Modal)
│   ├── layouts/                # Template tata letak publik & dashboard admin
│   ├── pages/                  # Halaman utama (Beranda, Profil, GTK, Berita, Kontak, Admin)
│   ├── styles/                 # Stylesheet global dan tema
│   └── utils/                  # Fungsi utilitas (validasi, format tanggal, helper data)
├── .env.example                # Template konfigurasi environment
├── .gitignore                  # Daftar file yang diabaikan Git
├── package.json                # Metadata proyek & daftar dependensi
└── README.md                   # Dokumentasi utama repositori
