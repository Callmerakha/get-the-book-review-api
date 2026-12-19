require('dotenv').config();

const app = require('./app');
const pool = require('./config/db');

const PORT = Number(process.env.PORT || 3000);

async function start() {
  try {
    // Pastikan koneksi database benar-benar jalan seberapa server dibuka
    await pool.query('SELECT 1');
    console.log('✓ Terhubung ke database MySQL');

    app.listen(PORT, () => {
      console.log(`✓ Server Get The Book (modul Review Buku) berjalan di http://localhost:${PORT}`);
      console.log(`  Health check : http://localhost:${PORT}/health`);
      console.log(`  API reviews  : http://localhost:${PORT}/api/reviews`);
    });
  } catch (err) {
    console.error('✗ Gagal terhubung ke database:', err.message);
    console.error('  Pastikan MySQL sudah berjalan dan file .env sudah benar.');
    process.exit(1);
  }
}

start();
