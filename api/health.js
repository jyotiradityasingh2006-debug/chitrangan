const { db } = require('../lib/db');
const { wrap } = require('../lib/http');

module.exports = wrap(async (req, res) => {
  const info = {
    hasMongoUri: !!(process.env.MONGODB_URI || process.env.CHITRANGAN_PROJECT_MONGODB_URI),
    hasAdminPassword: !!process.env.ADMIN_PASSWORD,
    hasTokenSecret: !!process.env.TOKEN_SECRET,
    db: 'unknown'
  };
  try {
    const database = await db();
    await database.command({ ping: 1 });
    info.db = 'connected';
  } catch (error) {
    info.db = 'error';
    info.error = error.message;
  }
  res.status(200).json(info);
});
