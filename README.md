# SEAPEDIA

Marketplace multi-role (Admin, Seller, Buyer, Driver) dibangun untuk **Software Engineering Academy — COMPFEST 18**. Backend berbasis REST API (Node.js/Express/Prisma/SQLite), frontend React (Vite + Tailwind).

> **Level yang diklaim: Level 1–7 (Full Core, 100 pts) + Security Hardening.**

---

## Daftar Isi

1. [Cara Kerja Aplikasi](#1-cara-kerja-aplikasi)
2. [Tech Stack](#2-tech-stack)
3. [Menjalankan di Perangkat Manapun](#3-menjalankan-di-perangkat-manapun)
4. [Akun Demo](#4-akun-demo)
5. [Environment Variables](#5-environment-variables)
6. [Dokumentasi API](#6-dokumentasi-api)
7. [Business Rules & Keputusan Desain](#7-business-rules--keputusan-desain)
8. [Security Notes](#8-security-notes)
9. [Panduan Testing End-to-End](#9-panduan-testing-end-to-end)
10. [Deployment](#10-deployment)
11. [Struktur Folder](#11-struktur-folder)

---

## 1. Cara Kerja Aplikasi

SEAPEDIA menghubungkan **empat peran** dalam satu ekosistem:

```
                     ┌─────────────┐
   Guest ──browse──▶ │   PRODUCT   │
                     │   CATALOG   │
                     └──────┬──────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                    ▼
   ┌─────────┐        ┌──────────┐         ┌──────────┐
   │  BUYER  │        │  SELLER  │         │  DRIVER  │
   ├─────────┤        ├──────────┤         ├──────────┤
   │ Wallet  │        │  Store   │         │  Find    │
   │ Cart    │──beli─▶│ Products │         │  Job     │
   │Checkout │        │  Orders  │──proses▶│  Take    │
   └─────────┘        └──────────┘         │ Complete │
                            ▲               └────┬─────┘
                            │                    │
                       ┌────┴────────────────────┘
                       │        ADMIN
                       │  Monitoring · Voucher/Promo
                       │  Simulasi Waktu · Overdue Refund
                       └─────────────────────────
```

**Alur inti (end-to-end):**

1. **Guest** membuka katalog produk tanpa login, bisa melihat detail produk & toko, dan mengirim ulasan aplikasi.
2. **Registrasi**: satu akun dapat memiliki lebih dari satu role sekaligus (mis. Seller **dan** Buyer). Saat login, jika akun punya lebih dari satu role non-admin, sistem meminta user memilih **role aktif** untuk sesi tersebut — otorisasi selanjutnya mengikuti role aktif ini, bukan seluruh daftar role yang dimiliki.
3. **Seller** membuat toko (nama toko unik di seluruh platform), menambahkan produk, dan memproses pesanan masuk.
4. **Buyer** top-up saldo wallet (simulasi), menambahkan alamat, memasukkan produk ke keranjang (**satu keranjang hanya boleh berisi produk dari satu toko** — lihat [Single-Store Checkout](#single-store-checkout-rule)), lalu checkout dengan memilih metode pengiriman dan kode voucher/promo opsional. Sistem menghitung subtotal → diskon → PPN 12% → ongkir → total, lalu memotong saldo wallet.
5. Order baru berstatus **`Sedang Dikemas`**. **Seller** harus memproses pesanan (→ **`Menunggu Pengirim`**) sebelum pesanan bisa diambil driver manapun.
6. **Driver** mencari job yang tersedia, mengambilnya (→ **`Sedang Dikirim`**, order dikunci ke driver tersebut agar tidak diambil driver lain), lalu mengonfirmasi selesai (→ **`Pesanan Selesai`**) dan mendapat penghasilan (80% dari ongkir).
7. **Admin** memantau seluruh aktivitas marketplace (user, toko, produk, order, voucher/promo, delivery job, order overdue), membuat voucher/promo, dan dapat memicu **simulasi hari berikutnya** untuk mendemokan pesanan yang melewati SLA pengiriman secara otomatis di-**refund/return** (→ **`Dikembalikan`**): saldo Buyer dikembalikan, pendapatan Seller dibalik, dan stok produk dipulihkan — semua tercatat sebagai riwayat status baru, bukan penghapusan diam-diam.

### Single-Store Checkout Rule

SEAPEDIA adalah marketplace **multi-toko**. Satu keranjang belanja **hanya boleh berisi produk dari satu toko**. Jika Buyer mencoba menambahkan produk dari toko lain saat keranjang masih berisi produk toko sebelumnya, backend menolak permintaan tersebut (HTTP 409) dan frontend menampilkan modal konfirmasi: *"Kosongkan keranjang untuk berbelanja dari toko lain?"* Aturan ini diimplementasikan di `cartController.js` (`addItem`) dan divalidasi lagi saat checkout.

### Alur Status Pesanan

Lima status utama berikut **selalu terlihat** di seluruh aplikasi (Buyer, Seller, Admin):

| Status | Arti | Dipicu oleh |
|---|---|---|
| `Sedang Dikemas` | Order baru dibuat, menunggu diproses Seller | Checkout berhasil |
| `Menunggu Pengirim` | Seller sudah memproses, siap diambil Driver | Seller menekan "Proses Pesanan" |
| `Sedang Dikirim` | Driver sedang mengantar | Driver mengambil job |
| `Pesanan Selesai` | Pesanan telah sampai | Driver konfirmasi selesai |
| `Dikembalikan` | Overdue → auto refund/return | Simulasi hari / cek overdue oleh Admin |

Setiap perubahan status dicatat ke tabel `OrderStatusHistory` dengan timestamp — dapat dilihat sebagai timeline di halaman detail pesanan Buyer maupun Seller.

### Perhitungan Checkout

```
subtotal        = Σ (harga produk × qty)
diskon voucher  = voucher% × subtotal   ATAU   nominal tetap voucher
setelah voucher = subtotal − diskon voucher
diskon promo    = promo% × (setelah voucher)   ATAU   nominal tetap promo
diskon total    = diskon voucher + diskon promo
setelah diskon  = subtotal − diskon total
PPN (12%)       = 12% × setelah diskon
ongkir          = tetap per metode pengiriman (Instant/Next Day/Regular)
TOTAL           = setelah diskon + PPN + ongkir
```

**Voucher dan Promo dapat digabungkan** (business decision — didokumentasikan di sini sesuai instruksi tantangan). Voucher dihitung lebih dulu terhadap subtotal, kemudian Promo dihitung dari sisa setelah Voucher. Urutan ini konsisten di backend (`utils/delivery.js` → `calculateOrderPricing`) dan pratinjau checkout di frontend.

### Biaya & SLA Pengiriman

| Metode | Ongkir | SLA (jatuh tempo) |
|---|---|---|
| Instant | Rp25.000 | 1 hari |
| Next Day | Rp15.000 | 2 hari |
| Regular | Rp8.000 | 5 hari |

Didefinisikan di `backend/src/utils/delivery.js`.

### Aturan Penghasilan Driver

Driver menerima **80% dari ongkir** pesanan yang diselesaikan (`DRIVER_EARNING_RATIO = 0.8` pada `utils/delivery.js`). Nilai ini dihitung saat job dikonfirmasi selesai dan disimpan permanen pada `DeliveryJob.earning` — tidak berubah lagi meskipun ongkir referensi berubah di kemudian hari.

### Simulasi Waktu & Penanganan Overdue

Karena SLA nyata memakan waktu berhari-hari, SEAPEDIA menyediakan **jam sistem simulasi** (`SystemConfig.simulatedDaysOffset`) yang terpisah dari jam asli server. Admin dapat menekan tombol **"Simulasikan Hari Berikutnya"** di dashboard untuk memajukan waktu sistem +1 hari — ini langsung memicu rutinitas overdue:

1. Cari semua order berstatus aktif (`Sedang Dikemas`/`Menunggu Pengirim`/`Sedang Dikirim`) yang `dueDate`-nya sudah lewat dari waktu sistem simulasi.
2. Untuk setiap order overdue (dalam satu transaksi database):
   - Status → `Dikembalikan` + entri riwayat status baru.
   - Saldo Buyer di-refund sebesar `order.total`, dicatat sebagai transaksi wallet baru.
   - Stok produk pada setiap item order dikembalikan.
   - Order ditandai `isRefunded = true` agar **tidak bisa diproses dua kali** dan **dikeluarkan dari laporan pendapatan Seller**.

Admin juga bisa menekan **"Cek Overdue Sekarang"** untuk menjalankan rutinitas yang sama tanpa memajukan jam simulasi (berguna jika jam asli server sudah melewati `dueDate`).

---

## 2. Tech Stack

| Layer | Teknologi |
|---|---|
| Backend | Node.js, Express, Prisma ORM, SQLite |
| Auth | JWT (jsonwebtoken), bcryptjs (password hashing) |
| Frontend | React 18, Vite, React Router v6, Tailwind CSS |
| Deployment | Docker + Docker Compose (backend + nginx-served frontend) |

Backend sepenuhnya **API-based** (REST, JSON) — dapat dikonsumsi oleh client web maupun mobile manapun.

---

## 3. Menjalankan di Perangkat Manapun

Ada dua cara: **Docker (direkomendasikan — satu perintah, bekerja di semua OS)** atau manual (Node.js).

### Opsi A — Docker Compose (paling mudah, cross-platform)

Prasyarat: [Docker](https://www.docker.com/) & Docker Compose terpasang (Windows/Mac/Linux semua didukung).

```bash
git clone <repository-url>
cd seapedia
docker compose up --build
```

Tunggu hingga kedua container siap (backend otomatis menjalankan migrasi + seed database saat start pertama kali). Lalu buka:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000/api/health

Untuk berhenti: `docker compose down`. Untuk reset database: `docker compose down -v` (menghapus volume) lalu `docker compose up --build` lagi.

### Opsi B — Manual (Node.js ≥ 18)

**Backend:**
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push        # sinkronisasi schema ke database SQLite
npm run db:seed
npm run dev          # jalan di http://localhost:5000
```

> Ingin riwayat migrasi formal (opsional, untuk development lanjutan)? Gunakan `npx prisma migrate dev --name init` sebagai pengganti `db push`.

**Frontend** (terminal baru):
```bash
cd frontend
cp .env.example .env      # pastikan VITE_API_URL mengarah ke backend
npm install
npm run dev           # jalan di http://localhost:5173
```

Buka http://localhost:5173 di browser.

### Membuat Ulang Database dari Nol

```bash
cd backend
npm run db:reset      # drop, migrate ulang, dan seed ulang
```

---

## 4. Akun Demo

Seluruh akun berikut otomatis dibuat oleh `prisma/seed.js`:

| Role | Email | Password | Catatan |
|---|---|---|---|
| Admin | admin@seapedia.com | admin123 | Akses dashboard monitoring |
| Seller | seller@seapedia.com | seller123 | Toko "Elektronik Jaya Store" (6 produk) |
| Seller | seller2@seapedia.com | seller123 | Toko "Fashion Nusantara" (3 produk) |
| Buyer | buyer@seapedia.com | buyer123 | Saldo wallet awal Rp50.000.000 |
| Driver | driver@seapedia.com | driver123 | Siap ambil job |
| **Multi-role** | multi@seapedia.com | multi123 | Punya role **Seller + Buyer + Driver** sekaligus — gunakan akun ini untuk mendemokan alur pemilihan role aktif |

**Kode diskon contoh** (dibuat via seed): Voucher `SAVE10` (10%), `DISC50K` (Rp50.000 tetap), `HEMAT20` (20%); Promo `PROMO20` (20%), `NEWUSER` (Rp100.000 tetap).

**Membuat Admin baru:** Karena pembuatan Admin sengaja tidak dibuka lewat form registrasi publik (mencegah eskalasi hak akses oleh sembarang orang), Admin baru dibuat lewat seed data atau langsung lewat Prisma Studio (`npm run db:studio`) dengan menambahkan baris `UserRole` berisi `role: "ADMIN"` untuk user yang dituju.

---

## 5. Environment Variables

### Backend (`backend/.env`)

| Variabel | Contoh | Keterangan |
|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | Lokasi database SQLite |
| `JWT_SECRET` | *(string acak panjang)* | Kunci penandatanganan JWT — **wajib diganti saat produksi** |
| `JWT_EXPIRES_IN` | `24h` | Masa berlaku token |
| `PORT` | `5000` | Port server API |
| `NODE_ENV` | `development` / `production` | |
| `FRONTEND_URL` | `http://localhost:5173` | Digunakan untuk konfigurasi CORS |

### Frontend (`frontend/.env`)

| Variabel | Contoh | Keterangan |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL backend API |

---

## 6. Dokumentasi API

Koleksi Postman lengkap tersedia di **`backend/postman/SEAPEDIA.postman_collection.json`** — import ke Postman, set variable `baseUrl`, dan jalankan request Login untuk otomatis menyimpan token ke variable collection.

Ringkasan endpoint:

### Auth (`/api/auth`)
| Method | Endpoint | Deskripsi | Akses |
|---|---|---|---|
| POST | `/register` | Registrasi (pilih 1+ role non-admin) | Publik |
| POST | `/login` | Login. Jika multi-role → mengembalikan `tempToken` untuk pemilihan role | Publik |
| POST | `/switch-role` | Tukar `tempToken` + role pilihan → token final | Publik (butuh tempToken valid) |
| POST | `/active-role` | Ganti role aktif di tengah sesi (tanpa login ulang) | Authenticated |
| GET | `/me` | Profil user + role aktif saat ini | Authenticated |
| POST | `/logout` | Logout | Authenticated |

### Publik (`/api`)
| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/products` | List produk (`?search=&page=&limit=`) |
| GET | `/products/:id` | Detail produk |
| GET | `/stores` | List toko |
| GET | `/stores/:id` | Detail toko + produknya |
| GET | `/reviews` | List ulasan aplikasi |
| POST | `/reviews` | Kirim ulasan (guest diperbolehkan) |
| GET | `/discounts/vouchers`, `/discounts/promos` | List diskon aktif |

### Seller (`/api/seller`) — role aktif harus `SELLER`
| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/store` | Buat/update toko |
| GET | `/store/me` | Info toko sendiri |
| GET / POST | `/products` | List / buat produk |
| PUT / DELETE | `/products/:id` | Update / hapus produk milik sendiri |
| GET | `/orders` | Pesanan masuk |
| GET | `/orders/:id` | Detail pesanan |
| POST | `/orders/:id/process` | Proses pesanan → `Menunggu Pengirim` |
| GET | `/report` | Laporan pendapatan |

### Buyer (`/api/buyer`) — role aktif harus `BUYER`
| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/wallet` | Saldo + riwayat transaksi |
| POST | `/wallet/topup` | Top-up (simulasi) |
| GET/POST/PUT/DELETE | `/addresses` | Kelola alamat |
| GET | `/cart` | Lihat keranjang |
| POST | `/cart/items` | Tambah item (single-store enforced) |
| PUT/DELETE | `/cart/items/:itemId` | Update qty / hapus item |
| DELETE | `/cart` | Kosongkan keranjang |
| POST | `/checkout` | Checkout (`addressId`, `deliveryMethod`, `voucherCode?`, `promoCode?`) |
| GET | `/orders`, `/orders/:id` | Riwayat & detail pesanan |
| GET | `/report` | Laporan pengeluaran |

### Driver (`/api/driver`) — role aktif harus `DRIVER`
| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/jobs` | Job tersedia (status `Menunggu Pengirim`) |
| GET | `/jobs/:id` | Detail job |
| POST | `/jobs/:id/take` | Ambil job (race-safe) |
| POST | `/jobs/:id/complete` | Konfirmasi selesai |
| GET | `/dashboard` | Job aktif + riwayat + total penghasilan |

### Admin (`/api/admin`) — role aktif harus `ADMIN`
| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/dashboard` | Data monitoring lengkap |
| GET | `/system-time` | Waktu sistem simulasi saat ini |
| POST | `/simulate-next-day` | Majukan waktu +1 hari & proses overdue |
| POST | `/check-overdue` | Jalankan pengecekan overdue tanpa memajukan waktu |
| POST | `/vouchers`, `/promos` | Buat voucher/promo baru |

Semua response error mengikuti format `{ "error": "pesan dalam Bahasa Indonesia" }` dengan HTTP status code yang sesuai (400/401/403/404/409/500).

---

## 7. Business Rules & Keputusan Desain

Beberapa keputusan implementasi yang tidak didikte secara eksplisit oleh spesifikasi, didokumentasikan di sini agar konsisten dan dapat diaudit:

- **Kombinasi Voucher + Promo**: diperbolehkan digabung. Urutan: Voucher dulu (dari subtotal), lalu Promo (dari sisa setelah Voucher). Lihat [Perhitungan Checkout](#perhitungan-checkout).
- **Basis PPN 12%**: dihitung dari nilai **setelah diskon** (subtotal − diskon), bukan dari subtotal murni.
- **Role Admin**: tidak memerlukan pemilihan role aktif (langsung admin), berbeda dari akun non-admin yang bisa multi-role. Admin tidak bisa dibuat lewat form registrasi publik — hanya lewat seed data / akses database langsung, untuk mencegah eskalasi hak akses sembarangan.
- **Soft-delete produk**: Seller "menghapus" produk sebenarnya men-set `isActive = false`, bukan menghapus baris database — supaya riwayat pesanan lama yang mereferensikan produk tersebut tetap valid dan bisa ditampilkan.
- **Kunci toko pada keranjang**: keranjang menyimpan `storeId` begitu item pertama ditambahkan. Field ini dilepas (`null`) otomatis saat keranjang kosong kembali (baik lewat hapus item terakhir maupun clear cart), sehingga Buyer bebas memilih toko baru berikutnya.
- **Race condition saat ambil job Driver**: menggunakan `updateMany` dengan kondisi `status: 'AVAILABLE'` di dalam transaksi database sebagai *conditional guard* — jika dua Driver menekan "Ambil Job" nyaris bersamaan, hanya satu yang berhasil; yang kedua menerima error 409.
- **Race condition saat checkout**: stok produk dicek ulang **di dalam transaksi database** sesaat sebelum dikurangi, untuk mencegah dua Buyer checkout stok terakhir yang sama secara bersamaan.
- **Refund overdue mencegah duplikasi**: setiap order overdue diberi flag `isRefunded = true` di transaksi yang sama dengan refund/pemulihan stok, dan rutinitas overdue melakukan pengecekan ulang status di dalam transaksi — sehingga tidak mungkin satu order diproses refund dua kali walau tombol "Cek Overdue" ditekan berkali-kali.

---

## 8. Security Notes

| Ancaman | Mitigasi | Lokasi |
|---|---|---|
| **SQL Injection** | Seluruh akses database melalui **Prisma ORM** dengan parameterized query API — tidak ada raw SQL string concatenation di manapun pada codebase. | Semua `*Controller.js` |
| **XSS (stored/reflected)** | React secara default melakukan **escaping otomatis** pada seluruh konten teks yang dirender (tidak ada penggunaan `dangerouslySetInnerHTML`). Input ulasan aplikasi (nama & komentar) juga disaring dari tag HTML (`<[^>]*>`) di backend sebelum disimpan, sebagai lapisan pertahanan kedua. | `ReviewCard.jsx`, `publicController.js` (`createReview`) |
| **Password storage** | Hashing dengan **bcrypt** (`bcryptjs`, salt rounds 10) — tidak pernah disimpan plaintext. | `authController.js` |
| **Autentikasi** | **JWT** ditandatangani server-side, membawa `userId`, `roles`, dan `activeRole`. Middleware `authenticate()` memverifikasi signature & masa berlaku pada setiap request terproteksi. | `middleware/auth.js` |
| **Otorisasi berbasis role** | Middleware `requireRole(...)` memeriksa `req.user.activeRole` (hasil verifikasi JWT server-side) — **bukan** nilai yang dikirim dari frontend/klien — pada setiap route Seller/Buyer/Driver/Admin. | `middleware/role.js` |
| **Kepemilikan resource** | Setiap operasi tulis (update produk, proses order, dsb.) memverifikasi `storeId`/`buyerId`/`driverId` milik user yang login sebelum mengizinkan aksi — mencegah user memodifikasi resource milik user lain meskipun ID ditebak dengan benar. | `productController.js`, `orderController.js`, `driverController.js` |
| **Sesi/token expiry** | Token JWT kedaluwarsa otomatis setelah 24 jam (`JWT_EXPIRES_IN`). Sisi klien menyimpan token di `localStorage` dan menghapusnya saat logout atau saat menerima 401 dari server. | `AuthContext.jsx` |
| **Rate limiting** | `express-rate-limit` diterapkan secara global (500 req/15 menit per IP) dan lebih ketat khusus endpoint login/register (30 req/15 menit) untuk mengurangi risiko brute-force. | `app.js` |
| **HTTP headers** | `helmet` middleware mengatur header keamanan standar (X-Content-Type-Options, X-Frame-Options, dll). | `app.js` |
| **Validasi input** | Setiap controller memvalidasi field wajib, tipe data numerik (harga, stok, rating, kuantitas), dan batas nilai (mis. rating 1–5, harga > 0, stok ≥ 0) sebelum menyentuh database, dengan pesan error yang jelas. | Seluruh `*Controller.js` |
| **CORS** | Dibatasi ke `FRONTEND_URL` yang dikonfigurasi (bukan wildcard terbuka di produksi). | `app.js` |

### Uji Keamanan yang Disarankan (sesuai checklist tantangan)

1. **XSS test**: kirim ulasan aplikasi dengan komentar berisi `<script>alert(1)</script>` — komentar akan tampil sebagai teks biasa (ter-escape), skrip tidak tereksekusi.
2. **SQL Injection test**: masukkan payload seperti `' OR '1'='1` pada field login/pencarian — Prisma memperlakukannya sebagai string literal biasa, tidak memengaruhi query.
3. **Broken access control test**: login sebagai Seller A, coba akses/`PUT`/`DELETE` produk milik Seller B menggunakan ID yang diketahui — server mengembalikan 403.
4. **Role bypass test**: ubah `activeRole` di local storage/devtools secara manual lalu panggil endpoint role lain — ditolak karena backend memverifikasi ulang signature JWT, bukan mempercayai nilai display di frontend.

---

## 9. Panduan Testing End-to-End

Alur demo singkat untuk menguji seluruh sistem dari awal:

1. Buka **http://localhost:3000** (atau `:5173` untuk mode manual) sebagai guest → jelajahi katalog produk & kirim ulasan aplikasi tanpa login.
2. **Login** sebagai `seller@seapedia.com` → lihat produk yang sudah tersedia dari seed data di dashboard Seller.
3. **Register** akun baru dengan role **Buyer** (atau login `buyer@seapedia.com`) → top-up wallet → tambah alamat → tambah produk ke keranjang dari **toko yang sama** (coba tambah dari toko lain untuk melihat proteksi single-store checkout) → checkout dengan kode voucher `SAVE10`.
4. Login kembali sebagai Seller pemilik toko tersebut → buka **Pesanan Masuk** → proses pesanan (status → `Menunggu Pengirim`).
5. Login sebagai `driver@seapedia.com` → **Cari Job** → ambil job pesanan tersebut (status → `Sedang Dikirim`) → konfirmasi selesai (status → `Pesanan Selesai`) → lihat penghasilan bertambah di dashboard Driver.
6. Login sebagai `admin@seapedia.com` → buka dashboard monitoring → lihat pesanan yang baru dibuat pada tab Orders.
7. Untuk mendemokan **overdue auto-refund**: buat pesanan baru dengan metode **Instant** (SLA 1 hari), lalu sebagai Admin tekan **"Simulasikan Hari Berikutnya"** dua kali → pesanan otomatis berpindah ke status `Dikembalikan`, saldo Buyer terisi kembali, dan stok produk pulih — semua terlihat di tab **Overdue** pada dashboard Admin dan pada halaman detail pesanan Buyer.
8. Login sebagai `multi@seapedia.com` (role Seller+Buyer+Driver) → dari menu profil pilih **"Ganti Role Aktif"** untuk berpindah peran di tengah sesi tanpa logout.

---

## 10. Deployment

### Docker Compose (lokal atau VPS manapun)

```bash
docker compose up --build -d
```

Berjalan di `localhost:3000` (frontend) dan `localhost:5000` (backend). Untuk deploy ke VPS, ganti `VITE_API_URL` pada `docker-compose.yml` (build arg frontend) dan `FRONTEND_URL` (env backend) sesuai domain publik VPS tersebut, lalu jalankan ulang `docker compose up --build`.

### Deployment ke Layanan Cloud (Railway / Render / Fly.io / VPS manapun)

Backend dan frontend adalah dua service independen dan dapat di-deploy terpisah:

- **Backend**: deploy folder `backend/` sebagai Node.js service (start command: `npm run setup && npm start`, atau gunakan `Dockerfile` yang disediakan). Set environment variables sesuai [tabel di atas](#environment-variables).
- **Frontend**: deploy folder `frontend/` sebagai static site (build command: `npm install && npm run build`, output directory: `dist/`) — atau gunakan `Dockerfile` yang disediakan (nginx). Set `VITE_API_URL` ke URL publik backend.

> **Link deployment**: *(isi di sini setelah proses deploy — cth. `https://seapedia-frontend.example.com` dan `https://seapedia-api.example.com`)*

### Working on Any Machine

Proyek ini sengaja dibuat tanpa dependency native/OS-specific:
- Database **SQLite** (file tunggal, tidak perlu instalasi server DB terpisah) — cocok untuk demo & evaluasi cepat di mesin manapun.
- Seluruh path file menggunakan konvensi lintas-platform (tidak ada path Windows/Unix hardcoded).
- `docker-compose.yml` memastikan Windows, macOS, dan Linux menghasilkan environment identik.

---

## 11. Struktur Folder

```
seapedia/
├── docker-compose.yml
├── README.md                          ← dokumen ini
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── .env.example
│   ├── postman/
│   │   └── SEAPEDIA.postman_collection.json
│   ├── prisma/
│   │   ├── schema.prisma              ← skema database lengkap
│   │   └── seed.js                    ← akun demo + data awal
│   └── src/
│       ├── index.js                   ← entry point
│       ├── app.js                     ← konfigurasi Express + middleware keamanan
│       ├── controllers/                ← logika bisnis per domain
│       ├── routes/                     ← definisi endpoint + middleware guard
│       ├── middleware/                 ← auth (JWT) & role-based access control
│       └── utils/                      ← perhitungan harga, SLA, status order, dsb.
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── .env.example
    └── src/
        ├── main.jsx / App.jsx
        ├── context/                    ← AuthContext, CartContext
        ├── components/                 ← komponen reusable (Button, Card, Modal, dst.)
        ├── pages/
        │   ├── (public pages: Home, ProductList, ProductDetail, Login, Register, ...)
        │   ├── buyer/
        │   ├── seller/
        │   ├── driver/
        │   └── admin/
        └── utils/                      ← API client, constants, formatter
```

---

Dibangun untuk **Software Engineering Academy COMPFEST 18**.
