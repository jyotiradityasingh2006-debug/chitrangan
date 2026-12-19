const { MongoClient } = require('mongodb');
const crypto = require('crypto');

let clientPromise = null;

async function db() {
  const uri = process.env.MONGODB_URI || process.env.CHITRANGAN_PROJECT_MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  if (!clientPromise) clientPromise = new MongoClient(uri).connect();
  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || 'chitrangan');
}

const SETTINGS = 'settings';
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'change-me';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

async function getPasswordHash() {
  const database = await db();
  const doc = await database.collection(SETTINGS).findOne({ _id: 'password' });
  if (doc) return doc.hash;
  const initial = process.env.ADMIN_PASSWORD || 'chitrangan2027';
  const hash = hashPassword(initial);
  await database.collection(SETTINGS).updateOne({ _id: 'password' }, { $set: { hash } }, { upsert: true });
  return hash;
}

async function setPasswordHash(hash) {
  const database = await db();
  await database.collection(SETTINGS).updateOne({ _id: 'password' }, { $set: { hash } }, { upsert: true });
}

function signToken(ttlMs = 12 * 60 * 60 * 1000) {
  const data = Buffer.from(JSON.stringify({ exp: Date.now() + ttlMs })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return data + '.' + sig;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return false;
  const [data, sig] = token.split('.');
  const expect = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  if (sig !== expect) return false;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString()).exp > Date.now();
  } catch (error) {
    return false;
  }
}

module.exports = { db, hashPassword, verifyPassword, getPasswordHash, setPasswordHash, signToken, verifyToken };
