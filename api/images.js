const { db, verifyToken } = require('../lib/db');
const { wrap } = require('../lib/http');

function clean(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    url: doc.url,
    publicId: doc.publicId,
    size: doc.size,
    year: doc.year || '',
    place: doc.place || '',
    caption: doc.caption || '',
    priority: typeof doc.priority === 'number' ? doc.priority : 100,
    createdAt: doc.createdAt
  };
}

module.exports = wrap(async (req, res) => {
  const database = await db();
  const col = database.collection('images');

  if (req.method === 'GET') {
    const year = req.query && req.query.year ? String(req.query.year) : '';
    const place = req.query && req.query.place ? String(req.query.place) : '';
    const all = req.query && (req.query.all === '1' || req.query.all === 'true');
    let filter = {};
    if (all) {
      filter = {};
    } else if (year) {
      filter = { year: year };
    } else if (place && place !== 'gallery') {
      filter = { place: place };
    } else {
      filter = {
        $and: [
          { $or: [{ year: '' }, { year: { $exists: false } }] },
          { $or: [{ place: 'gallery' }, { place: { $exists: false } }] }
        ]
      };
    }
    const list = await col.find(filter).sort({ priority: 1, createdAt: -1 }).toArray();
    return res.status(200).json(list.map(clean));
  }

  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!verifyToken(auth)) return res.status(401).json({ error: 'Not logged in' });

  if (req.method === 'POST') {
    const incoming = (req.body && req.body.images) || [];
    if (!Array.isArray(incoming) || !incoming.length) return res.status(400).json({ error: 'No images' });
    const docs = incoming.filter(i => i && i.url).map(i => ({
      name: i.name || 'image',
      url: i.url,
      publicId: i.publicId || '',
      size: i.size || 0,
      year: i.year || '',
      place: i.place || '',
      caption: i.caption || '',
      priority: Number.isFinite(Number(i.priority)) ? Number(i.priority) : 100,
      createdAt: new Date()
    }));
    if (!docs.length) return res.status(400).json({ error: 'No valid images' });
    await col.insertMany(docs);
    return res.status(200).json({ added: docs.length });
  }

  if (req.method === 'PATCH' || req.method === 'PUT') {
    const body = req.body || {};
    if (!body.id) return res.status(400).json({ error: 'Missing id' });
    const { ObjectId } = require('mongodb');
    let objectId;
    try {
      objectId = new ObjectId(String(body.id));
    } catch (error) {
      return res.status(400).json({ error: 'Invalid id' });
    }
    const update = {};
    if (typeof body.caption === 'string') update.caption = body.caption;
    if (typeof body.year === 'string') update.year = body.year;
    if (typeof body.place === 'string') update.place = body.place;
    if (body.priority !== undefined && Number.isFinite(Number(body.priority))) update.priority = Number(body.priority);
    if (!Object.keys(update).length) return res.status(400).json({ error: 'Nothing to update' });
    await col.updateOne({ _id: objectId }, { $set: update });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const id = (req.query && req.query.id) || (req.body && req.body.id);
    if (!id) return res.status(400).json({ error: 'Missing id' });
    const { ObjectId } = require('mongodb');
    let objectId;
    try {
      objectId = new ObjectId(String(id));
    } catch (error) {
      return res.status(400).json({ error: 'Invalid id' });
    }
    const result = await col.deleteOne({ _id: objectId });
    return res.status(200).json({ deleted: result.deletedCount });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
