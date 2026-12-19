const authService = require('../services/authService');

async function authenticate(req, res, next) {
  const userId = req.header('x-user-id');

  try {
    req.user = await authService.authenticate(userId);
    next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;
