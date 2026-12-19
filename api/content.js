const { db, verifyToken } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  const database = await db();
  const col = database.collection('content');

  if (req.method === 'GET') {
    const page = String((req.query && req.query.page) || 'index.html');
    const doc = await col.findOne({ _id: page });
    return res.status(200).json(doc ? doc.values : {});
  }

  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!verifyToken(auth)) return res.status(401).json({ error: 'Not logged in' });

  if (req.method === 'PUT' || req.method === 'POST') {
    const body = req.body || {};
    const page = String(body.page || '');
    if (!page || !body.values || typeof body.values !== 'object') {
      return res.status(400).json({ error: 'Missing page or values' });
    }
    await col.updateOne({ _id: page }, { $set: { values: body.values } }, { upsert: true });
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
