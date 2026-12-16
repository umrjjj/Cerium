const $ = (s) => document.querySelector(s);
const DEFAULTS = { format: 'react', styleMode: 'single', hover: true, fonts: false, autoCopy: true };
let settings = { ...DEFAULTS };

function ago(ts) {
  const s = Math.max(1, (Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  return Math.floor(s / 86400) + ' d ago';
}

async function load() {
  const d = await chrome.storage.local.get(['cerium_settings', 'cerium_history']);
  settings = { ...DEFAULTS, ...(d.cerium_settings || {}) };
  $('#autoCopy').checked = settings.autoCopy;
  $('#hover').checked = settings.hover;
  renderHistory(d.cerium_history || []);
}

function renderHistory(list) {
  const box = $('#recent');
  box.innerHTML = '';
  $('#clear').hidden = !list.length;
  for (const h of list) {
    const b = document.createElement('button');
    b.className = 'row';
    const t = document.createElement('span'); t.className = 'rt';
    const n = document.createElement('b'); n.textContent = h.name;
    const s = document.createElement('small'); s.textContent = `${h.host} · ${ago(h.ts)}`;
    t.append(n, s);
    const a = document.createElement('span'); a.className = 'act'; a.textContent = 'Copy';
    b.append(t, a);
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(h.react); a.textContent = 'Copied ✓'; } catch { a.textContent = 'Failed'; }
      setTimeout(() => (a.textContent = 'Copy'), 1500);
    });
    box.appendChild(b);
  }
}

async function saveSettings() { await chrome.storage.local.set({ cerium_settings: settings }); }
$('#autoCopy').addEventListener('change', (e) => { settings.autoCopy = e.target.checked; saveSettings(); });
$('#hover').addEventListener('change', (e) => { settings.hover = e.target.checked; saveSettings(); });
$('#clear').addEventListener('click', async () => { await chrome.storage.local.set({ cerium_history: [] }); renderHistory([]); });

$('#pick').addEventListener('click', async () => {
  const err = $('#err');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:|^file:/i.test(tab.url || '')) throw new Error('restricted');
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content/cerium.js'] });
    window.close();
  } catch (e) {
    err.hidden = false;
    err.textContent = 'Chrome does not allow extensions on this page. Open a regular website and try again.';
  }
});
load();
