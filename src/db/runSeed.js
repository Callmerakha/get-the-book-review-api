// Script bantu: jalankan `npm run seed` untuk (re)membuat skema
// dan mengisi data dummy dari folder database/.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  // Koneksi awal tanpa memilih database agar `CREATE DATABASE IF NOT EXISTS`
  // di schema.sql bisa berjalan saat database belum dibuat sama sekali.
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  });

  try {
    const dir = path.join(__dirname, '..', '..', 'database');
    const schema = fs.readFileSync(path.join(dir, 'schema.sql'), 'utf8');
    const seed = fs.readFileSync(path.join(dir, 'seed.sql'), 'utf8');

    // Pisah per-statement karena mysql2 tidak mengeksekusi multi-statement
    // dalam satu query() kecuali connection-nya dikonfigurasi khusus.
    for (const sql of splitStatements(schema)) await connection.query(sql);
    console.log('✓ Skema database dibuat.');

    for (const sql of splitStatements(seed)) await connection.query(sql);
    console.log('✓ Data dummy berhasil dimasukkan.');
    console.log('  User: 1=rakha (peminjam), 2=budi (peminjam), 3=siti (peminjam), 4=admin');
  } finally {
    await connection.end();
  }
}

function splitStatements(sqlText) {
  // Buang dulu semua baris komentar (-- ...) agar statement yang
  // dibungkus blok komentar tidak ikut terbuang.
  const withoutComments = sqlText
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n');

  return withoutComments
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('✗ Seed gagal:', err.message);
    process.exit(1);
  });
