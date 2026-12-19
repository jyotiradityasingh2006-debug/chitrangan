const { db, verifyToken } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  const database = await db();
  const col = database.collection('settings');

  if (req.method === 'GET') {
    const doc = await col.findOne({ _id: 'branding' });
    return res.status(200).json({ logoUrl: (doc && doc.logoUrl) || '', posterUrl: (doc && doc.posterUrl) || '' });
  }

  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!verifyToken(auth)) return res.status(401).json({ error: 'Not logged in' });

  if (req.method === 'PUT' || req.method === 'POST') {
    const body = req.body || {};
    await col.updateOne(
      { _id: 'branding' },
      { $set: { logoUrl: String(body.logoUrl || ''), posterUrl: String(body.posterUrl || '') } },
      { upsert: true }
    );
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
