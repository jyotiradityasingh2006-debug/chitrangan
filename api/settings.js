const { db, verifyToken } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!verifyToken(auth)) return res.status(401).json({ error: 'Not logged in' });

  const database = await db();
  const col = database.collection('settings');

  if (req.method === 'GET') {
    const doc = await col.findOne({ _id: 'cloudinary' });
    const s = doc || {};
    return res.status(200).json({ cloud: s.cloud || '', preset: s.preset || '', key: s.key || '', secret: s.secret || '' });
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const b = req.body || {};
    await col.updateOne(
      { _id: 'cloudinary' },
      { $set: { cloud: String(b.cloud || ''), preset: String(b.preset || ''), key: String(b.key || ''), secret: String(b.secret || '') } },
      { upsert: true }
    );
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
