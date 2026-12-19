const { getPasswordHash, verifyPassword, signToken } = require('../lib/db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const password = req.body && req.body.password;
  if (!password) return res.status(400).json({ error: 'Password required' });
  const stored = await getPasswordHash();
  if (!verifyPassword(password, stored)) return res.status(401).json({ error: 'Wrong password' });
  res.status(200).json({ token: signToken() });
};
