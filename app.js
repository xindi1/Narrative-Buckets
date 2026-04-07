const STORAGE_KEY = 'narrative-buckets-state-v1';
const DEFAULT_STATE = {
  theme: 'dark',
  buckets: ['General', 'Work', 'Relationship', 'Grief', 'Ideas'],
  entries: [],
  settings: {
    translationEndpoint: '',
    translationApiKey: ''
  }
};

const LANGUAGES = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'es', label: 'Spanish' },
  { code: 'it', label: 'Italian' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ru', label: 'Russian' },
  { code: 'ar', label: 'Arabic' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'nl', label: 'Dutch' }
];

let state = loadState();
let toastTimer = null;
let voices = [];

const els = {
  body: document.body,
  themeToggle: document.getElementById('themeToggle'),
  navPills: [...document.querySelectorAll('.nav-pill')],
  views: [...document.querySelectorAll('.view')],
  entryForm: document.getElementById('entryForm'),
  entryTitle: document.getElementById('entryTitle'),
  bucketSelect: document.getElementById('bucketSelect'),
  newBucketInput: document.getElementById('newBucketInput'),
  addBucketBtn: document.getElementById('addBucketBtn'),
  entryDate: document.getElementById('entryDate'),
  entryBody: document.getElementById('entryBody'),
  clearFormBtn: document.getElementById('clearFormBtn'),
  saveCopyBtn: document.getElementById('saveCopyBtn'),
  wordCount: document.getElementById('wordCount'),
  charCount: document.getElementById('charCount'),
  paragraphCount: document.getElementById('paragraphCount'),
  bucketList: document.getElementById('bucketList'),
  filterBucket: document.getElementById('filterBucket'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
  entriesList: document.getElementById('entriesList'),
  entryStats: document.getElementById('entryStats'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  importJsonInput: document.getElementById('importJsonInput'),
  translateEntrySelect: document.getElementById('translateEntrySelect'),
  sourceLang: document.getElementById('sourceLang'),
  targetLang: document.getElementById('targetLang'),
  originalText: document.getElementById('originalText'),
  translatedText: document.getElementById('translatedText'),
  translateBtn: document.getElementById('translateBtn'),
  copyOriginalBtn: document.getElementById('copyOriginalBtn'),
  copyTranslatedBtn: document.getElementById('copyTranslatedBtn'),
  saveTranslationBtn: document.getElementById('saveTranslationBtn'),
  speakOriginalBtn: document.getElementById('speakOriginalBtn'),
  speakTranslatedBtn: document.getElementById('speakTranslatedBtn'),
  stopSpeechBtn: document.getElementById('stopSpeechBtn'),
  translationStatus: document.getElementById('translationStatus'),
  translationEndpoint: document.getElementById('translationEndpoint'),
  translationApiKey: document.getElementById('translationApiKey'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  voiceSummary: document.getElementById('voiceSummary'),
  toast: document.getElementById('toast')
};

init();

function init() {
  if (!state.entries.length) {
    seedEntryDate();
  }

  applyTheme();
  populateLanguageSelects();
  bindEvents();
  renderAll();
  setupVoices();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js'));
  }
}

function bindEvents() {
  els.themeToggle.addEventListener('click', toggleTheme);

  els.navPills.forEach(btn => {
    btn.addEventListener('click', () => {
      els.navPills.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const viewId = btn.dataset.view;
      els.views.forEach(v => v.classList.toggle('active', v.id === viewId));
    });
  });

  els.entryBody.addEventListener('input', updateDraftMetrics);
  els.entryForm.addEventListener('submit', saveEntry);
  els.clearFormBtn.addEventListener('click', clearForm);
  els.saveCopyBtn.addEventListener('click', () => copyText(els.entryBody.value, 'Entry copied.'));
  els.addBucketBtn.addEventListener('click', addBucket);

  [els.filterBucket, els.searchInput, els.sortSelect].forEach(el => {
    el.addEventListener('input', renderEntries);
    el.addEventListener('change', renderEntries);
  });

  els.exportJsonBtn.addEventListener('click', exportJSON);
  els.exportCsvBtn.addEventListener('click', exportCSV);
  els.importJsonInput.addEventListener('change', importJSON);

  els.translateEntrySelect.addEventListener('change', syncTranslationEntry);
  els.translateBtn.addEventListener('click', translateText);
  els.copyOriginalBtn.addEventListener('click', () => copyText(els.originalText.value, 'Original copied.'));
  els.copyTranslatedBtn.addEventListener('click', () => copyText(els.translatedText.value, 'Translation copied.'));
  els.saveTranslationBtn.addEventListener('click', saveTranslationAsEntry);
  els.speakOriginalBtn.addEventListener('click', () => speakText(els.originalText.value, els.sourceLang.value));
  els.speakTranslatedBtn.addEventListener('click', () => speakText(els.translatedText.value, els.targetLang.value));
  els.stopSpeechBtn.addEventListener('click', () => speechSynthesis.cancel());

  els.saveSettingsBtn.addEventListener('click', saveSettings);
}

function renderAll() {
  renderBucketOptions();
  renderBucketManager();
  renderEntries();
  renderTranslateSelect();
  updateDraftMetrics();
  els.translationEndpoint.value = state.settings.translationEndpoint || '';
  els.translationApiKey.value = state.settings.translationApiKey || '';
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      buckets: parsed.buckets?.length ? parsed.buckets : structuredClone(DEFAULT_STATE.buckets),
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      settings: {
        ...structuredClone(DEFAULT_STATE.settings),
        ...(parsed.settings || {})
      }
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  persist();
}

function applyTheme() {
  els.body.classList.toggle('light', state.theme === 'light');
}

function seedEntryDate() {
  const today = new Date();
  els.entryDate.value = today.toISOString().slice(0, 10);
}

function populateLanguageSelects() {
  [els.sourceLang, els.targetLang].forEach((select, index) => {
    select.innerHTML = '';
    LANGUAGES.forEach(lang => {
      if (index === 1 && lang.code === 'auto') return;
      const option = document.createElement('option');
      option.value = lang.code;
      option.textContent = lang.label;
      select.appendChild(option);
    });
  });
  els.sourceLang.value = 'en';
  els.targetLang.value = 'fr';
}

function renderBucketOptions() {
  const selects = [els.bucketSelect, els.filterBucket];
  selects.forEach(select => select.innerHTML = '');

  state.buckets.forEach(bucket => {
    const option = document.createElement('option');
    option.value = bucket;
    option.textContent = bucket;
    els.bucketSelect.appendChild(option);
  });

  const allOption = document.createElement('option');
  allOption.value = 'All';
  allOption.textContent = 'All buckets';
  els.filterBucket.appendChild(allOption);

  state.buckets.forEach(bucket => {
    const option = document.createElement('option');
    option.value = bucket;
    option.textContent = bucket;
    els.filterBucket.appendChild(option);
  });
}

function renderBucketManager() {
  els.bucketList.innerHTML = '';
  state.buckets.forEach(bucket => {
    const li = document.createElement('li');
    li.className = 'bucket-item';

    const count = state.entries.filter(entry => entry.bucket === bucket).length;
    li.innerHTML = `
      <div>
        <strong>${escapeHtml(bucket)}</strong>
        <div class="muted">${count} entr${count === 1 ? 'y' : 'ies'}</div>
      </div>
    `;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'ghost-btn';
    removeBtn.textContent = 'Delete';
    removeBtn.disabled = count > 0 || state.buckets.length <= 1;
    removeBtn.title = count > 0 ? 'Move or delete entries in this bucket first.' : 'Delete bucket';
    removeBtn.addEventListener('click', () => {
      state.buckets = state.buckets.filter(b => b !== bucket);
      persist();
      renderAll();
      showToast('Bucket deleted.');
    });

    li.appendChild(removeBtn);
    els.bucketList.appendChild(li);
  });
}

function addBucket() {
  const name = els.newBucketInput.value.trim();
  if (!name) return showToast('Enter a bucket name.');
  if (state.buckets.some(b => b.toLowerCase() === name.toLowerCase())) {
    return showToast('Bucket already exists.');
  }
  state.buckets.push(name);
  state.buckets.sort((a, b) => a.localeCompare(b));
  els.newBucketInput.value = '';
  persist();
  renderAll();
  els.bucketSelect.value = name;
  showToast('Bucket added.');
}

function updateDraftMetrics() {
  const text = els.entryBody.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  const chars = text.length;
  const paragraphs = text ? text.split(/\n\s*\n/).filter(Boolean).length || 1 : 0;
  els.wordCount.textContent = words;
  els.charCount.textContent = chars;
  els.paragraphCount.textContent = paragraphs;
}

function saveEntry(event) {
  event.preventDefault();
  const title = els.entryTitle.value.trim() || 'Untitled entry';
  const bucket = els.bucketSelect.value;
  const date = els.entryDate.value || new Date().toISOString().slice(0, 10);
  const body = els.entryBody.value.trim();

  if (!body) return showToast('Write something before saving.');

  const entry = {
    id: crypto.randomUUID(),
    title,
    bucket,
    date,
    body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  state.entries.unshift(entry);
  persist();
  clearForm();
  renderAll();
  els.translateEntrySelect.value = entry.id;
  syncTranslationEntry();
  showToast('Entry saved.');
}

function clearForm() {
  els.entryTitle.value = '';
  els.entryBody.value = '';
  seedEntryDate();
  if (state.buckets.length) els.bucketSelect.value = state.buckets[0];
  updateDraftMetrics();
}

function getFilteredEntries() {
  const bucket = els.filterBucket.value || 'All';
  const query = (els.searchInput.value || '').trim().toLowerCase();
  const sortBy = els.sortSelect.value || 'newest';

  let items = [...state.entries];

  if (bucket !== 'All') {
    items = items.filter(entry => entry.bucket === bucket);
  }

  if (query) {
    items = items.filter(entry =>
      entry.title.toLowerCase().includes(query) ||
      entry.body.toLowerCase().includes(query) ||
      entry.bucket.toLowerCase().includes(query)
    );
  }

  items.sort((a, b) => {
    if (sortBy === 'oldest') return new Date(a.date) - new Date(b.date);
    if (sortBy === 'bucket') return a.bucket.localeCompare(b.bucket) || new Date(b.date) - new Date(a.date);
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    return new Date(b.date) - new Date(a.date) || new Date(b.createdAt) - new Date(a.createdAt);
  });

  return items;
}

function renderEntries() {
  const items = getFilteredEntries();
  els.entriesList.innerHTML = '';
  const totalWords = items.reduce((sum, entry) => sum + entry.body.split(/\s+/).filter(Boolean).length, 0);

  els.entryStats.innerHTML = `
    <div class="stat-chip"><strong>${items.length}</strong><span>visible entries</span></div>
    <div class="stat-chip"><strong>${state.buckets.length}</strong><span>buckets</span></div>
    <div class="stat-chip"><strong>${totalWords}</strong><span>visible words</span></div>
  `;

  if (!items.length) {
    els.entriesList.innerHTML = `<article class="card"><p class="muted">No entries match your current filters.</p></article>`;
    return;
  }

  items.forEach(entry => {
    const article = document.createElement('article');
    article.className = 'entry-card';
    article.innerHTML = `
      <h3>${escapeHtml(entry.title)}</h3>
      <div class="entry-meta">
        <span class="tag">${escapeHtml(entry.bucket)}</span>
        <span>${formatDate(entry.date)}</span>
      </div>
      <div class="entry-body">${escapeHtml(entry.body)}</div>
    `;

    const actions = document.createElement('div');
    actions.className = 'inline-actions';
    actions.style.marginTop = '14px';

    const copyBtn = actionButton('Copy', () => copyText(entry.body, 'Entry copied.'));
    const translateBtn = actionButton('Open in Translate', () => {
      switchView('translateView');
      els.translateEntrySelect.value = entry.id;
      syncTranslationEntry();
      showToast('Entry loaded into translation workspace.');
    });
    const speakBtn = actionButton('Read aloud', () => speakText(entry.body, 'en'));
    const deleteBtn = actionButton('Delete', () => deleteEntry(entry.id), 'ghost-btn');

    actions.append(copyBtn, translateBtn, speakBtn, deleteBtn);
    article.appendChild(actions);
    els.entriesList.appendChild(article);
  });
}

function actionButton(label, handler, className = '') {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = label;
  if (className) btn.className = className;
  btn.addEventListener('click', handler);
  return btn;
}

function deleteEntry(id) {
  state.entries = state.entries.filter(entry => entry.id !== id);
  persist();
  renderAll();
  showToast('Entry deleted.');
}

function renderTranslateSelect() {
  els.translateEntrySelect.innerHTML = '';
  if (!state.entries.length) {
    const option = document.createElement('option');
    option.textContent = 'No saved entries yet';
    option.value = '';
    els.translateEntrySelect.appendChild(option);
    els.originalText.value = '';
    return;
  }

  state.entries.forEach(entry => {
    const option = document.createElement('option');
    option.value = entry.id;
    option.textContent = `${entry.date} · ${entry.bucket} · ${entry.title}`;
    els.translateEntrySelect.appendChild(option);
  });

  syncTranslationEntry();
}

function syncTranslationEntry() {
  const entry = state.entries.find(item => item.id === els.translateEntrySelect.value) || state.entries[0];
  if (!entry) return;
  els.translateEntrySelect.value = entry.id;
  els.originalText.value = entry.body;
}

async function translateText() {
  const endpoint = (state.settings.translationEndpoint || '').trim();
  const apiKey = (state.settings.translationApiKey || '').trim();
  const text = els.originalText.value.trim();
  const source = els.sourceLang.value;
  const target = els.targetLang.value;

  if (!text) return setStatus('Enter or select text to translate.', 'error');
  if (!endpoint) {
    return setStatus('Add a translation endpoint in Settings first. Voice will still work without it.', 'error');
  }

  setStatus('Translating...', 'success');

  try {
    const payload = {
      q: text,
      source,
      target,
      format: 'text'
    };

    if (apiKey) payload.api_key = apiKey;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Translation request failed (${response.status}).`);
    }

    const data = await response.json();
    const translated = data.translatedText || data.translation || '';
    if (!translated) throw new Error('No translated text returned by endpoint.');

    els.translatedText.value = translated;
    setStatus('Translation complete.', 'success');
  } catch (error) {
    setStatus(error.message || 'Translation failed.', 'error');
  }
}

function saveTranslationAsEntry() {
  const body = els.translatedText.value.trim();
  if (!body) return showToast('No translated text to save.');

  const target = LANGUAGES.find(l => l.code === els.targetLang.value)?.label || els.targetLang.value;
  const sourceEntry = state.entries.find(item => item.id === els.translateEntrySelect.value);

  state.entries.unshift({
    id: crypto.randomUUID(),
    title: `${sourceEntry?.title || 'Translated entry'} (${target})`,
    bucket: sourceEntry?.bucket || state.buckets[0],
    date: new Date().toISOString().slice(0, 10),
    body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  persist();
  renderAll();
  showToast('Translation saved as new entry.');
}

function speakText(text, langCode) {
  if (!('speechSynthesis' in window)) {
    return showToast('Speech synthesis is not available on this browser.');
  }
  if (!text.trim()) {
    return showToast('Nothing to read aloud.');
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  if (langCode && langCode !== 'auto') utterance.lang = langCode;

  const matchingVoice = voices.find(v => v.lang?.toLowerCase().startsWith((langCode || '').toLowerCase()));
  if (matchingVoice) utterance.voice = matchingVoice;

  speechSynthesis.speak(utterance);
}

function setupVoices() {
  const populate = () => {
    voices = speechSynthesis.getVoices();
    const languageCount = new Set(voices.map(v => v.lang)).size;
    els.voiceSummary.textContent = voices.length
      ? `${voices.length} voices detected across ${languageCount} language variants on this device/browser.`
      : 'No system voices detected yet. On iPhone, voices may appear after Speech Synthesis initializes.';
  };

  populate();
  window.speechSynthesis.onvoiceschanged = populate;
}

function saveSettings() {
  state.settings.translationEndpoint = els.translationEndpoint.value.trim();
  state.settings.translationApiKey = els.translationApiKey.value.trim();
  persist();
  setStatus('Settings saved.', 'success');
  showToast('Settings saved.');
}

function setStatus(message, kind = '') {
  els.translationStatus.textContent = message;
  els.translationStatus.className = `notice ${kind}`.trim();
}

function exportJSON() {
  downloadFile(
    JSON.stringify(state, null, 2),
    `narrative-buckets-export-${todayStamp()}.json`,
    'application/json'
  );
  showToast('JSON exported.');
}

function exportCSV() {
  const lines = [
    ['id', 'date', 'bucket', 'title', 'body', 'createdAt', 'updatedAt'].join(',')
  ];

  state.entries.forEach(entry => {
    lines.push([
      entry.id,
      entry.date,
      entry.bucket,
      entry.title,
      entry.body.replace(/\n/g, ' '),
      entry.createdAt,
      entry.updatedAt
    ].map(csvEscape).join(','));
  });

  downloadFile(lines.join('\n'), `narrative-buckets-export-${todayStamp()}.csv`, 'text/csv');
  showToast('CSV exported.');
}

function importJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const incoming = JSON.parse(reader.result);
      if (!Array.isArray(incoming.entries) || !Array.isArray(incoming.buckets)) {
        throw new Error('Invalid JSON structure.');
      }

      state = {
        ...structuredClone(DEFAULT_STATE),
        ...incoming,
        settings: {
          ...structuredClone(DEFAULT_STATE.settings),
          ...(incoming.settings || {})
        }
      };
      persist();
      renderAll();
      showToast('Import complete.');
    } catch (error) {
      showToast(error.message || 'Import failed.');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}

function switchView(viewId) {
  els.navPills.forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewId));
  els.views.forEach(v => v.classList.toggle('active', v.id === viewId));
}

function copyText(text, message = 'Copied.') {
  if (!text) return showToast('Nothing to copy.');
  navigator.clipboard.writeText(text)
    .then(() => showToast(message))
    .catch(() => showToast('Copy failed.'));
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function formatDate(dateString) {
  try {
    return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateString;
  }
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1800);
}

function escapeHtml(value = '') {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function csvEscape(value = '') {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}
