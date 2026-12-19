const { db, verifyToken } = require('../lib/db');

module.exports = async (req, res) => {
  const database = await db();
  const col = database.collection('images');

  if (req.method === 'GET') {
    const list = await col.find({}).sort({ createdAt: -1 }).toArray();
    return res.status(200).json(list.map(doc => ({
      id: String(doc._id),
      name: doc.name,
      url: doc.url,
      publicId: doc.publicId,
      size: doc.size,
      createdAt: doc.createdAt
    })));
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
      createdAt: new Date()
    }));
    if (!docs.length) return res.status(400).json({ error: 'No valid images' });
    await col.insertMany(docs);
    return res.status(200).json({ added: docs.length });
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
};
