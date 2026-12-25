module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Use POST' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (_) { body = {}; }
    }
    const target = typeof body?.url === 'string' ? body.url : '';
    if (!target || target.length > 12000) {
      return res.status(400).json({ error: 'Ссылка пустая или слишком длинная' });
    }

    const parsed = new URL(target);
    const allowedHost = parsed.hostname === 'crismas-game.vercel.app' ||
      (parsed.hostname === 'arslanabitdinov9-afk.github.io' && parsed.pathname.startsWith('/crismas-game/'));
    if (parsed.protocol !== 'https:' || !allowedHost) {
      return res.status(400).json({ error: 'Недопустимый адрес ссылки' });
    }

    // Use is.gd only: TinyURL links were failing in Chrome with ERR_QUIC_PROTOCOL_ERROR.
    const providers = [
      'https://is.gd/create.php?format=simple&url=' + encodeURIComponent(target)
    ];

    for (const endpoint of providers) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        const response = await fetch(endpoint, {
          method: 'GET',
          headers: { 'User-Agent': 'Mozilla/5.0 ChristmasFriendsGame/1.0' },
          signal: controller.signal
        });
        clearTimeout(timer);
        const value = (await response.text()).trim();
        if (response.ok && /^https:\/\/(tinyurl\.com|is\.gd)\/[A-Za-z0-9_-]+$/.test(value)) {
          return res.status(200).json({ shortUrl: value });
        }
      } catch (_) {}
    }

    return res.status(503).json({
      error: 'Сервис коротких ссылок сейчас недоступен. Попробуй ещё раз через минуту.'
    });
  } catch (_) {
    return res.status(400).json({ error: 'Не удалось обработать ссылку' });
  }
};
