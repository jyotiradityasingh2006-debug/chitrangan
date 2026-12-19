const { db, verifyToken } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  const database = await db();
  const col = database.collection('lists');

  if (req.method === 'GET') {
    const name = String((req.query && req.query.name) || '');
    if (!name) return res.status(400).json({ error: 'Missing name' });
    const doc = await col.findOne({ _id: name });
    return res.status(200).json(doc ? { items: doc.items || [] } : { items: [] });
  }

  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!verifyToken(auth)) return res.status(401).json({ error: 'Not logged in' });

  if (req.method === 'PUT' || req.method === 'POST') {
    const body = req.body || {};
    const name = String(body.name || '');
    if (!name || !Array.isArray(body.items)) return res.status(400).json({ error: 'Missing name or items' });
    const items = body.items.map(i => ({
      title: String(i.title || ''),
      subtitle: String(i.subtitle || ''),
      text: String(i.text || ''),
      photo: String(i.photo || '')
    }));
    await col.updateOne({ _id: name }, { $set: { items: items } }, { upsert: true });
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
