# Get The Book — Modul Review Buku (REST API CRUD)

REST API untuk modul **Review Buku** pada sistem Get The Book, dibangun dengan
**Node.js + Express + MySQL** sesuai SRS (IEEE Std 830-1998) Kelompok 2 PPS ITS.

**PIC Modul:** Rakha Aldo Nirwasita (6026261024)

Modul yang diimplementasikan penuh: **4.4 Review Buku** (UC-01 s/d UC-04,
FR-01 s/d FR-03). Modul lain (profil, peminjaman, dsb.) hanya dibuat tabel
dummy-nya untuk mendukung precondition use case.

---

## 1. Keputusan Desain (mengisi celah SRS)

SRS memberikan alur bisnis lengkap, tetapi beberapa angka/teknis tidak
didefinisikan. Keputusan implementasi ini dibuat sebagai pengisi yang wajar
dan mudah diuji lewat Postman:

| Aspek | Keputusan | Dasar |
|---|---|---|
| Rating | Bilangan bulat 1–5 (tanpa setengah bintang) | SRS tidak menyebut; UI mockup bintang penuh |
| Panjang komentar | Minimal 10, maksimal 1000 karakter | FR-01 menyebut batas min/max tanpa angka |
| Spam (FR-03) | (a) simbol/non-alfanumerik > 30%, (b) karakter sama berulang > 10 kali, (c) komentar identik dengan review user sebelumnya | FR-03 menyebut "identik berulang" & "simbol berlebihan" tanpa ambang |
| Satu review per buku (FR-02) | `UNIQUE(user_id, book_id)` di database + pesan 409 | FR-02 eksplisit |
| Syarat review (FR-02) | Harus ada `loan` berstatus `returned` untuk buku itu | Precondition UC-01 |
| Status review | Kolom `status` (`published`/`held`/`removed`), default `published` | FR dashboard admin: review baru/dilaporkan/ditahan |
| Hapus review | Hard delete (permanen), sesuai CRC card SRS | — |
| Autentikasi | Dummy via header `x-user-id` (login/JWT di luar scope modul) | Agar fokus dinilai di CRUD + aturan bisnis |
| Notifikasi ke admin | Out of scope (postcondition UC-01, butuh email service) | — |

## 2. Struktur Folder

```
get-the-book-review-api/
├── database/
│   ├── schema.sql      # skema tabel (users, books, loans, reviews)
│   └── seed.sql        # data dummy untuk pengujian
├── src/
│   ├── config/db.js           # koneksi MySQL (pool + prepared statement)
│   ├── controllers/
│   │   └── reviewController.js# adapter HTTP untuk 4 use case
│   ├── middleware/
│   │   └── auth.js            # adapter middleware autentikasi
│   ├── routes/reviewRoutes.js # definisi endpoint
│   ├── services/
│   │   ├── authService.js          # utility: autentikasi pengguna
│   │   ├── reviewTaskService.js    # task: orkestrasi use case
│   │   ├── reviewEligibilityService.js # micro: keputusan aturan bisnis
│   │   ├── reviewEntityService.js  # entity: akses tabel reviews
│   │   ├── bookEntityService.js    # entity: akses tabel books
│   │   ├── loanEntityService.js    # entity: akses tabel loans
│   │   └── userEntityService.js    # entity: akses tabel users
│   ├── utils/
│   │   ├── validation.js      # validasi FR-01 & deteksi spam FR-03
│   │   └── serviceError.js    # error domain dengan status HTTP
│   ├── db/runSeed.js          # script npm run seed
│   ├── app.js
│   └── server.js
├── postman/
│   └── GetTheBook-Review.postman_collection.json
├── tests/
│   └── test.sh                # uji end-to-end via curl (22 skenario)
├── .env.example
└── package.json
```

## 2.1. Pembagian Lapisan SOA

Implementasi mengikuti pembagian tanggung jawab berlapis:

| Lapisan | Komponen | Tanggung jawab |
|---|---|---|
| Presentation | `public/` | Tampilan, form, dan pemanggilan REST API |
| Routing/HTTP | `routes/`, `controllers/` | Memetakan HTTP dan mengirim respons JSON |
| Task Service | `reviewTaskService.js` | Mengorkestrasi UC-01 s/d UC-04 |
| Micro Service | `reviewEligibilityService.js` | Memutuskan eligibility, kepemilikan, validasi, dan spam |
| Entity Service | `reviewEntityService.js`, `bookEntityService.js`, `loanEntityService.js`, `userEntityService.js` | Mengelola akses satu entitas |
| Utility Service | `authService.js`, `validation.js` | Autentikasi dan validasi reusable |
| Data | `config/db.js`, MySQL | Connection pool dan penyimpanan permanen |

Controller tidak lagi menjalankan query SQL atau aturan bisnis secara langsung. Controller
memanggil Task Service, Task Service memanggil Micro/Entity Service, dan Entity Service
berkomunikasi dengan MySQL melalui prepared statement.

> **Batasan arsitektur:** empat layer ini merupakan pemisahan logis dalam satu aplikasi
> (modular monolith). Setiap layer belum merupakan microservice yang terpisah secara
> deployment dan tidak berjalan sebagai proses/server independen.

## 3. Prasyarat

- Node.js >= 18
- MySQL >= 8 (bisa via XAMPP, Laragon, atau MySQL natif)

## 4. Cara Menjalankan

```bash
# 1. Masuk folder project
cd get-the-book-review-api

# 2. Install dependency
npm install

# 3. Buat file konfigurasi environment
cp .env.example .env
#    lalu sesuaikan DB_HOST, DB_PORT, DB_USER, DB_PASSWORD dengan MySQL-mu

# 4. Buat skema + data dummy (boleh diulang-ulang)
npm run seed

# 5. Jalankan server
npm start
#    atau mode auto-reload saat development: npm run dev
```

Server berjalan di `http://localhost:3000`. Cek dulu `GET http://localhost:3000/health`.

Alternatif langkah 4 tanpa script: import `database/schema.sql` lalu
`database/seed.sql` lewat phpMyAdmin / MySQL CLI.

## 5. Autentikasi Dummy

Login asli berada di luar scope modul ini, jadi identitas pengguna dibawa
lewat **header `x-user-id`**:

| x-user-id | Nama | Role | Keterangan |
|---|---|---|---|
| 1 | rakha | peminjam | pernah pinjam & kembali buku 1, 2; sedang pinjam buku 3 |
| 2 | budi | peminjam | pernah pinjam & kembali buku 1, 4 |
| 3 | siti | peminjam | **tidak punya riwayat pinjam** (untuk uji FR-02) |
| 4 | administrator - admin | admin | boleh melihat dan menghapus semua review; tidak dapat membuat atau mengubah |

## 6. Daftar Endpoint

Base URL: `http://localhost:3000`

| Method | Endpoint | Actor | Keterangan |
|---|---|---|---|
| GET | `/health` | — | cek server hidup |
| GET | `/api/reviews?book_id={id}` | peminjam & admin | UC-02 Melihat review per buku (+ rata-rata rating) |
| GET | `/api/reviews/{id}` | peminjam & admin | detail satu review |
| POST | `/api/reviews` | peminjam | UC-01 Membuat review — body: `{book_id, rating, komentar}` |
| PUT | `/api/reviews/{id}` | peminjam (milik sendiri) | UC-03 Mengubah review — body: `{rating, komentar}` |
| DELETE | `/api/reviews/{id}` | peminjam (milik sendiri) / admin | UC-04 Menghapus review; admin dapat menghapus semua |

### Contoh request — membuat review

```http
POST /api/reviews
x-user-id: 1
Content-Type: application/json

{
  "book_id": 2,
  "rating": 5,
  "komentar": "Karya Pram yang luar biasa, penggambaran kolonialnya tajam sekali."
}
```

Response sukses (201):

```json
{
  "success": true,
  "message": "Terima kasih telah memberikan ulasan dan meminjam buku di perpustakaan kami.",
  "data": {
    "id": 3,
    "user_id": 1,
    "book_id": 2,
    "loan_id": 2,
    "rating": 5,
    "komentar": "Karya Pram yang luar biasa...",
    "status": "published",
    "penulis": "Rakha Aldo",
    "judul_buku": "Bumi Manusia",
    "created_at": "2026-12-17T06:30:00.000Z",
    "updated_at": "2026-12-17T06:30:00.000Z"
  }
}
```

Format response error selalu konsisten:

```json
{ "success": false, "message": "penjelasan singkat", "errors": ["..."] }
```

(`errors` hanya ada untuk kesalahan validasi 400.)

## 7. Kode Status & Aturan Bisnis

| Kode | Pemicu |
|---|---|
| 200 | sukses baca/ubah/hapus |
| 201 | review berhasil dibuat |
| 400 | validasi input gagal — FR-01 (rating bukan 1–5, komentar <10 atau >1000 karakter) |
| 401 | header `x-user-id` tidak ada / user tidak dikenal |
| 403 | melanggar hak akses — bukan pemilik review, admin membuat/mengubah review |
| 404 | buku/review tidak ditemukan |
| 409 | FR-02: user sudah mereview buku tersebut |
| 422 | aturan bisnis — FR-02 (belum pernah meminjam/mengembalikan), FR-03 (spam) |
| 500 | kesalahan server/database |

## 8. Pengujian dengan Postman

1. Buka Postman → **Import** → pilih
   `postman/GetTheBook-Review.postman_collection.json`.
2. Pastikan server jalan dan `npm run seed` sudah dieksekusi.
3. Collection sudah berisi variable (`base_url`, `user_rakha`, dll.) dan
   header `x-user-id` di tiap request — tinggal **Send** berurutan.
4. Urutan folder mengikuti alur demo: health → lihat → buat (kasus sukses &
   gagal) → ubah → hapus. Jalankan `npm run seed` lagi bila data habis terhapus.

## 9. Pengujian Otomatis (opsional)

```bash
bash tests/test.sh   # butuh curl; server harus sedang berjalan
```

Menjalankan 22 skenario (normal, alternate, dan exceptional flow) dan
melaporkan PASS/FAIL tiap skenario.

## 10. Rekomendasi Alur Demo ke Dosen

1. `GET /api/reviews?book_id=1` — tampilkan daftar + rata-rata rating.
2. `GET /api/reviews?book_id=5` — alternate flow "Belum ada ulasan...".
3. `POST` review valid (201), lalu ulangi (409) — bukti FR-02.
4. `POST` sebagai siti (422) — bukti precondition riwayat peminjaman.
5. `POST` dengan komentar spam `#####...` (422) — bukti FR-03.
6. `PUT` review milik orang lain (403) lalu milik sendiri (200).
7. `DELETE` sebagai admin (200) — bukti peran admin dari CRUD matrix.
