/* Shared API wrapper: never let an unhandled error return an HTML error page,
   and never let a CDN/browser cache a stale response on one device. */
function wrap(fn) {
  return async function (req, res) {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    try {
      await fn(req, res);
    } catch (err) {
      console.error('[chitrangan:api]', req.url, err && err.message ? err.message : err);
      if (!res.headersSent) res.status(500).json({ error: 'Server error' });
    }
  };
}

module.exports = { wrap };
