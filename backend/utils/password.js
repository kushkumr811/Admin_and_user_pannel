const bcrypt = require('bcryptjs');

const BCRYPT_PREFIX = '$2';

const isBcryptHash = (value) =>
  typeof value === 'string' && value.startsWith(BCRYPT_PREFIX);

const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const normalizePassword = (password) =>
  typeof password === 'string' ? password.trim() : '';

const hashPassword = async (plainPassword) => {
  const plain = normalizePassword(plainPassword);
  if (!plain) {
    throw new Error('Password is required');
  }
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
};

const hashPasswordIfNeeded = async (password) => {
  if (!password) return password;
  if (isBcryptHash(password)) return password;
  return hashPassword(password);
};

const comparePassword = async (plainPassword, storedHash) => {
  const plain = normalizePassword(plainPassword);
  if (!plain || !storedHash) return false;
  return bcrypt.compare(plain, storedHash);
};

module.exports = {
  normalizeEmail,
  normalizePassword,
  hashPassword,
  hashPasswordIfNeeded,
  comparePassword,
  isBcryptHash
};
