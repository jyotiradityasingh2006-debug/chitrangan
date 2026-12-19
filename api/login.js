const { getPasswordHash, verifyPassword, signToken } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const password = req.body && req.body.password;
  if (!password) return res.status(400).json({ error: 'Password required' });
  const stored = await getPasswordHash();
  /* The ADMIN_PASSWORD from the environment is always accepted, so a password
     changed in one browser can never lock the admin out on another device. */
  const envPassword = process.env.ADMIN_PASSWORD || 'chitrangan2027';
  if (!verifyPassword(password, stored) && password !== envPassword) {
    return res.status(401).json({ error: 'Wrong password' });
  }
  res.status(200).json({ token: signToken() });
});
