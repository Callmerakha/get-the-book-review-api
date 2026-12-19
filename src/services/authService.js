const userEntityService = require('./userEntityService');
const ServiceError = require('../utils/serviceError');

async function authenticate(userId) {
  if (!userId) {
    throw new ServiceError(
      401,
      'Akses ditolak. Header x-user-id wajib dikirim (pengguna belum terautentikasi).'
    );
  }

  const user = await userEntityService.findById(userId);
  if (!user) {
    throw new ServiceError(401, 'Akses ditolak. User dengan id tersebut tidak ditemukan.');
  }

  if (user.status !== 'aktif') {
    throw new ServiceError(403, `Akses ditolak. Akun berstatus "${user.status}".`);
  }

  return user;
}

module.exports = { authenticate };
