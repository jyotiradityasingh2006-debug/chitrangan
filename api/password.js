const { getPasswordHash, verifyPassword, hashPassword, setPasswordHash, verifyToken } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!verifyToken(auth)) return res.status(401).json({ error: 'Not logged in' });

  const body = req.body || {};
  const next = body.next;
  if (!next || next.length < 4) return res.status(400).json({ error: 'New password must be at least 4 characters' });
  const current = body.current || '';
  const envPassword = process.env.ADMIN_PASSWORD || 'chitrangan2027';
  if (!verifyPassword(current, await getPasswordHash()) && current !== envPassword) {
    return res.status(401).json({ error: 'Current password is wrong' });
  }

  await setPasswordHash(hashPassword(next));
  res.status(200).json({ ok: true });
});
