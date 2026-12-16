async function inject(tabId) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content/cerium.js'] });
}

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'pick') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id != null) { try { await inject(tab.id); } catch (e) { /* restricted page */ } }
});

// Content scripts cannot read cross-origin stylesheets. Fetch them here (CSS only, size capped).
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || msg?.type !== 'fetchText') return;
  (async () => {
    try {
      const u = new URL(msg.url);
      if (!/^https?:$/.test(u.protocol)) throw new Error('bad protocol');
      const r = await fetch(u.href, { credentials: 'omit' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const type = r.headers.get('content-type') || '';
      if (!/css|text\/plain/i.test(type)) throw new Error('not css');
      const text = await r.text();
      if (text.length > 4_000_000) throw new Error('too large');
      sendResponse({ ok: true, text });
    } catch (e) { sendResponse({ ok: false, error: String(e.message || e) }); }
  })();
  return true;
});
