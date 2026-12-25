module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const target = typeof req.body?.url === 'string' ? req.body.url : '';
    const parsed = new URL(target);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'https:' || !(host === 'crismas-game.vercel.app' || host.endsWith('.vercel.app'))) {
      return res.status(400).json({ error: 'Invalid link' });
    }

    const providers = [
      'https://is.gd/create.php?format=simple&url=' + encodeURIComponent(target),
      'https://tinyurl.com/api-create.php?url=' + encodeURIComponent(target)
    ];

    for (const endpoint of providers) {
      try {
        const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
        const value = (await response.text()).trim();
        if (response.ok && /^https:\/\/(is\.gd|tinyurl\.com)\/[A-Za-z0-9_-]+$/.test(value)) {
          return res.status(200).json({ shortUrl: value });
        }
      } catch (e) {}
    }

    return res.status(502).json({ error: 'Short link service unavailable' });
  } catch (e) {
    return res.status(400).json({ error: 'Invalid request' });
  }
};
