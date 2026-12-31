/* vocabcards v2.2 — Pure ES6 Active Recall & FSRS-6 Engine */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 1. Constants & Safe Data Access                                    *
   * ------------------------------------------------------------------ */

  const DAY_MS = 86400000;
  const MIN_MS = 60000;
  // Implementation choice (not a proven optimum; see Kim & Webb 2022, doi:10.1111/lang.12479): keep 10m 'Again' retries due in-session while excluding +1d 'Hard' cards.
  const LEARN_AHEAD_MS = 20 * MIN_MS;
  const SCHEMA_VERSION = 2;

  const STORAGE_KEYS = Object.freeze({
    srs: 'vocab_srs_v2',
    prefs: 'vocab_prefs_v2',
    streak: 'vocab_streak_v2',
    sprint: 'vocab_sprint_v2',
    legacyKnown: 'vocab_known'
  });

  const CULTURAL_THEMES = Object.freeze({
    vi: Object.freeze({
      id: 'vi',
      label: 'Vietnamese (Full · 1,263 cards)',
      available: true,
      lang: 'vi',
      nativeName: 'Tiếng Việt',
      englishName: 'Vietnamese',
      meaningLabel: 'Tiếng Việt · Vietnamese Meaning',
      meaningButtonShow: 'Show Vietnamese meaning',
      meaningButtonHide: 'Hide Vietnamese meaning',
      exampleLabel: 'Everyday Vietnam Example',
      hintLabel: 'Show Vietnamese hint',
      packFilterLabel: '',
      searchPlaceholder: 'Search…'
    }),
    hi: Object.freeze({
      id: 'hi',
      label: 'Hindi (Preview · 50 cards)',
      available: true,
      lang: 'hi',
      nativeName: 'हिन्दी',
      englishName: 'Hindi',
      meaningLabel: 'हिन्दी · Hindi Meaning',
      meaningButtonShow: 'Show Hindi meaning',
      meaningButtonHide: 'Hide Hindi meaning',
      exampleLabel: 'Everyday India Example',
      hintLabel: 'Show Hindi hint',
      packFilterLabel: 'Hindi Pack',
      searchPlaceholder: 'Search…'
    }),
    zh: Object.freeze({
      id: 'zh',
      label: 'Chinese (Preview · 50 cards)',
      available: true,
      lang: 'zh-Hans',
      nativeName: '中文',
      englishName: 'Chinese',
      meaningLabel: '中文 · Chinese Meaning',
      meaningButtonShow: 'Show Chinese meaning',
      meaningButtonHide: 'Hide Chinese meaning',
      exampleLabel: 'Everyday China Example',
      hintLabel: 'Show Chinese hint',
      packFilterLabel: 'Chinese Pack',
      searchPlaceholder: 'Search…'
    }),
    global: Object.freeze({
      id: 'global',
      label: 'English only (Global)',
      available: true,
      lang: 'en',
      nativeName: '',
      englishName: 'English',
      meaningLabel: '',
      meaningButtonShow: '',
      meaningButtonHide: '',
      exampleLabel: 'Everyday Example',
      hintLabel: '',
      packFilterLabel: '',
      searchPlaceholder: 'Search…'
    })
  });

  const DEFAULT_PREFS = Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    culturalTheme: 'vi',
    viMode: 'tap',
    theme: 'auto',
    studyMode: 'flashcard',
    cardDirection: 'word',
    orderMode: 'smart',
    quizAutoTts: true,
    slowRate: 0.75,
    voiceLang: 'en-US',
    activeFilter: 'all',
    activeWordlist: 'all',
    cropBackLegacy: true,
    showLegacyClozeCrop: false,
    desiredRetention: 0.90
  });

  const DEFAULT_META = Object.freeze({
    pos: '',
    ipa: '',
    tone: 'neutral',
    collocation: '',
    synonyms: [],
    vi: '',
    vi_tip: '',
    cleanImg: false,
    imgKind: 'wide',
    themeImgs: null,
    ttsText: null,
    matchForms: null,
    sceneCaption: ''
  });

  const VALID_STATES = new Set(['new', 'learning', 'review', 'relearning']);
  const VALID_CULTURAL_THEMES = new Set(['vi', 'hi', 'zh', 'global']);
  const VALID_VI_MODES = new Set(['on', 'tap', 'off']);
  const VALID_THEMES = new Set(['auto', 'light', 'dark']);
  const VALID_MODES = new Set(['flashcard', 'cloze', 'sprint', 'about']);
  const VALID_CARD_DIRECTIONS = new Set(['word', 'meaning']);
  const VALID_ORDERS = new Set(['smart', 'az']);
  const VALID_FILTERS = new Set(['all', 'due', 'new', 'mastered', 'illustrated', 'themePack']);
  const VALID_SLOW_RATES = [0.72, 0.75, 0.78];
  const VALID_RETENTIONS = [0.85, 0.90, 0.93, 0.95];
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  const NON_INFLECTED_EXCEPTIONS = new Set(['kindred', 'watershed', 'fracas', 'gravitas']);
  const SILENT_H_WORDS = new Set(['heir', 'heirs', 'heirloom', 'honest', 'honor', 'honorable', 'hour', 'hourly', 'herb', 'homage']);
  const BLANK_TOKEN = '________';

  // Published FSRS-6 default 21 parameters (desiredRetention r = 0.90)
  const W = Object.freeze([
    0.212, 1.2931, 2.3065, 8.2956,   // w0..w3: initial stability S0(G)
    6.4133, 0.8334, 3.0194, 0.001,   // w4..w7: D0, D' update, mean reversion
    1.8722, 0.1666, 0.796,           // w8..w10: S_inc (recall)
    1.4835, 0.0614, 0.2629, 1.6483,  // w11..w14: S_fail (lapse)
    0.6014, 1.8729,                  // w15 (hard penalty), w16 (easy bonus)
    0.5425, 0.0912, 0.0658,          // w17..w19: short-term (same-day) stability
    0.1542                           // w20: decay
  ]);
  const DECAY = -W[20];
  const FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
  const MIN_S = 0.15;
  const MAX_S = 365;

  const hasOwn = (obj, k) => obj != null && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, k);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const isSafeKey = k => typeof k === 'string' && k.length > 0 && !FORBIDDEN_KEYS.has(k);
  const isPlainObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  /* Live dataset bindings (resolved inside boot or test harness) */
  let dataset = {
    words: [],
    wordSet: new Set(),
    definitions: {},
    sentences: {},
    enrichments: null,
    themePacks: null,
    wordlists: [],
    wordlistMap: new Map()
  };

  function normalizeWordlists(rawLists, wordSet) {
    const clean = [];
    const map = new Map();
    if (!Array.isArray(rawLists)) return { wordlists: clean, wordlistMap: map };
    for (let i = 0; i < rawLists.length; i++) {
      const item = rawLists[i];
      if (!isPlainObj(item)) continue;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      if (!isSafeKey(id) || id === 'all' || map.has(id)) continue;
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      if (!name) continue;
      const exam = (typeof item.exam === 'string' && item.exam.trim()) ? item.exam.trim() : 'Academic';
      const shortLabel = (typeof item.shortLabel === 'string' && item.shortLabel.trim())
        ? item.shortLabel.trim()
        : `${exam} · ${name}`;
      const rawWords = Array.isArray(item.words) ? item.words : [];
      const seen = new Set();
      const words = [];
      for (let j = 0; j < rawWords.length; j++) {
        const w = rawWords[j];
        if (typeof w === 'string' && wordSet.has(w) && !seen.has(w)) {
          seen.add(w);
          words.push(w);
        }
      }
      if (words.length === 0) continue;
      const rawUrl = typeof item.sourceUrl === 'string' ? item.sourceUrl.trim() : '';
      const sourceUrl = rawUrl.startsWith('https://') ? rawUrl : '';
      const totalInSource = (typeof item.totalInSource === 'number' && Number.isFinite(item.totalInSource) && item.totalInSource > 0)
        ? Math.round(item.totalInSource)
        : null;
      const entry = {
        id,
        name,
        shortLabel,
        exam,
        description: typeof item.description === 'string' ? item.description.trim() : '',
        sourceTitle: typeof item.sourceTitle === 'string' ? item.sourceTitle.trim() : '',
        sourceAuthor: typeof item.sourceAuthor === 'string' ? item.sourceAuthor.trim() : '',
        sourceUrl,
        totalInSource,
        methodologyNote: typeof item.methodologyNote === 'string' ? item.methodologyNote.trim() : '',
        words,
        wordSet: seen
      };
      clean.push(entry);
      map.set(id, entry);
    }
    return { wordlists: clean, wordlistMap: map };
  }

  function bindGlobalDataset(override) {
    const rawWords = override && Array.isArray(override.words)
      ? override.words
      : (typeof WORDS !== 'undefined' && Array.isArray(WORDS) ? WORDS : []);
    const rawDefs = override && isPlainObj(override.definitions)
      ? override.definitions
      : (typeof DEFINITIONS === 'object' && DEFINITIONS !== null ? DEFINITIONS : {});
    const rawSents = override && isPlainObj(override.sentences)
      ? override.sentences
      : (typeof SENTENCES === 'object' && SENTENCES !== null ? SENTENCES : {});
    const rawEnrich = override && override.enrichments !== undefined
      ? override.enrichments
      : (typeof ENRICHMENTS === 'object' && ENRICHMENTS !== null ? ENRICHMENTS : null);
    const rawThemePacks = override && override.themePacks !== undefined
      ? override.themePacks
      : (typeof THEME_PACKS !== 'undefined' && isPlainObj(THEME_PACKS) ? THEME_PACKS : null);
    const rawWordlists = override && override.wordlists !== undefined
      ? override.wordlists
      : (typeof WORDLISTS !== 'undefined' && Array.isArray(WORDLISTS) ? WORDLISTS : []);

    const seen = new Set();
    const cleanWords = [];
    for (let i = 0; i < rawWords.length; i++) {
      const w = rawWords[i];
      if (typeof w === 'string' && w.length > 0 && !seen.has(w) && !FORBIDDEN_KEYS.has(w)) {
        seen.add(w);
        cleanWords.push(w);
      }
    }
    const { wordlists, wordlistMap } = normalizeWordlists(rawWordlists, seen);
    dataset = {
      words: cleanWords,
      wordSet: seen,
      definitions: rawDefs,
      sentences: rawSents,
      enrichments: isPlainObj(rawEnrich) ? rawEnrich : null,
      themePacks: isPlainObj(rawThemePacks) ? rawThemePacks : null,
      wordlists,
      wordlistMap
    };
  }

  function isValidWordlistId(id) {
    return typeof id === 'string' && id.length > 0 && dataset.wordlistMap.has(id);
  }

  function getActiveWordlistObj(id = appState.prefs.activeWordlist) {
    if (!id || id === 'all') return null;
    return dataset.wordlistMap.get(id) || null;
  }

  function getScopedWords(wordlistId = appState.prefs.activeWordlist) {
    const wl = getActiveWordlistObj(wordlistId);
    return wl ? wl.words : dataset.words;
  }

  function getScopedWordSet(wordlistId = appState.prefs.activeWordlist) {
    const wl = getActiveWordlistObj(wordlistId);
    return wl ? wl.wordSet : dataset.wordSet;
  }

  function getMeta(w) {
    const e = dataset.enrichments;
    if (e && isSafeKey(w) && hasOwn(e, w) && isPlainObj(e[w])) {
      const raw = e[w];
      const imgKind = (raw.imgKind === 'clean' || raw.imgKind === 'wide' || raw.imgKind === 'square' || raw.imgKind === 'portrait')
        ? raw.imgKind
        : (raw.cleanImg === true ? 'clean' : 'wide');
      const themeImgs = (isPlainObj(raw.themeImgs) || Array.isArray(raw.themeImgs)) ? raw.themeImgs : null;
      return {
        pos: typeof raw.pos === 'string' ? raw.pos : '',
        ipa: typeof raw.ipa === 'string' ? raw.ipa : '',
        tone: (raw.tone === 'positive' || raw.tone === 'negative' || raw.tone === 'neutral') ? raw.tone : 'neutral',
        collocation: typeof raw.collocation === 'string' ? raw.collocation : '',
        synonyms: Array.isArray(raw.synonyms) ? raw.synonyms.filter(s => typeof s === 'string' && s.trim()) : [],
        vi: typeof raw.vi === 'string' ? raw.vi : '',
        vi_tip: typeof raw.vi_tip === 'string' ? raw.vi_tip : '',
        cleanImg: raw.cleanImg === true || imgKind === 'clean',
        imgKind,
        themeImgs,
        ttsText: (typeof raw.ttsText === 'string' && raw.ttsText.trim()) ? raw.ttsText.trim() : null,
        matchForms: Array.isArray(raw.matchForms) ? raw.matchForms.filter(s => typeof s === 'string' && s.trim()) : null,
        sceneCaption: typeof raw.sceneCaption === 'string' ? raw.sceneCaption : ''
      };
    }
    return DEFAULT_META;
  }

  function getDef(w) {
    if (!isSafeKey(w) || !hasOwn(dataset.definitions, w)) return '';
    const d = dataset.definitions[w];
    return typeof d === 'string' ? d.trim() : '';
  }

  // Explicit display/grading spelling correction for the legacy typo key in words.txt.
  // Preserves the legacy storage/asset key while teaching and grading standard orthography
  // (Brown 1988; Jacoby & Hollingshead 1990). Kept separate from audio ttsText overrides.
  const SPELLING_CORRECTIONS = Object.freeze({
    meterological: 'meteorological'
  });

  function getDisplayWord(word) {
    return (typeof word === 'string' && hasOwn(SPELLING_CORRECTIONS, word))
      ? SPELLING_CORRECTIONS[word]
      : String(word || '');
  }

  function getDisplayDef(word) {
    const raw = getDef(word);
    if (!raw || !hasOwn(SPELLING_CORRECTIONS, word)) return raw;
    const corrected = SPELLING_CORRECTIONS[word];
    const prefixRe = new RegExp(`^\\(standard spelling:\\s*${escapeRegExp(corrected)}\\)\\s*`, 'i');
    return raw.replace(prefixRe, '');
  }

  function getSentences(w) {
    if (!isSafeKey(w) || !hasOwn(dataset.sentences, w)) return ['', ''];
    const arr = dataset.sentences[w];
    if (!Array.isArray(arr)) return ['', ''];
    const s0 = typeof arr[0] === 'string' ? arr[0].trim() : '';
    const s1 = typeof arr[1] === 'string' ? arr[1].trim() : '';
    return [s0, s1];
  }

  function getThemePackMap(themeId) {
    if (themeId !== 'hi' && themeId !== 'zh') return null;
    const src = dataset.themePacks || (typeof THEME_PACKS !== 'undefined' && isPlainObj(THEME_PACKS) ? THEME_PACKS : null);
    if (!src || !hasOwn(src, themeId) || !isPlainObj(src[themeId])) return null;
    return src[themeId];
  }

  function getThemePackEntry(word, themeId) {
    const map = getThemePackMap(themeId);
    if (!map || !isSafeKey(word) || !hasOwn(map, word) || !isPlainObj(map[word])) return null;
    return map[word];
  }

  function getThemePackWordCount(themeId) {
    const map = getThemePackMap(themeId);
    if (!map) return 0;
    if (dataset.words.length > 0) {
      let count = 0;
      for (let i = 0; i < dataset.words.length; i++) {
        const w = dataset.words[i];
        if (hasOwn(map, w) && isPlainObj(map[w])) count += 1;
      }
      return count;
    }
    return Object.keys(map).filter(k => isSafeKey(k) && isPlainObj(map[k])).length;
  }

  function getActiveLangPack(word, themeId = appState.prefs.culturalTheme) {
    const meta = getMeta(word);
    const [, sViet] = getSentences(word);
    const activeId = VALID_CULTURAL_THEMES.has(themeId) ? themeId : 'vi';

    if (activeId === 'vi') {
      return {
        themeId: 'vi',
        langAttr: 'vi',
        nativeName: 'Tiếng Việt',
        englishName: 'Vietnamese',
        buttonLabel: 'Vietnamese meaning',
        exampleLabel: 'Everyday Vietnam Example',
        hintLabel: 'Show Vietnamese hint',
        gloss: meta.vi,
        tip: meta.vi_tip,
        sentence: sViet,
        imgUrl: resolveImageUrl(word, meta, 'vi'),
        cleanImg: meta.cleanImg,
        sceneCaption: meta.sceneCaption,
        hasPack: true,
        isPreviewFallback: false
      };
    }

    if (activeId === 'hi' || activeId === 'zh') {
      const isHi = activeId === 'hi';
      const pack = getThemePackEntry(word, activeId);
      if (pack) {
        const gloss = typeof pack.gloss === 'string' ? pack.gloss.trim() : '';
        const tip = typeof pack.tip === 'string' ? pack.tip.trim() : '';
        const sentence = typeof pack.sentence === 'string' ? pack.sentence.trim() : '';
        const sceneCaption = (typeof pack.sceneCaption === 'string' && pack.sceneCaption.trim())
          ? pack.sceneCaption.trim()
          : meta.sceneCaption;
        return {
          themeId: activeId,
          langAttr: isHi ? 'hi' : 'zh-Hans',
          nativeName: isHi ? 'हिन्दी' : '中文',
          englishName: isHi ? 'Hindi' : 'Chinese',
          buttonLabel: isHi ? 'Hindi meaning' : 'Chinese meaning',
          exampleLabel: isHi ? 'Everyday India Example' : 'Everyday China Example',
          hintLabel: isHi ? 'Show Hindi hint' : 'Show Chinese hint',
          gloss,
          tip,
          sentence,
          imgUrl: `images/themes/${activeId}/${encodeURIComponent(String(word).normalize('NFC'))}.webp`,
          cleanImg: pack.cleanImg !== false,
          sceneCaption,
          hasPack: true,
          isPreviewFallback: false
        };
      }
      return {
        themeId: activeId,
        langAttr: isHi ? 'hi' : 'zh-Hans',
        nativeName: isHi ? 'हिन्दी' : '中文',
        englishName: isHi ? 'Hindi' : 'Chinese',
        buttonLabel: isHi ? 'Hindi meaning' : 'Chinese meaning',
        exampleLabel: '',
        hintLabel: '',
        gloss: '',
        tip: '',
        sentence: '',
        imgUrl: buildImageUrl(word),
        cleanImg: meta.cleanImg,
        sceneCaption: meta.sceneCaption,
        hasPack: false,
        isPreviewFallback: true
      };
    }

    return {
      themeId: 'global',
      langAttr: 'en',
      nativeName: '',
      englishName: 'English',
      buttonLabel: '',
      exampleLabel: '',
      hintLabel: '',
      gloss: '',
      tip: '',
      sentence: '',
      imgUrl: buildImageUrl(word),
      cleanImg: meta.cleanImg,
      sceneCaption: meta.sceneCaption,
      hasPack: false,
      isPreviewFallback: false
    };
  }

  /* ------------------------------------------------------------------ *
   * 2. Resilient Storage Wrapper (in-memory fallback)                  *
   * ------------------------------------------------------------------ */

  const memoryFallback = new Map();
  let storageDegraded = false;
  let storageToastShown = false;
  const IDB_NAME = 'vocabcards_backup_v1';
  const IDB_STORE = 'kv';
  const IDB_MIRROR_KEYS = new Set([
    STORAGE_KEYS.srs,
    STORAGE_KEYS.prefs,
    STORAGE_KEYS.streak,
    STORAGE_KEYS.sprint,
    STORAGE_KEYS.legacyKnown
  ]);
  let idbSyncReady = false;
  let idbPromise = null;

  function openBackupDb() {
    if (idbPromise) return idbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    idbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
    return idbPromise;
  }

  function idbPut(key, value) {
    if (!IDB_MIRROR_KEYS.has(key)) return;
    openBackupDb().then(db => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
      } catch (_err) {
        // Ignore non-critical IndexedDB mirror failures
      }
    });
  }

  function idbDelete(key) {
    if (!IDB_MIRROR_KEYS.has(key)) return;
    openBackupDb().then(db => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
      } catch (_err) {
        // Ignore non-critical IndexedDB delete failures
      }
    });
  }

  function idbReadAll() {
    return openBackupDb().then(db => {
      if (!db) return null;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const out = {};
          let pending = IDB_MIRROR_KEYS.size;
          IDB_MIRROR_KEYS.forEach(k => {
            const req = store.get(k);
            req.onsuccess = () => {
              if (typeof req.result === 'string') out[k] = req.result;
              pending -= 1;
              if (pending === 0) resolve(out);
            };
            req.onerror = () => {
              pending -= 1;
              if (pending === 0) resolve(out);
            };
          });
        } catch (_err) {
          resolve(null);
        }
      });
    });
  }

  function getBackingStore() {
    try {
      if (typeof window === 'undefined') return null;
      const store = window.localStorage;
      if (!store) return null;
      return store;
    } catch (_err) {
      return null;
    }
  }

  function markStorageDegraded() {
    storageDegraded = true;
    if (!storageToastShown && typeof document !== 'undefined') {
      storageToastShown = true;
      showToast('Browser storage unavailable — use Export JSON to save progress.', 6500);
    }
  }

  function readStorage(key) {
    if (storageDegraded && memoryFallback.has(key)) {
      return memoryFallback.get(key);
    }
    const store = getBackingStore();
    if (store) {
      try {
        const val = store.getItem(key);
        if (val !== null) return val;
      } catch (_err) {
        markStorageDegraded();
      }
    }
    return memoryFallback.has(key) ? memoryFallback.get(key) : null;
  }

  function writeStorage(key, value) {
    memoryFallback.set(key, value);
    if (idbSyncReady) idbPut(key, value);
    const store = getBackingStore();
    if (!store) {
      markStorageDegraded();
      return false;
    }
    try {
      store.setItem(key, value);
      return true;
    } catch (_err) {
      markStorageDegraded();
      return false;
    }
  }

  function removeStorage(key) {
    memoryFallback.delete(key);
    if (idbSyncReady) idbDelete(key);
    const store = getBackingStore();
    if (store) {
      try {
        store.removeItem(key);
      } catch (_err) {
        markStorageDegraded();
      }
    }
  }

  function parseJsonSafe(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  /* ------------------------------------------------------------------ *
   * 3. Deterministic Hashing, PRNG, Folding & Levenshtein              *
   * ------------------------------------------------------------------ */

  function fnv1a32(str) {
    let h = 0x811c9dc5;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleDeterministic(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function randomUint32() {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] >>> 0;
    }
    return ((Date.now() ^ Math.floor(Math.random() * 0x100000000)) >>> 0);
  }

  function foldVi(s) {
    if (typeof s !== 'string') return '';
    return s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function levenshtein(a, b) {
    const s = foldVi(a);
    const t = foldVi(b);
    if (s === t) return 0;
    const m = s.length;
    const n = t.length;
    if (m === 0) return n;
    if (n === 0) return m;
    if (Math.abs(m - n) > 3) return Math.abs(m - n);
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      const sc = s.charCodeAt(i - 1);
      for (let j = 1; j <= n; j++) {
        const cost = sc === t.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  /* ------------------------------------------------------------------ *
   * 4. Local Calendar Date & Rolling 7-Day Streak Math                 *
   * ------------------------------------------------------------------ */

  function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isValidDateKey(key) {
    if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const [y, m, d] = key.split('-').map(Number);
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function dayIndex(key) {
    const [y, m, d] = key.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
  }

  function computeStreak(activeDates, nowDate = new Date()) {
    const activeSet = new Set();
    if (Array.isArray(activeDates)) {
      for (let i = 0; i < activeDates.length; i++) {
        const k = activeDates[i];
        if (isValidDateKey(k)) activeSet.add(dayIndex(k));
      }
    }
    if (activeSet.size === 0) {
      return { streak: 0, restDaysLeft: 2, activeToday: false };
    }

    const todayIdx = dayIndex(localDateKey(nowDate));
    const activeToday = activeSet.has(todayIdx);
    let firstActiveDayIdx = Infinity;
    for (const idx of activeSet) {
      if (idx < firstActiveDayIdx) firstActiveDayIdx = idx;
    }

    // Clamp Day 1–6 window to firstActiveDayIdx so new learners start with 2 rest days left
    const winStart = Math.max(firstActiveDayIdx, todayIdx - 6);
    let inactiveInWin = 0;
    for (let k = winStart; k <= todayIdx; k++) {
      if (!activeSet.has(k)) inactiveInWin += 1;
    }
    const restDaysLeft = clamp(2 - inactiveInWin, 0, 2);

    // Today never counts as missed before studying
    const startCursor = activeToday ? todayIdx : todayIdx - 1;
    let streak = 0;
    const recentInactive = [];
    for (let k = startCursor; k >= firstActiveDayIdx; k--) {
      if (activeSet.has(k)) {
        streak += 1;
      } else {
        recentInactive.push(k);
        while (recentInactive.length > 0 && recentInactive[0] > k + 6) {
          recentInactive.shift();
        }
        if (recentInactive.length > 2) break;
      }
    }

    return { streak, restDaysLeft, activeToday };
  }

  /* ------------------------------------------------------------------ *
   * 5. Published FSRS-6 Default 21-Parameter DSR Scheduler             *
   * ------------------------------------------------------------------ */

  const retrievability = (tDays, s) =>
    Math.pow(1 + FACTOR * Math.max(0, tDays) / Math.max(MIN_S, s), DECAY);

  const nextInterval = (s, r = 0.90) =>
    (Math.max(MIN_S, s) / FACTOR) * (Math.pow(clamp(r, 0.7, 0.99), 1 / DECAY) - 1);

  const initD = g => clamp(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);

  const nextD = (d, g) => {
    const dp = d + (-W[6] * (g - 3)) * ((10 - d) / 9);
    return clamp(W[7] * initD(4) + (1 - W[7]) * dp, 1, 10);
  };

  const sSameDay = (s, g) => {
    let inc = Math.exp(W[17] * (g - 3 + W[18])) * Math.pow(Math.max(MIN_S, s), -W[19]);
    if (g >= 3) inc = Math.max(1, inc);
    return clamp(Math.max(MIN_S, s) * inc, MIN_S, MAX_S);
  };

  const sRecall = (d, s, r, g) => {
    const hard = g === 2 ? W[15] : 1;
    const easy = g === 4 ? W[16] : 1;
    const safeS = Math.max(MIN_S, s);
    return clamp(
      safeS * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(safeS, -W[9]) * (Math.exp((1 - r) * W[10]) - 1) * hard * easy),
      MIN_S,
      MAX_S
    );
  };

  const sFail = (d, s, r) => {
    const safeS = Math.max(MIN_S, s);
    return clamp(
      Math.min(safeS, W[11] * Math.pow(d, -W[12]) * (Math.pow(safeS + 1, W[13]) - 1) * Math.exp((1 - r) * W[14])),
      MIN_S,
      MAX_S
    );
  };

  function makeNewCard() {
    return {
      s: 0,
      d: 5.0,
      due: 0,
      lastReview: 0,
      reps: 0,
      lapses: 0,
      state: 'new',
      recalledUnprompted: false,
      lastSentIdx: 0
    };
  }

  function sanitizeCard(raw) {
    if (!isPlainObj(raw)) return makeNewCard();
    const state = VALID_STATES.has(raw.state) ? raw.state : 'new';
    const lastSentIdx = raw.lastSentIdx === 1 ? 1 : 0;
    if (state === 'new') {
      return {
        s: 0,
        d: 5.0,
        due: 0,
        lastReview: 0,
        reps: 0,
        lapses: 0,
        state: 'new',
        recalledUnprompted: false,
        lastSentIdx
      };
    }
    if (!Number.isFinite(raw.s) || raw.s <= 0 || !Number.isFinite(raw.d) || !Number.isFinite(raw.due)) {
      return makeNewCard();
    }
    return {
      s: clamp(raw.s, MIN_S, MAX_S),
      d: clamp(raw.d, 1, 10),
      due: raw.due,
      lastReview: Number.isFinite(raw.lastReview) && raw.lastReview >= 0 ? raw.lastReview : 0,
      reps: Number.isInteger(raw.reps) && raw.reps >= 0 ? raw.reps : 0,
      lapses: Number.isInteger(raw.lapses) && raw.lapses >= 0 ? raw.lapses : 0,
      state,
      recalledUnprompted: raw.recalledUnprompted === true,
      lastSentIdx
    };
  }

  function applyFsrsGrade(rawCard, grade, opts = {}) {
    const card = sanitizeCard(rawCard);
    const now = Number.isFinite(opts.now) ? opts.now : Date.now();
    const mode = opts.mode || 'flashcard';
    const productive = opts.productive === true;
    const assisted = opts.assisted === true;
    const isUnpromptedMode = !assisted && (mode === 'flashcard' || productive);
    const hintUsed = opts.hintUsed === true;
    const r = VALID_RETENTIONS.includes(opts.desiredRetention) ? opts.desiredRetention : 0.90;

    let g = clamp(Math.round(Number(grade) || 1), 1, 4);
    if (hintUsed) g = Math.min(g, 2);
    if (mode === 'cloze' && !productive && g === 4) g = 3;

    const out = { ...card };

    if (card.state === 'new') {
      out.s = clamp(W[g - 1], MIN_S, MAX_S);
      out.d = initD(g);
      out.reps = 1;
      out.lapses = 0; // Failing an unseen word is not a lapse
      out.lastReview = now;
      out.recalledUnprompted = (!hintUsed && isUnpromptedMode && g >= 2);
      if (g === 1) {
        out.state = 'learning';
        out.due = now + 10 * MIN_MS;
      } else if (g === 2) {
        out.state = 'learning';
        out.due = now + DAY_MS;
      } else {
        out.state = 'review';
        out.due = now + Math.max(1, Math.round(nextInterval(out.s, r))) * DAY_MS;
      }
      return out;
    }

    const elapsedDays = card.lastReview > 0 ? Math.max(0, (now - card.lastReview) / DAY_MS) : 0;

    if (g === 1) {
      out.lapses = card.lapses + (card.state === 'review' ? 1 : 0);
      out.state = 'relearning';
      out.d = nextD(card.d, 1);
      out.s = (elapsedDays < 1)
        ? sSameDay(card.s, 1)
        : sFail(out.d, card.s, retrievability(elapsedDays, card.s));
      out.due = now + 10 * MIN_MS;
    } else {
      out.d = nextD(card.d, g); // Update difficulty before sRecall (matches FSRS-6 / ts-fsrs)
      if (elapsedDays < 0.5) {
        out.s = sSameDay(card.s, g);
        out.state = 'review';
        if (card.state === 'learning' || card.state === 'relearning') {
          // Post-lapse / same-day learning pass capped at <= 1d
          out.due = now + DAY_MS;
        } else {
          out.due = now + Math.max(1, Math.round(nextInterval(out.s, r))) * DAY_MS;
        }
      } else {
        out.s = sRecall(out.d, card.s, retrievability(elapsedDays, card.s), g);
        out.state = 'review';
        out.due = now + Math.max(1, Math.round(nextInterval(out.s, r))) * DAY_MS;
      }
    }

    out.reps = card.reps + 1;
    out.lastReview = now;
    if (!hintUsed && isUnpromptedMode && g >= 2) {
      out.recalledUnprompted = true;
    }
    return out;
  }

  function formatDuration(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return 'now';
    const mins = Math.round(ms / MIN_MS);
    if (mins < 60) return `${Math.max(1, mins)}m`;
    const hours = Math.round(ms / (60 * MIN_MS));
    if (hours < 24) return `${hours}h`;
    const days = Math.round(ms / DAY_MS);
    if (days < 30) return `${days}d`;
    if (days < 365) {
      const mo = Math.round((days / 30) * 10) / 10;
      return `${mo % 1 === 0 ? mo.toFixed(0) : mo.toFixed(1)}mo`;
    }
    return `${(days / 365).toFixed(1)}y`;
  }

  function isMastered(card) {
    return card.state === 'review' && card.s >= 21 && card.reps >= 3 && card.recalledUnprompted === true;
  }

  function isDueOrLearning(card, now = Date.now()) {
    if (card.state === 'learning' || card.state === 'relearning') {
      return card.due <= now + LEARN_AHEAD_MS;
    }
    return card.state === 'review' && card.due <= now;
  }

  /* ------------------------------------------------------------------ *
   * 6. Unicode /giu Blanker, Shared Highlight Matcher & a(n) Masker    *
   * ------------------------------------------------------------------ */

  function isVowelChar(ch) {
    return /^[aeiou]/i.test(foldVi(ch));
  }

  function startsWithVowelSound(word, meta) {
    if (meta && typeof meta.ipa === 'string' && meta.ipa.trim()) {
      const ipaBody = meta.ipa.trim().replace(/^[/\sˈˌ]+/, '');
      if (/^[jw]/.test(ipaBody)) return false;
      if (/^[aeiouæɑɔəɛɜɪʊʌ]/.test(ipaBody)) return true;
    }
    const spoken = (meta && meta.ttsText ? meta.ttsText : word).trim().toLowerCase();
    const firstWord = spoken.split(/[\s-]+/)[0] || '';
    if (SILENT_H_WORDS.has(firstWord)) return true;
    if (/^(eu|uni|use|usu|one|once)/i.test(firstWord)) return false;
    return isVowelChar(firstWord);
  }

  function generateRegularInflections(base) {
    const w = base.toLowerCase();
    if (w.length < 4 || /[\s-]/.test(w)) return [];
    const forms = [];
    const last = w[w.length - 1];
    const prev = w[w.length - 2] || '';
    const isCons = ch => /[bcdfghjklmnpqrstvwxyz]/.test(ch);

    if (last === 'y' && isCons(prev)) {
      const root = w.slice(0, -1);
      forms.push(root + 'ies', root + 'ied', w + 'ing');
    } else if (last === 'e' && prev !== 'e') {
      const root = w.slice(0, -1);
      forms.push(w + 's', w + 'd', root + 'ing');
    } else if (/(s|x|z|ch|sh)$/.test(w)) {
      forms.push(w + 'es', w + 'ed', w + 'ing');
    } else {
      forms.push(w + 's', w + 'es', w + 'ed', w + 'ing');
      if (w.length >= 4 && /[bcdfghjklmnpqrstvwxyz][aeiou][bcdfghjklmnpqrstvwxz]$/.test(w)) {
        forms.push(w + last + 'ed', w + last + 'ing');
      }
    }
    return forms;
  }

  function extractLemmaFromDef(defText) {
    if (typeof defText !== 'string') return null;
    const m = defText.match(/^\((?:past\/pp\.|3rd-sg\. pres\.|pres\. part\.|pl\.|standard spelling[: ])\s*(?:of\s+)?([a-zA-Z\u00C0-\u024F'-]+)\)/i);
    return m ? m[1].trim() : null;
  }

  function deriveBaseStems(word, meta) {
    const stems = new Set();
    const lower = word.toLowerCase();
    const defLemma = extractLemmaFromDef(getDef(word));
    if (defLemma && defLemma.length >= 3) {
      stems.add(defLemma);
    }
    if (meta && Array.isArray(meta.matchForms)) {
      for (const f of meta.matchForms) {
        if (f && f.trim()) stems.add(f.trim());
      }
    }
    if (NON_INFLECTED_EXCEPTIONS.has(lower) || /[\s-]/.test(lower)) {
      return Array.from(stems);
    }
    if (lower.length > 5 && lower.endsWith('ing')) {
      const s = lower.slice(0, -3);
      if (s.length >= 5) {
        stems.add(s);
        stems.add(s + 'e');
        if (s.length >= 5 && s[s.length - 1] === s[s.length - 2]) stems.add(s.slice(0, -1));
      }
    } else if (lower.length > 5 && lower.endsWith('ed')) {
      const s = lower.slice(0, -2);
      if (s.length >= 5) {
        stems.add(s);
        stems.add(s + 'e');
        if (s.endsWith('i')) stems.add(s.slice(0, -1) + 'y');
        if (s.length >= 5 && s[s.length - 1] === s[s.length - 2]) stems.add(s.slice(0, -1));
      }
    } else if (lower.length > 5 && lower.endsWith('s') && !/(ss|us|is|os)$/.test(lower)) {
      const s = lower.slice(0, -1);
      if (s.length >= 5) stems.add(s);
      if (lower.endsWith('es') && lower.length > 6) stems.add(lower.slice(0, -2));
      if (lower.endsWith('ies') && lower.length > 6) stems.add(lower.slice(0, -3) + 'y');
    }
    return Array.from(stems);
  }

  function getCandidateForms(word, meta) {
    const formMap = new Map();
    const addForm = f => {
      if (typeof f !== 'string') return;
      const nfc = f.normalize('NFC').trim();
      if (!nfc) return;
      const key = nfc.toLowerCase();
      if (!formMap.has(key)) formMap.set(key, nfc);
      const folded = foldVi(nfc);
      if (folded && !formMap.has(folded)) formMap.set(folded, folded);
    };

    addForm(word);
    if (meta && meta.ttsText) addForm(meta.ttsText);
    if (meta && Array.isArray(meta.matchForms)) {
      for (const mf of meta.matchForms) addForm(mf);
    }

    // Short stems (len < 4) match exact/explicit list only so e.g. `wan` never matches `wanting`
    if (word.length >= 4) {
      const baseList = [word.normalize('NFC'), ...deriveBaseStems(word, meta)];
      for (const base of baseList) {
        addForm(base);
        const foldedBase = foldVi(base);
        if (foldedBase.length >= 4) {
          for (const inf of generateRegularInflections(foldedBase)) addForm(inf);
        }
      }
    }

    return Array.from(formMap.values()).sort((a, b) => b.length - a.length);
  }

  function buildUnicodeMatcher(forms) {
    if (!forms || forms.length === 0) return null;
    const body = forms.map(escapeRegExp).join('|');
    return new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${body})(?![\\p{L}\\p{N}_-])`, 'giu');
  }

  function findTargetRanges(text, word, meta) {
    if (typeof text !== 'string' || !text || !word) return [];
    const forms = getCandidateForms(word, meta);
    const re = buildUnicodeMatcher(forms);
    if (!re) return [];
    const ranges = [];
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex += 1;
        continue;
      }
      ranges.push([m.index, m.index + m[0].length]);
    }
    return ranges;
  }

  function hasResidualLeak(blankedText, word, meta) {
    const forms = getCandidateForms(word, meta);
    const re = buildUnicodeMatcher(forms);
    if (re && re.test(blankedText)) return true;

    const foldedForms = Array.from(new Set(forms.map(foldVi).filter(Boolean))).sort((a, b) => b.length - a.length);
    const foldedRe = buildUnicodeMatcher(foldedForms);
    if (foldedRe && foldedRe.test(foldVi(blankedText))) return true;
    return false;
  }

  function maskArticleOnset(text) {
    return text.replace(/(^|[^\p{L}\p{N}_-])(a|an)(\s+________)/giu, (_full, pre, art, post) => {
      const cap = art[0] === 'A' ? 'A(n)' : 'a(n)';
      return `${pre}${cap}${post}`;
    });
  }

  function blankSentence(sentence, word, meta, optionWords) {
    if (typeof sentence !== 'string' || !sentence.trim()) {
      return { ok: false, text: '', count: 0 };
    }
    const ranges = findTargetRanges(sentence, word, meta);
    if (ranges.length === 0) {
      return { ok: false, text: '', count: 0 };
    }
    let out = '';
    let cursor = 0;
    for (let i = 0; i < ranges.length; i++) {
      const [start, end] = ranges[i];
      out += sentence.slice(cursor, start) + BLANK_TOKEN;
      cursor = end;
    }
    out += sentence.slice(cursor);

    if (hasResidualLeak(out, word, meta)) {
      return { ok: false, text: '', count: 0 };
    }

    if (Array.isArray(optionWords) && optionWords.length > 1) {
      let hasVowel = false;
      let hasCons = false;
      for (const opt of optionWords) {
        if (startsWithVowelSound(opt, getMeta(opt))) hasVowel = true;
        else hasCons = true;
      }
      if (hasVowel && hasCons) {
        out = maskArticleOnset(out);
      }
    }

    return { ok: true, text: out, count: ranges.length };
  }

  /* ------------------------------------------------------------------ *
   * 7. 5-Tier Deterministic Distractor Engine                          *
   * ------------------------------------------------------------------ */

  function getShape(w) {
    const lower = String(w || '').toLowerCase();
    if (lower.includes(' ')) return 'multi';
    if (lower.includes('-')) return 'hyphen';
    if (lower.length > 4 && lower.endsWith('ed') && !NON_INFLECTED_EXCEPTIONS.has(lower)) return 'ed';
    if (lower.length > 5 && lower.endsWith('ing')) return 'ing';
    if (lower.length > 4 && lower.endsWith('s') && !/(ss|us|is|os)$/.test(lower) && !NON_INFLECTED_EXCEPTIONS.has(lower)) return 's';
    return 'base';
  }

  function hasSynformConflict(a, b) {
    const af = foldVi(a);
    const bf = foldVi(b);
    const minLen = Math.min(af.length, bf.length);
    if (minLen < 5) {
      if (minLen >= 3 && (af.startsWith(bf) || bf.startsWith(af))) return true;
      return levenshtein(af, bf) <= 1;
    }
    if (af.slice(0, 5) === bf.slice(0, 5)) return true;
    return levenshtein(af, bf) <= 2;
  }

  function buildSynSet(meta) {
    const s = new Set();
    if (meta && Array.isArray(meta.synonyms)) {
      for (const item of meta.synonyms) {
        const f = foldVi(item.trim());
        if (f) s.add(f);
      }
    }
    return s;
  }

  const DEF_STOP_WORDS = new Set([
    'about', 'after', 'again', 'against', 'almost', 'alone', 'along', 'already', 'always',
    'among', 'another', 'around', 'because', 'become', 'becomes', 'before', 'being', 'between',
    'beyond', 'cannot', 'cause', 'caused', 'causes', 'causing', 'certain', 'change', 'clear',
    'close', 'comes', 'coming', 'common', 'could', 'doing', 'during', 'either', 'enough',
    'especially', 'every', 'excessive', 'extreme', 'feeling', 'first', 'found', 'given', 'giving',
    'going', 'great', 'group', 'having', 'highly', 'human', 'ideas', 'important', 'instead',
    'large', 'later', 'least', 'likely', 'little', 'longer', 'made', 'make', 'makes', 'making',
    'manner', 'marked', 'means', 'might', 'more', 'most', 'much', 'must', 'nature', 'nearly',
    'never', 'nothing', 'object', 'often', 'order', 'other', 'others', 'particular', 'people',
    'person', 'place', 'point', 'position', 'possible', 'power', 'present', 'public', 'quality',
    'rather', 'really', 'related', 'result', 'right', 'sense', 'several', 'should', 'shown',
    'showing', 'shows', 'similar', 'since', 'situation', 'small', 'social', 'someone', 'something',
    'speech', 'state', 'still', 'strong', 'style', 'subject', 'sudden', 'suddenly', 'system',
    'taken', 'taking', 'tending', 'their', 'there', 'these', 'thing', 'things', 'think', 'those',
    'though', 'through', 'times', 'together', 'toward', 'towards', 'under', 'until', 'using',
    'usually', 'value', 'various', 'where', 'which', 'while', 'whose', 'within', 'without',
    'words', 'world', 'would', 'writing', 'young'
  ]);

  function buildDefKeywordSet(word) {
    const def = getDisplayDef(word);
    const s = new Set();
    if (!def) return s;
    const tokens = foldVi(def).split(/[^a-z]+/);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.length >= 5 && !DEF_STOP_WORDS.has(tok)) {
        s.add(tok);
      }
    }
    return s;
  }

  function countOverlap(a, b) {
    let n = 0;
    for (const x of a) {
      if (b.has(x)) n += 1;
    }
    return n;
  }

  function setsOverlap(a, b) {
    for (const x of a) {
      if (b.has(x)) return true;
    }
    return false;
  }

  function pickDistractors(word, reps = 0) {
    const meta = getMeta(word);
    const targetFold = foldVi(word);
    const targetTtsFold = meta.ttsText ? foldVi(meta.ttsText) : null;
    const targetSyns = buildSynSet(meta);
    const targetDefKeys = buildDefKeywordSet(word);
    const targetBridgeSet = getTwoHopSynSet(word, targetSyns);
    const targetShape = getShape(word);
    const hasPos = Boolean(meta.pos);

    const rng = mulberry32(fnv1a32(`${word}:${reps || 0}`));
    const shuffled = shuffleDeterministic(dataset.words, rng);

    const hardOk = c => {
      if (c === word) return false;
      const cf = foldVi(c);
      if (cf === targetFold) return false;
      if (targetTtsFold && cf === targetTtsFold) return false;
      const cm = getMeta(c);
      if (cm.ttsText && foldVi(cm.ttsText) === targetFold) return false;
      if (targetSyns.has(cf)) return false;
      const cSyns = buildSynSet(cm);
      if (cSyns.has(targetFold)) return false;
      return true;
    };

    const picked = [];
    const pickedSet = new Set();

    function runPass(enforceSynOverlap, enforceSynform, enforceDefSep) {
      if (picked.length >= 3) return;
      const tiers = targetShape !== 'base'
        ? [
            (c, cm) => hasPos && cm.pos === meta.pos && cm.tone === meta.tone && getShape(c) === targetShape,
            (c, cm) => hasPos && cm.pos === meta.pos && getShape(c) === targetShape,
            (_c, cm) => hasPos && cm.pos === meta.pos && cm.tone === meta.tone,
            (_c, cm) => hasPos && cm.pos === meta.pos,
            c => getShape(c) === targetShape,
            () => true
          ]
        : [
            (c, cm) => hasPos && cm.pos === meta.pos && cm.tone === meta.tone && getShape(c) === targetShape,
            (_c, cm) => hasPos && cm.pos === meta.pos && cm.tone === meta.tone,
            (c, cm) => hasPos && cm.pos === meta.pos && getShape(c) === targetShape,
            (_c, cm) => hasPos && cm.pos === meta.pos,
            c => getShape(c) === targetShape,
            () => true
          ];

      for (let t = 0; t < tiers.length && picked.length < 3; t++) {
        const pred = tiers[t];
        for (let i = 0; i < shuffled.length && picked.length < 3; i++) {
          const c = shuffled[i];
          if (pickedSet.has(c) || !hardOk(c)) continue;
          const cm = getMeta(c);
          if (!pred(c, cm)) continue;
          const cSyns = buildSynSet(cm);
          if (enforceSynOverlap && setsOverlap(targetSyns, cSyns)) continue;
          if (enforceDefSep) {
            if (targetBridgeSet.has(foldVi(c)) || setsOverlap(targetBridgeSet, cSyns)) continue;
            const cDefKeys = buildDefKeywordSet(c);
            if (targetDefKeys.size > 0 && countOverlap(targetDefKeys, cDefKeys) >= 2) continue;
            if (targetSyns.size > 0 && setsOverlap(cDefKeys, targetSyns)) continue;
            if (cSyns.size > 0 && setsOverlap(targetDefKeys, cSyns)) continue;
          }
          if (enforceSynform && hasSynformConflict(word, c)) continue;
          picked.push(c);
          pickedSet.add(c);
        }
      }
    }

    // Pass 1: strict exclusions (synonym + 2-hop synonym bridge + definition separation + synform); Pass 2: relax synform & def/bridge overlap; Pass 3: relax shared synonyms
    runPass(true, true, true);
    runPass(true, false, false);
    runPass(false, false, false);

    return picked;
  }

  let synCache = { wordsRef: null, length: -1, bySyn: new Map() };

  function getSynTermIndex() {
    if (synCache.wordsRef === dataset.words && synCache.length === dataset.words.length) {
      return synCache.bySyn;
    }
    const bySyn = new Map();
    for (let i = 0; i < dataset.words.length; i++) {
      const w = dataset.words[i];
      const wf = foldVi(w);
      if (!bySyn.has(wf)) bySyn.set(wf, []);
      bySyn.get(wf).push(w);
      const syns = buildSynSet(getMeta(w));
      for (const s of syns) {
        if (!bySyn.has(s)) bySyn.set(s, []);
        bySyn.get(s).push(w);
      }
    }
    synCache = { wordsRef: dataset.words, length: dataset.words.length, bySyn };
    return bySyn;
  }

  function getTwoHopSynSet(word, targetSyns) {
    const out = new Set(targetSyns);
    const bySyn = getSynTermIndex();
    const targetFold = foldVi(word);
    for (const term of [targetFold, ...targetSyns]) {
      const bridged = bySyn.get(term);
      if (!bridged) continue;
      for (let i = 0; i < bridged.length; i++) {
        const bw = bridged[i];
        if (bw === word) continue;
        out.add(foldVi(bw));
        const bSyns = buildSynSet(getMeta(bw));
        for (const bs of bSyns) out.add(bs);
      }
    }
    return out;
  }

  function buildClozeOptions(word, reps = 0) {
    const distractors = pickDistractors(word, reps);
    const rng = mulberry32(fnv1a32(`opts:${word}:${reps || 0}`));
    return shuffleDeterministic([word, ...distractors], rng);
  }

  /* ------------------------------------------------------------------ *
   * 8. Smart Order & Sprint Anti-Interference Selector                 *
   * ------------------------------------------------------------------ */

  function buildSmartOrder(words, seed = 0) {
    if (!Array.isArray(words) || words.length <= 1) {
      return Array.isArray(words) ? words.slice() : [];
    }
    const rng = mulberry32(fnv1a32(`smart:${seed}`));
    const buckets = new Map();
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const f = foldVi(w);
      const ch = /^[a-z]/.test(f) ? f[0] : '#';
      if (!buckets.has(ch)) buckets.set(ch, []);
      buckets.get(ch).push(w);
    }

    const keys = Array.from(buckets.keys()).sort();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      buckets.set(k, shuffleDeterministic(buckets.get(k), rng));
    }

    // Pick starting letter bucket weighted by bucket size so every word has equal chance first
    const startWord = words[Math.floor(rng() * words.length)];
    const startFold = foldVi(startWord);
    const startKey = /^[a-z]/.test(startFold) ? startFold[0] : '#';
    const otherKeys = shuffleDeterministic(keys.filter(k => k !== startKey), rng);
    const orderedKeys = buckets.has(startKey) ? [startKey, ...otherKeys] : otherKeys;

    const out = [];
    let round = 0;
    let added = true;
    while (added) {
      added = false;
      for (let i = 0; i < orderedKeys.length; i++) {
        const arr = buckets.get(orderedKeys[i]);
        if (round < arr.length) {
          out.push(arr[round]);
          added = true;
        }
      }
      round += 1;
    }
    return out;
  }

  function sprintConflicts(cand, selected, opts) {
    const cf = foldVi(cand);
    const cMeta = getMeta(cand);
    const cSyns = buildSynSet(cMeta);
    const cPrefix2 = cf.slice(0, 2);
    const cPrefix4 = cf.slice(0, 4);
    let prefix2Count = 0;

    for (let i = 0; i < selected.length; i++) {
      const sel = selected[i];
      if (sel === cand) return true;
      const sf = foldVi(sel);
      if (opts.checkPrefix2 && sf.slice(0, 2) === cPrefix2) {
        prefix2Count += 1;
        if (prefix2Count >= 2) return true;
      }
      if (opts.checkSynform) {
        if (cf.length >= 4 && sf.length >= 4 && cPrefix4 === sf.slice(0, 4)) return true;
        if (Math.min(cf.length, sf.length) < 4 && (cf.startsWith(sf) || sf.startsWith(cf))) return true;
        if (levenshtein(cf, sf) <= 2) return true;
      }
      if (opts.checkSynonyms) {
        const sMeta = getMeta(sel);
        const sSyns = buildSynSet(sMeta);
        if (sSyns.has(cf) || cSyns.has(sf) || setsOverlap(cSyns, sSyns)) return true;
      }
    }
    return false;
  }

  function selectSprintWords(cardsMap, sprintNum = 0, now = Date.now(), poolWords = null) {
    const sourceWords = Array.isArray(poolWords) ? poolWords : getScopedWords();
    const targetSize = Math.min(10, sourceWords.length);
    const dueReviews = [];
    const learningPool = [];
    const newPool = [];
    const futureReviews = [];

    for (let i = 0; i < sourceWords.length; i++) {
      const w = sourceWords[i];
      const c = hasOwn(cardsMap, w) ? sanitizeCard(cardsMap[w]) : makeNewCard();
      if (c.state === 'new') {
        newPool.push(w);
      } else if (c.state === 'learning' || c.state === 'relearning') {
        learningPool.push({ w, c });
      } else if (c.state === 'review' && c.due <= now) {
        const tDays = c.lastReview > 0 ? Math.max(0, (now - c.lastReview) / DAY_MS) : 0;
        dueReviews.push({ w, r: retrievability(tDays, c.s) });
      } else {
        const tDays = c.lastReview > 0 ? Math.max(0, (now - c.lastReview) / DAY_MS) : 0;
        futureReviews.push({ w, r: retrievability(tDays, c.s) });
      }
    }

    dueReviews.sort((a, b) => a.r - b.r);
    learningPool.sort((a, b) => a.c.due - b.c.due);
    futureReviews.sort((a, b) => a.r - b.r);

    let smartNew;
    const activeTheme = appState.prefs.culturalTheme;
    if (activeTheme === 'hi' || activeTheme === 'zh') {
      const packNew = [];
      const otherNew = [];
      for (let i = 0; i < newPool.length; i++) {
        const w = newPool[i];
        if (getThemePackEntry(w, activeTheme)) packNew.push(w);
        else otherNew.push(w);
      }
      smartNew = [...buildSmartOrder(packNew, sprintNum), ...buildSmartOrder(otherNew, sprintNum)];
    } else {
      smartNew = buildSmartOrder(newPool, sprintNum);
    }
    const prioritized = [
      ...dueReviews.slice(0, 6).map(x => x.w),
      ...learningPool.map(x => x.w),
      ...smartNew,
      ...dueReviews.slice(6).map(x => x.w),
      ...futureReviews.map(x => x.w)
    ];

    const selected = [];
    const selectedSet = new Set();
    const relaxLevels = [
      { checkPrefix2: true, checkSynform: true, checkSynonyms: true },
      { checkPrefix2: false, checkSynform: true, checkSynonyms: true },
      { checkPrefix2: false, checkSynform: false, checkSynonyms: true },
      { checkPrefix2: false, checkSynform: false, checkSynonyms: false }
    ];

    for (let lvl = 0; lvl < relaxLevels.length && selected.length < targetSize; lvl++) {
      const rules = relaxLevels[lvl];
      for (let i = 0; i < prioritized.length && selected.length < targetSize; i++) {
        const w = prioritized[i];
        if (selectedSet.has(w)) continue;
        if (!sprintConflicts(w, selected, rules)) {
          selected.push(w);
          selectedSet.add(w);
        }
      }
    }
    return selected;
  }

  /* ------------------------------------------------------------------ *
   * 9. App State, Persistence, Migration & Import/Export               *
   * ------------------------------------------------------------------ */

  const appState = {
    srs: { schemaVersion: SCHEMA_VERSION, migratedFromV1: false, desiredRetention: 0.90, cards: {} },
    prefs: { ...DEFAULT_PREFS },
    streak: { schemaVersion: SCHEMA_VERSION, activeDates: [], dailyLog: {} },
    readOnlyProtection: false,
    queue: [],
    idx: 0,
    deckComplete: false,
    flipped: false,
    hintUsed: false,
    hintOpen: false,
    viRevealed: false,
    legacyBackExpanded: false,
    sessionRequeues: {},
    sessionOrderSeed: randomUint32(),
    shuffleSeed: 0,
    usingShuffle: false,
    // Cloze state
    clozeWord: null,
    clozeOptions: [],
    clozePromptObj: null,
    clozeAnswered: false,
    clozeChosen: null,
    clozeForceWrong: false,
    clozeDraft: '',
    clozeNudge: null,
    clozeDictationSpokenWord: null,
    clozeAudioFailed: false,
    clozeHintLevel: 0,
    clozeHintUsed: false,
    clozeAssisted: false,
    clozeExposedBy: null,
    clozeViShown: false,
    corruptBackupNotice: false,
    // Sprint state
    sprintCount: 0,
    sprint: null,
    // UI state
    foldedIndex: [],
    renderSeq: 0,
    searchTimer: null,
    deckOptionsOpen: false,
    searchOverlayOpen: false,
    modalOpener: null,
    resetArmed: false,
    resetTimer: null,
    voices: [],
    audioAvailable: false,
    audioEl: null,
    speechAvailable: false,
    speechUnlocked: false,
    activeUtterance: null,
    speechTimer: null,
    speechWatchdog: null,
    speechSeq: 0,
    speechAvoidVoiceProp: false,
    speechActiveBtn: null,
    lastAudioTriggerBtn: null,
    sentenceTimings: null,
    sentenceTimingsPromise: null,
    activeWordSpans: null,
    activeSpokenWordIdx: -1,
    speechRafId: null,
    toastTimer: null,
    deferredInstallPrompt: null,
    swReady: false,
    storagePersisted: null,
    suppressUrlSync: false,
    initialDeepLink: null,
    activeAboutSection: null
  };

  function getActiveThemeConfig() {
    return CULTURAL_THEMES[appState.prefs.culturalTheme] || CULTURAL_THEMES.vi;
  }

  function hasNativeLangTheme(themeId = appState.prefs.culturalTheme) {
    return themeId === 'vi' || themeId === 'hi' || themeId === 'zh';
  }

  function isPreviewPackTheme(themeId = appState.prefs.culturalTheme) {
    return themeId === 'hi' || themeId === 'zh';
  }

  function validatePrefs(raw) {
    const out = { ...DEFAULT_PREFS };
    if (!isPlainObj(raw)) return out;
    if (VALID_CULTURAL_THEMES.has(raw.culturalTheme)) out.culturalTheme = raw.culturalTheme;
    if (VALID_VI_MODES.has(raw.viMode)) out.viMode = raw.viMode;
    if (VALID_THEMES.has(raw.theme)) out.theme = raw.theme;
    if (VALID_MODES.has(raw.studyMode)) out.studyMode = raw.studyMode;
    if (VALID_CARD_DIRECTIONS.has(raw.cardDirection)) out.cardDirection = raw.cardDirection;
    if (VALID_ORDERS.has(raw.orderMode)) out.orderMode = raw.orderMode;
    if (VALID_FILTERS.has(raw.activeFilter)) out.activeFilter = raw.activeFilter;
    if (typeof raw.activeWordlist === 'string' && (raw.activeWordlist === 'all' || isValidWordlistId(raw.activeWordlist))) {
      out.activeWordlist = raw.activeWordlist;
    }
    if (out.activeFilter === 'themePack' && !isPreviewPackTheme(out.culturalTheme)) {
      out.activeFilter = 'all';
    }
    if (typeof raw.quizAutoTts === 'boolean') out.quizAutoTts = raw.quizAutoTts;
    if (typeof raw.cropBackLegacy === 'boolean') out.cropBackLegacy = raw.cropBackLegacy;
    if (typeof raw.showLegacyClozeCrop === 'boolean') out.showLegacyClozeCrop = raw.showLegacyClozeCrop;
    if (typeof raw.slowRate === 'number' && VALID_SLOW_RATES.includes(raw.slowRate)) out.slowRate = raw.slowRate;
    if (typeof raw.desiredRetention === 'number' && VALID_RETENTIONS.includes(raw.desiredRetention)) out.desiredRetention = raw.desiredRetention;
    if (typeof raw.voiceLang === 'string' && raw.voiceLang.trim()) out.voiceLang = raw.voiceLang.trim();
    return out;
  }

  function validateSrsEnvelope(raw, checkWordMembership = true) {
    if (!isPlainObj(raw)) return { ok: false, error: 'Invalid JSON root object.' };
    if (raw.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, error: `Unsupported schemaVersion: ${String(raw.schemaVersion)} (expected ${SCHEMA_VERSION}).` };
    }
    if (!isPlainObj(raw.cards)) {
      return { ok: false, error: 'Missing or invalid "cards" object.' };
    }
    const desiredRetention = (typeof raw.desiredRetention === 'number' && VALID_RETENTIONS.includes(raw.desiredRetention))
      ? raw.desiredRetention
      : 0.90;
    const cards = {};
    let imported = 0;
    let skippedUnknown = 0;
    let rejectedInvalid = 0;

    const entries = Object.entries(raw.cards);
    for (let i = 0; i < entries.length; i++) {
      const [w, rec] = entries[i];
      if (!isSafeKey(w)) {
        return { ok: false, error: 'Blocked unsafe key in imported JSON.' };
      }
      if (checkWordMembership && !dataset.wordSet.has(w)) {
        skippedUnknown += 1;
        continue;
      }
      if (!isPlainObj(rec)) {
        rejectedInvalid += 1;
        continue;
      }
      const st = rec.state;
      if (!VALID_STATES.has(st)) {
        rejectedInvalid += 1;
        continue;
      }
      if (st !== 'new') {
        if (!Number.isFinite(rec.s) || rec.s < MIN_S || rec.s > MAX_S ||
            !Number.isFinite(rec.d) || rec.d < 1 || rec.d > 10 ||
            !Number.isInteger(rec.reps) || rec.reps < 0 ||
            !Number.isInteger(rec.lapses) || rec.lapses < 0 ||
            !Number.isFinite(rec.due) || rec.due < 0 || !Number.isFinite(rec.lastReview) || rec.lastReview < 0) {
          rejectedInvalid += 1;
          continue;
        }
      }
      cards[w] = sanitizeCard(rec);
      imported += 1;
    }

    return {
      ok: true,
      srs: {
        schemaVersion: SCHEMA_VERSION,
        migratedFromV1: raw.migratedFromV1 === true,
        desiredRetention,
        cards
      },
      imported,
      skippedUnknown,
      rejectedInvalid
    };
  }

  function validateStreak(raw) {
    const out = { schemaVersion: SCHEMA_VERSION, activeDates: [], dailyLog: {} };
    if (!isPlainObj(raw)) return out;
    if (Array.isArray(raw.activeDates)) {
      const seen = new Set();
      for (let i = 0; i < raw.activeDates.length; i++) {
        const k = raw.activeDates[i];
        if (isValidDateKey(k) && !seen.has(k)) {
          seen.add(k);
          out.activeDates.push(k);
        }
      }
      out.activeDates.sort();
    }
    if (isPlainObj(raw.dailyLog)) {
      const entries = Object.entries(raw.dailyLog);
      for (let i = 0; i < entries.length; i++) {
        const [k, v] = entries[i];
        if (!isSafeKey(k) || !isValidDateKey(k) || !isPlainObj(v)) continue;
        out.dailyLog[k] = {
          reviews: Number.isInteger(v.reviews) && v.reviews >= 0 ? v.reviews : 0,
          sprints: Number.isInteger(v.sprints) && v.sprints >= 0 ? v.sprints : 0
        };
      }
    }
    return out;
  }

  function migrateV1ToV2(now = Date.now()) {
    const knownRaw = parseJsonSafe(readStorage(STORAGE_KEYS.legacyKnown));
    const cards = {};
    let migrated = false;

    if (Array.isArray(knownRaw)) {
      const seen = new Set();
      for (let i = 0; i < knownRaw.length; i++) {
        const w = knownRaw[i];
        if (!isSafeKey(w) || seen.has(w) || !dataset.wordSet.has(w)) continue;
        seen.add(w);
        // Stagger across 14 days to prevent Day-1 avalanche
        const offsetDays = 1 + (fnv1a32(w) % 14);
        cards[w] = {
          s: 14.0,
          d: 4.0,
          due: now + offsetDays * DAY_MS,
          lastReview: now,
          reps: 2,
          lapses: 0,
          state: 'review',
          recalledUnprompted: false,
          lastSentIdx: 0
        };
        migrated = true;
      }
    }

    return {
      srs: {
        schemaVersion: SCHEMA_VERSION,
        migratedFromV1: migrated,
        desiredRetention: 0.90,
        cards
      },
      migratedCount: Object.keys(cards).length
    };
  }

  const VALID_SPRINT_PHASES = new Set(['preview', 'flashcard', 'cloze', 'type']);
  const VALID_SPRINT_STATUSES = new Set(['pending', 'queued', 'cleared', 'needs_review']);

  function validateSprintRecord(raw, expectedWordlist = null) {
    const out = { sprintCount: 0, sprint: null };
    if (!isPlainObj(raw)) return out;
    if (Number.isInteger(raw.sprintCount) && raw.sprintCount >= 0) {
      out.sprintCount = raw.sprintCount;
    }
    const sp = raw.sprint;
    if (!isPlainObj(sp) || sp.done === true) return out;
    const savedWl = typeof raw.wordlist === 'string' ? raw.wordlist : 'all';
    if (expectedWordlist !== null && savedWl !== expectedWordlist) return out;
    if (!Array.isArray(sp.items) || sp.items.length === 0 || sp.items.length > 20) return out;
    if (!Array.isArray(sp.queue) || sp.queue.length === 0 || sp.queue.length > 80) return out;

    const cleanItems = [];
    for (let i = 0; i < sp.items.length; i++) {
      const it = sp.items[i];
      if (!isPlainObj(it) || typeof it.word !== 'string' || !dataset.wordSet.has(it.word)) return out;
      const phase = VALID_SPRINT_PHASES.has(it.phase) ? it.phase : 'cloze';
      const status = VALID_SPRINT_STATUSES.has(it.status) ? it.status : 'pending';
      cleanItems.push({
        word: it.word,
        phase,
        status,
        retries: Number.isInteger(it.retries) && it.retries >= 0 ? Math.min(it.retries, 5) : 0,
        firstAttemptDone: it.firstAttemptDone === true,
        firstTryClean: it.firstTryClean === true,
        missed: it.missed === true,
        dueSoon: it.dueSoon === true,
        previewSentIdx: (it.previewSentIdx === 0 || it.previewSentIdx === 1) ? it.previewSentIdx : null
      });
    }

    const cleanQueue = [];
    for (let i = 0; i < sp.queue.length; i++) {
      const idx = sp.queue[i];
      if (!Number.isInteger(idx) || idx < 0 || idx >= cleanItems.length) return out;
      cleanQueue.push(idx);
    }

    const cursor = Number.isInteger(sp.cursor) ? sp.cursor : 0;
    if (cursor < 0 || cursor >= cleanQueue.length) return out;

    out.sprint = {
      items: cleanItems,
      queue: cleanQueue,
      cursor,
      done: false,
      currentHintUsed: false,
      currentAssisted: false,
      currentHintOpen: false,
      currentFlipped: false,
      currentViOpen: false,
      currentLegacyExpanded: false,
      clozeOptions: [],
      clozePromptObj: null,
      clozeAnswered: false,
      clozeChosen: null,
      clozeForceWrong: false,
      clozeDraft: '',
      clozeNudge: null,
      clozeHintLevel: 0
    };
    return out;
  }

  function loadAllState() {
    const rawPrefs = parseJsonSafe(readStorage(STORAGE_KEYS.prefs));
    appState.prefs = validatePrefs(rawPrefs);

    const rawStreak = parseJsonSafe(readStorage(STORAGE_KEYS.streak));
    appState.streak = validateStreak(rawStreak);

    const rawSprint = parseJsonSafe(readStorage(STORAGE_KEYS.sprint));
    const sprintRec = validateSprintRecord(rawSprint, appState.prefs.activeWordlist);
    appState.sprintCount = sprintRec.sprintCount;
    appState.sprint = sprintRec.sprint;

    const rawSrsText = readStorage(STORAGE_KEYS.srs);
    if (rawSrsText === null) {
      const { srs, migratedCount } = migrateV1ToV2(Date.now());
      appState.srs = srs;
      appState.srs.desiredRetention = appState.prefs.desiredRetention;
      saveSrs();
      if (appState.sprint) prepareCurrentSprintStep();
      if (migratedCount > 0 && typeof document !== 'undefined') {
        showToast(`Migrated ${migratedCount} known word${migratedCount === 1 ? '' : 's'} to adaptive review.`);
      }
      return;
    }

    const parsedSrs = parseJsonSafe(rawSrsText);
    if (isPlainObj(parsedSrs) && typeof parsedSrs.schemaVersion === 'number' && parsedSrs.schemaVersion > SCHEMA_VERSION) {
      appState.readOnlyProtection = true;
      appState.srs = { schemaVersion: parsedSrs.schemaVersion, migratedFromV1: false, desiredRetention: 0.90, cards: {} };
      if (appState.sprint) prepareCurrentSprintStep();
      return;
    }

    if (isPlainObj(parsedSrs) && parsedSrs.schemaVersion === SCHEMA_VERSION && isPlainObj(parsedSrs.cards)) {
      const cleanCards = {};
      const entries = Object.entries(parsedSrs.cards);
      for (let i = 0; i < entries.length; i++) {
        const [w, c] = entries[i];
        if (isSafeKey(w) && dataset.wordSet.has(w)) {
          cleanCards[w] = sanitizeCard(c);
        }
      }
      appState.srs = {
        schemaVersion: SCHEMA_VERSION,
        migratedFromV1: parsedSrs.migratedFromV1 === true,
        desiredRetention: VALID_RETENTIONS.includes(Number(parsedSrs.desiredRetention))
          ? Number(parsedSrs.desiredRetention)
          : appState.prefs.desiredRetention,
        cards: cleanCards
      };
      appState.prefs.desiredRetention = appState.srs.desiredRetention;
    } else {
      if (rawSrsText) {
        writeStorage(`${STORAGE_KEYS.srs}_corrupt_backup`, rawSrsText);
      }
      const { srs } = migrateV1ToV2(Date.now());
      appState.srs = srs;
      appState.srs.desiredRetention = appState.prefs.desiredRetention;
      appState.corruptBackupNotice = true;
      saveSrs();
      if (typeof document !== 'undefined') {
        showToast('Saved study data was unreadable — backup saved locally and restored from known words.', 6500);
      }
    }
    if (appState.sprint) prepareCurrentSprintStep();
  }

  function saveSrs() {
    if (appState.readOnlyProtection) return;
    writeStorage(STORAGE_KEYS.srs, JSON.stringify(appState.srs));
    syncLegacyKnown();
  }

  function syncLegacyKnown() {
    if (appState.readOnlyProtection) return;
    const known = [];
    for (let i = 0; i < dataset.words.length; i++) {
      const w = dataset.words[i];
      if (hasOwn(appState.srs.cards, w)) {
        const c = sanitizeCard(appState.srs.cards[w]);
        if (c.state === 'review' && c.s >= 7) known.push(w);
      }
    }
    writeStorage(STORAGE_KEYS.legacyKnown, JSON.stringify(known));
  }

  function savePrefs() {
    writeStorage(STORAGE_KEYS.prefs, JSON.stringify(appState.prefs));
  }

  function saveStreak() {
    if (appState.readOnlyProtection) return;
    writeStorage(STORAGE_KEYS.streak, JSON.stringify(appState.streak));
  }

  function saveSprintState() {
    if (appState.readOnlyProtection) return;
    const sp = appState.sprint;
    const payload = {
      schemaVersion: SCHEMA_VERSION,
      sprintCount: appState.sprintCount,
      wordlist: appState.prefs.activeWordlist,
      sprint: (sp && !sp.done)
        ? {
            items: sp.items.map(it => ({
              word: it.word,
              phase: it.phase,
              status: it.status,
              retries: it.retries,
              firstAttemptDone: it.firstAttemptDone,
              firstTryClean: it.firstTryClean,
              missed: it.missed,
              dueSoon: it.dueSoon
            })),
            queue: sp.queue.slice(),
            cursor: sp.cursor,
            done: false
          }
        : null
    };
    writeStorage(STORAGE_KEYS.sprint, JSON.stringify(payload));
  }

  function getCard(w) {
    if (!isSafeKey(w) || !hasOwn(appState.srs.cards, w)) return makeNewCard();
    return sanitizeCard(appState.srs.cards[w]);
  }

  function recordDailyEffort(kind) {
    if (appState.readOnlyProtection) return;
    const today = localDateKey();
    if (!hasOwn(appState.streak.dailyLog, today)) {
      appState.streak.dailyLog[today] = { reviews: 0, sprints: 0 };
    }
    if (kind === 'review') appState.streak.dailyLog[today].reviews += 1;
    if (kind === 'sprint') appState.streak.dailyLog[today].sprints += 1;
    const entry = appState.streak.dailyLog[today];
    if ((entry.reviews >= 15 || entry.sprints >= 1) && !appState.streak.activeDates.includes(today)) {
      appState.streak.activeDates.push(today);
      appState.streak.activeDates.sort();
      announce('Daily goal reached — streak updated.');
    }
    saveStreak();
    updateStreakUI();
  }

  /* ------------------------------------------------------------------ *
   * 10. Precomputed Diacritic-Insensitive Search Index                 *
   * ------------------------------------------------------------------ */

  function buildFoldedIndex() {
    const out = [];
    for (let i = 0; i < dataset.words.length; i++) {
      const w = dataset.words[i];
      const meta = getMeta(w);
      const displayWord = getDisplayWord(w);
      const def = getDisplayDef(w);
      const synJoined = meta.synonyms.join(' ');
      const hiPack = getThemePackEntry(w, 'hi');
      const zhPack = getThemePackEntry(w, 'zh');
      const hiGloss = hiPack && typeof hiPack.gloss === 'string' ? hiPack.gloss.trim() : '';
      const hiTip = hiPack && typeof hiPack.tip === 'string' ? hiPack.tip.trim() : '';
      const zhGloss = zhPack && typeof zhPack.gloss === 'string' ? zhPack.gloss.trim() : '';
      const zhTip = zhPack && typeof zhPack.tip === 'string' ? zhPack.tip.trim() : '';
      out.push({
        word: w,
        displayWord,
        def,
        vi: meta.vi,
        hi: hiGloss,
        zh: zhGloss,
        wordF: foldVi(displayWord),
        legacyWordF: displayWord !== w ? foldVi(w) : '',
        defF: foldVi(def),
        synF: foldVi(synJoined),
        colF: foldVi(meta.collocation),
        viF: foldVi(meta.vi),
        tipF: foldVi(meta.vi_tip),
        hiF: foldVi(hiGloss),
        hiTipF: foldVi(hiTip),
        zhF: foldVi(zhGloss),
        zhTipF: foldVi(zhTip)
      });
    }
    appState.foldedIndex = out;
  }

  function searchLexicon(query, limit = 12) {
    const raw = String(query || '').trim().replace(/\s+/g, ' ');
    const q = foldVi(raw);
    if (!q) return [];
    const activeTheme = appState.prefs.culturalTheme;
    const hasDevanagari = /[\u0900-\u097F]/.test(raw);
    const hasCjk = /[\u4E00-\u9FFF\u3400-\u4DBF]/.test(raw);
    const includeVi = activeTheme === 'vi';
    const includeHi = activeTheme === 'hi' || hasDevanagari;
    const includeZh = activeTheme === 'zh' || hasCjk;
    const results = [];
    for (let i = 0; i < appState.foldedIndex.length; i++) {
      const row = appState.foldedIndex[i];
      let score = 0;
      const tags = [];
      let matchedHi = false;
      let matchedZh = false;
      if (row.wordF === q || (row.legacyWordF && row.legacyWordF === q)) {
        score = 100;
        tags.push('Word');
      } else if (row.wordF.startsWith(q) || (row.legacyWordF && row.legacyWordF.startsWith(q))) {
        score = 80;
        tags.push('Word');
      } else if (row.wordF.includes(q) || (row.legacyWordF && row.legacyWordF.includes(q))) {
        score = 60;
        tags.push('Word');
      }
      if (row.synF && row.synF.includes(q)) {
        score = Math.max(score, 48);
        tags.push('Syn');
      }
      if (row.colF && row.colF.includes(q)) {
        score = Math.max(score, 44);
        tags.push('Phrase');
      }
      if (includeHi) {
        if (row.hiF && row.hiF.includes(q)) {
          score = Math.max(score, 42);
          tags.push('HI');
          matchedHi = true;
        } else if (row.hiTipF && row.hiTipF.includes(q)) {
          score = Math.max(score, 34);
          tags.push('HI');
          matchedHi = true;
        }
      }
      if (includeZh) {
        if (row.zhF && row.zhF.includes(q)) {
          score = Math.max(score, 42);
          tags.push('ZH');
          matchedZh = true;
        } else if (row.zhTipF && row.zhTipF.includes(q)) {
          score = Math.max(score, 34);
          tags.push('ZH');
          matchedZh = true;
        }
      }
      if (includeVi) {
        if (row.viF && row.viF.includes(q)) {
          score = Math.max(score, 42);
          tags.push('VI');
        } else if (row.tipF && row.tipF.includes(q)) {
          score = Math.max(score, 34);
          tags.push('Hán-Việt');
        }
      }
      if (row.defF && row.defF.includes(q)) {
        score = Math.max(score, 30);
        tags.push('Def');
      }
      if (score > 0) {
        let gloss = '';
        let glossLang = '';
        if (matchedHi || (activeTheme === 'hi' && row.hi)) {
          gloss = row.hi;
          glossLang = 'hi';
        } else if (matchedZh || (activeTheme === 'zh' && row.zh)) {
          gloss = row.zh;
          glossLang = 'zh-Hans';
        } else if (activeTheme === 'vi' && row.vi) {
          gloss = row.vi;
          glossLang = 'vi';
        }
        results.push({
          word: row.word,
          displayWord: row.displayWord || row.word,
          def: row.def,
          gloss,
          glossLang,
          score,
          tags: tags.slice(0, 2)
        });
      }
    }
    results.sort((a, b) => b.score - a.score || a.word.localeCompare(b.word));
    return results.slice(0, limit);
  }

  /* ------------------------------------------------------------------ *
   * 11. Safe DOM Helpers & Image Pipeline                              *
   * ------------------------------------------------------------------ */

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      const entries = Object.entries(attrs);
      for (let i = 0; i < entries.length; i++) {
        const [k, v] = entries[i];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'className') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'disabled') node.disabled = Boolean(v);
        else if (k.startsWith('on')) {
          if (typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        }
        else if (k === 'dataset' && isPlainObj(v)) {
          for (const [dk, dv] of Object.entries(v)) {
            if (dv !== null && dv !== undefined) node.dataset[dk] = String(dv);
          }
        } else {
          node.setAttribute(k, v === true ? '' : String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      const list = Array.isArray(children) ? children : [children];
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c === null || c === undefined || c === false) continue;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function renderHighlightedText(container, text, ranges) {
    const frag = document.createDocumentFragment();
    if (!ranges || ranges.length === 0) {
      frag.appendChild(document.createTextNode(text));
      container.replaceChildren(frag);
      return;
    }
    let cursor = 0;
    for (let i = 0; i < ranges.length; i++) {
      const [start, end] = ranges[i];
      if (start < cursor || start > text.length || end > text.length) continue;
      if (start > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, start)));
      const mark = document.createElement('mark');
      mark.className = 'hl';
      mark.textContent = text.slice(start, end);
      frag.appendChild(mark);
      cursor = end;
    }
    if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
    container.replaceChildren(frag);
  }

  function renderSpeakableSentenceText(container, text, ranges) {
    const safeText = typeof text === 'string' ? text : '';
    const safeRanges = Array.isArray(ranges) ? ranges : [];
    const frag = document.createDocumentFragment();
    const tokenRe = /\S+/g;
    let prevEnd = 0;
    let wordIdx = 0;
    let match;
    while ((match = tokenRe.exec(safeText)) !== null) {
      const tokStart = match.index;
      const tokEnd = tokStart + match[0].length;
      if (tokStart > prevEnd) {
        frag.appendChild(document.createTextNode(safeText.slice(prevEnd, tokStart)));
      }
      const span = document.createElement('span');
      span.className = 'spoken-word';
      span.dataset.widx = String(wordIdx);

      let innerCursor = tokStart;
      for (let i = 0; i < safeRanges.length; i++) {
        const r = safeRanges[i];
        const rStart = Math.max(tokStart, r[0]);
        const rEnd = Math.min(tokEnd, r[1]);
        if (rEnd <= rStart || rStart < innerCursor) continue;
        if (rStart > innerCursor) {
          span.appendChild(document.createTextNode(safeText.slice(innerCursor, rStart)));
        }
        const mark = document.createElement('mark');
        mark.className = 'hl';
        mark.textContent = safeText.slice(rStart, rEnd);
        span.appendChild(mark);
        innerCursor = rEnd;
      }
      if (innerCursor < tokEnd) {
        span.appendChild(document.createTextNode(safeText.slice(innerCursor, tokEnd)));
      }
      frag.appendChild(span);
      prevEnd = tokEnd;
      wordIdx += 1;
    }
    if (prevEnd < safeText.length) {
      frag.appendChild(document.createTextNode(safeText.slice(prevEnd)));
    }
    container.replaceChildren(frag);
  }

  function renderBlankedText(container, blankedText) {
    const frag = document.createDocumentFragment();
    const parts = String(blankedText || '').split(BLANK_TOKEN);
    for (let i = 0; i < parts.length; i++) {
      if (parts[i]) frag.appendChild(document.createTextNode(parts[i]));
      if (i < parts.length - 1) {
        const span = document.createElement('span');
        span.className = 'cloze-blank';
        span.textContent = BLANK_TOKEN;
        frag.appendChild(span);
      }
    }
    container.replaceChildren(frag);
  }

  function buildImageUrl(word) {
    return `images/${encodeURIComponent(String(word).normalize('NFC'))}.webp`;
  }

  function resolveImageUrl(word, meta, activeTheme = appState.prefs.culturalTheme) {
    const encoded = encodeURIComponent(String(word).normalize('NFC'));
    const themeId = typeof activeTheme === 'string' && activeTheme ? activeTheme : '';
    if (themeId === 'global') {
      return `images/${encoded}.webp`;
    }
    if ((themeId === 'hi' || themeId === 'zh') && getThemePackEntry(word, themeId)) {
      return `images/themes/${themeId}/${encoded}.webp`;
    }
    if (themeId && meta && meta.themeImgs) {
      if (Array.isArray(meta.themeImgs) && meta.themeImgs.includes(themeId)) {
        return `images/themes/${encodeURIComponent(themeId)}/${encoded}.webp`;
      }
      if (isPlainObj(meta.themeImgs) && hasOwn(meta.themeImgs, themeId)) {
        const entry = meta.themeImgs[themeId];
        if (typeof entry === 'string' && entry.trim()) {
          return entry.trim();
        }
        if (entry === true) {
          return `images/themes/${encodeURIComponent(themeId)}/${encoded}.webp`;
        }
      }
    }
    return `images/${encoded}.webp`;
  }

  const IMAGE_CACHE_MAX = 12;
  const decodedImageCache = new Map();

  function trimDecodedImageCache() {
    if (decodedImageCache.size <= IMAGE_CACHE_MAX) return;
    for (const [k, entry] of decodedImageCache) {
      if (decodedImageCache.size <= IMAGE_CACHE_MAX) break;
      if (entry.img && entry.img.isConnected) continue;
      if (entry.img) {
        entry.img.removeAttribute('src');
      }
      decodedImageCache.delete(k);
    }
  }

  function getOrLoadImageEntry(url) {
    if (!url || typeof document === 'undefined') return null;
    if (decodedImageCache.has(url)) {
      const existing = decodedImageCache.get(url);
      decodedImageCache.delete(url);
      if (existing.status !== 'error') {
        decodedImageCache.set(url, existing);
        return existing;
      }
    }

    const img = document.createElement('img');
    img.decoding = 'sync';

    let settle;
    let settled = false;
    const entry = {
      url,
      img,
      status: 'loading',
      promise: null
    };

    const finish = ok => {
      if (settled) return;
      settled = true;
      entry.status = ok ? 'ready' : 'error';
      if (!ok && decodedImageCache.get(url) === entry) {
        decodedImageCache.delete(url);
      }
      if (settle) settle(ok);
    };

    entry.promise = new Promise(resolve => {
      settle = resolve;
    });

    img.addEventListener('load', () => {
      if (typeof img.decode === 'function') {
        img.decode()
          .then(() => finish(true))
          .catch(() => finish(Boolean(img.complete && img.naturalWidth > 0)));
      } else {
        finish(Boolean(img.complete && img.naturalWidth > 0));
      }
    }, { once: true });

    img.addEventListener('error', () => {
      finish(false);
    }, { once: true });

    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      entry.status = 'ready';
      settled = true;
      entry.promise = Promise.resolve(true);
    }

    decodedImageCache.set(url, entry);
    trimDecodedImageCache();
    return entry;
  }

  function canPreloadImages() {
    if (typeof document === 'undefined') return false;
    if (typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData) {
      return false;
    }
    return true;
  }

  function preloadWordImage(word) {
    if (!word || !canPreloadImages()) return;
    const meta = getMeta(word);
    const pack = getActiveLangPack(word);
    const isThemedClean = (pack.themeId === 'hi' || pack.themeId === 'zh') && pack.hasPack && pack.cleanImg;
    const imgKind = isThemedClean ? 'clean' : (meta.imgKind || (meta.cleanImg ? 'clean' : 'wide'));
    // Strictly preserve PRD §4.3: never preload legacy wide/square/portrait outliers.
    if (imgKind !== 'clean') return;
    const url = pack.imgUrl || resolveImageUrl(word, meta);
    getOrLoadImageEntry(url);
  }

  function createSafeImageFigure(word, meta, options = {}) {
    // options: { mode: 'back' | 'frontHint' | 'cloze', revealAlt: boolean, showCaption: boolean, expandLegacy: boolean, onToggleLegacy }
    const pack = getActiveLangPack(word);
    const isThemedClean = (pack.themeId === 'hi' || pack.themeId === 'zh') && pack.hasPack && pack.cleanImg;
    const imgKind = isThemedClean ? 'clean' : (meta.imgKind || (meta.cleanImg ? 'clean' : 'wide'));
    const isClean = imgKind === 'clean';
    const isWide = imgKind === 'wide';
    const isOutlier = imgKind === 'square' || imgKind === 'portrait';
    const captionText = pack.sceneCaption || meta.sceneCaption;

    if (options.mode === 'cloze') {
      if (!isClean && !(isWide && appState.prefs.showLegacyClozeCrop)) {
        return null;
      }
    }

    if (options.mode === 'frontHint' && isOutlier) {
      return el('p', {
        className: 'hint-note',
        text: 'Older illustration hidden before reveal so it does not spoil the word.'
      });
    }

    if (options.mode === 'back' && isOutlier && !options.expandLegacy) {
      const btnId = `legacyImgToggle-${options.idSuffix || 'card'}`;
      return el('div', { className: 'legacy-disclosure-wrap' }, [
        el('button', {
          type: 'button',
          id: btnId,
          className: 'btn btn-secondary btn-sm',
          'aria-expanded': 'false',
          text: `View older illustration (${imgKind})`,
          onClick: options.onToggleLegacy
        })
      ]);
    }

    const useCrop = isWide && (options.mode === 'back' ? appState.prefs.cropBackLegacy : true);
    const useContain = isOutlier && options.mode === 'back';

    const wrapClass = 'card-image-wrap' + (useCrop ? ' legacy-crop' : '') + (useContain ? ' contain' : '');
    const wrap = el('div', { className: wrapClass });
    const tagNode = useCrop ? el('span', { className: 'img-tag', text: 'Cropped archive art' }) : null;

    const seq = ++appState.renderSeq;
    const fallback = el('div', {
      className: 'img-fallback',
      hidden: true,
      text: 'Illustration unavailable for this entry.'
    });

    const primaryUrl = pack.imgUrl || resolveImageUrl(word, meta);
    const defaultUrl = buildImageUrl(word);

    const mountImageUrl = (url, isFallback) => {
      const entry = getOrLoadImageEntry(url);
      if (!entry) {
        wrap.hidden = true;
        fallback.hidden = false;
        return;
      }
      const img = entry.img;
      img.alt = options.revealAlt ? (captionText || word) : '';
      img.dataset.word = word;
      if (entry.status === 'ready') {
        img.className = 'is-loaded is-instant';
        wrap.hidden = false;
        fallback.hidden = true;
      } else {
        img.className = '';
      }
      wrap.replaceChildren(...(tagNode ? [img, tagNode] : [img]));

      if (entry.status !== 'ready') {
        entry.promise.then(ok => {
          if (seq !== appState.renderSeq || img.dataset.word !== word || !wrap.isConnected) return;
          if (ok) {
            img.classList.add('is-loaded');
            wrap.hidden = false;
            fallback.hidden = true;
            return;
          }
          if (!isFallback && defaultUrl !== primaryUrl) {
            if (isThemedClean && !meta.cleanImg) {
              const fallbackKind = meta.imgKind || 'wide';
              if (fallbackKind === 'wide' && (options.mode !== 'back' || appState.prefs.cropBackLegacy)) {
                wrap.classList.add('legacy-crop');
              } else if (fallbackKind === 'square' || fallbackKind === 'portrait') {
                if (options.mode === 'back') wrap.classList.add('contain');
                else {
                  img.remove();
                  wrap.hidden = true;
                  fallback.hidden = true;
                  return;
                }
              }
            }
            mountImageUrl(defaultUrl, true);
            return;
          }
          img.remove();
          wrap.hidden = true;
          fallback.hidden = false;
        });
      }
    };

    mountImageUrl(primaryUrl, primaryUrl === defaultUrl);

    const figChildren = [wrap, fallback];
    if (options.showCaption && isClean && captionText) {
      figChildren.push(el('figcaption', { className: 'scene-caption', text: captionText }));
    }
    if (isOutlier && options.mode === 'back' && options.expandLegacy) {
      figChildren.push(el('div', { className: 'legacy-disclosure-wrap' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm',
          'aria-expanded': 'true',
          text: 'Hide older illustration',
          onClick: options.onToggleLegacy
        })
      ]));
    }

    return el('figure', { className: 'card-figure' }, figChildren);
  }

  /* ------------------------------------------------------------------ *
   * 12. Speech Synthesis (iOS/WebKit-Safe + ttsText + Rate Control)    *
   * ------------------------------------------------------------------ */

  const NOVELTY_VOICE_NAMES = [
    'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'eddy',
    'flo', 'good news', 'grandma', 'grandpa', 'jester', 'junior', 'kathy',
    'organ', 'ralph', 'reed', 'rocko', 'sandy', 'shelley', 'superstar',
    'trinoids', 'whisper', 'wobble', 'zarvox'
  ];
  const IOS_UNREACHABLE_VOICE_TOKENS = ['enhanced', 'premium', 'siri'];
  const IOS_PREFERRED_VOICE_NAMES = ['samantha', 'karen', 'daniel', 'moira', 'tessa', 'rishi', 'aaron', 'nicky'];

  function matchesVoiceToken(label, tokens) {
    const lower = String(label || '').toLowerCase();
    for (let i = 0; i < tokens.length; i++) {
      if (lower.includes(tokens[i])) return true;
    }
    return false;
  }

  function isWebKitSpeechEngine() {
    if (isIosDevice()) return true;
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    return /AppleWebKit/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/i.test(ua);
  }

  function clearSpeechUiAndTimers() {
    if (appState.speechTimer) {
      clearTimeout(appState.speechTimer);
      appState.speechTimer = null;
    }
    if (appState.speechWatchdog) {
      clearTimeout(appState.speechWatchdog);
      appState.speechWatchdog = null;
    }
    if (appState.speechRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(appState.speechRafId);
    }
    appState.speechRafId = null;
    if (appState.activeWordSpans && appState.activeSpokenWordIdx >= 0) {
      const prev = appState.activeWordSpans[appState.activeSpokenWordIdx];
      if (prev) prev.classList.remove('is-spoken-word');
    }
    appState.activeWordSpans = null;
    appState.activeSpokenWordIdx = -1;
    if (appState.speechActiveBtn) {
      appState.speechActiveBtn.classList.remove('is-speaking');
      appState.speechActiveBtn = null;
    }
  }

  function setSpeakingButton(btn) {
    if (appState.speechActiveBtn && appState.speechActiveBtn !== btn) {
      appState.speechActiveBtn.classList.remove('is-speaking');
    }
    appState.speechActiveBtn = btn || null;
    if (btn && btn.isConnected) {
      btn.classList.add('is-speaking');
    }
  }

  function refreshSpeechVoices() {
    if (!appState.speechAvailable) return [];
    try {
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length > 0) {
        appState.voices = list;
      }
      return appState.voices;
    } catch (_err) {
      return appState.voices || [];
    }
  }

  function pickPreferredVoice(targetLang) {
    if (appState.speechAvoidVoiceProp) return null;
    const voices = (appState.voices && appState.voices.length > 0) ? appState.voices : refreshSpeechVoices();
    if (!voices || voices.length === 0) return null;

    const normLang = String(targetLang || 'en-US').replace(/_/g, '-').toLowerCase();
    const baseLang = normLang.split('-')[0];
    const ios = isIosDevice();

    const cleanVoices = voices.filter(v => {
      if (!v || !v.lang) return false;
      const label = `${v.name || ''} ${v.voiceURI || ''}`;
      if (matchesVoiceToken(label, NOVELTY_VOICE_NAMES)) return false;
      if (ios) {
        if (v.localService === false) return false;
        if (matchesVoiceToken(label, IOS_UNREACHABLE_VOICE_TOKENS)) return false;
      }
      return true;
    });

    const norm = v => String(v.lang || '').replace(/_/g, '-').toLowerCase();
    const exact = cleanVoices.filter(v => norm(v) === normLang);
    const sameBase = cleanVoices.filter(v => norm(v).startsWith(`${baseLang}-`) || norm(v) === baseLang);

    if (ios) {
      // On iOS Safari & Chrome (WKWebView), pre-installed Compact voices like Samantha are reliable;
      // if none match cleanly, return null so AVSpeechSynthesizer resolves utt.lang natively.
      for (let i = 0; i < IOS_PREFERRED_VOICE_NAMES.length; i++) {
        const wanted = IOS_PREFERRED_VOICE_NAMES[i];
        const hit = exact.find(v => String(v.name || '').toLowerCase().includes(wanted));
        if (hit) return hit;
      }
      const defExact = exact.find(v => v.default);
      if (defExact) return defExact;
      if (exact.length > 0) return exact[0];
      for (let i = 0; i < IOS_PREFERRED_VOICE_NAMES.length; i++) {
        const wanted = IOS_PREFERRED_VOICE_NAMES[i];
        const hit = sameBase.find(v => String(v.name || '').toLowerCase().includes(wanted));
        if (hit) return hit;
      }
      return null;
    }

    return exact.find(v => v.default && v.localService !== false)
      || exact.find(v => v.default)
      || exact.find(v => v.localService !== false)
      || exact[0]
      || sameBase.find(v => v.default)
      || sameBase.find(v => v.localService !== false)
      || sameBase[0]
      || null;
  }

  const WORD_AUDIO_VERSION = 'v4';
  const COLLOC_AUDIO_VERSION = 'v1';
  const SENTENCE_AUDIO_VERSION = 'v2';

  function getWordAudioUrl(word) {
    return `audio/words/${encodeURIComponent(String(word).normalize('NFC'))}.mp3?v=${WORD_AUDIO_VERSION}`;
  }

  function getCollocationAudioUrl(word) {
    return `audio/collocations/${encodeURIComponent(String(word).normalize('NFC'))}.mp3?v=${COLLOC_AUDIO_VERSION}`;
  }

  function getSentenceAudioUrl(track, word) {
    const safeTrack = encodeURIComponent(String(track || 'global'));
    return `audio/sentences/${safeTrack}/${encodeURIComponent(String(word).normalize('NFC'))}.mp3?v=${SENTENCE_AUDIO_VERSION}`;
  }

  function loadSentenceTimings() {
    if (appState.sentenceTimings) return Promise.resolve(appState.sentenceTimings);
    if (appState.sentenceTimingsPromise) return appState.sentenceTimingsPromise;
    if (typeof fetch !== 'function' || (typeof location !== 'undefined' && location.protocol === 'file:')) {
      return Promise.resolve(null);
    }
    appState.sentenceTimingsPromise = fetch(`audio/sentences/timings.json?v=${SENTENCE_AUDIO_VERSION}`)
      .then(resp => (resp && resp.ok ? resp.json() : null))
      .then(data => {
        if (data && typeof data === 'object') {
          appState.sentenceTimings = data;
          return data;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        appState.sentenceTimingsPromise = null;
      });
    return appState.sentenceTimingsPromise;
  }

  function getWordAudioElement() {
    if (!appState.audioAvailable) return null;
    if (!appState.audioEl) {
      const audio = new window.Audio();
      audio.preload = 'auto';
      audio.playsInline = true;
      try {
        audio.setAttribute('playsinline', '');
      } catch (_err) {
        // Ignore attribute errors on mocked Audio constructors
      }
      appState.audioEl = audio;
    }
    return appState.audioEl;
  }

  function stopAudioElement() {
    const audio = appState.audioEl;
    if (!audio) return;
    try {
      audio.onplay = null;
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      if (!audio.paused) audio.pause();
      if (audio.readyState > 0) {
        audio.currentTime = 0;
      }
    } catch (_err) {
      // Ignore audio pause/seek errors
    }
  }

  function initSpeech() {
    appState.audioAvailable = typeof window !== 'undefined' && typeof window.Audio === 'function';
    appState.speechAvailable = typeof window !== 'undefined'
      && Boolean(window.speechSynthesis && typeof window.speechSynthesis.speak === 'function')
      && typeof window.SpeechSynthesisUtterance !== 'undefined';
    try {
      window.addEventListener('pagehide', stopSpeech);
    } catch (_err) {
      // Ignore listener errors
    }
    if (!appState.speechAvailable) return;
    const loadVoices = () => {
      refreshSpeechVoices();
    };
    loadVoices();
    try {
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    } catch (_err) {
      // Older engines may lack addEventListener on speechSynthesis
    }
  }

  function stopSpeech() {
    appState.speechSeq += 1;
    clearSpeechUiAndTimers();
    stopAudioElement();
    appState.activeUtterance = null;
    if (!appState.speechAvailable) return;
    try {
      const synth = window.speechSynthesis;
      // Avoid calling cancel() when already idle: on iOS WebKit (Safari & Chrome on iPhone),
      // an unnecessary cancel() can asynchronously swallow a subsequent speak() call.
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
    } catch (_err) {
      // Ignore cancel errors
    }
  }

  function speakText(text, rate = 1.0, onError, opts = {}) {
    const triggerBtn = (opts && opts.triggerBtn) || appState.lastAudioTriggerBtn || null;
    appState.lastAudioTriggerBtn = null;
    const cleanText = text ? String(text).trim() : '';
    if (!appState.speechAvailable || !cleanText) return;

    const synth = window.speechSynthesis;
    const seq = ++appState.speechSeq;
    clearSpeechUiAndTimers();
    stopAudioElement();
    appState.activeUtterance = null;

    const targetLang = appState.prefs.voiceLang || 'en-US';
    const clampedRate = clamp(rate, 0.7, 1.2);
    const isAuto = Boolean(opts && opts.auto);

    const handleFailure = errCode => {
      if (seq !== appState.speechSeq) return;
      if (typeof onError === 'function') {
        onError(errCode);
      } else if (!isAuto) {
        showToast(
          isIosDevice()
            ? 'Audio could not play — check iPhone Silent Mode and volume.'
            : 'Audio playback failed in this browser.'
        );
      }
    };

    const dispatchSpeak = (allowVoice, isRetry) => {
      if (seq !== appState.speechSeq) return;
      try {
        const utt = new SpeechSynthesisUtterance(cleanText);
        utt.lang = targetLang;
        utt.rate = clampedRate;
        utt.pitch = 1.0;
        utt.volume = 1.0;

        const chosenVoice = allowVoice ? pickPreferredVoice(targetLang) : null;
        if (chosenVoice) {
          utt.voice = chosenVoice;
        }

        let started = false;
        let settled = false;
        // Retain a strong reference while active so WebKit does not GC the utterance before events fire.
        appState.activeUtterance = utt;

        utt.onstart = () => {
          if (seq !== appState.speechSeq) return;
          started = true;
          appState.speechUnlocked = true;
          if (appState.speechWatchdog) {
            clearTimeout(appState.speechWatchdog);
            appState.speechWatchdog = null;
          }
          setSpeakingButton(triggerBtn);
        };

        utt.onend = () => {
          if (seq !== appState.speechSeq) return;
          settled = true;
          clearSpeechUiAndTimers();
          if (appState.activeUtterance === utt) appState.activeUtterance = null;
        };

        utt.onerror = event => {
          if (seq !== appState.speechSeq) return;
          settled = true;
          clearSpeechUiAndTimers();
          if (appState.activeUtterance === utt) appState.activeUtterance = null;
          const errCode = String((event && event.error) || '').toLowerCase();
          if (errCode === 'canceled' || errCode === 'interrupted') return;
          if (isAuto && (errCode === 'not-allowed' || errCode === 'audio-busy')) return;
          // If an explicit voice object failed (common in iOS WKWebView), retry once using utt.lang only.
          if (!isRetry && chosenVoice) {
            appState.speechAvoidVoiceProp = true;
            dispatchSpeak(false, true);
            return;
          }
          handleFailure(errCode);
        };

        // If an explicitly assigned voice silently stalls without firing onstart/onerror on iOS WebKit,
        // fall back automatically to native lang-only voice resolution.
        if (chosenVoice && !isRetry) {
          appState.speechWatchdog = setTimeout(() => {
            appState.speechWatchdog = null;
            if (seq !== appState.speechSeq || started || settled) return;
            if (synth.speaking) return;
            appState.speechAvoidVoiceProp = true;
            try {
              if (synth.pending) synth.cancel();
            } catch (_err) {
              // Ignore cancel errors during fallback
            }
            dispatchSpeak(false, true);
          }, 650);
        }

        if (synth.paused) {
          try {
            synth.resume();
          } catch (_err) {
            // Ignore resume errors
          }
        }
        synth.speak(utt);
        if (synth.paused) {
          try {
            synth.resume();
          } catch (_err) {
            // Ignore post-speak resume errors
          }
        }
      } catch (_err) {
        clearSpeechUiAndTimers();
        appState.activeUtterance = null;
        handleFailure('exception');
      }
    };

    try {
      const wasBusy = Boolean(synth.speaking || synth.pending);
      if (wasBusy) {
        synth.cancel();
        if (isWebKitSpeechEngine()) {
          // Give WebKit's async cancel() a brief gap so it does not wipe out the newly queued utterance.
          appState.speechTimer = setTimeout(() => {
            appState.speechTimer = null;
            dispatchSpeak(true, false);
          }, 60);
          return;
        }
      }
      dispatchSpeak(true, false);
    } catch (_err) {
      clearSpeechUiAndTimers();
      handleFailure('exception');
    }
  }

  function startKaraokeSync(audio, seq, spans, timingArr) {
    if (!audio || !spans || !timingArr || timingArr.length !== 2 * spans.length) return;
    if (typeof requestAnimationFrame !== 'function') return;
    if (appState.speechRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(appState.speechRafId);
      appState.speechRafId = null;
    }
    appState.activeWordSpans = spans;
    appState.activeSpokenWordIdx = -1;
    const wordCount = spans.length;
    const tick = () => {
      if (seq !== appState.speechSeq || !audio || audio.paused || audio.ended) {
        appState.speechRafId = null;
        return;
      }
      const curCs = Math.round((audio.currentTime || 0) * 100);
      let activeIdx = -1;
      for (let i = 0; i < wordCount; i++) {
        const startCs = timingArr[i * 2];
        const endCs = timingArr[i * 2 + 1];
        if (curCs >= startCs && curCs <= endCs) {
          activeIdx = i;
          break;
        }
        if (curCs < startCs) {
          // Highlight upcoming word slightly only inside tiny inter-word gap
          if (i > 0 && curCs >= timingArr[(i - 1) * 2]) activeIdx = i - 1;
          break;
        }
      }
      if (activeIdx !== appState.activeSpokenWordIdx) {
        if (appState.activeSpokenWordIdx >= 0 && spans[appState.activeSpokenWordIdx]) {
          spans[appState.activeSpokenWordIdx].classList.remove('is-spoken-word');
        }
        if (activeIdx >= 0 && spans[activeIdx] && spans[activeIdx].isConnected) {
          spans[activeIdx].classList.add('is-spoken-word');
        }
        appState.activeSpokenWordIdx = activeIdx;
      }
      appState.speechRafId = requestAnimationFrame(tick);
    };
    appState.speechRafId = requestAnimationFrame(tick);
  }

  function playAudioClip(url, fallbackText, slow = false, onError, opts = {}) {
    const triggerBtn = (opts && opts.triggerBtn) || appState.lastAudioTriggerBtn || null;
    appState.lastAudioTriggerBtn = null;
    const rate = clamp(slow ? appState.prefs.slowRate : 1.0, 0.65, 1.2);
    const isAuto = Boolean(opts && opts.auto);
    const fallbackToSpeech = () => {
      if (appState.speechAvailable && fallbackText) {
        speakText(fallbackText, rate, onError, { ...opts, triggerBtn });
      } else if (typeof onError === 'function') {
        onError('audio-error');
      } else if (!isAuto) {
        showToast('Audio could not play in this browser.');
      }
    };

    const audio = getWordAudioElement();
    if (!audio || !url) {
      fallbackToSpeech();
      return -1;
    }

    // Cancel any active speech/audio before starting the new clip
    stopSpeech();
    const seq = ++appState.speechSeq;

    try {
      audio.src = url;
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
      if ('preservesPitch' in audio) audio.preservesPitch = true;
      if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;

      let fellBack = false;
      const triggerFallback = () => {
        if (fellBack || seq !== appState.speechSeq) return;
        fellBack = true;
        clearSpeechUiAndTimers();
        fallbackToSpeech();
      };

      const startSyncIfAvailable = () => {
        if (opts && opts.timingWordSpans && opts.timingArray) {
          startKaraokeSync(audio, seq, opts.timingWordSpans, opts.timingArray);
        }
      };

      audio.onplay = () => {
        if (seq !== appState.speechSeq) return;
        appState.speechUnlocked = true;
        setSpeakingButton(triggerBtn);
        startSyncIfAvailable();
      };
      audio.onplaying = audio.onplay;
      audio.onended = () => {
        if (seq !== appState.speechSeq) return;
        clearSpeechUiAndTimers();
      };
      audio.onerror = () => {
        triggerFallback();
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(err => {
          if (seq !== appState.speechSeq) return;
          const name = err && err.name ? String(err.name) : '';
          if (name === 'AbortError') return;
          if (isAuto && name === 'NotAllowedError') return;
          triggerFallback();
        });
      }
      return seq;
    } catch (_err) {
      fallbackToSpeech();
      return -1;
    }
  }

  function speakWord(word, slow = false, onError, opts = {}) {
    const meta = getMeta(word);
    return playAudioClip(
      word ? getWordAudioUrl(word) : '',
      meta.ttsText || word,
      slow,
      onError,
      opts
    );
  }

  function speakCollocation(word, slow = false, onError, opts = {}) {
    const meta = getMeta(word);
    if (!meta.collocation) return -1;
    return playAudioClip(
      getCollocationAudioUrl(word),
      meta.collocation,
      slow,
      onError,
      opts
    );
  }

  function speakSentence(word, track, sentenceText, slow = false, onError, opts = {}) {
    const safeTrack = track || 'global';
    const sentenceEl = opts && opts.sentenceEl ? opts.sentenceEl : null;
    const spans = sentenceEl ? Array.from(sentenceEl.querySelectorAll('.spoken-word')) : null;
    const nfcWord = String(word || '').normalize('NFC');
    const cachedArr = (
      appState.sentenceTimings
      && hasOwn(appState.sentenceTimings, safeTrack)
      && hasOwn(appState.sentenceTimings[safeTrack], nfcWord)
    ) ? appState.sentenceTimings[safeTrack][nfcWord] : null;

    const clipOpts = { ...opts };
    if (spans && spans.length > 0 && Array.isArray(cachedArr) && cachedArr.length === 2 * spans.length) {
      clipOpts.timingWordSpans = spans;
      clipOpts.timingArray = cachedArr;
    }

    const seq = playAudioClip(
      word ? getSentenceAudioUrl(safeTrack, word) : '',
      sentenceText,
      slow,
      onError,
      clipOpts
    );

    if (!cachedArr && seq > 0 && spans && spans.length > 0) {
      loadSentenceTimings().then(data => {
        if (seq !== appState.speechSeq || !data) return;
        const arr = (hasOwn(data, safeTrack) && hasOwn(data[safeTrack], nfcWord))
          ? data[safeTrack][nfcWord]
          : null;
        if (Array.isArray(arr) && arr.length === 2 * spans.length && appState.audioEl && !appState.audioEl.paused) {
          startKaraokeSync(appState.audioEl, seq, spans, arr);
        }
      });
    }
    return seq;
  }

  function createSpeakerSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const poly = document.createElementNS(ns, 'polygon');
    poly.setAttribute('points', '11 5 6 9 2 9 2 15 6 15 11 19 11 5');
    const p1 = document.createElementNS(ns, 'path');
    p1.setAttribute('d', 'M15.54 8.46a5 5 0 0 1 0 7.07');
    const p2 = document.createElementNS(ns, 'path');
    p2.setAttribute('d', 'M19.07 4.93a10 10 0 0 1 0 14.14');
    svg.appendChild(poly);
    svg.appendChild(p1);
    svg.appendChild(p2);
    return svg;
  }

  function createAudioBtn(label, handler, small = false, ariaLabel = null, withIcon = true, speechOnly = false) {
    const available = speechOnly ? appState.speechAvailable : (appState.audioAvailable || appState.speechAvailable);
    const accessible = ariaLabel || label;
    const children = available
      ? (withIcon ? [createSpeakerSvg(), document.createTextNode(label)] : [document.createTextNode(label)])
      : [document.createTextNode('Audio unavailable')];
    return el('button', {
      type: 'button',
      className: 'audio-btn' + (small ? ' audio-btn-sm' : ''),
      disabled: !available,
      title: available ? accessible : 'Audio unavailable in this browser',
      'aria-label': available ? accessible : 'Audio unavailable',
      onClick: e => {
        appState.lastAudioTriggerBtn = e && e.currentTarget ? e.currentTarget : null;
        try {
          if (typeof handler === 'function') handler(e);
        } finally {
          appState.lastAudioTriggerBtn = null;
        }
      }
    }, children);
  }

  function createCollocationAudioChip(word, collocation) {
    const available = appState.audioAvailable || appState.speechAvailable;
    const label = `Play common phrase: ${collocation} (Shift+click for slow)`;
    return el('button', {
      type: 'button',
      className: 'colloc-chip colloc-audio-btn',
      disabled: !available,
      title: available ? label : 'Audio unavailable in this browser',
      'aria-label': available ? label : 'Audio unavailable',
      onClick: e => {
        appState.lastAudioTriggerBtn = e && e.currentTarget ? e.currentTarget : null;
        try {
          speakCollocation(word, Boolean(e && e.shiftKey));
        } finally {
          appState.lastAudioTriggerBtn = null;
        }
      }
    }, [createSpeakerSvg(), document.createTextNode(collocation)]);
  }

  /* ------------------------------------------------------------------ *
   * 12B. Deep Linking, URL Sync & Copy Link Controls                   *
   * ------------------------------------------------------------------ */

  const MODE_TO_URL = Object.freeze({
    flashcard: 'cards',
    cloze: 'quiz',
    sprint: 'sprint',
    about: 'about'
  });

  const URL_TO_MODE = Object.freeze({
    cards: 'flashcard',
    flashcard: 'flashcard',
    quiz: 'cloze',
    cloze: 'cloze',
    sprint: 'sprint',
    about: 'about'
  });

  const VALID_QUIZ_FORMATS = new Set(['choose', 'type', 'dictation']);
  const ABOUT_SECTION_IDS = Object.freeze({
    modes: 'aboutModes',
    decks: 'aboutWordlists',
    wordlists: 'aboutWordlists',
    language: 'aboutLanguage',
    progress: 'aboutProgress',
    shortcuts: 'aboutShortcuts'
  });

  function resolveWordParam(raw) {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim().replace(/\s+/g, ' ');
    if (!trimmed) return null;
    if (dataset.wordSet.has(trimmed)) return trimmed;
    const low = trimmed.toLowerCase();
    if (dataset.wordSet.has(low)) return low;
    const folded = foldVi(trimmed);
    for (let i = 0; i < dataset.words.length; i++) {
      const w = dataset.words[i];
      if (foldVi(w) === folded) return w;
    }
    for (const [legacyKey, corrected] of Object.entries(SPELLING_CORRECTIONS)) {
      if (foldVi(corrected) === folded && dataset.wordSet.has(legacyKey)) return legacyKey;
    }
    return null;
  }

  function parseDeepLink(searchStr = '', hashStr = '') {
    const out = {
      hasAny: false,
      mode: null,
      word: null,
      rawWord: null,
      deck: null,
      filter: null,
      format: null,
      theme: null,
      section: null
    };

    const params = new URLSearchParams(typeof searchStr === 'string' ? searchStr : '');
    const cleanHash = typeof hashStr === 'string' ? hashStr.replace(/^#\/?/, '').trim() : '';

    // Allow hash-style deep links as fallback (e.g. #word=abstemious, #word/abstemious, #sprint, #abstemious)
    if (cleanHash) {
      if (cleanHash.includes('=')) {
        const hp = new URLSearchParams(cleanHash);
        hp.forEach((v, k) => {
          if (!params.has(k)) params.set(k, v);
        });
      } else if (cleanHash.startsWith('word/')) {
        if (!params.has('word')) {
          try {
            params.set('word', decodeURIComponent(cleanHash.slice(5)));
          } catch (_err) {
            params.set('word', cleanHash.slice(5));
          }
        }
      } else if (hasOwn(URL_TO_MODE, cleanHash.toLowerCase())) {
        if (!params.has('mode')) params.set('mode', cleanHash.toLowerCase());
      } else if (!params.has('word')) {
        let decodedHash = cleanHash;
        try {
          decodedHash = decodeURIComponent(cleanHash);
        } catch (_err) {
          decodedHash = cleanHash;
        }
        if (resolveWordParam(decodedHash)) {
          params.set('word', decodedHash);
        }
      }
    }

    const modeRaw = (params.get('mode') || '').trim().toLowerCase();
    if (modeRaw && hasOwn(URL_TO_MODE, modeRaw)) {
      out.mode = URL_TO_MODE[modeRaw];
      out.hasAny = true;
    }

    const wordParam = params.get('word');
    if (typeof wordParam === 'string' && wordParam.trim()) {
      out.rawWord = wordParam.trim();
      out.word = resolveWordParam(out.rawWord);
      out.hasAny = true;
    }

    const deckRaw = (params.get('deck') || params.get('wordlist') || '').trim();
    if (deckRaw) {
      if (deckRaw === 'all' || isValidWordlistId(deckRaw)) {
        out.deck = deckRaw;
        out.hasAny = true;
      }
    }

    const filterRaw = (params.get('filter') || '').trim();
    if (filterRaw && VALID_FILTERS.has(filterRaw)) {
      out.filter = filterRaw;
      out.hasAny = true;
    }

    const formatRaw = (params.get('format') || '').trim().toLowerCase();
    if (formatRaw && VALID_QUIZ_FORMATS.has(formatRaw)) {
      out.format = formatRaw;
      out.hasAny = true;
    }

    const themeRaw = (params.get('theme') || '').trim().toLowerCase();
    if (themeRaw && VALID_CULTURAL_THEMES.has(themeRaw)) {
      out.theme = themeRaw;
      out.hasAny = true;
    }

    const sectionRaw = (params.get('section') || '').trim().toLowerCase();
    if (sectionRaw && hasOwn(ABOUT_SECTION_IDS, sectionRaw)) {
      out.section = sectionRaw;
      out.hasAny = true;
    }

    return out;
  }

  function buildDeepLinkUrl(overrides = {}) {
    const baseHref = typeof overrides.baseUrl === 'string' && overrides.baseUrl
      ? overrides.baseUrl
      : (typeof window !== 'undefined' && window.location
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://hetmasteener.github.io/vocabcards/');

    const mode = overrides.mode !== undefined ? overrides.mode : appState.prefs.studyMode;
    const deck = overrides.deck !== undefined ? overrides.deck : appState.prefs.activeWordlist;
    const filter = overrides.filter !== undefined ? overrides.filter : appState.prefs.activeFilter;
    const theme = overrides.theme !== undefined ? overrides.theme : appState.prefs.culturalTheme;
    const format = overrides.format !== undefined ? overrides.format : getQuizFormat();
    const section = overrides.section !== undefined ? overrides.section : (mode === 'about' ? appState.activeAboutSection : null);

    let word = overrides.word;
    if (word === undefined && !overrides.omitWord) {
      if (mode === 'flashcard' && !appState.deckComplete && appState.queue.length > 0) {
        word = appState.queue[clamp(appState.idx, 0, appState.queue.length - 1)] || null;
      } else if (mode === 'cloze' && appState.clozeAnswered && appState.clozeWord) {
        // Keep Context Quiz URL spoiler-free until answered
        word = appState.clozeWord;
      }
    }

    const params = new URLSearchParams();
    if (mode && mode !== 'flashcard' && hasOwn(MODE_TO_URL, mode)) {
      params.set('mode', MODE_TO_URL[mode]);
    }
    if (word) {
      params.set('word', word);
    }
    if (deck && deck !== 'all' && !overrides.omitDeck) {
      params.set('deck', deck);
    }
    if (!overrides.wordOnly && (mode === 'flashcard' || mode === 'cloze') && filter && filter !== 'all') {
      params.set('filter', filter);
    }
    if (mode === 'cloze' && format && format !== 'choose' && VALID_QUIZ_FORMATS.has(format)) {
      params.set('format', format);
    }
    if (theme && theme !== 'vi' && VALID_CULTURAL_THEMES.has(theme)) {
      params.set('theme', theme);
    }
    if (mode === 'about' && section && hasOwn(ABOUT_SECTION_IDS, section)) {
      params.set('section', section);
    }

    const qs = params.toString();
    return qs ? `${baseHref}?${qs}` : baseHref;
  }

  function syncUrlState(opts = {}) {
    if (appState.suppressUrlSync) return;
    if (typeof window === 'undefined' || !window.history || !window.location) return;
    if (window.location.protocol === 'file:') return;
    try {
      const overrides = { omitWord: true, ...(opts.overrides || {}) };
      const nextUrl = buildDeepLinkUrl(overrides);
      if (nextUrl === window.location.href) return;
      if (opts.push && typeof window.history.pushState === 'function') {
        window.history.pushState({ mode: appState.prefs.studyMode }, '', nextUrl);
      } else if (typeof window.history.replaceState === 'function') {
        window.history.replaceState({ mode: appState.prefs.studyMode }, '', nextUrl);
      }
    } catch (_err) {
      // Ignore history API errors in restricted webviews
    }
  }

  function scrollToAboutSection(sectionKey) {
    if (!sectionKey || !hasOwn(ABOUT_SECTION_IDS, sectionKey) || typeof document === 'undefined') return;
    const targetId = ABOUT_SECTION_IDS[sectionKey];
    const runScroll = () => {
      const target = document.getElementById(targetId);
      if (target && typeof target.scrollIntoView === 'function') {
        const reduceMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(runScroll);
    } else {
      runScroll();
    }
  }

  function applyDeepLink(link, opts = {}) {
    if (!link) return false;
    const prevSuppress = appState.suppressUrlSync;
    appState.suppressUrlSync = true;
    try {
      if (link.theme && VALID_CULTURAL_THEMES.has(link.theme)) {
        appState.prefs.culturalTheme = link.theme;
      }

      if (link.deck) {
        const prevWl = appState.prefs.activeWordlist;
        appState.prefs.activeWordlist = link.deck;
        if (prevWl !== link.deck) {
          appState.sprint = null;
          appState.clozeWord = null;
          appState.clozePromptObj = null;
        }
      }

      if (link.filter && VALID_FILTERS.has(link.filter)) {
        if (link.filter === 'themePack' && !isPreviewPackTheme(appState.prefs.culturalTheme)) {
          appState.prefs.activeFilter = 'all';
        } else {
          appState.prefs.activeFilter = link.filter;
        }
      }

      if (link.format && VALID_QUIZ_FORMATS.has(link.format)) {
        const fmtEl = document.getElementById('quizFormat');
        if (fmtEl) fmtEl.value = link.format;
      }

      let targetMode = link.mode || (link.word ? 'flashcard' : (opts.fromPopstate ? 'flashcard' : appState.prefs.studyMode));
      if (!VALID_MODES.has(targetMode)) targetMode = 'flashcard';
      appState.activeAboutSection = targetMode === 'about' ? (link.section || null) : null;

      appState.usingShuffle = false;
      appState.flipped = false;
      appState.hintUsed = false;
      appState.hintOpen = false;
      appState.viRevealed = false;
      appState.legacyBackExpanded = false;

      if (link.word) {
        if (appState.prefs.activeWordlist !== 'all' && !getScopedWordSet().has(link.word)) {
          appState.prefs.activeWordlist = 'all';
        }
        rebuildQueue(true);
        if (!appState.queue.includes(link.word)) {
          appState.prefs.activeFilter = 'all';
          rebuildQueue(false, link.word);
        } else {
          appState.idx = appState.queue.indexOf(link.word);
          appState.deckComplete = false;
        }
        if (targetMode === 'cloze') {
          prepareClozeQuestion(link.word, false);
        }
      } else {
        rebuildQueue(true);
        if (targetMode === 'cloze') {
          prepareClozeQuestion(pickNextClozeWord(), false);
        }
      }

      savePrefs();
      updateFilterCounts();
      syncSettingsControls();
      setMode(targetMode, { skipUrlSync: true });

      if (targetMode === 'about' && link.section) {
        scrollToAboutSection(link.section);
      }

      if (link.rawWord && !link.word && typeof document !== 'undefined') {
        showToast(`Word “${link.rawWord}” was not found in this lexicon.`);
      }
      return true;
    } finally {
      appState.suppressUrlSync = prevSuppress;
    }
  }

  function createLinkSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const p1 = document.createElementNS(ns, 'path');
    p1.setAttribute('d', 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71');
    const p2 = document.createElementNS(ns, 'path');
    p2.setAttribute('d', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71');
    svg.appendChild(p1);
    svg.appendChild(p2);
    return svg;
  }

  function copyTextToClipboard(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => copyTextFallback(text));
    }
    return Promise.resolve(copyTextFallback(text));
  }

  function copyTextFallback(text) {
    if (typeof document === 'undefined' || !document.body) return false;
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      ta.remove();
      return Boolean(ok);
    } catch (_err) {
      return false;
    }
  }

  function createCopyLinkBtn(word, opts = {}) {
    const displayWord = getDisplayWord(word);
    const labelText = opts.label || 'Copy link';
    const labelNode = el('span', { text: labelText });
    const btn = el('button', {
      type: 'button',
      className: 'copy-link-btn',
      title: `Copy direct link to “${displayWord}”`,
      'aria-label': `Copy direct link to ${displayWord}`,
      onClick: () => {
        const deckKeep = appState.prefs.activeWordlist !== 'all' && getScopedWordSet().has(word)
          ? appState.prefs.activeWordlist
          : 'all';
        const url = buildDeepLinkUrl({
          mode: opts.mode || 'flashcard',
          word,
          deck: deckKeep,
          wordOnly: true
        });
        copyTextToClipboard(url).then(ok => {
          if (ok) {
            btn.classList.add('is-copied');
            labelNode.textContent = 'Copied';
            showToast(`Link copied for “${displayWord}”.`);
            announce(`Copied direct link for ${displayWord}.`);
            setTimeout(() => {
              if (btn.isConnected) {
                btn.classList.remove('is-copied');
                labelNode.textContent = labelText;
              }
            }, 1800);
          } else {
            showToast('Could not copy link automatically — copy it from the address bar.');
          }
        });
      }
    }, [createLinkSvg(), labelNode]);
    return btn;
  }

  /* ------------------------------------------------------------------ *
   * 13. Queue, Filters & advanceAfterGrade (Zero-Skip Fix)             *
   * ------------------------------------------------------------------ */

  function computeFilterCounts(now = Date.now(), wordsOverride = null) {
    const words = Array.isArray(wordsOverride) ? wordsOverride : getScopedWords();
    let due = 0;
    let newCount = 0;
    let mastered = 0;
    let illustrated = 0;
    let themePack = 0;
    const activeTheme = appState.prefs.culturalTheme;
    const previewActive = isPreviewPackTheme(activeTheme);
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const c = getCard(w);
      if (c.state === 'new') newCount += 1;
      if (isDueOrLearning(c, now)) due += 1;
      if (isMastered(c)) mastered += 1;
      if (getMeta(w).cleanImg) illustrated += 1;
      if (previewActive && getThemePackEntry(w, activeTheme)) themePack += 1;
    }
    return { all: words.length, due, new: newCount, mastered, illustrated, themePack };
  }

  function getFilteredWords(filter = appState.prefs.activeFilter, now = Date.now()) {
    const words = getScopedWords();
    const list = [];
    const activeTheme = appState.prefs.culturalTheme;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const c = getCard(w);
      if (filter === 'all') list.push(w);
      else if (filter === 'due' && isDueOrLearning(c, now)) list.push(w);
      else if (filter === 'new' && c.state === 'new') list.push(w);
      else if (filter === 'mastered' && isMastered(c)) list.push(w);
      else if (filter === 'illustrated' && getMeta(w).cleanImg) list.push(w);
      else if (filter === 'themePack' && isPreviewPackTheme(activeTheme) && getThemePackEntry(w, activeTheme)) list.push(w);
    }
    return list;
  }

  function orderWordList(list) {
    if (appState.prefs.orderMode === 'smart') {
      return buildSmartOrder(list, appState.sessionOrderSeed);
    }
    return list.slice();
  }

  function rebuildQueue(resetIndex = true, keepCurrentWord = null) {
    const filtered = getFilteredWords(appState.prefs.activeFilter);
    const activeTheme = appState.prefs.culturalTheme;
    let ordered;
    if (appState.usingShuffle) {
      const rng = mulberry32(fnv1a32(`shuf:${appState.shuffleSeed}:${appState.prefs.activeWordlist}:${appState.prefs.activeFilter}`));
      ordered = shuffleDeterministic(filtered, rng);
    } else if (isPreviewPackTheme(activeTheme)) {
      const packWords = [];
      const otherWords = [];
      for (let i = 0; i < filtered.length; i++) {
        const w = filtered[i];
        if (getThemePackEntry(w, activeTheme)) packWords.push(w);
        else otherWords.push(w);
      }
      ordered = [...orderWordList(packWords), ...orderWordList(otherWords)];
    } else {
      ordered = orderWordList(filtered);
    }
    appState.queue = ordered;
    appState.deckComplete = ordered.length === 0;
    if (keepCurrentWord) {
      const pos = ordered.indexOf(keepCurrentWord);
      appState.idx = pos >= 0 ? pos : 0;
    } else if (resetIndex) {
      appState.idx = 0;
    } else {
      appState.idx = ordered.length > 0 ? clamp(appState.idx, 0, ordered.length - 1) : 0;
    }
  }

  function wordMatchesFilter(w, filter = appState.prefs.activeFilter, now = Date.now()) {
    if (!getScopedWordSet().has(w)) return false;
    if (filter === 'all') return true;
    const c = getCard(w);
    if (filter === 'due') return isDueOrLearning(c, now);
    if (filter === 'new') return c.state === 'new';
    if (filter === 'mastered') return isMastered(c);
    if (filter === 'illustrated') return getMeta(w).cleanImg;
    if (filter === 'themePack') return isPreviewPackTheme() && Boolean(getThemePackEntry(w, appState.prefs.culturalTheme));
    return false;
  }

  function advanceAfterGrade(word, grade = 3) {
    const now = Date.now();
    const oldIdx = appState.idx;

    if (grade === 1) {
      const count = appState.sessionRequeues[word] || 0;
      if (count < 2) {
        appState.sessionRequeues[word] = count + 1;
        const nextQueue = appState.queue.slice();
        if (nextQueue[oldIdx] === word) {
          nextQueue.splice(oldIdx, 1);
        } else {
          const found = nextQueue.indexOf(word);
          if (found >= 0) nextQueue.splice(found, 1);
        }
        if (nextQueue.length === 0) {
          appState.queue = [word];
          appState.idx = 0;
        } else {
          // Implementation choice (not a proven optimum; see Kim & Webb 2022, doi:10.1111/lang.12479): re-queue missed items 3 cards ahead for spaced retry.
          const insertAt = Math.min(nextQueue.length, oldIdx + 3);
          nextQueue.splice(insertAt, 0, word);
          appState.queue = nextQueue;
          appState.idx = clamp(oldIdx, 0, nextQueue.length - 1);
        }
        appState.deckComplete = false;
        showToast(`“${getDisplayWord(word)}” will return in a few cards for another try.`);
        appState.flipped = false;
        appState.hintUsed = false;
        appState.hintOpen = false;
        appState.viRevealed = false;
        appState.legacyBackExpanded = false;
        return;
      }
    }

    const stays = wordMatchesFilter(word, appState.prefs.activeFilter, now);

    if (!stays) {
      appState.queue = appState.queue.filter(w => w !== word);
      if (appState.queue.length === 0) {
        appState.idx = 0;
        appState.deckComplete = true;
      } else {
        // Keep index pointing at the shifted next item (zero skip!)
        appState.idx = clamp(oldIdx, 0, appState.queue.length - 1);
        appState.deckComplete = false;
      }
    } else {
      if (oldIdx + 1 >= appState.queue.length) {
        appState.idx = appState.queue.length > 0 ? appState.queue.length - 1 : 0;
        appState.deckComplete = true;
      } else {
        appState.idx = oldIdx + 1;
        appState.deckComplete = false;
      }
    }

    appState.flipped = false;
    appState.hintUsed = false;
    appState.hintOpen = false;
    appState.viRevealed = false;
    appState.legacyBackExpanded = false;
  }

  /* ------------------------------------------------------------------ *
   * 14. Shared UI Builders (Badges, Meaning Bridge, Grading Bar)       *
   * ------------------------------------------------------------------ */

  function createSrsBadge(card, now = Date.now()) {
    let label = 'New';
    let stateAttr = 'new';
    if (isMastered(card)) {
      label = 'Mastered';
      stateAttr = 'mastered';
    } else if (card.state === 'learning' || card.state === 'relearning') {
      if (card.due > now + LEARN_AHEAD_MS) {
        const days = Math.max(1, Math.round((card.due - now) / DAY_MS));
        label = `Next in ${days}d`;
        stateAttr = 'review';
      } else {
        label = 'Learning';
        stateAttr = card.state;
      }
    } else if (card.state === 'review') {
      if (card.due <= now) {
        label = 'Due today';
        stateAttr = 'due';
      } else {
        const days = Math.max(1, Math.round((card.due - now) / DAY_MS));
        label = `Next in ${days}d`;
        stateAttr = 'review';
      }
    }
    return el('span', { className: 'srs-badge', dataset: { state: stateAttr }, text: label });
  }

  function createToneBadge(tone) {
    const t = (tone === 'positive' || tone === 'negative' || tone === 'neutral') ? tone : 'neutral';
    const label = t === 'positive' ? 'Positive' : (t === 'negative' ? 'Negative' : 'Neutral');
    return el('span', { className: 'tone-badge', dataset: { tone: t }, text: label });
  }

  function createViSection(word, card, context) {
    // context: { isRevealed, isOpen, onToggle, idSuffix }
    if (!context.isRevealed) return null;
    const pack = getActiveLangPack(word);
    if (pack.themeId === 'global') return null;

    if (pack.isPreviewFallback) {
      const packCount = getThemePackWordCount(pack.themeId) || 50;
      return el('div', { className: 'preview-pack-note' }, [
        el('span', {
          className: 'preview-pack-pill',
          text: `Preview deck: full ${pack.englishName} pack on ${packCount} starter cards`
        })
      ]);
    }

    if (!pack.hasPack || !pack.gloss || appState.prefs.viMode === 'off') return null;

    const wrap = el('div', { className: 'vi-section' });
    const panelId = `viPanel-${context.idSuffix}`;

    if (appState.prefs.viMode === 'tap') {
      const btnRow = el('div', { className: 'vi-controls-row' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm vi-reveal-btn',
          'aria-expanded': String(Boolean(context.isOpen)),
          'aria-controls': panelId,
          text: `${context.isOpen ? 'Hide' : 'Show'} ${pack.buttonLabel} · [V]`,
          onClick: context.onToggle
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm vi-pref-btn',
          title: `Show ${pack.englishName} meaning automatically on card backs`,
          'aria-label': `Always show ${pack.englishName} meaning on card backs`,
          text: 'Always show',
          onClick: () => {
            appState.prefs.viMode = 'on';
            savePrefs();
            showToast(`${pack.englishName} meaning will now show automatically on card backs.`);
            renderActiveMode();
          }
        })
      ]);
      wrap.appendChild(btnRow);
    }

    const showBox = appState.prefs.viMode === 'on' || context.isOpen;
    if (showBox) {
      const boxHeader = el('div', { className: 'vi-box-header' }, [
        el('span', { className: 'field-label' }, [
          el('span', { lang: pack.langAttr, text: pack.nativeName }),
          document.createTextNode(` · ${pack.englishName} Meaning`)
        ]),
        appState.prefs.viMode === 'on'
          ? el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-sm vi-pref-btn',
              title: `Hide ${pack.englishName} meaning until you tap to reveal`,
              'aria-label': `Switch ${pack.englishName} meaning to show on tap`,
              text: 'On tap',
              onClick: () => {
                appState.prefs.viMode = 'tap';
                appState.viRevealed = false;
                appState.clozeViShown = false;
                if (appState.sprint) appState.sprint.currentViOpen = false;
                savePrefs();
                showToast(`${pack.englishName} meaning set to show on tap.`);
                renderActiveMode();
              }
            })
          : null
      ]);
      const boxChildren = [
        boxHeader,
        el('p', { className: 'vi-gloss', lang: pack.langAttr, text: pack.gloss })
      ];
      if (pack.tip) {
        boxChildren.push(el('p', { className: 'vi-tip', lang: pack.langAttr, text: pack.tip }));
      }
      wrap.appendChild(el('div', { className: 'vi-box', id: panelId }, boxChildren));
    } else {
      wrap.appendChild(el('div', { id: panelId, hidden: true }));
    }

    // Adaptive nudge when Always show is active and card is maturing
    if (appState.prefs.viMode === 'on' && card.s >= 14 && card.reps >= 3) {
      wrap.appendChild(el('div', { className: 'vi-nudge' }, [
        el('span', { text: 'Strong memory! Try "Show on tap" to test English-first recall.' }),
        el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm',
          text: 'Switch to On tap',
          onClick: () => {
            appState.prefs.viMode = 'tap';
            appState.viRevealed = false;
            appState.clozeViShown = false;
            if (appState.sprint) appState.sprint.currentViOpen = false;
            savePrefs();
            renderActiveMode();
          }
        })
      ]));
    }
    return wrap;
  }

  function createGradeBar(card, opts) {
    // opts: { mode: 'flashcard' | 'cloze', hintUsed, wrongOnly, onGrade, selectedGrade }
    const now = Date.now();
    const r = appState.prefs.desiredRetention;
    const items = [
      { g: 1, name: 'Again', cls: 'grade-again' },
      { g: 2, name: 'Hard', cls: 'grade-hard' },
      { g: 3, name: 'Good', cls: 'grade-good' },
      { g: 4, name: 'Easy', cls: 'grade-easy' }
    ];

    return el('div', { className: 'grade-bar', role: 'group', 'aria-label': 'Grade recall quality' }, items.map(it => {
      let disabled = false;
      let reason = '';
      if (opts.wrongOnly && it.g !== 1) {
        disabled = true;
        reason = 'Incorrect choice auto-grades Again';
      } else if (opts.hintUsed && it.g >= 3) {
        disabled = true;
        reason = 'Hint used — capped at Hard';
      } else if (opts.mode === 'cloze' && !opts.productive && it.g === 4) {
        disabled = true;
        reason = 'Easy is reserved for unassisted Cards or Type recall';
      }

      const sim = applyFsrsGrade(card, it.g, {
        now,
        mode: opts.mode,
        productive: opts.productive === true,
        assisted: opts.assisted === true,
        hintUsed: opts.hintUsed,
        desiredRetention: r
      });
      const intervalStr = opts.isRetry ? 'Practice retry' : formatDuration(sim.due - now);

      return el('button', {
        type: 'button',
        className: `grade-btn ${it.cls}` + (opts.selectedGrade === it.g ? ' is-selected' : ''),
        disabled,
        title: reason || `${it.name} (${intervalStr})`,
        dataset: { grade: it.g },
        onClick: () => { if (!disabled && opts.onGrade) opts.onGrade(it.g); }
      }, [
        el('span', { className: 'grade-label' }, [
          el('span', { className: 'grade-key', 'aria-hidden': 'true', text: String(it.g) }),
          document.createTextNode(it.name)
        ]),
        el('span', { className: 'grade-sub', text: intervalStr })
      ]);
    }));
  }

  /* ------------------------------------------------------------------ *
   * 15. Mode 1: Cards (Flashcards)                                     *
   * ------------------------------------------------------------------ */

  function renderFlashcard() {
    appState.renderSeq += 1;
    const mount = document.getElementById('flashcardMount');
    const counter = document.getElementById('cardCounter');
    const dirSelect = document.getElementById('cardDirection');
    if (dirSelect && dirSelect.value !== appState.prefs.cardDirection) {
      dirSelect.value = appState.prefs.cardDirection;
    }
    if (!mount || !counter) return;

    const total = appState.queue.length;
    if (total === 0) {
      mount.dataset.cardKey = '';
      counter.textContent = '0 / 0';
      updateProgressBar(0, 1);
      const isIllus = appState.prefs.activeFilter === 'illustrated';
      const isPack = appState.prefs.activeFilter === 'themePack';
      const activeWl = getActiveWordlistObj();
      const msg = isIllus
        ? 'No upgraded illustrations are registered yet.'
        : (isPack
          ? 'No starter pack cards are available for this theme yet.'
          : (activeWl
            ? `No cards in ${activeWl.shortLabel} match this filter right now.`
            : 'No cards match this filter right now.'));
      const ctaBtns = [
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: activeWl ? `Show All in ${activeWl.shortLabel}` : 'Show All Cards',
          onClick: () => setFilter('all')
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: 'Start 10-Word Sprint',
          onClick: () => setMode('sprint')
        })
      ];
      if (activeWl) {
        ctaBtns.push(el('button', {
          type: 'button',
          className: 'btn btn-ghost',
          text: 'Show All Words',
          onClick: () => setWordlist('all')
        }));
      }
      mount.replaceChildren(el('div', { className: 'empty-card' }, [
        el('h2', { className: 'panel-title', text: 'Nothing in this queue' }),
        el('p', { className: 'setting-desc', text: msg }),
        el('div', { className: 'cta-row' }, ctaBtns)
      ]));
      return;
    }

    if (appState.deckComplete) {
      mount.dataset.cardKey = '';
      counter.textContent = `${total} / ${total} · Complete`;
      updateProgressBar(total, total);
      mount.replaceChildren(el('div', { className: 'empty-card' }, [
        el('h2', { className: 'panel-title', text: 'Session pass complete' }),
        el('p', { className: 'setting-desc', text: 'You reached the end of the current filter. Space your reviews across days for stronger long-term memory.' }),
        el('div', { className: 'cta-row' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: 'Start 10-Word Sprint',
            onClick: () => setMode('sprint')
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary',
            text: 'Review Due Cards',
            onClick: () => setFilter('due')
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost',
            text: 'Restart Filter',
            onClick: () => {
              appState.deckComplete = false;
              appState.idx = 0;
              appState.sessionRequeues = {};
              renderFlashcard();
            }
          })
        ])
      ]));
      return;
    }

    appState.idx = clamp(appState.idx, 0, total - 1);
    const word = appState.queue[appState.idx];
    const meta = getMeta(word);
    const card = getCard(word);
    const def = getDisplayDef(word) || 'Definition unavailable for this entry.';
    const [sGlobal] = getSentences(word);

    counter.textContent = `${appState.idx + 1} / ${total}`;
    updateProgressBar(appState.idx + 1, total);

    const nextCardKey = `flashcard:${word}:${appState.flipped ? 'back' : 'front'}:${appState.prefs.cardDirection}`;
    const animateEnter = mount.dataset.cardKey !== nextCardKey;
    mount.dataset.cardKey = nextCardKey;

    const cardEl = buildFlashcardNode(word, meta, card, def, sGlobal, {
      cardDirection: appState.prefs.cardDirection,
      onFlip: toggleFlip,
      animateEnter
    });

    const navRow = el('div', { className: 'nav-row' }, [
      el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        disabled: appState.idx <= 0,
        text: '← Previous',
        onClick: () => navigateCard(-1)
      }),
      appState.flipped
        ? el('button', {
            type: 'button',
            className: 'btn btn-ghost',
            text: 'Show Front',
            onClick: toggleFlip
          })
        : null,
      el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        disabled: appState.idx >= total - 1,
        text: 'Next →',
        onClick: () => navigateCard(1)
      })
    ]);

    const nodes = [cardEl];
    if (appState.flipped) {
      nodes.push(createGradeBar(card, {
        mode: 'flashcard',
        hintUsed: appState.hintUsed,
        wrongOnly: false,
        onGrade: g => gradeCurrentFlashcard(word, g)
      }));
    }
    nodes.push(navRow);
    mount.replaceChildren(...nodes);
    preloadWordImage(word);
    if (appState.idx + 1 < total) preloadWordImage(appState.queue[appState.idx + 1]);
  }

  function buildFlashcardNode(word, meta, card, def, sGlobal, opts) {
    const slowRateStr = `${appState.prefs.slowRate.toFixed(2)}×`;
    const isFlipped = opts.flipped !== undefined ? opts.flipped : appState.flipped;
    const isHintUsed = opts.hintUsed !== undefined ? opts.hintUsed : appState.hintUsed;
    const isHintOpen = opts.hintOpen !== undefined ? opts.hintOpen : appState.hintOpen;
    const isViOpen = opts.viRevealed !== undefined ? opts.viRevealed : appState.viRevealed;
    const isLegacyExpanded = opts.legacyBackExpanded !== undefined ? opts.legacyBackExpanded : appState.legacyBackExpanded;
    const idSuffix = opts.idSuffix || 'card';
    const hintPanelId = `frontHintPanel-${idSuffix}`;
    const onToggleHint = opts.onToggleHint || toggleFlashcardHint;
    const onToggleVi = opts.onToggleVi || (() => {
      appState.viRevealed = !appState.viRevealed;
      renderActiveMode();
    });
    const onToggleLegacy = opts.onToggleLegacy || (() => {
      appState.legacyBackExpanded = !appState.legacyBackExpanded;
      renderActiveMode();
    });

    const pack = getActiveLangPack(word);
    const isMeaningPrompt = !isFlipped && opts.cardDirection === 'meaning';
    const shouldAnimate = opts.animateEnter !== false;
    const article = el('article', { className: shouldAnimate ? 'study-card is-entering' : 'study-card' });

    if (!isFlipped) {
      const topBadges = el('div', { className: 'meta-badges' });
      if (meta.pos) topBadges.appendChild(el('span', { className: 'pos-badge', text: meta.pos }));
      if (!isMeaningPrompt && meta.ipa) topBadges.appendChild(el('span', { className: 'ipa-text', text: meta.ipa }));

      const heroChildren = isMeaningPrompt
        ? [
            el('p', {
              className: 'meaning-prompt-def',
              text: getSafeDefinitionClue(word, meta) || 'Recall the matching English word.'
            }),
            el('p', { className: 'shadow-cue', text: 'Recall the English word aloud, then reveal.' })
          ]
        : [
            el('h2', { className: 'headword-lg', text: getDisplayWord(word) }),
            el('p', { className: 'shadow-cue', text: 'Say aloud first, then listen.' }),
            el('div', { className: 'audio-row' }, [
              createAudioBtn('Listen', () => speakWord(word, false), false, `Play ${getDisplayWord(word)} at normal speed (1.0×)`, true),
              createAudioBtn(`Slow (${slowRateStr})`, () => speakWord(word, true), false, `Play ${getDisplayWord(word)} at slow speed (${slowRateStr})`, false)
            ])
          ];

      const frontChildren = [
        el('div', { className: 'card-topbar' }, [
          topBadges,
          el('div', { className: 'card-topbar-right' }, [
            createCopyLinkBtn(word),
            createSrsBadge(card)
          ])
        ]),
        el('div', { className: 'front-hero' }, heroChildren),
        el('div', { className: 'hint-bar' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            'aria-expanded': String(isHintOpen),
            'aria-controls': hintPanelId,
            text: isHintOpen ? 'Hide Hint · [H]' : 'Hint · [H]',
            onClick: onToggleHint
          }),
          isHintUsed
            ? el('span', { className: 'hint-cap-note', text: 'Hint used — grade capped at Hard' })
            : null
        ])
      ];

      if (isHintOpen) {
        const hintChildren = [];
        const hasMatchingArt = Boolean(pack.sentence);
        if (hasMatchingArt) {
          const imgFig = createSafeImageFigure(word, meta, {
            mode: 'frontHint',
            revealAlt: false,
            showCaption: false,
            idSuffix
          });
          if (imgFig) hintChildren.push(imgFig);
        }

        const hintSent = hasMatchingArt ? pack.sentence : sGlobal;
        const displayWordForHint = getDisplayWord(word);
        if (isMeaningPrompt) {
          hintChildren.push(el('p', {
            className: 'hint-snippet',
            text: `Starts with "${displayWordForHint.slice(0, 1).toUpperCase()}" · ${displayWordForHint.length} letters${meta.pos ? ' · ' + meta.pos : ''}`
          }));
          const blankTry = hintSent ? blankSentence(hintSent, word, meta, []) : { ok: false };
          const blankAlt = blankTry.ok ? blankTry : (sGlobal && sGlobal !== hintSent ? blankSentence(sGlobal, word, meta, []) : { ok: false });
          if (blankAlt.ok) {
            const p = el('p', { className: 'hint-snippet' });
            renderBlankedText(p, blankAlt.text);
            hintChildren.push(p);
          }
        } else if (hintSent) {
          const p = el('p', { className: 'hint-snippet' });
          renderHighlightedText(p, hintSent, findTargetRanges(hintSent, word, meta));
          hintChildren.push(p);
        } else {
          hintChildren.push(el('p', {
            className: 'hint-snippet',
            text: `Starts with "${displayWordForHint.slice(0, 1).toUpperCase()}" · ${displayWordForHint.length} letters${meta.pos ? ' · ' + meta.pos : ''}`
          }));
        }
        frontChildren.push(el('div', { className: 'hint-panel', id: hintPanelId }, hintChildren));
      } else {
        frontChildren.push(el('div', { id: hintPanelId, hidden: true }));
      }

      frontChildren.push(el('button', {
        type: 'button',
        className: 'btn btn-primary btn-full',
        text: 'Show Answer · [Space]',
        onClick: opts.onFlip
      }));

      article.appendChild(el('div', { className: 'card-front' }, frontChildren));
      return article;
    }

    // Back face — calm hierarchy: Visual -> Headword + Definition -> Examples -> Native Meaning -> Compact Metadata
    const imgFig = createSafeImageFigure(word, meta, {
      mode: 'back',
      revealAlt: true,
      showCaption: true,
      expandLegacy: isLegacyExpanded,
      onToggleLegacy,
      idSuffix
    });
    if (imgFig) article.appendChild(imgFig);

    const headBadges = el('div', { className: 'meta-badges' });
    if (meta.pos) headBadges.appendChild(el('span', { className: 'pos-badge', text: meta.pos }));
    if (meta.ipa) headBadges.appendChild(el('span', { className: 'ipa-text', text: meta.ipa }));
    headBadges.appendChild(createToneBadge(meta.tone));
    const formNoteChip = createFormNoteChip(word, meta, def);
    if (formNoteChip) headBadges.appendChild(formNoteChip);

    const bodyChildren = [
      el('div', { className: 'back-head' }, [
        el('div', { className: 'back-head-row' }, [
          el('h2', { className: 'headword-md', text: getDisplayWord(word) }),
          el('div', { className: 'card-topbar-right' }, [
            createCopyLinkBtn(word),
            createSrsBadge(card)
          ])
        ]),
        el('div', { className: 'meta-line' }, [
          headBadges,
          createAudioBtn('Listen', () => speakWord(word, false), true, `Play ${getDisplayWord(word)} at normal speed (1.0×)`, true),
          createAudioBtn(`Slow`, () => speakWord(word, true), true, `Play ${getDisplayWord(word)} slowly (${slowRateStr})`, false)
        ])
      ]),
      el('p', { className: 'definition-text', text: def })
    ];

    const sentsStack = el('div', { className: 'sentences-stack' });
    if (sGlobal) sentsStack.appendChild(createSentenceBlock('Global Example', sGlobal, word, meta, 'global'));
    if (pack.sentence && pack.exampleLabel) {
      sentsStack.appendChild(createSentenceBlock(pack.exampleLabel, pack.sentence, word, meta, pack.themeId));
    }
    if (sGlobal || (pack.sentence && pack.exampleLabel)) bodyChildren.push(sentsStack);

    const viSec = createViSection(word, card, {
      isRevealed: true,
      isOpen: isViOpen,
      idSuffix,
      onToggle: onToggleVi
    });
    if (viSec) bodyChildren.push(viSec);

    if (meta.collocation || meta.synonyms.length > 0) {
      const cs = el('div', { className: 'colloc-syn-row' });
      if (meta.collocation) {
        cs.appendChild(el('div', { className: 'meta-line' }, [
          el('span', { className: 'field-label', text: 'Common phrase' }),
          createCollocationAudioChip(word, meta.collocation)
        ]));
      }
      if (meta.synonyms.length > 0) {
        cs.appendChild(el('div', { className: 'meta-line' }, [
          el('span', { className: 'field-label', text: 'Synonyms' }),
          ...meta.synonyms.map(s => el('span', { className: 'syn-chip', text: s }))
        ]));
      }
      bodyChildren.push(cs);
    }

    if (isHintUsed) {
      bodyChildren.push(el('span', {
        className: 'hint-cap-note',
        text: 'Hint was opened on front — Good and Easy are disabled (Hard max).'
      }));
    }

    article.appendChild(el('div', { className: 'card-back-body' }, bodyChildren));
    return article;
  }

  function createFormNoteChip(word, _meta, def) {
    // Corrected typo keys already render their standard spelling as the headword.
    if (hasOwn(SPELLING_CORRECTIONS, word)) return null;
    // Keep standard-spelling chip strictly separate from audio ttsText overrides.
    if (typeof def === 'string') {
      const stdMatch = def.match(/^\(standard spelling:\s*([^)]+)\)/i);
      if (stdMatch && stdMatch[1].trim().toLowerCase() !== String(word).toLowerCase()) {
        return el('span', { className: 'lemma-chip', text: `Standard spelling: ${stdMatch[1].trim()}` });
      }
    }
    const lemma = extractLemmaFromDef(def);
    if (lemma && lemma.toLowerCase() !== String(word).toLowerCase()) {
      return el('span', { className: 'lemma-chip', text: `Base form: ${lemma}` });
    }
    return null;
  }

  function createSentenceBlock(label, sentence, word, meta, track = 'global') {
    const p = el('p', { className: 'sentence-text' });
    renderSpeakableSentenceText(p, sentence, findTargetRanges(sentence, word, meta));
    return el('div', { className: 'sentence-block' }, [
      el('div', { className: 'sentence-header' }, [
        el('span', { className: 'field-label', text: label }),
        createAudioBtn(
          'Listen',
          e => speakSentence(word, track, sentence, Boolean(e && e.shiftKey), null, { sentenceEl: p }),
          true,
          `Play ${label} sentence for ${getDisplayWord(word)} (Shift+click for slow)`,
          true,
          false
        )
      ]),
      p
    ]);
  }

  function toggleFlip() {
    stopSpeech();
    appState.flipped = !appState.flipped;
    if (appState.flipped) {
      appState.hintOpen = false;
    }
    renderActiveMode();
  }

  function toggleFlashcardHint() {
    if (appState.flipped) return;
    appState.hintOpen = !appState.hintOpen;
    if (appState.hintOpen) {
      appState.hintUsed = true;
      announce('Hint opened. Maximum grade capped at Hard.');
    }
    renderActiveMode();
  }

  function navigateCard(delta) {
    if (appState.queue.length === 0) return;
    stopSpeech();
    appState.deckComplete = false;
    appState.idx = clamp(appState.idx + delta, 0, appState.queue.length - 1);
    appState.flipped = false;
    appState.hintUsed = false;
    appState.hintOpen = false;
    appState.viRevealed = false;
    appState.legacyBackExpanded = false;
    renderFlashcard();
    syncUrlState({ push: true });
  }

  function gradeCurrentFlashcard(word, grade) {
    stopSpeech();
    const current = getCard(word);
    const effectiveGrade = appState.hintUsed ? Math.min(grade, 2) : grade;
    const next = applyFsrsGrade(current, effectiveGrade, {
      now: Date.now(),
      mode: 'flashcard',
      hintUsed: appState.hintUsed,
      desiredRetention: appState.prefs.desiredRetention
    });
    appState.srs.cards[word] = next;
    saveSrs();
    recordDailyEffort('review');
    updateFilterCounts();
    announce(`Graded ${getDisplayWord(word)} as ${['', 'Again', 'Hard', 'Good', 'Easy'][effectiveGrade]}. Next review in ${formatDuration(next.due - Date.now())}.`);
    advanceAfterGrade(word, effectiveGrade);
    renderFlashcard();
    syncUrlState({ push: false });
  }

  /* ------------------------------------------------------------------ *
   * 16. Mode 2: Context Quiz (Fill in the Blank)                       *
   * ------------------------------------------------------------------ */

  function pickNextClozeWord() {
    if (appState.queue.length === 0) return null;
    appState.idx = clamp(appState.idx, 0, appState.queue.length - 1);
    return appState.queue[appState.idx];
  }

  function prepareClozeQuestion(word, forceAdvance = false) {
    if (!word) {
      appState.clozeWord = null;
      appState.clozePromptObj = null;
      return;
    }
    const card = getCard(word);
    const meta = getMeta(word);
    const pack = getActiveLangPack(word);
    const options = buildClozeOptions(word, card.reps);
    const [s0] = getSentences(word);
    const s1 = pack.sentence || '';

    // Deterministic sentence alternation; prefer Global first on English-only theme or when no themed sentence exists
    let primaryIdx;
    if (!s1) {
      primaryIdx = 0;
    } else if (pack.themeId === 'global' && card.reps === 0) {
      primaryIdx = 0;
    } else {
      primaryIdx = card.lastSentIdx === 1 ? 0 : 1;
    }
    const altIdx = 1 - primaryIdx;
    const sents = [s0, s1];

    let chosenIdx = primaryIdx;
    let blankRes = sents[primaryIdx] ? blankSentence(sents[primaryIdx], word, meta, options) : { ok: false, text: '', count: 0 };
    if (!blankRes.ok && sents[altIdx]) {
      chosenIdx = altIdx;
      blankRes = blankSentence(sents[altIdx], word, meta, options);
    }

    const promptObj = blankRes.ok
      ? {
          kind: 'sentence',
          blanked: blankRes.text,
          rawSentence: sents[chosenIdx],
          sentIdx: chosenIdx,
          sentTrack: chosenIdx === 0 ? 'global' : pack.themeId
        }
      : {
          kind: 'definition',
          defText: getDisplayDef(word) || 'Select the word matching this entry.',
          rawSentence: s0 || s1,
          sentIdx: 0,
          sentTrack: s0 ? 'global' : pack.themeId
        };

    if (!appState.readOnlyProtection && (forceAdvance || appState.clozeWord !== word)) {
      const updated = { ...card, lastSentIdx: chosenIdx };
      appState.srs.cards[word] = updated;
      saveSrs();
    }

    appState.clozeWord = word;
    appState.clozeOptions = options;
    appState.clozePromptObj = promptObj;
    appState.clozeAnswered = false;
    appState.clozeChosen = null;
    appState.clozeForceWrong = false;
    appState.clozeDraft = '';
    appState.clozeNudge = null;
    appState.clozeDictationSpokenWord = null;
    appState.clozeAudioFailed = false;
    appState.clozeHintLevel = 0;
    appState.clozeHintUsed = false;
    appState.clozeAssisted = false;
    appState.clozeExposedBy = null;
    appState.clozeViShown = false;
  }

  function getQuizFormat() {
    if (typeof document === 'undefined') return 'choose';
    const v = document.getElementById('quizFormat')?.value;
    return (v === 'type' || v === 'dictation') ? v : 'choose';
  }

  function isTypedQuiz() {
    const fmt = getQuizFormat();
    return fmt === 'type' || fmt === 'dictation';
  }

  function isDictationQuiz() {
    return getQuizFormat() === 'dictation';
  }

  // Single eligibility rule shared by grade bar, confirmation, and keyboard shortcuts.
  // Dictation ('dictation') tests sound->spelling rather than retrieval from meaning
  // (Nation 2013; Laufer & Goldstein 2004; Webb 2009), so only unassisted Cards or
  // first-try Type recall qualify for Easy / unprompted mastery credit.
  function isIndependentRecallEligible(opts) {
    if (!opts) return false;
    if (opts.hintUsed || opts.assisted) return false;
    if (opts.mode === 'flashcard') return true;
    return opts.format === 'type';
  }

  function isClozeIndependentRecallEligible() {
    return isIndependentRecallEligible({
      mode: 'cloze',
      format: getQuizFormat(),
      hintUsed: appState.clozeHintUsed,
      assisted: appState.clozeAssisted
    });
  }

  function isSprintClozeIndependentRecallEligible(sp, item) {
    return Boolean(sp && item) && isIndependentRecallEligible({
      mode: 'cloze',
      format: item.phase === 'type' ? 'type' : 'choose',
      hintUsed: sp.currentHintUsed,
      assisted: sp.currentAssisted
    });
  }

  function setQuizFormat(nextFmt) {
    const prevFmt = getQuizFormat();
    // Preserve exposure/assistance across format switches on the same unanswered question.
    if (!appState.clozeAnswered && prevFmt === 'choose' && appState.clozeWord) {
      appState.clozeAssisted = true;
      if (!appState.clozeExposedBy) appState.clozeExposedBy = 'choose';
    }
    const fmtEl = document.getElementById('quizFormat');
    if (fmtEl && ['choose', 'type', 'dictation'].includes(nextFmt)) {
      fmtEl.value = nextFmt;
    }
    stopSpeech();
    appState.clozeNudge = null;
    appState.clozeDictationSpokenWord = null;
    appState.clozeAudioFailed = false;
    renderCloze();
    syncUrlState({ push: true });
    if (isTypedQuiz()) document.getElementById('quizAnswer')?.focus();
  }

  function normalizeAnswer(value) {
    if (typeof value !== 'string') return '';
    return foldVi(value.replace(/[’‘`]/g, "'")).trim().replace(/\s+/g, ' ');
  }

  function isAcceptedTypedAnswer(rawValue, word, meta) {
    const answer = normalizeAnswer(rawValue);
    if (!answer) return false;
    if (hasOwn(SPELLING_CORRECTIONS, word)) {
      const corrected = SPELLING_CORRECTIONS[word];
      if (answer === normalizeAnswer(corrected)) return true;
      const accepted = [corrected, ...generateRegularInflections(corrected)];
      if (meta && Array.isArray(meta.matchForms)) {
        for (const mf of meta.matchForms) accepted.push(mf);
      }
      for (let i = 0; i < accepted.length; i++) {
        if (answer === normalizeAnswer(accepted[i])) return true;
      }
      return false;
    }
    if (answer === normalizeAnswer(word)) return true;
    const candidates = getCandidateForms(word, meta);
    for (let i = 0; i < candidates.length; i++) {
      if (answer === normalizeAnswer(candidates[i])) return true;
    }
    return false;
  }

  function getSafeDefinitionClue(word, meta) {
    const rawDef = getDisplayDef(word);
    if (!rawDef) return '';
    const re = buildUnicodeMatcher(getCandidateForms(word, meta));
    return re ? rawDef.replace(re, '_____') : rawDef;
  }

  function formatCompactDef(rawDef) {
    const s = String(rawDef || '').trim().replace(/\.$/, '');
    if (!s) return '';
    const lowered = s.length > 1 && /^[A-Z][a-z]/.test(s) ? (s[0].toLowerCase() + s.slice(1)) : s;
    return lowered.length > 92 ? lowered.slice(0, 89).trimEnd() + '…' : lowered;
  }

  function evaluateTypedAttempt(rawValue, word, meta, opts = {}) {
    const trimmed = String(rawValue || '').trim();
    const norm = normalizeAnswer(trimmed);
    if (!norm) return { status: 'empty' };

    const displayWord = getDisplayWord(word);
    const targetNorm = normalizeAnswer(displayWord);
    if (opts.dictation) {
      return norm === targetNorm ? { status: 'exact' } : { status: 'wrong' };
    }

    if (isAcceptedTypedAnswer(trimmed, word, meta)) {
      return { status: 'exact' };
    }

    const prevNudge = opts.prevNudgeAnswer || '';
    if (norm === prevNudge) {
      return { status: 'wrong' };
    }

    if (hasOwn(SPELLING_CORRECTIONS, word) && norm === normalizeAnswer(word)) {
      return {
        status: 'nudge',
        kind: 'typo',
        answer: norm,
        message: `Almost — check your spelling of “${trimmed}” and try again.`
      };
    }

    const firstLetter = displayWord.slice(0, 1).toUpperCase();
    const cueSuffix = `(starts with “${firstLetter}”, ${displayWord.length} letters), or click Show answer.`;

    // 1. Check listed synonyms & reciprocal/overlapping synonym sets
    const targetSyns = buildSynSet(meta);
    const altWord = resolveWordParam(trimmed);
    const altMeta = altWord ? getMeta(altWord) : null;
    const altSyns = altMeta ? buildSynSet(altMeta) : new Set();

    const isSynonymMatch = targetSyns.has(norm)
      || (altWord && altWord !== word && (altSyns.has(targetNorm) || setsOverlap(targetSyns, altSyns)));
    if (isSynonymMatch) {
      return {
        status: 'nudge',
        kind: 'synonym',
        answer: norm,
        message: `“${trimmed}” fits the meaning — try this card's target word ${cueSuffix}`
      };
    }

    // 2. Check near-fit in-deck word with matching POS and tone (e.g. aghast vs abashed)
    if (altWord && altWord !== word && altMeta && meta.pos && altMeta.pos === meta.pos && altMeta.tone === meta.tone) {
      const compactDef = formatCompactDef(getDisplayDef(altWord));
      const nuance = compactDef ? ` means “${compactDef}” — close in tone, but` : ' is close in tone, but';
      return {
        status: 'nudge',
        kind: 'nearfit',
        answer: norm,
        message: `“${getDisplayWord(altWord)}”${nuance} try the word matching the meaning above ${cueSuffix}`
      };
    }

    // 3. Check single-character typo on non-deck spelling
    if (displayWord.length >= 6 && !altWord && levenshtein(norm, targetNorm) === 1) {
      return {
        status: 'nudge',
        kind: 'typo',
        answer: norm,
        message: `Almost — check your spelling of “${trimmed}” and try again.`
      };
    }

    return { status: 'wrong' };
  }

  function renderCloze() {
    const fmtEl = document.getElementById('quizFormat');
    if (fmtEl) {
      fmtEl.disabled = appState.clozeAnswered && !appState.deckComplete && appState.queue.length > 0;
    }
    appState.renderSeq += 1;
    const mount = document.getElementById('clozeMount');
    const counter = document.getElementById('clozeCounter');
    if (!mount || !counter) return;

    if (appState.queue.length === 0) {
      mount.dataset.cardKey = '';
      counter.textContent = 'Context Quiz · 0 / 0';
      updateProgressBar(0, 1);
      const activeWl = getActiveWordlistObj();
      const ctaBtns = [
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: activeWl ? `Show All in ${activeWl.shortLabel}` : 'Show All Cards',
          onClick: () => setFilter('all')
        })
      ];
      if (activeWl) {
        ctaBtns.push(el('button', {
          type: 'button',
          className: 'btn btn-ghost',
          text: 'Show All Words',
          onClick: () => setWordlist('all')
        }));
      }
      mount.replaceChildren(el('div', { className: 'empty-card' }, [
        el('h2', { className: 'panel-title', text: 'No cards in this filter' }),
        el('p', {
          className: 'setting-desc',
          text: activeWl
            ? `Switch to All or New in ${activeWl.shortLabel}, or clear the exam deck filter to practice all words.`
            : 'Switch to All or New to keep practicing Context Quiz.'
        }),
        el('div', { className: 'cta-row' }, ctaBtns)
      ]));
      return;
    }

    if (appState.deckComplete) {
      mount.dataset.cardKey = '';
      const totalDone = appState.queue.length;
      counter.textContent = `Context Quiz · ${totalDone} / ${totalDone} · Complete`;
      updateProgressBar(totalDone, totalDone);
      mount.replaceChildren(el('div', { className: 'empty-card' }, [
        el('h2', { className: 'panel-title', text: 'Session pass complete' }),
        el('p', { className: 'setting-desc', text: 'You reached the end of this filter. Space your reviews across days for stronger long-term memory.' }),
        el('div', { className: 'cta-row' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: 'Start 10-Word Sprint',
            onClick: () => setMode('sprint')
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary',
            text: 'Review Due Cards',
            onClick: () => setFilter('due')
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost',
            text: 'Restart Filter',
            onClick: () => {
              appState.deckComplete = false;
              appState.idx = 0;
              appState.sessionRequeues = {};
              prepareClozeQuestion(pickNextClozeWord());
              renderCloze();
            }
          })
        ])
      ]));
      return;
    }

    if (!appState.clozeWord || !appState.queue.includes(appState.clozeWord)) {
      prepareClozeQuestion(pickNextClozeWord());
    }

    const word = appState.clozeWord;
    const meta = getMeta(word);
    const card = getCard(word);
    const total = appState.queue.length;
    counter.textContent = `Context Quiz · ${appState.idx + 1} / ${total}`;
    updateProgressBar(appState.idx + 1, total);

    const fmt = getQuizFormat();
    const dictation = fmt === 'dictation';
    const canPlayWord = appState.audioAvailable || appState.speechAvailable;
    const willAutoPlayDictation = dictation && !appState.clozeAnswered && canPlayWord && appState.clozeDictationSpokenWord !== word;
    if (!appState.clozeAnswered) {
      if (fmt === 'choose') {
        appState.clozeAssisted = true;
        if (!appState.clozeExposedBy) appState.clozeExposedBy = 'choose';
      } else if (willAutoPlayDictation) {
        appState.clozeAssisted = true;
        if (!appState.clozeExposedBy) appState.clozeExposedBy = 'dictation';
      }
    }
    const onAudioFail = () => {
      if (!appState.clozeAudioFailed) {
        appState.clozeAudioFailed = true;
        renderCloze();
      }
    };
    const markDictationExposed = () => {
      if (!appState.clozeAnswered) {
        appState.clozeAssisted = true;
        if (!appState.clozeExposedBy) appState.clozeExposedBy = 'dictation';
      }
    };
    const nextCardKey = `cloze:${word}:${fmt}`;
    const animateEnter = mount.dataset.cardKey !== nextCardKey;
    mount.dataset.cardKey = nextCardKey;

    const node = buildClozeNode(word, meta, card, appState.clozeOptions, appState.clozePromptObj, {
      typed: isTypedQuiz(),
      dictation,
      productive: isClozeIndependentRecallEligible(),
      assisted: appState.clozeAssisted,
      exposedBy: appState.clozeExposedBy,
      animateEnter,
      onDictationExposed: markDictationExposed,
      nudge: appState.clozeNudge,
      onNudge: nudgeObj => {
        appState.clozeNudge = nudgeObj;
        appState.clozeHintUsed = true;
        announce(nudgeObj.message);
        renderCloze();
        const inputEl = document.getElementById('quizAnswer');
        if (inputEl) {
          inputEl.focus();
          inputEl.select();
        }
      },
      audioFailed: appState.clozeAudioFailed,
      onAudioFail,
      onSwitchFormat: setQuizFormat,
      answered: appState.clozeAnswered,
      chosen: appState.clozeChosen,
      forceWrong: appState.clozeForceWrong,
      hintLevel: appState.clozeHintLevel,
      hintUsed: appState.clozeHintUsed,
      viShown: appState.clozeViShown,
      isRetry: false,
      onPick: (opt, forceWrong = false) => handleClozePick(opt, forceWrong),
      onHint: triggerClozeHint,
      onRevealVi: triggerClozeViHint,
      onToggleFeedbackVi: () => {
        appState.clozeViShown = !appState.clozeViShown;
        renderCloze();
      },
      onConfirmGrade: g => confirmClozeGrade(g)
    });

    mount.replaceChildren(node);
    preloadWordImage(word);
    if (appState.idx + 1 < total) preloadWordImage(appState.queue[appState.idx + 1]);
    if (willAutoPlayDictation) {
      appState.clozeDictationSpokenWord = word;
      speakWord(word, false, onAudioFail, { auto: true });
    }
  }

  function buildClozeNode(word, meta, card, options, promptObj, ctx) {
    const idSuffix = ctx.idSuffix || 'cloze';
    const pack = getActiveLangPack(word);
    const shouldAnimate = ctx.animateEnter !== false;
    const article = el('article', { className: shouldAnimate ? 'study-card is-entering' : 'study-card' });

    // Pre-answer illustration only when it actually matches the active cultural sentence prompt
    const matchesCulturalArt = Boolean(promptObj && promptObj.kind === 'sentence' && promptObj.sentIdx === 1 && pack.sentence);
    if (ctx.answered || (!ctx.dictation && matchesCulturalArt)) {
      const imgFig = createSafeImageFigure(word, meta, {
        mode: 'cloze',
        revealAlt: ctx.answered,
        showCaption: ctx.answered,
        idSuffix
      });
      if (imgFig) article.appendChild(imgFig);
    }

    // Pre-response: POS badge ONLY (tone badge strictly hidden!)
    const badges = el('div', { className: 'meta-badges' });
    if (meta.pos) badges.appendChild(el('span', { className: 'pos-badge', text: meta.pos }));
    if (ctx.dictation && !ctx.answered) {
      badges.appendChild(el('span', { className: 'srs-badge', text: 'Listen & Type' }));
    } else if (promptObj && promptObj.kind === 'sentence') {
      badges.appendChild(el('span', {
        className: 'srs-badge',
        text: promptObj.sentIdx === 0 ? 'Global Example' : (pack.exampleLabel || 'Everyday Example')
      }));
    } else {
      badges.appendChild(el('span', { className: 'srs-badge', text: 'Definition Prompt' }));
    }
    if (ctx.answered) badges.appendChild(createToneBadge(meta.tone));

    const topRight = ctx.answered
      ? el('div', { className: 'card-topbar-right' }, [
          createCopyLinkBtn(word),
          createSrsBadge(card)
        ])
      : createSrsBadge(card);

    const bodyChildren = [
      el('div', { className: 'card-topbar' }, [badges, topRight])
    ];

    let promptEl = null;
    const dictationAudioUnavailable = Boolean(ctx.dictation && !ctx.answered && !appState.audioAvailable && !appState.speechAvailable);
    if (ctx.dictation && !ctx.answered) {
      const slowRateStr = `${appState.prefs.slowRate.toFixed(2)}×`;
      const stageChildren = [];
      if (dictationAudioUnavailable) {
        stageChildren.push(
          el('p', { className: 'dictation-audio-status', role: 'status', text: 'Audio unavailable in this browser. Switch Answer to Choose or Type to continue.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: 'Switch to Choose',
            onClick: () => ctx.onSwitchFormat && ctx.onSwitchFormat('choose')
          })
        );
      } else {
        stageChildren.push(
          el('p', { className: 'dictation-cue', text: 'Listen carefully and type the English word you hear.' }),
          el('div', { className: 'audio-row' }, [
            createAudioBtn('Listen', () => { if (ctx.onDictationExposed) ctx.onDictationExposed(); speakWord(word, false, ctx.onAudioFail); }, false, 'Play word at normal speed (1.0×)', true),
            createAudioBtn(`Slow (${slowRateStr})`, () => { if (ctx.onDictationExposed) ctx.onDictationExposed(); speakWord(word, true, ctx.onAudioFail); }, false, `Play word slowly (${slowRateStr})`, false)
          ])
        );
        const dictClue = getSafeDefinitionClue(word, meta);
        if (dictClue) {
          stageChildren.push(el('div', { className: 'typed-meaning-clue dictation-meaning-clue' }, [
            el('span', { className: 'field-label', text: 'Meaning cue' }),
            el('p', { className: 'typed-meaning-text', text: dictClue })
          ]));
        }
        if (ctx.audioFailed) {
          stageChildren.push(
            el('p', { className: 'dictation-audio-status', role: 'status', text: 'Audio unavailable. Check your English voice settings or switch Answer to Choose or Type.' })
          );
        }
      }
      bodyChildren.push(el('div', { className: 'dictation-stage' }, stageChildren));
    } else {
      promptEl = el('p', { className: 'cloze-prompt-text' });
      if (promptObj && promptObj.kind === 'sentence') {
        if (ctx.answered) {
          renderSpeakableSentenceText(promptEl, promptObj.rawSentence, findTargetRanges(promptObj.rawSentence, word, meta));
        } else {
          renderBlankedText(promptEl, promptObj.blanked);
        }
      } else {
        promptEl.textContent = `Which word means: ${promptObj ? promptObj.defText : getDisplayDef(word)}`;
      }
      bodyChildren.push(promptEl);

      // In Type mode, anchor the blank with the target meaning so open fill-in-the-blank is unambiguous
      if (ctx.typed && !ctx.dictation && !ctx.answered && promptObj && promptObj.kind === 'sentence') {
        const clueDef = getSafeDefinitionClue(word, meta);
        if (clueDef) {
          bodyChildren.push(el('div', { className: 'typed-meaning-clue' }, [
            el('span', { className: 'field-label', text: 'Target meaning' }),
            el('p', { className: 'typed-meaning-text', text: clueDef })
          ]));
        }
      }
    }

    // Low-leak progressive hints (pre-response only)
    if (!ctx.answered && !dictationAudioUnavailable) {
      const hintBtns = [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: ctx.hintLevel ? 'Hint shown' : (ctx.typed ? 'First letter' : 'Hint · [H]'),
          disabled: ctx.hintLevel > 0,
          onClick: ctx.onHint
        })
      ];
      const canShowNativeHint = hasNativeLangTheme() && pack.hasPack && Boolean(pack.gloss) && appState.prefs.viMode !== 'off';
      if (canShowNativeHint) {
        hintBtns.push(el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm',
          text: `${pack.hintLabel} · [Shift+V]`,
          disabled: ctx.hintLevel >= 2,
          onClick: ctx.onRevealVi
        }));
        if (!ctx.hintUsed) {
          hintBtns.push(el('span', { className: 'hint-inline-note', text: 'Caps at Hard' }));
        }
      }
      if (ctx.hintUsed) {
        hintBtns.push(el('span', { className: 'hint-cap-note', text: 'Hint used — Hard max' }));
      }
      bodyChildren.push(el('div', { className: 'hint-actions' }, hintBtns));

      if (ctx.hintLevel >= 1) {
        const re = buildUnicodeMatcher(getCandidateForms(word, meta));
        const maskedColloc = (meta.collocation && re) ? meta.collocation.replace(re, '_____') : '';
        const safeColloc = Boolean(maskedColloc && maskedColloc !== meta.collocation && !hasResidualLeak(maskedColloc, word, meta));
        const hintDisplayWord = getDisplayWord(word);
        const partner = !ctx.typed && safeColloc
          ? `Phrase hint: ${maskedColloc}`
          : `Starts with "${hintDisplayWord.slice(0, 1).toUpperCase()}" (${hintDisplayWord.length} letters)`;
        const hintLines = [el('p', { className: 'hint-snippet', text: partner })];
        if (ctx.hintLevel >= 2 && canShowNativeHint) {
          hintLines.push(el('p', { className: 'vi-gloss' }, [
            el('span', { className: 'field-label', lang: pack.langAttr, text: `${pack.nativeName}: ` }),
            el('span', { lang: pack.langAttr, text: pack.gloss })
          ]));
        }
        bodyChildren.push(el('div', { className: 'hint-panel' }, hintLines));
      }
    }

    if (ctx.typed && !ctx.answered && !dictationAudioUnavailable) {
      const currentDraft = ctx.draftValue !== undefined ? ctx.draftValue : appState.clozeDraft;
      const input = el('input', {
        id: 'quizAnswer', required: true, autocomplete: 'off', spellcheck: 'false',
        autocapitalize: 'none', autocorrect: 'off', enterkeyhint: 'done', value: currentDraft,
        onInput: e => {
          if (typeof ctx.onDraftInput === 'function') ctx.onDraftInput(e.target.value);
          else appState.clozeDraft = e.target.value;
        }
      });
      const actionBtns = [
        el('button', { type: 'submit', className: 'btn btn-primary', text: 'Check' }),
        el('button', { type: 'button', className: 'btn btn-secondary', text: 'Show answer', onClick: () => ctx.onPick('') })
      ];
      if (typeof ctx.onSwitchToChoose === 'function') {
        actionBtns.push(el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm',
          text: 'Switch to 4 choices',
          onClick: ctx.onSwitchToChoose
        }));
      }
      const formChildren = [
        ctx.nudge && ctx.nudge.message
          ? el('p', { className: 'typed-nudge-box', role: 'status', text: ctx.nudge.message })
          : null,
        el('label', { for: input.id, text: ctx.dictation ? 'Type what you hear' : 'Type the missing English word' }),
        input,
        el('div', { className: 'hint-actions' }, actionBtns)
      ];
      bodyChildren.push(el('form', { className: 'typed-answer', onSubmit: e => {
        e.preventDefault();
        const trimmed = input.value.trim();
        const evalRes = evaluateTypedAttempt(trimmed, word, meta, {
          dictation: Boolean(ctx.dictation),
          prevNudgeAnswer: ctx.nudge ? ctx.nudge.answer : ''
        });
        if (evalRes.status === 'empty') return;
        if (evalRes.status === 'exact') {
          ctx.onPick(word, false);
        } else if (evalRes.status === 'nudge' && typeof ctx.onNudge === 'function') {
          ctx.onNudge({ kind: evalRes.kind, answer: evalRes.answer, message: evalRes.message });
        } else {
          ctx.onPick(trimmed, true);
        }
      } }, formChildren));
    } else if (!ctx.typed) {
      // 4-option choice fieldset
      const grid = el('div', { className: 'cloze-grid' }, options.map((opt, idx) => {
        const isTarget = opt === word;
        const isChosen = opt === ctx.chosen;
        let cls = 'choice-btn';
        if (ctx.answered) {
          if (isTarget) cls += ' is-correct';
          else if (isChosen) cls += ' is-wrong';
          else cls += ' is-dim';
        }
        return el('button', {
          type: 'button',
          className: cls,
          disabled: ctx.answered,
          dataset: { choiceIdx: idx },
          onClick: () => ctx.onPick(opt)
        }, [
          el('span', { className: 'choice-key', 'aria-hidden': 'true', text: String(idx + 1) }),
          el('span', { text: getDisplayWord(opt) })
        ]);
      }));

      bodyChildren.push(el('fieldset', { className: 'cloze-fieldset' }, [
        el('legend', { className: 'sr-only', text: 'Choose the best word for the blank' }),
        grid
      ]));
    }

    // Elaborated corrective feedback post-response
    if (ctx.answered) {
      const isCorrect = !ctx.forceWrong && ctx.chosen === word;
      const displayTarget = getDisplayWord(word);
      const audioBtns = [
        createAudioBtn('Listen', () => speakWord(word, false), true, `Play ${displayTarget} at normal speed (1.0×)`, true),
        createAudioBtn('Slow', () => speakWord(word, true), true, `Play ${displayTarget} slowly (${appState.prefs.slowRate.toFixed(2)}×)`, false)
      ];
      if (promptObj && promptObj.rawSentence && (appState.audioAvailable || appState.speechAvailable)) {
        audioBtns.push(createAudioBtn(
          'Sentence',
          e => speakSentence(
            word,
            promptObj.sentTrack || 'global',
            promptObj.rawSentence,
            Boolean(e && e.shiftKey),
            null,
            { sentenceEl: promptEl }
          ),
          true,
          `Play example sentence for ${displayTarget} (Shift+click for slow)`,
          false,
          false
        ));
      }
      const fbChildren = [
        el('div', { className: 'sentence-header' }, [
          el('p', {
            className: 'feedback-verdict ' + (isCorrect ? 'is-ok' : 'is-bad'),
            text: isCorrect
              ? (ctx.hintUsed ? 'Correct (hint used — capped at Hard)' : 'Correct!')
              : ctx.typed ? `Target word: ${displayTarget}` : `Not quite — the answer is “${displayTarget}”`
          }),
          el('div', { className: 'meta-line' }, audioBtns)
        ])
      ];

      if (ctx.typed && !isCorrect && ctx.chosen) {
        fbChildren.push(el('p', { className: 'typed-user-answer', text: 'You typed “' + ctx.chosen + '”' }));
      }
      if (ctx.dictation) {
        fbChildren.push(el('p', { className: 'dictation-echo-cue', text: 'Listen and repeat the word aloud, then shadow the full sentence.' }));
        fbChildren.push(el('p', { className: 'hint-inline-note', text: 'Dictation counts as listening and spelling practice (not unprompted recall from meaning).' }));
      } else if (ctx.typed && ctx.assisted && !ctx.hintUsed) {
        fbChildren.push(el('p', { className: 'hint-inline-note', text: 'Choices or audio were shown earlier on this item — counts as assisted practice (not unprompted recall).' }));
      }
      if (!ctx.typed && !isCorrect && ctx.chosen) {
        const chosenMeta = getMeta(ctx.chosen);
        fbChildren.push(el('div', { className: 'compare-grid' }, [
          el('div', { className: 'compare-box compare-wrong' }, [
            el('span', { className: 'field-label', text: 'You chose' }),
            el('strong', { text: `${getDisplayWord(ctx.chosen)}${chosenMeta.pos ? ' (' + chosenMeta.pos + ' · ' + chosenMeta.tone + ')' : ''}` }),
            el('span', { text: getDisplayDef(ctx.chosen) || 'Definition unavailable.' })
          ]),
          el('div', { className: 'compare-box compare-right' }, [
            el('span', { className: 'field-label', text: 'Correct' }),
            el('strong', { text: `${displayTarget}${meta.pos ? ' (' + meta.pos + ' · ' + meta.tone + ')' : ''}` }),
            el('span', { text: getDisplayDef(word) || 'Definition unavailable.' })
          ])
        ]));
      } else {
        fbChildren.push(el('p', { className: 'definition-text', text: getDisplayDef(word) || 'Definition unavailable.' }));
      }

      if (meta.ipa || meta.collocation) {
        const metaLine = el('div', { className: 'meta-line' });
        if (meta.ipa) metaLine.appendChild(el('span', { className: 'ipa-text', text: meta.ipa }));
        if (meta.collocation) metaLine.appendChild(createCollocationAudioChip(word, meta.collocation));
        fbChildren.push(metaLine);
      }

      const viSec = createViSection(word, card, {
        isRevealed: true,
        isOpen: ctx.viShown,
        idSuffix,
        onToggle: ctx.onToggleFeedbackVi
      });
      if (viSec) fbChildren.push(viSec);

      const defaultG = !isCorrect ? 1 : (ctx.hintUsed ? 2 : 3);
      const isProductive = Boolean(ctx.productive);
      fbChildren.push(createGradeBar(card, {
        mode: 'cloze',
        productive: isProductive,
        assisted: Boolean(ctx.assisted),
        hintUsed: ctx.hintUsed,
        wrongOnly: !isCorrect,
        isRetry: ctx.isRetry,
        selectedGrade: defaultG,
        onGrade: ctx.onConfirmGrade
      }));

      fbChildren.push(el('button', {
        type: 'button',
        className: 'btn btn-primary btn-full',
        text: isCorrect
          ? (ctx.hintUsed ? 'Confirm Hard & Next · [Enter]' : 'Confirm Good & Next · [Enter]')
          : 'Continue (Again) · [Enter]',
        onClick: () => ctx.onConfirmGrade(defaultG)
      }));

      bodyChildren.push(el('div', { className: 'feedback-panel' }, fbChildren));
    }

    article.appendChild(el('div', { className: 'cloze-body' }, bodyChildren));
    return article;
  }

  function triggerClozeHint() {
    if (appState.clozeAnswered || appState.clozeHintLevel >= 1) return;
    appState.clozeHintLevel = 1;
    appState.clozeHintUsed = true;
    announce('Hint shown. Maximum grade capped at Hard.');
    renderCloze();
  }

  function triggerClozeViHint() {
    if (appState.clozeAnswered || !hasNativeLangTheme() || appState.prefs.viMode === 'off') return;
    const pack = getActiveLangPack(appState.clozeWord);
    if (!pack.hasPack || !pack.gloss) return;
    appState.clozeHintLevel = 2;
    appState.clozeHintUsed = true;
    appState.clozeViShown = true;
    announce(`${pack.englishName} hint revealed. Maximum grade capped at Hard.`);
    renderCloze();
  }

  function handleClozePick(opt, forceWrong = false) {
    if (appState.clozeAnswered || !appState.clozeWord) return;
    appState.clozeNudge = null;
    appState.clozeAnswered = true;
    appState.clozeChosen = opt;
    appState.clozeForceWrong = Boolean(forceWrong);
    const isCorrect = !appState.clozeForceWrong && opt === appState.clozeWord;
    if (appState.prefs.quizAutoTts && appState.clozeWord) {
      speakWord(appState.clozeWord, false, null, { auto: true });
    }
    announce(isCorrect ? 'Correct answer.' : `Target word: ${getDisplayWord(appState.clozeWord)}.`);
    renderCloze();
    syncUrlState({ push: false });
  }

  function confirmClozeGrade(grade) {
    if (!appState.clozeAnswered || !appState.clozeWord) return;
    stopSpeech();
    const word = appState.clozeWord;
    const isCorrect = !appState.clozeForceWrong && appState.clozeChosen === word;
    const productive = isClozeIndependentRecallEligible();
    const maxG = productive ? 4 : 3;
    let g = !isCorrect ? 1 : (appState.clozeHintUsed ? Math.min(grade, 2) : Math.min(grade, maxG));
    const current = getCard(word);
    const next = applyFsrsGrade(current, g, {
      now: Date.now(),
      mode: 'cloze',
      productive,
      assisted: appState.clozeAssisted,
      hintUsed: appState.clozeHintUsed,
      desiredRetention: appState.prefs.desiredRetention
    });
    appState.srs.cards[word] = next;
    saveSrs();
    recordDailyEffort('review');
    updateFilterCounts();
    advanceAfterGrade(word, g);
    if (!appState.deckComplete) {
      prepareClozeQuestion(pickNextClozeWord(), true);
    } else {
      appState.clozeWord = null;
      appState.clozePromptObj = null;
    }
    renderCloze();
    syncUrlState({ push: false });
    if (isTypedQuiz() && !appState.deckComplete) {
      requestAnimationFrame(() => {
        document.getElementById('quizAnswer')?.focus();
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * 17. Mode 3: 10-Word Sprint                                         *
   * ------------------------------------------------------------------ */

  function startNewSprint() {
    stopSpeech();
    const nextCount = appState.sprintCount + 1;
    const words = selectSprintWords(appState.srs.cards, randomUint32(), Date.now());
    if (words.length === 0) {
      showToast('No words available in this deck to start a sprint.');
      appState.sprint = null;
      saveSprintState();
      renderSprint();
      return;
    }
    appState.sprintCount = nextCount;
    const items = words.map((w, idx) => {
      const c = getCard(w);
      let phase = 'cloze';
      if (c.state === 'new') {
        phase = 'preview';
      } else if (c.state === 'review' && c.s >= 7) {
        // Implementation choice (not a proven optimum; see Kim & Webb 2022, doi:10.1111/lang.12479): switch maturing reviews to alternating Flashcard and Type recall.
        phase = ((c.reps + idx) % 2 === 0) ? 'flashcard' : 'type';
      }
      return {
        word: w,
        phase,
        status: 'pending', // 'pending' | 'queued' | 'cleared' | 'needs_review'
        retries: 0,
        firstAttemptDone: false,
        firstTryClean: false,
        missed: false,
        dueSoon: false,
        previewSentIdx: null
      };
    });

    appState.sprint = {
      items,
      queue: items.map((_, i) => i), // indices into items
      cursor: 0,
      done: false,
      currentHintUsed: false,
      currentAssisted: false,
      currentHintOpen: false,
      currentFlipped: false,
      currentViOpen: false,
      currentLegacyExpanded: false,
      clozeOptions: [],
      clozePromptObj: null,
      clozeAnswered: false,
      clozeChosen: null,
      clozeForceWrong: false,
      clozeDraft: '',
      clozeNudge: null,
      clozeHintLevel: 0
    };

    prepareCurrentSprintStep();
    saveSprintState();
    renderSprint();
  }

  function exitActiveSprint() {
    stopSpeech();
    appState.sprint = null;
    saveSprintState();
    renderSprint();
  }

  function currentSprintItem() {
    const sp = appState.sprint;
    if (!sp || sp.done || sp.cursor >= sp.queue.length) return null;
    return sp.items[sp.queue[sp.cursor]];
  }

  function advanceSprintPreview(item) {
    const sp = appState.sprint;
    if (!sp || !item || item.phase !== 'preview') return;
    stopSpeech();
    item.phase = 'cloze';
    const remainingAfter = sp.queue.length - 1 - sp.cursor;
    if (remainingAfter > 0) {
      // Space retrieval ~3 cards later so recall tests memory rather than 0-second echo
      const insertAt = Math.min(sp.queue.length, sp.cursor + 4);
      sp.queue.splice(insertAt, 0, sp.queue[sp.cursor]);
      sp.cursor += 1;
    }
    prepareCurrentSprintStep();
    saveSprintState();
    renderSprint();
  }

  function prepareCurrentSprintStep() {
    const sp = appState.sprint;
    const item = currentSprintItem();
    if (!item) {
      if (sp) sp.done = true;
      return;
    }
    sp.currentHintUsed = false;
    sp.currentAssisted = false;
    sp.currentHintOpen = false;
    sp.currentFlipped = false;
    sp.currentViOpen = false;
    sp.currentLegacyExpanded = false;
    sp.clozeAnswered = false;
    sp.clozeChosen = null;
    sp.clozeForceWrong = false;
    sp.clozeDraft = '';
    sp.clozeNudge = null;
    sp.clozeHintLevel = 0;

    if (item.phase === 'preview') {
      const pack = getActiveLangPack(item.word);
      item.previewSentIdx = pack.sentence ? 1 : 0;
    } else if (item.phase === 'cloze' || item.phase === 'type') {
      const card = getCard(item.word);
      const meta = getMeta(item.word);
      const pack = getActiveLangPack(item.word);
      const options = buildClozeOptions(item.word, card.reps + item.retries);
      const [s0] = getSentences(item.word);
      const s1 = pack.sentence || '';
      const sents = [s0, s1];
      let idx;
      if (!s1) {
        idx = 0;
      } else if (item.previewSentIdx === 0 || item.previewSentIdx === 1) {
        // Test transfer on the OTHER sentence instead of repeating the preview sentence
        const transferIdx = 1 - item.previewSentIdx;
        idx = sents[transferIdx] ? transferIdx : item.previewSentIdx;
      } else if (pack.themeId === 'global' && card.reps === 0) {
        idx = 0;
      } else {
        idx = card.lastSentIdx === 1 ? 0 : 1;
      }
      let res = sents[idx] ? blankSentence(sents[idx], item.word, meta, options) : { ok: false, text: '', count: 0 };
      let usedIdx = idx;
      if (!res.ok && sents[1 - idx]) {
        usedIdx = 1 - idx;
        res = blankSentence(sents[usedIdx], item.word, meta, options);
      }
      if (res.ok && !appState.readOnlyProtection) {
        appState.srs.cards[item.word] = { ...card, lastSentIdx: usedIdx };
        saveSrs();
      }
      sp.clozeOptions = options;
      sp.clozePromptObj = res.ok
        ? {
            kind: 'sentence',
            blanked: res.text,
            rawSentence: sents[usedIdx],
            sentIdx: usedIdx,
            sentTrack: usedIdx === 0 ? 'global' : pack.themeId
          }
        : {
            kind: 'definition',
            defText: getDisplayDef(item.word),
            rawSentence: s0 || s1,
            sentIdx: 0,
            sentTrack: s0 ? 'global' : pack.themeId
          };
    }
  }

  function finishSprintStep(item, grade, modeUsed, hintUsed, opts = {}) {
    stopSpeech();
    const sp = appState.sprint;
    if (!sp || !item) return;
    const isRetry = item.firstAttemptDone;
    const assisted = Boolean(opts.assisted || sp.currentAssisted);
    const productive = isIndependentRecallEligible({
      mode: modeUsed,
      format: opts.productive ? 'type' : 'choose',
      hintUsed,
      assisted
    });
    const effectiveG = hintUsed ? Math.min(grade, 2) : (modeUsed === 'cloze' && !productive && grade === 4 ? 3 : grade);
    const cleanPass = effectiveG >= 3 && !hintUsed;

    if (!isRetry) {
      // First attempt: apply genuine FSRS-6 update once
      item.firstAttemptDone = true;
      const next = applyFsrsGrade(getCard(item.word), effectiveG, {
        now: Date.now(),
        mode: modeUsed,
        productive: modeUsed === 'cloze' && productive,
        assisted,
        hintUsed,
        desiredRetention: appState.prefs.desiredRetention
      });
      appState.srs.cards[item.word] = next;
      saveSrs();
      recordDailyEffort('review');
      item.dueSoon = next.due - Date.now() <= DAY_MS;

      if (cleanPass) {
        item.firstTryClean = true;
        item.status = 'cleared';
      } else {
        item.missed = true;
        item.retries += 1;
        item.status = 'queued';
        item.phase = modeUsed === 'flashcard' ? 'cloze' : item.phase;
        const insertAt = Math.min(sp.queue.length, sp.cursor + 3);
        sp.queue.splice(insertAt, 0, sp.queue[sp.cursor]);
      }
    } else {
      // Practice retry: never inflate long-term interval during same-session retry
      if (cleanPass) {
        item.status = 'cleared';
      } else if (item.retries >= 2) {
        item.status = 'needs_review';
      } else {
        item.retries += 1;
        item.status = 'queued';
        const insertAt = Math.min(sp.queue.length, sp.cursor + 3);
        sp.queue.splice(insertAt, 0, sp.queue[sp.cursor]);
      }
    }

    sp.cursor += 1;
    if (sp.cursor >= sp.queue.length) {
      sp.done = true;
      recordDailyEffort('sprint');
      updateFilterCounts();
      announce('10-Word Sprint complete.');
    } else {
      prepareCurrentSprintStep();
    }
    saveSprintState();
    renderSprint();
  }

  function createSprintStreakNote() {
    const { streak, restDaysLeft, activeToday } = computeStreak(appState.streak.activeDates);
    const msg = streak > 0
      ? `🔥 ${streak}-day streak · ${restDaysLeft} rest day${restDaysLeft === 1 ? '' : 's'} left this week${activeToday ? ' · Today complete' : ''}`
      : `Daily habit: Finish 1 sprint (or 15 card reviews) to start your streak · ${restDaysLeft} rest days/week included.`;
    return el('div', { className: 'sprint-streak-note' }, [
      el('span', { text: msg }),
      el('button', {
        type: 'button',
        className: 'btn btn-ghost btn-sm',
        text: 'How streaks work',
        onClick: openAboutProgress
      })
    ]);
  }

  function createSprintActiveDeckChip() {
    const wl = getActiveWordlistObj();
    if (!wl) return null;
    return el('div', { className: 'active-deck-row' }, [
      el('button', {
        type: 'button',
        className: 'active-deck-chip',
        'aria-label': 'Clear exam deck filter and show all words',
        onClick: () => setWordlist('all')
      }, [
        el('span', { text: `Deck: ${wl.shortLabel} (${wl.words.length})` }),
        el('span', { className: 'active-deck-close', 'aria-hidden': 'true', text: '×' })
      ])
    ]);
  }

  function createSprintDeckSelect() {
    const lists = dataset.wordlists || [];
    if (lists.length === 0) return null;
    const select = el('select', {
      id: 'sprintWordlistSelect',
      className: 'deck-select',
      'aria-label': 'Choose deck for 10-Word Sprint',
      onChange: e => setWordlist(e.target.value)
    }, buildWordlistOptionNodes());
    select.value = appState.prefs.activeWordlist;
    return el('div', { className: 'sprint-deck-row' }, [
      el('label', { for: 'sprintWordlistSelect', className: 'deck-select-label', text: 'Sprint deck' }),
      select
    ]);
  }

  function renderSprint() {
    appState.renderSeq += 1;
    const mount = document.getElementById('sprintMount');
    if (!mount) return;

    const rail = document.getElementById('progressRail');
    if (rail) rail.hidden = (appState.prefs.studyMode === 'about' || (appState.prefs.studyMode === 'sprint' && !appState.sprint));

    if (!appState.sprint) {
      mount.dataset.cardKey = '';
      const previewCounts = computeFilterCounts();
      const activeWl = getActiveWordlistObj();
      const deckPicker = createSprintDeckSelect();
      const sprintSize = Math.min(10, previewCounts.all || 10);
      updateProgressBar(0, 1);
      mount.replaceChildren(el('div', { className: 'sprint-card' }, [
        el('h2', { className: 'panel-title', text: '10-Word Sprint' }),
        deckPicker,
        el('p', {
          className: 'definition-text',
          text: activeWl
            ? `Focus on ${sprintSize} hand-picked words from ${activeWl.name} in ~3 minutes — new words preview first and return for recall a few cards later, while due reviews mix right in. Any word you miss comes back until it sticks.`
            : "Focus on 10 hand-picked words in ~3 minutes — new words preview first and return for recall a few cards later, while due reviews mix right in. Any word you miss comes back until it sticks."
        }),
        createSprintStreakNote(),
        el('div', { className: 'stats-row' }, [
          el('div', { className: 'stat-tile' }, [
            el('span', { className: 'stat-num', text: String(Math.min(6, previewCounts.due)) }),
            el('span', { className: 'stat-lbl', text: 'Due to review' })
          ]),
          el('div', { className: 'stat-tile' }, [
            el('span', { className: 'stat-num', text: String(previewCounts.new) }),
            el('span', { className: 'stat-lbl', text: 'New words available' })
          ]),
          el('div', { className: 'stat-tile' }, [
            el('span', { className: 'stat-num', text: 'Up to 2' }),
            el('span', { className: 'stat-lbl', text: 'Practice retries' })
          ])
        ]),
        el('p', { className: 'science-tip', text: 'Short spaced sessions build far stronger long-term memory than cramming.' }),
        el('div', { className: 'cta-row' }, [
          el('button', { type: 'button', className: 'btn btn-primary', text: 'Start 10-Word Sprint', onClick: startNewSprint })
        ])
      ]));
      return;
    }

    const sp = appState.sprint;
    const clearedCount = sp.items.filter(it => it.status === 'cleared').length;
    updateProgressBar(clearedCount, sp.items.length || 1);

    const pips = el('div', { className: 'sprint-pips', role: 'list', 'aria-label': 'Sprint progress' }, sp.items.map((it, i) => {
      const curItem = currentSprintItem();
      const status = (curItem === it && !sp.done) ? 'current' : it.status;
      return el('span', {
        className: 'sprint-pip',
        role: 'listitem',
        dataset: { status },
        'aria-label': `Word ${i + 1}: ${status}`,
        title: `${i + 1}: ${status}`
      });
    }));

    if (sp.done) {
      mount.dataset.cardKey = '';
      const firstTry = sp.items.filter(it => it.firstTryClean).length;
      const pct = sp.items.length > 0 ? Math.round((firstTry / sp.items.length) * 100) : 0;
      const returnSoon = sp.items.filter(it => it.dueSoon).length;
      const missedItems = sp.items.filter(it => it.missed || it.status === 'needs_review');

      const children = [
        pips,
        el('h2', { className: 'panel-title', text: 'Sprint Summary' }),
        createSprintActiveDeckChip(),
        createSprintStreakNote(),
        el('div', { className: 'stats-row' }, [
          el('div', { className: 'stat-tile' }, [
            el('span', { className: 'stat-num', text: `${pct}%` }),
            el('span', { className: 'stat-lbl', text: 'First-try accuracy' })
          ]),
          el('div', { className: 'stat-tile' }, [
            el('span', { className: 'stat-num', text: `${clearedCount}/${sp.items.length}` }),
            el('span', { className: 'stat-lbl', text: 'Words cleared' })
          ]),
          el('div', { className: 'stat-tile' }, [
            el('span', { className: 'stat-num', text: String(returnSoon) }),
            el('span', { className: 'stat-lbl', text: 'Returning soon' })
          ])
        ]),
        el('p', { className: 'science-tip', text: 'Short spaced sessions build far stronger long-term memory than cramming.' })
      ];

      if (missedItems.length > 0) {
        children.push(el('h3', { className: 'setting-heading', text: 'Words to keep practicing' }));
        children.push(el('ul', { className: 'missed-list' }, missedItems.map(it =>
          el('li', { className: 'missed-row' }, [
            el('div', { className: 'missed-info' }, [
              el('div', { className: 'missed-word' }, [
                document.createTextNode(getDisplayWord(it.word)),
                el('span', {
                  className: 'missed-status-tag',
                  dataset: { status: it.status === 'needs_review' ? 'needs_review' : 'cleared' },
                  text: it.status === 'needs_review' ? 'Needs review' : 'Cleared'
                })
              ]),
              el('p', { className: 'missed-def', text: getDisplayDef(it.word) || '' })
            ]),
            el('div', { className: 'meta-line' }, [
              createAudioBtn('Listen', () => speakWord(it.word, false), true, `Play ${getDisplayWord(it.word)} at normal speed`, true),
              createAudioBtn('Slow', () => speakWord(it.word, true), true, `Play ${getDisplayWord(it.word)} slowly (${appState.prefs.slowRate.toFixed(2)}×)`, false),
              createCopyLinkBtn(it.word, { label: 'Link' })
            ])
          ])
        )));
      }

      children.push(el('div', { className: 'cta-row' }, [
        el('button', { type: 'button', className: 'btn btn-primary', text: 'Start Next 10-Word Sprint', onClick: startNewSprint }),
        el('button', { type: 'button', className: 'btn btn-secondary', text: 'Review Due Cards', onClick: () => { setFilter('due'); setMode('flashcard'); } }),
        el('button', { type: 'button', className: 'btn btn-ghost', text: 'Return to Cards', onClick: () => setMode('flashcard') })
      ]));

      mount.replaceChildren(el('div', { className: 'summary-card' }, children));
      return;
    }

    const item = currentSprintItem();
    const word = item.word;
    const meta = getMeta(word);
    const card = getCard(word);
    const nextSprintItem = (sp.cursor + 1 < sp.queue.length) ? sp.items[sp.queue[sp.cursor + 1]] : null;
    const nextSprintWord = nextSprintItem ? nextSprintItem.word : null;
    const nextCardKey = `sprint:${sp.cursor}:${word}:${item.phase}:${item.phase === 'flashcard' ? (sp.currentFlipped ? 'back' : 'front') : 'q'}`;
    const animateEnter = mount.dataset.cardKey !== nextCardKey;
    mount.dataset.cardKey = nextCardKey;
    const slotLabel = item.firstAttemptDone
      ? `Quick retry ${item.retries}/2 (practice round)`
      : `Cleared ${clearedCount} / ${sp.items.length}`;

    const header = el('div', { className: 'sprint-header' }, [
      el('div', { className: 'stage-meta' }, [
        el('span', { className: 'meta-counter', text: slotLabel }),
        el('div', { className: 'sprint-header-actions' }, [
          el('span', { className: 'meta-hint', text: item.phase === 'preview' ? 'Word Preview' : (item.phase === 'flashcard' ? 'Memory Recall' : (item.phase === 'type' ? 'Typed Recall' : 'Context Quiz')) }),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            text: 'Exit Sprint',
            title: 'Return to Sprint setup',
            onClick: exitActiveSprint
          })
        ])
      ]),
      pips
    ]);

    let bodyNode;
    if (item.phase === 'preview') {
      const fig = createSafeImageFigure(word, meta, {
        mode: 'back',
        revealAlt: true,
        showCaption: true,
        idSuffix: 'sprint-preview',
        expandLegacy: sp.currentLegacyExpanded,
        onToggleLegacy: () => {
          sp.currentLegacyExpanded = !sp.currentLegacyExpanded;
          renderSprint();
        }
      });
      const remainingAfter = sp.queue.length - 1 - sp.cursor;
      const previewDef = getDisplayDef(word) || 'Definition unavailable.';
      const previewPack = getActiveLangPack(word);
      const [previewS0] = getSentences(word);
      const previewSent = previewPack.sentence || previewS0;
      const previewLabel = previewPack.sentence ? (previewPack.exampleLabel || 'Everyday Example') : 'Global Example';
      const previewTrack = previewPack.sentence ? previewPack.themeId : 'global';
      const bChildren = [
        el('div', { className: 'card-topbar' }, [
          el('div', { className: 'meta-badges' }, [
            meta.pos ? el('span', { className: 'pos-badge', text: meta.pos }) : null,
            meta.ipa ? el('span', { className: 'ipa-text', text: meta.ipa }) : null,
            createToneBadge(meta.tone),
            createFormNoteChip(word, meta, previewDef)
          ]),
          el('div', { className: 'card-topbar-right' }, [
            createCopyLinkBtn(word),
            el('span', { className: 'srs-badge', text: 'New Word' })
          ])
        ]),
        el('h2', { className: 'headword-md', text: getDisplayWord(word) }),
        el('div', { className: 'meta-line' }, [
          createAudioBtn('Listen', () => speakWord(word, false), true, `Play ${getDisplayWord(word)} at normal speed (1.0×)`, true),
          createAudioBtn('Slow', () => speakWord(word, true), true, `Play ${getDisplayWord(word)} slowly (${appState.prefs.slowRate.toFixed(2)}×)`, false)
        ]),
        el('p', { className: 'definition-text', text: previewDef })
      ];
      if (previewSent) {
        bChildren.push(createSentenceBlock(previewLabel, previewSent, word, meta, previewTrack));
      }
      if (meta.collocation) {
        bChildren.push(el('div', { className: 'meta-line' }, [
          el('span', { className: 'field-label', text: 'Common phrase' }),
          createCollocationAudioChip(word, meta.collocation)
        ]));
      }
      const viPreview = createViSection(word, card, {
        isRevealed: true,
        isOpen: sp.currentViOpen,
        idSuffix: 'sprint-preview',
        onToggle: () => {
          sp.currentViOpen = !sp.currentViOpen;
          renderSprint();
        }
      });
      if (viPreview) bChildren.push(viPreview);

      bChildren.push(el('button', {
        type: 'button',
        className: 'btn btn-primary btn-full',
        text: remainingAfter > 0 ? 'Got it — Quiz in a few cards →' : 'Quiz This Word →',
        onClick: () => advanceSprintPreview(item)
      }));
      bodyNode = el('article', { className: animateEnter ? 'study-card is-entering' : 'study-card' }, [
        fig,
        el('div', { className: 'card-back-body' }, bChildren)
      ]);
    } else if (item.phase === 'flashcard') {
      const [s0] = getSentences(word);
      bodyNode = buildFlashcardNode(word, meta, card, getDisplayDef(word), s0, {
        idSuffix: 'sprint-card',
        flipped: sp.currentFlipped,
        hintUsed: sp.currentHintUsed,
        hintOpen: sp.currentHintOpen,
        viRevealed: sp.currentViOpen,
        legacyBackExpanded: sp.currentLegacyExpanded,
        animateEnter,
        onFlip: () => {
          stopSpeech();
          sp.currentFlipped = !sp.currentFlipped;
          if (sp.currentFlipped) sp.currentHintOpen = false;
          renderSprint();
        },
        onToggleHint: () => {
          if (sp.currentFlipped) return;
          sp.currentHintOpen = !sp.currentHintOpen;
          if (sp.currentHintOpen) {
            sp.currentHintUsed = true;
            announce('Hint opened. Maximum grade capped at Hard.');
          }
          renderSprint();
        },
        onToggleVi: () => {
          sp.currentViOpen = !sp.currentViOpen;
          renderSprint();
        },
        onToggleLegacy: () => {
          sp.currentLegacyExpanded = !sp.currentLegacyExpanded;
          renderSprint();
        }
      });

      const gradeWrap = sp.currentFlipped
        ? createGradeBar(card, {
            mode: 'flashcard',
            hintUsed: sp.currentHintUsed,
            wrongOnly: false,
            isRetry: item.firstAttemptDone,
            onGrade: g => finishSprintStep(item, g, 'flashcard', sp.currentHintUsed)
          })
        : null;

      mount.replaceChildren(header, bodyNode, ...(gradeWrap ? [gradeWrap] : []));
      preloadWordImage(word);
      if (nextSprintWord) preloadWordImage(nextSprintWord);
      return;
    } else {
      const isTypedPhase = item.phase === 'type';
      if (!isTypedPhase && !sp.clozeAnswered) {
        sp.currentAssisted = true;
      }
      const isSprintProductive = isSprintClozeIndependentRecallEligible(sp, item);
      bodyNode = buildClozeNode(word, meta, card, sp.clozeOptions, sp.clozePromptObj, {
        idSuffix: isTypedPhase ? 'sprint-type' : 'sprint-cloze',
        typed: isTypedPhase,
        productive: isSprintProductive,
        assisted: sp.currentAssisted,
        animateEnter,
        draftValue: sp.clozeDraft || '',
        onDraftInput: v => { sp.clozeDraft = v; },
        nudge: sp.clozeNudge,
        onNudge: nudgeObj => {
          sp.clozeNudge = nudgeObj;
          sp.currentHintUsed = true;
          announce(nudgeObj.message);
          saveSprintState();
          renderSprint();
          const inputEl = document.getElementById('quizAnswer');
          if (inputEl) {
            inputEl.focus();
            inputEl.select();
          }
        },
        onSwitchToChoose: isTypedPhase
          ? () => {
              item.phase = 'cloze';
              sp.currentAssisted = true;
              sp.clozeNudge = null;
              sp.clozeDraft = '';
              saveSprintState();
              renderSprint();
            }
          : null,
        answered: sp.clozeAnswered,
        chosen: sp.clozeChosen,
        forceWrong: sp.clozeForceWrong,
        hintLevel: sp.clozeHintLevel,
        hintUsed: sp.currentHintUsed,
        viShown: sp.currentViOpen,
        isRetry: item.firstAttemptDone,
        onPick: (opt, forceWrong = false) => {
          if (sp.clozeAnswered) return;
          sp.clozeNudge = null;
          sp.clozeAnswered = true;
          sp.clozeChosen = opt;
          sp.clozeForceWrong = Boolean(forceWrong);
          const isOk = !sp.clozeForceWrong && opt === word;
          if (appState.prefs.quizAutoTts) {
            speakWord(word, false, null, { auto: true });
          }
          announce(isOk ? 'Correct answer.' : `Incorrect. The correct answer is ${getDisplayWord(word)}.`);
          renderSprint();
        },
        onHint: () => {
          if (sp.clozeAnswered || sp.clozeHintLevel >= 1) return;
          sp.clozeHintLevel = 1;
          sp.currentHintUsed = true;
          announce('Hint shown. Maximum grade capped at Hard.');
          renderSprint();
        },
        onRevealVi: () => {
          const pack = getActiveLangPack(word);
          if (sp.clozeAnswered || !hasNativeLangTheme() || appState.prefs.viMode === 'off' || !pack.hasPack || !pack.gloss) return;
          sp.clozeHintLevel = 2;
          sp.currentHintUsed = true;
          sp.currentViOpen = true;
          announce(`${pack.englishName} hint revealed. Maximum grade capped at Hard.`);
          renderSprint();
        },
        onToggleFeedbackVi: () => {
          sp.currentViOpen = !sp.currentViOpen;
          renderSprint();
        },
        onConfirmGrade: g => finishSprintStep(item, g, 'cloze', sp.currentHintUsed, { productive: isSprintClozeIndependentRecallEligible(sp, item), assisted: sp.currentAssisted })
      });
    }

    mount.replaceChildren(header, bodyNode);
    preloadWordImage(word);
    if (nextSprintWord) preloadWordImage(nextSprintWord);
  }

  /* ------------------------------------------------------------------ *
   * 17B. Mode 4: About / Guide Page                                    *
   * ------------------------------------------------------------------ */

  function makeShortcutRow(keys, desc) {
    const dtChildren = [];
    for (let i = 0; i < keys.length; i++) {
      const part = keys[i];
      if (part.kbd) dtChildren.push(el('kbd', { text: part.kbd }));
      else dtChildren.push(document.createTextNode(part.text));
    }
    return [el('dt', null, dtChildren), el('dd', { text: desc })];
  }

  function buildAboutWordlistsSection(allCountStr) {
    if (!dataset.wordlists || dataset.wordlists.length === 0) return null;
    const activeId = appState.prefs.activeWordlist;

    const headChildren = [
      el('h2', { className: 'about-section-title', text: 'Exam Wordlists & Sources' })
    ];
    if (activeId !== 'all') {
      headChildren.push(el('button', {
        type: 'button',
        className: 'btn btn-ghost btn-sm',
        text: `All Words (${allCountStr})`,
        'aria-label': `Clear exam deck filter and show all ${allCountStr} words`,
        onClick: () => setWordlist('all')
      }));
    }

    const cards = dataset.wordlists.map(d => {
      const isActive = activeId === d.id;
      const coverageText = d.totalInSource
        ? `${d.words.length.toLocaleString()} words in this deck · from ${d.totalInSource.toLocaleString()}-word source`
        : `${d.words.length.toLocaleString()} words in this deck`;

      const headMeta = [
        el('span', { className: 'exam-badge', dataset: { exam: d.exam }, text: d.exam }),
        el('span', { className: 'wordlist-coverage', text: coverageText })
      ];
      if (isActive) {
        headMeta.push(el('span', { className: 'wordlist-active-tag', text: 'Active' }));
      }

      const sourceParts = [];
      const attrText = d.sourceTitle && d.sourceAuthor
        ? `${d.sourceTitle} — ${d.sourceAuthor}`
        : (d.sourceTitle || d.sourceAuthor);
      if (attrText) {
        sourceParts.push(el('span', { text: attrText }));
      }
      if (typeof d.sourceUrl === 'string' && d.sourceUrl.startsWith('https://')) {
        sourceParts.push(el('a', {
          className: 'wordlist-source-link',
          href: d.sourceUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: 'View source ↗'
        }));
      }

      const cardChildren = [
        el('div', { className: 'wordlist-card-head' }, headMeta),
        el('h3', { className: 'wordlist-card-title', text: d.name })
      ];
      if (d.description) {
        cardChildren.push(el('p', { className: 'wordlist-card-desc', text: d.description }));
      }
      if (d.methodologyNote) {
        cardChildren.push(el('p', { className: 'wordlist-card-method', text: d.methodologyNote }));
      }
      cardChildren.push(el('div', { className: 'wordlist-card-foot' }, [
        el('div', { className: 'wordlist-source' }, sourceParts),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm wordlist-study-btn',
          'aria-label': `Study ${d.name} (${d.words.length} words)`,
          text: 'Study this deck →',
          onClick: () => setWordlist(d.id, { resetFilter: true, switchToCards: true })
        })
      ]));

      return el('article', {
        className: 'wordlist-card',
        dataset: { active: String(isActive), wordlistId: d.id }
      }, cardChildren);
    });

    return el('section', { className: 'about-card', id: 'aboutWordlists' }, [
      el('div', { className: 'about-wordlists-head' }, headChildren),
      el('p', {
        className: 'about-body',
        text: `Scope Cards, Context Quiz, and 10-Word Sprint to a focused GRE or TOEFL exam deck anytime under Deck options. Your spaced-repetition history stays shared across all ${allCountStr} words, and Context Quiz continues drawing distractors from the full lexicon.`
      }),
      el('div', { className: 'wordlist-cards' }, cards)
    ]);
  }

  function renderAbout() {
    const mount = document.getElementById('aboutMount');
    if (!mount) return;

    const counts = computeFilterCounts(Date.now(), dataset.words);
    const { streak, restDaysLeft, activeToday } = computeStreak(appState.streak.activeDates);
    const todayLog = hasOwn(appState.streak.dailyLog, localDateKey())
      ? appState.streak.dailyLog[localDateKey()]
      : { reviews: 0, sprints: 0 };

    let reviewedCount = 0;
    for (let i = 0; i < dataset.words.length; i++) {
      if (getCard(dataset.words[i]).reps > 0) reviewedCount += 1;
    }

    const activeTheme = appState.prefs.culturalTheme;

    const modesCard = el('section', { className: 'about-card', id: 'aboutModes' }, [
      el('h2', { className: 'panel-title', text: 'How vocabcards works' }),
      el('p', {
        className: 'about-lead',
        text: `A calm, focused trainer for ${counts.all.toLocaleString()} advanced English words (C1/C2, GRE, TOEFL, and IELTS) — built around active recall, relatable everyday examples, and guilt-free daily study.`
      }),
      el('div', { className: 'about-modes-grid' }, [
        el('div', { className: 'about-mode-card' }, [
          el('div', null, [
            el('h3', { className: 'about-mode-title', text: 'Cards' }),
            el('p', {
              className: 'about-mode-desc',
              text: 'Flip cards at your own pace, listen at normal or slow speed, use an optional hint, and rate your recall (Again, Hard, Good, Easy).'
            })
          ]),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: 'Open Cards →',
            onClick: () => setMode('flashcard')
          })
        ]),
        el('div', { className: 'about-mode-card' }, [
          el('div', null, [
            el('h3', { className: 'about-mode-title', text: 'Context Quiz' }),
            el('p', {
              className: 'about-mode-desc',
              text: 'Practice real sentences by choosing from 4 close options, typing the missing word, or switching to Listen & Type for audio dictation and spoken repetition.'
            })
          ]),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: 'Try Context Quiz →',
            onClick: () => setMode('cloze')
          })
        ]),
        el('div', { className: 'about-mode-card' }, [
          el('div', null, [
            el('h3', { className: 'about-mode-title', text: '10-Word Sprint' }),
            el('p', {
              className: 'about-mode-desc',
              text: 'A focused ~3-minute session mixing due reviews with spaced-apart new words so look-alikes don’t blur together. Missed words return until they stick.'
            })
          ]),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: 'Start 10-Word Sprint →',
            onClick: () => setMode('sprint')
          })
        ])
      ])
    ]);

    const allCountStr = counts.all.toLocaleString();
    const hiCount = getThemePackWordCount('hi') || 50;
    const zhCount = getThemePackWordCount('zh') || 50;

    const wordlistsCard = buildAboutWordlistsSection(allCountStr);

    const languageCard = el('section', { className: 'about-card', id: 'aboutLanguage' }, [
      el('h2', { className: 'about-section-title', text: 'Cultural Themes & Native-Language Support' }),
      el('p', {
        className: 'about-body',
        text: 'Each word separates relatable English usage from native-language meaning so your brain strengthens English recall first:'
      }),
      el('ul', { className: 'about-list' }, [
        el('li', null, [
          el('strong', { text: 'Everyday Cultural Examples: ' }),
          document.createTextNode('Written in natural English using familiar modern settings across Vietnam, India, or China — paired alongside a Global Example.')
        ]),
        el('li', null, [
          el('strong', { text: 'Native-Language Meaning Bridge: ' }),
          document.createTextNode('Provides Vietnamese (Tiếng Việt & Từ Hán-Việt), Hindi (हिन्दी), or Chinese (中文) meanings and register tips. Hidden on the card back until you tap to reveal (or press V) by default, and switchable to Always show or Hide anytime in Settings.')
        ]),
        el('li', null, [
          el('strong', { text: 'Live Cultural Theme Packs: ' }),
          document.createTextNode(`Switch anytime in Settings between Vietnamese (${allCountStr} cards), Hindi (${hiCount}-card preview — live in Settings!), Chinese (${zhCount}-card preview — live in Settings!), and English only (Global). Preview themes automatically place their ${hiCount} starter cards first and add a pack filter in Deck options.`)
        ])
      ]),
      el('div', { className: 'about-theme-pills', 'aria-label': 'Cultural theme availability' }, [
        el('span', {
          className: 'about-theme-pill' + (activeTheme === 'vi' ? ' is-active' : ''),
          text: `Vietnamese (${allCountStr} cards)${activeTheme === 'vi' ? ' · Active' : ''}`
        }),
        el('span', {
          className: 'about-theme-pill' + (activeTheme === 'hi' ? ' is-active' : ''),
          text: `Hindi (${hiCount}-card preview — live in Settings!)${activeTheme === 'hi' ? ' · Active' : ''}`
        }),
        el('span', {
          className: 'about-theme-pill' + (activeTheme === 'zh' ? ' is-active' : ''),
          text: `Chinese (${zhCount}-card preview — live in Settings!)${activeTheme === 'zh' ? ' · Active' : ''}`
        }),
        el('span', {
          className: 'about-theme-pill' + (activeTheme === 'global' ? ' is-active' : ''),
          text: `English only (Global)${activeTheme === 'global' ? ' · Active' : ''}`
        })
      ]),
      el('div', { className: 'cta-row' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: 'Open Theme Settings',
          onClick: openSettingsModal
        })
      ])
    ]);

    const progressCard = el('section', { className: 'about-card', id: 'aboutProgress' }, [
      el('h2', { className: 'about-section-title', text: 'Memory Scheduling & Guilt-Free Streaks' }),
      el('div', { className: 'stats-row' }, [
        el('div', { className: 'stat-tile' }, [
          el('span', { className: 'stat-num', text: streak > 0 ? `🔥 ${streak}d` : '0d' }),
          el('span', { className: 'stat-lbl', text: activeToday ? 'Streak · Done today' : 'Current streak' })
        ]),
        el('div', { className: 'stat-tile' }, [
          el('span', { className: 'stat-num', text: `${restDaysLeft} / 2` }),
          el('span', { className: 'stat-lbl', text: 'Rest days left (7d)' })
        ]),
        el('div', { className: 'stat-tile' }, [
          el('span', { className: 'stat-num', text: `${counts.mastered} / ${reviewedCount}` }),
          el('span', { className: 'stat-lbl', text: 'Mastered / Reviewed' })
        ])
      ]),
      el('p', {
        className: 'setting-desc',
        text: `Today so far: ${todayLog.reviews} review${todayLog.reviews === 1 ? '' : 's'} · ${todayLog.sprints} sprint${todayLog.sprints === 1 ? '' : 's'}.`
      }),
      el('ul', { className: 'about-list' }, [
        el('li', null, [
          el('strong', { text: 'Adaptive spacing (Again / Hard / Good / Easy): ' }),
          document.createTextNode('Missed words come back quickly (10 minutes); tricky words return tomorrow; words you recall cleanly stretch out to days, weeks, and months right before you would naturally forget them.')
        ]),
        el('li', null, [
          el('strong', { text: 'Honest hints: ' }),
          document.createTextNode('Opening a hint helps you learn, and automatically caps that card’s grade at Hard so the scheduler gives it extra reinforcement.')
        ]),
        el('li', null, [
          el('strong', { text: 'Guilt-free streaks: ' }),
          document.createTextNode('Complete 1 Sprint or 15 card reviews in a day to extend your streak. Every rolling 7-day week includes 2 built-in rest days — no hearts, no lives, and no countdown timers.')
        ])
      ])
    ]);

    const shortcutItems = [
      ...makeShortcutRow([{ kbd: 'Space' }], 'Flip card / Continue after answer'),
      ...makeShortcutRow([{ kbd: '←' }, { text: ' ' }, { kbd: '→' }], 'Previous / Next card'),
      ...makeShortcutRow([{ kbd: '1' }, { text: '–' }, { kbd: '4' }], 'Grade card / Pick Context Quiz choice'),
      ...makeShortcutRow([{ kbd: 'H' }], 'Toggle hint (caps grade at Hard)'),
      ...makeShortcutRow([{ kbd: 'V' }], 'Show or hide native-language meaning on card back'),
      ...makeShortcutRow([{ kbd: 'Shift' }, { text: '+' }, { kbd: 'V' }], 'Show native-language hint in Context Quiz (caps at Hard)'),
      ...makeShortcutRow([{ kbd: 'S' }, { text: ' / ' }, { kbd: 'Shift' }, { text: '+' }, { kbd: 'S' }], 'Listen to word (normal / slow)'),
      ...makeShortcutRow([{ kbd: 'C' }, { text: ' / ' }, { kbd: 'Shift' }, { text: '+' }, { kbd: 'C' }], 'Listen to common phrase (normal / slow)'),
      ...makeShortcutRow([{ kbd: 'A' }, { text: ' / ' }, { kbd: 'Shift' }, { text: '+' }, { kbd: 'A' }], 'Listen to example sentence (normal / slow)'),
      ...makeShortcutRow([{ kbd: '/' }], 'Search vocabulary from anywhere'),
      ...makeShortcutRow([{ kbd: 'Esc' }], 'Close settings, clear search, or hide hint')
    ];

    const shortcutsCard = el('section', { className: 'about-card', id: 'aboutShortcuts' }, [
      el('h2', { className: 'about-section-title', text: 'Keyboard Shortcuts' }),
      el('dl', { className: 'shortcut-grid' }, shortcutItems)
    ]);

    mount.replaceChildren(el('div', { className: 'about-stack' }, [
      modesCard,
      wordlistsCard,
      languageCard,
      progressCard,
      shortcutsCard
    ]));
  }

  function openAboutProgress() {
    setMode('about', { section: 'progress' });
    scrollToAboutSection('progress');
  }

  /* ------------------------------------------------------------------ *
   * 18. Chrome, Theme, Search, Deck Options, Settings & Backup         *
   * ------------------------------------------------------------------ */

  function isEffectiveDarkTheme() {
    if (appState.prefs.theme === 'dark') return true;
    if (appState.prefs.theme === 'light') return false;
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyTheme() {
    const root = document.documentElement;
    if (appState.prefs.theme === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', appState.prefs.theme);
    }
    const dynMeta = document.getElementById('dynamicThemeColor');
    if (dynMeta) {
      dynMeta.setAttribute('content', isEffectiveDarkTheme() ? '#141619' : '#FAF7F2');
    }
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      const lbl = appState.prefs.theme === 'auto' ? 'Auto' : (appState.prefs.theme === 'dark' ? 'Dark' : 'Light');
      btn.setAttribute('aria-label', `Theme: ${lbl}. Click to switch`);
      btn.title = `Theme: ${lbl}`;
    }
  }

  function updateStreakUI() {
    const pill = document.getElementById('streakPill');
    const txt = document.getElementById('streakText');
    if (!pill || !txt) return;
    const { streak, restDaysLeft } = computeStreak(appState.streak.activeDates);
    if (streak <= 0) {
      pill.hidden = true;
      return;
    }
    pill.hidden = false;
    txt.textContent = `${streak}d`;
    pill.setAttribute(
      'aria-label',
      `${streak}-day study streak, ${restDaysLeft} rest day${restDaysLeft === 1 ? '' : 's'} left this week. Open scheduling guide.`
    );
  }

  function toggleDeckOptions(forceState) {
    const tray = document.getElementById('deckOptionsTray');
    const btn = document.getElementById('deckOptionsBtn');
    if (!tray || !btn) return;
    const next = typeof forceState === 'boolean' ? forceState : tray.hidden;
    appState.deckOptionsOpen = next;
    tray.hidden = !next;
    btn.setAttribute('aria-expanded', String(next));
  }

  function openQuickSearch() {
    const toolbar = document.getElementById('deckToolbar');
    const input = document.getElementById('searchInput');
    const btn = document.getElementById('searchToggleBtn');
    if (!toolbar || !input) return;
    const mode = appState.prefs.studyMode;
    if (mode === 'sprint' || mode === 'about') {
      appState.searchOverlayOpen = true;
      toolbar.hidden = false;
      toolbar.classList.add('is-search-only');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    }
    input.focus();
    input.select();
  }

  function closeQuickSearch() {
    const toolbar = document.getElementById('deckToolbar');
    const btn = document.getElementById('searchToggleBtn');
    appState.searchOverlayOpen = false;
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (toolbar) {
      toolbar.classList.remove('is-search-only');
      const mode = appState.prefs.studyMode;
      toolbar.hidden = (mode === 'sprint' || mode === 'about');
    }
  }

  function toggleQuickSearch() {
    if (appState.searchOverlayOpen) {
      const input = document.getElementById('searchInput');
      if (input) {
        input.value = '';
        input.blur();
      }
      hideSearchResults();
      closeQuickSearch();
      return;
    }
    openQuickSearch();
  }

  function buildWordlistOptionNodes() {
    const lists = dataset.wordlists || [];
    const nodes = [
      el('option', { value: 'all', text: `All Words (${dataset.words.length.toLocaleString()})` })
    ];

    const greDecks = lists.filter(d => d.exam === 'GRE');
    if (greDecks.length > 0) {
      nodes.push(el('optgroup', { label: 'GRE Decks' }, greDecks.map(d =>
        el('option', { value: d.id, text: `${d.shortLabel} (${d.words.length})` })
      )));
    }

    const toeflDecks = lists.filter(d => d.exam === 'TOEFL');
    if (toeflDecks.length > 0) {
      nodes.push(el('optgroup', { label: 'TOEFL Decks' }, toeflDecks.map(d =>
        el('option', { value: d.id, text: `${d.shortLabel} (${d.words.length})` })
      )));
    }

    const otherDecks = lists.filter(d => d.exam !== 'GRE' && d.exam !== 'TOEFL');
    if (otherDecks.length > 0) {
      nodes.push(el('optgroup', { label: 'Other Decks' }, otherDecks.map(d =>
        el('option', { value: d.id, text: `${d.shortLabel} (${d.words.length})` })
      )));
    }
    return nodes;
  }

  function populateWordlistSelect() {
    const wrap = document.getElementById('wordlistSelectWrap');
    const select = document.getElementById('wordlistSelect');
    if (!select) return;
    const lists = dataset.wordlists || [];
    if (wrap) wrap.hidden = lists.length === 0;
    if (lists.length === 0) return;

    select.replaceChildren(...buildWordlistOptionNodes());
    select.value = appState.prefs.activeWordlist;
  }

  function updateFilterCounts() {
    const counts = computeFilterCounts();
    const map = [
      ['countAll', counts.all],
      ['countDue', counts.due],
      ['countNew', counts.new],
      ['countMastered', counts.mastered],
      ['countIllustrated', counts.illustrated],
      ['countThemePack', counts.themePack]
    ];
    for (let i = 0; i < map.length; i++) {
      const node = document.getElementById(map[i][0]);
      if (node) node.textContent = String(map[i][1]);
    }
    const activeTheme = appState.prefs.culturalTheme;
    const themeCfg = getActiveThemeConfig();
    const activeWl = getActiveWordlistObj();
    const illusBtn = document.getElementById('illustratedFilterBtn');
    const allIllustrated = counts.all > 0 && counts.illustrated === counts.all;
    if (illusBtn) {
      illusBtn.hidden = allIllustrated;
    }
    const packBtn = document.getElementById('themePackFilterBtn');
    const packLbl = document.getElementById('themePackFilterLabel');
    if (packBtn) {
      packBtn.hidden = !isPreviewPackTheme(activeTheme);
    }
    if (packLbl && themeCfg.packFilterLabel) {
      packLbl.textContent = themeCfg.packFilterLabel;
    }
    const wlSelect = document.getElementById('wordlistSelect');
    if (wlSelect && wlSelect.value !== appState.prefs.activeWordlist) {
      wlSelect.value = appState.prefs.activeWordlist;
    }
    const deckRow = document.getElementById('activeDeckRow');
    const deckChipText = document.getElementById('activeDeckChipText');
    if (deckRow && deckChipText) {
      if (activeWl) {
        deckRow.hidden = false;
        deckChipText.textContent = `Deck: ${activeWl.shortLabel}`;
      } else {
        deckRow.hidden = true;
      }
    }
    document.querySelectorAll('.filter-pill').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === appState.prefs.activeFilter));
    });
    const orderBtn = document.getElementById('orderToggleBtn');
    if (orderBtn) {
      orderBtn.textContent = appState.prefs.orderMode === 'smart'
        ? 'Word order: Mixed (avoids look-alikes)'
        : 'Word order: A–Z';
    }
    const optBtn = document.getElementById('deckOptionsBtn');
    const optLbl = document.getElementById('deckOptionsLabel');
    if (optBtn && optLbl) {
      const isNewArt = appState.prefs.activeFilter === 'illustrated' && !allIllustrated;
      const isPackFilter = appState.prefs.activeFilter === 'themePack' && isPreviewPackTheme(activeTheme);
      optBtn.dataset.hasActive = String(isNewArt || isPackFilter || Boolean(activeWl));
      if (isPackFilter) {
        optLbl.textContent = `Deck options · ${themeCfg.packFilterLabel}`;
      } else if (isNewArt) {
        optLbl.textContent = 'Deck options · New Art';
      } else {
        optLbl.textContent = 'Deck options';
      }
    }
    const sub = document.getElementById('deckSubtitle');
    if (sub) {
      sub.textContent = `${dataset.words.length.toLocaleString()} advanced English words`;
    }
    const searchLbl = document.getElementById('searchInputLabel');
    if (searchLbl) {
      if (activeTheme === 'vi') searchLbl.textContent = 'Search vocabulary, definitions, synonyms, or Vietnamese';
      else if (activeTheme === 'hi') searchLbl.textContent = 'Search vocabulary, definitions, synonyms, or Hindi';
      else if (activeTheme === 'zh') searchLbl.textContent = 'Search vocabulary, definitions, synonyms, or Chinese';
      else searchLbl.textContent = 'Search vocabulary, definitions, or synonyms';
    }
  }

  function updateProgressBar(done, total) {
    const fill = document.getElementById('progressFill');
    if (!fill) return;
    const pct = total > 0 ? clamp((done / total) * 100, 0, 100) : 0;
    fill.style.width = `${pct.toFixed(1)}%`;
  }

  function setMode(mode, opts = {}) {
    if (!VALID_MODES.has(mode)) return;
    stopSpeech();
    appState.prefs.studyMode = mode;
    appState.activeAboutSection = mode === 'about'
      ? (opts.section !== undefined ? opts.section : appState.activeAboutSection)
      : null;
    savePrefs();

    const tabs = [
      { id: 'tabFlashcard', panel: 'panelFlashcard', mode: 'flashcard' },
      { id: 'tabCloze', panel: 'panelCloze', mode: 'cloze' },
      { id: 'tabSprint', panel: 'panelSprint', mode: 'sprint' },
      { id: 'tabAbout', panel: 'panelAbout', mode: 'about' }
    ];
    for (let i = 0; i < tabs.length; i++) {
      const t = document.getElementById(tabs[i].id);
      const p = document.getElementById(tabs[i].panel);
      const active = tabs[i].mode === mode;
      if (t) {
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      }
      if (p) p.hidden = !active;
    }

    closeQuickSearch();
    toggleDeckOptions(false);

    const isDeckless = (mode === 'sprint' || mode === 'about');
    const toolbar = document.getElementById('deckToolbar');
    if (toolbar) toolbar.hidden = isDeckless;

    const searchBtn = document.getElementById('searchToggleBtn');
    if (searchBtn) searchBtn.hidden = !isDeckless;

    const rail = document.getElementById('progressRail');
    if (rail) rail.hidden = (mode === 'about' || (mode === 'sprint' && !appState.sprint));

    renderActiveMode();
    if (!opts.skipUrlSync) {
      syncUrlState({ push: !opts.replaceUrl });
    }
  }

  function setWordlist(wordlistId, opts = {}) {
    const targetId = (wordlistId === 'all' || isValidWordlistId(wordlistId)) ? wordlistId : 'all';
    const prevId = appState.prefs.activeWordlist;
    stopSpeech();
    appState.prefs.activeWordlist = targetId;
    appState.usingShuffle = false;

    if (opts.resetFilter || (targetId !== 'all' && appState.prefs.activeFilter === 'themePack')) {
      appState.prefs.activeFilter = 'all';
    } else if (targetId !== 'all') {
      if (getFilteredWords(appState.prefs.activeFilter).length === 0) {
        appState.prefs.activeFilter = 'all';
      }
    }

    if (prevId !== targetId) {
      appState.sprint = null;
      appState.clozeWord = null;
      appState.clozePromptObj = null;
      saveSprintState();
    }

    savePrefs();
    appState.flipped = false;
    appState.hintUsed = false;
    appState.hintOpen = false;
    appState.viRevealed = false;
    appState.legacyBackExpanded = false;
    appState.sessionRequeues = {};
    rebuildQueue(true);
    updateFilterCounts();

    const wl = getActiveWordlistObj(targetId);
    if (wl) {
      announce(`Switched to ${wl.name} (${wl.words.length} words).`);
      if (!opts.silent) showToast(`Deck: ${wl.shortLabel} (${wl.words.length} words)`);
    } else {
      announce(`Showing all ${dataset.words.length.toLocaleString()} words.`);
      if (!opts.silent) showToast(`Showing all ${dataset.words.length.toLocaleString()} words.`);
    }

    if (opts.switchToCards) {
      setMode('flashcard');
      return;
    }

    if (appState.prefs.studyMode === 'cloze') {
      prepareClozeQuestion(pickNextClozeWord());
    }
    renderActiveMode();
    syncUrlState({ push: true });
  }

  function setFilter(filter) {
    if (!VALID_FILTERS.has(filter)) return;
    stopSpeech();
    if (filter === 'themePack' && appState.prefs.activeWordlist !== 'all') {
      const overlap = getFilteredWords('themePack');
      if (overlap.length === 0) {
        appState.prefs.activeWordlist = 'all';
        appState.sprint = null;
        appState.clozeWord = null;
        appState.clozePromptObj = null;
        saveSprintState();
        const themeCfg = getActiveThemeConfig();
        showToast(`Cleared exam deck filter to show all ${themeCfg.packFilterLabel} cards.`);
      }
    }
    appState.prefs.activeFilter = filter;
    appState.usingShuffle = false;
    savePrefs();
    appState.flipped = false;
    appState.hintUsed = false;
    appState.hintOpen = false;
    appState.viRevealed = false;
    appState.legacyBackExpanded = false;
    appState.sessionRequeues = {};
    rebuildQueue(true);
    updateFilterCounts();
    if (appState.prefs.studyMode === 'cloze') {
      prepareClozeQuestion(pickNextClozeWord());
    }
    renderActiveMode();
    syncUrlState({ push: true });
  }

  function renderActiveMode() {
    if (appState.prefs.studyMode === 'flashcard') renderFlashcard();
    else if (appState.prefs.studyMode === 'cloze') renderCloze();
    else if (appState.prefs.studyMode === 'about') renderAbout();
    else renderSprint();
  }

  function announce(msg) {
    const node = document.getElementById('liveAnnouncer');
    if (!node) return;
    node.textContent = '';
    setTimeout(() => { node.textContent = msg; }, 20);
  }

  function showToast(msg, duration = 3500) {
    const region = document.getElementById('toastRegion');
    if (!region) return;
    const t = el('div', { className: 'toast', text: msg });
    region.replaceChildren(t);
    if (appState.toastTimer) clearTimeout(appState.toastTimer);
    appState.toastTimer = setTimeout(() => {
      if (t.parentNode) t.remove();
    }, duration);
  }

  function renderBanners() {
    const region = document.getElementById('bannerRegion');
    if (!region) return;
    const banners = [];
    if (appState.readOnlyProtection) {
      banners.push(el('div', { className: 'notice-banner' }, [
        el('span', { text: `Read-only protection: saved progress uses a newer save format (v${appState.srs.schemaVersion}). Nothing will be overwritten.` }),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: 'Open Backup', onClick: openSettingsModal })
      ]));
    }
    if (appState.corruptBackupNotice) {
      banners.push(el('div', { className: 'notice-banner' }, [
        el('span', { text: 'Saved study progress was unreadable. A raw backup was saved locally and progress was restored from known words.' }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: 'Dismiss',
          onClick: () => {
            appState.corruptBackupNotice = false;
            renderBanners();
          }
        })
      ]));
    }
    region.replaceChildren(...banners);
  }

  /* Search UI */
  function hideSearchResults() {
    const list = document.getElementById('searchResults');
    const input = document.getElementById('searchInput');
    if (list) list.hidden = true;
    if (input) input.setAttribute('aria-expanded', 'false');
  }

  function runSearchUI() {
    const input = document.getElementById('searchInput');
    const list = document.getElementById('searchResults');
    if (!input || !list) return;
    const q = input.value.trim();
    if (!q) {
      hideSearchResults();
      return;
    }
    const matches = searchLexicon(q, 12);
    if (matches.length === 0) {
      list.replaceChildren(el('li', { className: 'search-empty', text: `No matches for “${q}”.` }));
      announce(`No search matches for ${q}.`);
    } else {
      list.replaceChildren(...matches.map(m => {
        const snippetChildren = [document.createTextNode(m.def)];
        if (m.gloss) {
          snippetChildren.push(document.createTextNode(' — '));
          snippetChildren.push(el('span', m.glossLang ? { lang: m.glossLang, text: m.gloss } : { text: m.gloss }));
        }
        return el('li', null, [
          el('button', {
            type: 'button',
            className: 'search-item',
            onClick: () => jumpToWord(m.word)
          }, [
            el('div', { className: 'search-item-top' }, [
              el('span', { className: 'search-word', text: m.displayWord || m.word }),
              el('span', { className: 'search-tags' }, m.tags.map(tg => el('span', { className: 'match-tag', text: tg })))
            ]),
            el('span', { className: 'search-snippet' }, snippetChildren)
          ])
        ]);
      }));
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (matches.length > 0) {
      announce(`${matches.length} search match${matches.length === 1 ? '' : 'es'} shown.`);
    }
  }

  function jumpToWord(word) {
    hideSearchResults();
    closeQuickSearch();
    const input = document.getElementById('searchInput');
    if (input) input.value = '';
    if (!appState.queue.includes(word)) {
      if (appState.prefs.activeWordlist !== 'all' && !getScopedWordSet().has(word)) {
        appState.prefs.activeWordlist = 'all';
        appState.sprint = null;
        appState.clozeWord = null;
        appState.clozePromptObj = null;
        saveSprintState();
        showToast(`Switched to All Words to view “${getDisplayWord(word)}”.`);
      }
      appState.prefs.activeFilter = 'all';
      savePrefs();
      rebuildQueue(false, word);
      updateFilterCounts();
    } else {
      appState.idx = appState.queue.indexOf(word);
      appState.deckComplete = false;
    }
    appState.flipped = false;
    appState.hintUsed = false;
    appState.hintOpen = false;
    appState.viRevealed = false;
    appState.legacyBackExpanded = false;
    setMode('flashcard');
  }

  /* Settings Modal with Focus Trap + Focus Restore */
  function syncSettingsControls() {
    const setVal = (id, val) => { const n = document.getElementById(id); if (n) n.value = String(val); };
    const setChk = (id, val) => { const n = document.getElementById(id); if (n) n.checked = Boolean(val); };

    const themeSelect = document.getElementById('prefCulturalTheme');
    if (themeSelect) {
      const allCount = dataset.words.length || 1263;
      const hiCount = getThemePackWordCount('hi') || 50;
      const zhCount = getThemePackWordCount('zh') || 50;
      const labels = {
        vi: `Vietnamese (Full · ${allCount.toLocaleString()} cards)`,
        hi: `Hindi (Preview · ${hiCount} cards)`,
        zh: `Chinese (Preview · ${zhCount} cards)`,
        global: 'English only (Global)'
      };
      for (let i = 0; i < themeSelect.options.length; i++) {
        const opt = themeSelect.options[i];
        if (hasOwn(labels, opt.value)) {
          opt.textContent = labels[opt.value];
          opt.disabled = false;
        }
      }
    }

    setVal('prefCulturalTheme', appState.prefs.culturalTheme);
    setVal('prefTheme', appState.prefs.theme);
    setVal('prefViMode', appState.prefs.viMode);
    setVal('prefOrder', appState.prefs.orderMode);
    setVal('prefSlowRate', appState.prefs.slowRate.toFixed(2));
    setVal('prefRetention', appState.prefs.desiredRetention.toFixed(2));
    setChk('prefQuizAutoTts', appState.prefs.quizAutoTts);
    setChk('prefCropBackLegacy', appState.prefs.cropBackLegacy);
    setChk('prefLegacyClozeCrop', appState.prefs.showLegacyClozeCrop);

    const allCleanImgs = dataset.words.length > 0 && dataset.words.every(w => getMeta(w).cleanImg === true);
    const cropBackLabel = document.getElementById('prefCropBackLegacy')?.closest('label');
    const legacyClozeLabel = document.getElementById('prefLegacyClozeCrop')?.closest('label');
    if (cropBackLabel) cropBackLabel.hidden = allCleanImgs;
    if (legacyClozeLabel) legacyClozeLabel.hidden = allCleanImgs;

    const viRow = document.getElementById('prefViModeRow');
    const viSelect = document.getElementById('prefViMode');
    const viDesc = document.getElementById('prefViModeDesc');
    const nativeActive = hasNativeLangTheme();
    if (viRow) viRow.classList.toggle('is-disabled', !nativeActive);
    if (viSelect) viSelect.disabled = !nativeActive;
    if (viDesc) {
      viDesc.textContent = nativeActive
        ? 'Always hidden on the card front so your brain tries English recall first.'
        : 'Switch Cultural Theme to Vietnamese, Hindi, or Chinese above to show native-language meanings.';
    }

    const stats = document.getElementById('storageStatsText');
    if (stats) {
      let reviewed = 0;
      let mastered = 0;
      let known = 0;
      for (const w of dataset.words) {
        const c = getCard(w);
        if (c.reps > 0) reviewed += 1;
        if (isMastered(c)) mastered += 1;
        if (c.state === 'review' && c.s >= 7) known += 1;
      }
      stats.textContent = `${reviewed} card${reviewed === 1 ? '' : 's'} reviewed · ${mastered} mastered · ${known} synced known`;
    }
    updatePwaStatusUI();
  }

  function openSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    appState.modalOpener = document.activeElement;
    syncSettingsControls();
    const fb = document.getElementById('backupFeedback');
    if (fb) { fb.textContent = ''; fb.className = 'backup-feedback'; }
    appState.resetArmed = false;
    const resetBtn = document.getElementById('resetProgressBtn');
    if (resetBtn) resetBtn.textContent = 'Reset Progress';
    document.querySelector('.site-header')?.setAttribute('inert', '');
    document.getElementById('mainStage')?.setAttribute('inert', '');
    modal.hidden = false;
    const closeBtn = document.getElementById('settingsCloseBtn');
    if (closeBtn) closeBtn.focus();
  }

  function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.querySelector('.site-header')?.removeAttribute('inert');
    document.getElementById('mainStage')?.removeAttribute('inert');
    appState.resetArmed = false;
    if (appState.resetTimer) {
      clearTimeout(appState.resetTimer);
      appState.resetTimer = null;
    }
    const target = (appState.modalOpener && appState.modalOpener.isConnected)
      ? appState.modalOpener
      : document.getElementById('settingsBtn');
    if (target && typeof target.focus === 'function') {
      target.focus();
    }
    appState.modalOpener = null;
  }

  function handleModalFocusTrap(e) {
    const modal = document.getElementById('settingsModal');
    if (!modal || modal.hidden || e.key !== 'Tab') return;
    const card = document.getElementById('settingsDialogCard');
    if (!card) return;
    const focusables = card.querySelectorAll('button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])');
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function setBackupMessage(msg, isError = false) {
    const fb = document.getElementById('backupFeedback');
    if (!fb) return;
    fb.textContent = msg;
    fb.className = 'backup-feedback' + (isError ? ' is-error' : '');
  }

  function exportProgressJson() {
    const payload = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      srs: appState.srs,
      prefs: appState.prefs,
      streak: appState.streak
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vocabcards-backup-${localDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupMessage('Exported JSON backup.');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const parsed = parseJsonSafe(String(reader.result || ''));
      if (!isPlainObj(parsed)) {
        setBackupMessage('Import failed: invalid JSON file.', true);
        return;
      }
      const srsCandidate = isPlainObj(parsed.srs) ? parsed.srs : parsed;
      const res = validateSrsEnvelope(srsCandidate, true);
      if (!res.ok) {
        setBackupMessage(`Import rejected: ${res.error}`, true);
        return;
      }
      appState.readOnlyProtection = false;
      appState.srs = res.srs;
      appState.corruptBackupNotice = false;
      if (isPlainObj(parsed.prefs)) appState.prefs = validatePrefs(parsed.prefs);
      appState.prefs.desiredRetention = appState.srs.desiredRetention;
      if (isPlainObj(parsed.streak)) appState.streak = validateStreak(parsed.streak);
      saveSrs();
      savePrefs();
      saveStreak();
      applyTheme();
      updateStreakUI();
      rebuildQueue(true);
      updateFilterCounts();
      renderBanners();
      syncSettingsControls();
      renderActiveMode();
      setBackupMessage(`Imported ${res.imported} cards (${res.skippedUnknown} unknown skipped, ${res.rejectedInvalid} invalid rejected).`);
    });
    reader.readAsText(file);
  }

  function handleResetProgress() {
    const btn = document.getElementById('resetProgressBtn');
    if (!appState.resetArmed) {
      appState.resetArmed = true;
      if (btn) btn.textContent = 'Confirm Reset';
      setBackupMessage('Click "Confirm Reset" within 5 seconds to erase all local study progress.', true);
      appState.resetTimer = setTimeout(() => {
        appState.resetArmed = false;
        if (btn) btn.textContent = 'Reset Progress';
      }, 5000);
      return;
    }
    if (appState.resetTimer) clearTimeout(appState.resetTimer);
    appState.resetArmed = false;
    appState.readOnlyProtection = false;
    appState.corruptBackupNotice = false;
    appState.srs = { schemaVersion: SCHEMA_VERSION, migratedFromV1: false, desiredRetention: appState.prefs.desiredRetention, cards: {} };
    appState.streak = { schemaVersion: SCHEMA_VERSION, activeDates: [], dailyLog: {} };
    appState.sprint = null;
    appState.sprintCount = 0;
    appState.sessionRequeues = {};
    removeStorage(STORAGE_KEYS.srs);
    removeStorage(STORAGE_KEYS.streak);
    removeStorage(STORAGE_KEYS.sprint);
    saveSrs();
    saveStreak();
    saveSprintState();
    updateStreakUI();
    rebuildQueue(true);
    updateFilterCounts();
    renderBanners();
    syncSettingsControls();
    if (btn) btn.textContent = 'Reset Progress';
    setBackupMessage('All local progress cleared.');
    renderActiveMode();
    syncUrlState({ push: false });
  }

  /* ------------------------------------------------------------------ *
   * 19. Keyboard Shortcuts, IME Guard & Esc Precedence                 *
   * ------------------------------------------------------------------ */

  function isIgnoredShortcut(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return true;
    if (e.isComposing || e.keyCode === 229) return true;
    if (e.defaultPrevented) return true;
    const t = e.target;
    if (!t) return false;
    const tag = t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return true;
    if ((e.key === ' ' || e.key === 'Enter') && t.closest && t.closest('button, a, summary')) return true;
    return false;
  }

  function handleGlobalKeydown(e) {
    if (e.isComposing || e.keyCode === 229) return;
    // Handle modal focus trap first
    handleModalFocusTrap(e);

    // Esc precedence: (1) close modal -> (2) clear/blur search -> (3) close deck options -> (4) collapse open hint
    if (e.key === 'Escape') {
      const modal = document.getElementById('settingsModal');
      if (modal && !modal.hidden) {
        e.preventDefault();
        closeSettingsModal();
        return;
      }
      const input = document.getElementById('searchInput');
      const results = document.getElementById('searchResults');
      if ((results && !results.hidden) || (input && document.activeElement === input) || appState.searchOverlayOpen) {
        e.preventDefault();
        if (input) {
          input.value = '';
          input.blur();
        }
        hideSearchResults();
        closeQuickSearch();
        return;
      }
      if (appState.deckOptionsOpen) {
        e.preventDefault();
        toggleDeckOptions(false);
        return;
      }
      if (appState.prefs.studyMode === 'flashcard' && appState.hintOpen) {
        e.preventDefault();
        appState.hintOpen = false;
        renderFlashcard();
        return;
      }
      if (appState.prefs.studyMode === 'sprint' && appState.sprint && appState.sprint.currentHintOpen) {
        e.preventDefault();
        appState.sprint.currentHintOpen = false;
        renderSprint();
        return;
      }
      return;
    }

    if (isIgnoredShortcut(e)) return;

    const modal = document.getElementById('settingsModal');
    if (modal && !modal.hidden) return;

    if (e.key === '/') {
      e.preventDefault();
      openQuickSearch();
      return;
    }

    const mode = appState.prefs.studyMode;
    const key = e.key;
    const low = key.toLowerCase();

    if (mode === 'flashcard') {
      if (appState.queue.length === 0 || appState.deckComplete) return;
      const word = appState.queue[appState.idx];
      if (key === ' ') {
        e.preventDefault();
        toggleFlip();
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
        navigateCard(-1);
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        navigateCard(1);
      } else if (low === 'h' && !appState.flipped) {
        e.preventDefault();
        toggleFlashcardHint();
      } else if (low === 'v' && !e.shiftKey && appState.flipped && hasNativeLangTheme() && appState.prefs.viMode === 'tap') {
        const pack = getActiveLangPack(word);
        if (pack.hasPack && pack.gloss) {
          e.preventDefault();
          appState.viRevealed = !appState.viRevealed;
          renderFlashcard();
        }
      } else if (low === 's') {
        e.preventDefault();
        speakWord(word, e.shiftKey);
      } else if (low === 'c' && appState.flipped && getMeta(word).collocation) {
        e.preventDefault();
        speakCollocation(word, e.shiftKey);
      } else if (low === 'a' && appState.flipped) {
        e.preventDefault();
        const [s0] = getSentences(word);
        if (s0) {
          speakSentence(word, 'global', s0, e.shiftKey, null, {
            sentenceEl: document.querySelector('#flashcardMount .sentence-text')
          });
        }
      } else if (appState.flipped && ['1', '2', '3', '4'].includes(key)) {
        const g = Number(key);
        if (appState.hintUsed && g >= 3) return;
        e.preventDefault();
        gradeCurrentFlashcard(word, g);
      }
      return;
    }

    if (mode === 'cloze') {
      if (!appState.clozeWord) return;
      if (!appState.clozeAnswered) {
        if (!isTypedQuiz() && ['1', '2', '3', '4'].includes(key)) {
          const idx = Number(key) - 1;
          if (idx >= 0 && idx < appState.clozeOptions.length) {
            e.preventDefault();
            handleClozePick(appState.clozeOptions[idx]);
          }
        } else if (low === 'h') {
          e.preventDefault();
          triggerClozeHint();
        } else if (low === 'v' && e.shiftKey && hasNativeLangTheme() && appState.prefs.viMode !== 'off') {
          e.preventDefault();
          triggerClozeViHint();
        }
      } else {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          const ok = !appState.clozeForceWrong && appState.clozeChosen === appState.clozeWord;
          confirmClozeGrade(!ok ? 1 : (appState.clozeHintUsed ? 2 : 3));
        } else if (low === 'v' && !e.shiftKey && hasNativeLangTheme() && appState.prefs.viMode === 'tap') {
          const pack = getActiveLangPack(appState.clozeWord);
          if (pack.hasPack && pack.gloss) {
            e.preventDefault();
            appState.clozeViShown = !appState.clozeViShown;
            renderCloze();
          }
        } else if (low === 's') {
          e.preventDefault();
          speakWord(appState.clozeWord, e.shiftKey);
        } else if (low === 'c' && getMeta(appState.clozeWord).collocation) {
          e.preventDefault();
          speakCollocation(appState.clozeWord, e.shiftKey);
        } else if (low === 'a' && appState.clozePromptObj && appState.clozePromptObj.rawSentence) {
          e.preventDefault();
          speakSentence(
            appState.clozeWord,
            appState.clozePromptObj.sentTrack || 'global',
            appState.clozePromptObj.rawSentence,
            e.shiftKey,
            null,
            { sentenceEl: document.querySelector('#clozeMount .cloze-prompt-text') }
          );
        } else if (['1', '2', '3', '4'].includes(key)) {
          const g = Number(key);
          const ok = !appState.clozeForceWrong && appState.clozeChosen === appState.clozeWord;
          if (!ok && g !== 1) return;
          if (appState.clozeHintUsed && g >= 3) return;
          if (g === 4 && !isClozeIndependentRecallEligible()) return;
          e.preventDefault();
          confirmClozeGrade(g);
        }
      }
      return;
    }

    if (mode === 'sprint') {
      const sp = appState.sprint;
      const item = currentSprintItem();
      if (!sp || !item) return;
      if (item.phase === 'cloze' || item.phase === 'type') {
        const isTypedPhase = item.phase === 'type';
        if (!sp.clozeAnswered) {
          if (!isTypedPhase && ['1', '2', '3', '4'].includes(key)) {
            const idx = Number(key) - 1;
            if (idx >= 0 && idx < sp.clozeOptions.length) {
              e.preventDefault();
              sp.clozeAnswered = true;
              sp.clozeChosen = sp.clozeOptions[idx];
              if (appState.prefs.quizAutoTts) {
                speakWord(item.word, false, null, { auto: true });
              }
              announce(sp.clozeChosen === item.word ? 'Correct answer.' : `Incorrect. The correct answer is ${getDisplayWord(item.word)}.`);
              renderSprint();
            }
          } else if (low === 'h' && sp.clozeHintLevel < 1) {
            e.preventDefault();
            sp.clozeHintLevel = 1;
            sp.currentHintUsed = true;
            announce('Hint shown. Maximum grade capped at Hard.');
            renderSprint();
          } else if (low === 'v' && e.shiftKey && hasNativeLangTheme() && appState.prefs.viMode !== 'off') {
            const pack = getActiveLangPack(item.word);
            if (pack.hasPack && pack.gloss) {
              e.preventDefault();
              sp.clozeHintLevel = 2;
              sp.currentHintUsed = true;
              sp.currentViOpen = true;
              announce(`${pack.englishName} hint revealed. Maximum grade capped at Hard.`);
              renderSprint();
            }
          }
        } else {
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            const ok = !sp.clozeForceWrong && sp.clozeChosen === item.word;
            const eligible = isSprintClozeIndependentRecallEligible(sp, item);
            finishSprintStep(item, !ok ? 1 : (sp.currentHintUsed ? 2 : 3), 'cloze', sp.currentHintUsed, { productive: eligible, assisted: sp.currentAssisted });
          } else if (low === 'v' && !e.shiftKey && hasNativeLangTheme() && appState.prefs.viMode === 'tap') {
            const pack = getActiveLangPack(item.word);
            if (pack.hasPack && pack.gloss) {
              e.preventDefault();
              sp.currentViOpen = !sp.currentViOpen;
              renderSprint();
            }
          } else if (low === 's') {
            e.preventDefault();
            speakWord(item.word, e.shiftKey);
          } else if (low === 'c' && getMeta(item.word).collocation) {
            e.preventDefault();
            speakCollocation(item.word, e.shiftKey);
          } else if (low === 'a' && sp.clozePromptObj && sp.clozePromptObj.rawSentence) {
            e.preventDefault();
            speakSentence(
              item.word,
              sp.clozePromptObj.sentTrack || 'global',
              sp.clozePromptObj.rawSentence,
              e.shiftKey,
              null,
              { sentenceEl: document.querySelector('#sprintMount .cloze-prompt-text') }
            );
          } else if (['1', '2', '3', '4'].includes(key)) {
            const g = Number(key);
            const ok = !sp.clozeForceWrong && sp.clozeChosen === item.word;
            if (!ok && g !== 1) return;
            if (sp.currentHintUsed && g >= 3) return;
            const eligible = isSprintClozeIndependentRecallEligible(sp, item);
            if (g === 4 && !eligible) return;
            e.preventDefault();
            finishSprintStep(item, g, 'cloze', sp.currentHintUsed, { productive: eligible, assisted: sp.currentAssisted });
          }
        }
      } else if (item.phase === 'flashcard') {
        if (key === ' ') {
          e.preventDefault();
          sp.currentFlipped = !sp.currentFlipped;
          if (sp.currentFlipped) sp.currentHintOpen = false;
          renderSprint();
        } else if (low === 'h' && !sp.currentFlipped) {
          e.preventDefault();
          sp.currentHintOpen = !sp.currentHintOpen;
          if (sp.currentHintOpen) {
            sp.currentHintUsed = true;
            announce('Hint opened. Maximum grade capped at Hard.');
          }
          renderSprint();
        } else if (low === 'v' && !e.shiftKey && sp.currentFlipped && hasNativeLangTheme() && appState.prefs.viMode === 'tap') {
          const pack = getActiveLangPack(item.word);
          if (pack.hasPack && pack.gloss) {
            e.preventDefault();
            sp.currentViOpen = !sp.currentViOpen;
            renderSprint();
          }
        } else if (low === 'a' && sp.currentFlipped) {
          e.preventDefault();
          const [s0] = getSentences(item.word);
          if (s0) {
            speakSentence(item.word, 'global', s0, e.shiftKey, null, {
              sentenceEl: document.querySelector('#sprintMount .sentence-text')
            });
          }
        } else if (low === 'c' && sp.currentFlipped && getMeta(item.word).collocation) {
          e.preventDefault();
          speakCollocation(item.word, e.shiftKey);
        } else if (sp.currentFlipped && ['1', '2', '3', '4'].includes(key)) {
          const g = Number(key);
          if (sp.currentHintUsed && g >= 3) return;
          e.preventDefault();
          finishSprintStep(item, g, 'flashcard', sp.currentHintUsed);
        } else if (low === 's') {
          e.preventDefault();
          speakWord(item.word, e.shiftKey);
        }
      } else if (item.phase === 'preview') {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          advanceSprintPreview(item);
        } else if (low === 's') {
          e.preventDefault();
          speakWord(item.word, e.shiftKey);
        } else if (low === 'c' && getMeta(item.word).collocation) {
          e.preventDefault();
          speakCollocation(item.word, e.shiftKey);
        } else if (low === 'a') {
          const previewPack = getActiveLangPack(item.word);
          const [previewS0] = getSentences(item.word);
          const previewSent = previewPack.sentence || previewS0;
          const previewTrack = previewPack.sentence ? previewPack.themeId : 'global';
          if (previewSent) {
            e.preventDefault();
            speakSentence(item.word, previewTrack, previewSent, e.shiftKey, null, {
              sentenceEl: document.querySelector('#sprintMount .sentence-text')
            });
          }
        } else if (low === 'v' && !e.shiftKey && hasNativeLangTheme() && appState.prefs.viMode === 'tap') {
          const pack = getActiveLangPack(item.word);
          if (pack.hasPack && pack.gloss) {
            e.preventDefault();
            sp.currentViOpen = !sp.currentViOpen;
            renderSprint();
          }
        }
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * 20. Event Wiring, Cross-Tab Sync & Boot                            *
   * ------------------------------------------------------------------ */

  function goHome() {
    const prevWord = appState.prefs.studyMode === 'flashcard'
      ? (appState.queue[appState.idx] || null)
      : null;
    stopSpeech();
    if (appState.prefs.activeWordlist !== 'all') {
      appState.prefs.activeWordlist = 'all';
      appState.sprint = null;
      appState.clozeWord = null;
      appState.clozePromptObj = null;
      saveSprintState();
    }
    appState.prefs.activeFilter = 'all';
    appState.usingShuffle = false;
    appState.flipped = false;
    appState.hintUsed = false;
    appState.hintOpen = false;
    appState.viRevealed = false;
    appState.legacyBackExpanded = false;
    appState.sessionRequeues = {};
    if (appState.prefs.orderMode === 'smart') {
      appState.sessionOrderSeed = randomUint32();
    }
    savePrefs();
    rebuildQueue(true);
    if (appState.prefs.orderMode === 'smart' && prevWord && appState.queue.length > 1 && appState.queue[0] === prevWord) {
      const swapIdx = 1 + (randomUint32() % (appState.queue.length - 1));
      const tmp = appState.queue[0];
      appState.queue[0] = appState.queue[swapIdx];
      appState.queue[swapIdx] = tmp;
    }
    updateFilterCounts();
    setMode('flashcard');
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function wireEvents() {
    document.getElementById('brandHomeLink')?.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      goHome();
    });
    document.getElementById('quizFormat')?.addEventListener('change', e => {
      setQuizFormat(e.target.value);
    });
    document.getElementById('cardDirection')?.addEventListener('change', e => {
      const nextDir = VALID_CARD_DIRECTIONS.has(e.target.value) ? e.target.value : 'word';
      stopSpeech();
      appState.prefs.cardDirection = nextDir;
      appState.flipped = false;
      appState.hintUsed = false;
      appState.hintOpen = false;
      appState.viRevealed = false;
      appState.legacyBackExpanded = false;
      savePrefs();
      renderFlashcard();
    });
    document.getElementById('streakPill')?.addEventListener('click', openAboutProgress);
    document.getElementById('searchToggleBtn')?.addEventListener('click', toggleQuickSearch);
    document.getElementById('deckOptionsBtn')?.addEventListener('click', () => toggleDeckOptions());

    document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
      const order = ['auto', 'light', 'dark'];
      appState.prefs.theme = order[(order.indexOf(appState.prefs.theme) + 1) % order.length];
      savePrefs();
      applyTheme();
    });

    document.getElementById('settingsBtn')?.addEventListener('click', openSettingsModal);
    document.getElementById('settingsCloseBtn')?.addEventListener('click', closeSettingsModal);
    document.getElementById('settingsModal')?.addEventListener('click', e => {
      if (e.target && e.target.id === 'settingsModal') closeSettingsModal();
    });

    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', () => setMode(tab.dataset.mode));
      tab.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        const tabs = Array.from(document.querySelectorAll('.mode-tab'));
        const cur = tabs.indexOf(tab);
        let nextIdx = cur;
        if (e.key === 'ArrowRight') nextIdx = (cur + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (cur + tabs.length - 1) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        tabs[nextIdx].focus();
        setMode(tabs[nextIdx].dataset.mode);
      });
    });

    document.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', () => setFilter(btn.dataset.filter));
    });

    document.getElementById('wordlistSelect')?.addEventListener('change', e => {
      setWordlist(e.target.value);
    });

    document.getElementById('activeDeckChip')?.addEventListener('click', () => {
      setWordlist('all');
    });

    document.getElementById('orderToggleBtn')?.addEventListener('click', () => {
      appState.prefs.orderMode = appState.prefs.orderMode === 'smart' ? 'az' : 'smart';
      appState.usingShuffle = false;
      appState.sessionRequeues = {};
      savePrefs();
      const curWord = appState.queue[appState.idx] || null;
      rebuildQueue(false, curWord);
      updateFilterCounts();
      renderActiveMode();
    });

    document.getElementById('shuffleBtn')?.addEventListener('click', () => {
      const prevWord = appState.prefs.studyMode === 'cloze'
        ? appState.clozeWord
        : (appState.queue[appState.idx] || null);
      stopSpeech();
      appState.shuffleSeed = randomUint32();
      appState.usingShuffle = true;
      appState.flipped = false;
      appState.hintUsed = false;
      appState.hintOpen = false;
      appState.viRevealed = false;
      appState.legacyBackExpanded = false;
      appState.sessionRequeues = {};
      rebuildQueue(true);
      if (prevWord && appState.queue.length > 1 && appState.queue[0] === prevWord) {
        const swapIdx = 1 + (randomUint32() % (appState.queue.length - 1));
        const tmp = appState.queue[0];
        appState.queue[0] = appState.queue[swapIdx];
        appState.queue[swapIdx] = tmp;
      }
      if (appState.prefs.studyMode === 'cloze') prepareClozeQuestion(pickNextClozeWord());
      showToast('Deck shuffled.');
      renderActiveMode();
      syncUrlState({ push: false });
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        if (appState.searchTimer) clearTimeout(appState.searchTimer);
        appState.searchTimer = setTimeout(runSearchUI, 100);
      });
      searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim()) runSearchUI();
      });
    }

    document.addEventListener('click', e => {
      const wrap = document.querySelector('.search-wrap');
      const searchBtn = document.getElementById('searchToggleBtn');
      if (wrap && !wrap.contains(e.target) && (!searchBtn || !searchBtn.contains(e.target))) {
        hideSearchResults();
        if (appState.searchOverlayOpen && (!searchInput || !searchInput.value.trim())) {
          closeQuickSearch();
        }
      }
    });

    // Settings controls
    document.getElementById('prefCulturalTheme')?.addEventListener('change', e => {
      const nextTheme = VALID_CULTURAL_THEMES.has(e.target.value) ? e.target.value : 'vi';
      const curWord = appState.queue[appState.idx] || null;
      appState.prefs.culturalTheme = nextTheme;
      appState.usingShuffle = false;
      if (appState.prefs.activeFilter === 'themePack' && !isPreviewPackTheme(nextTheme)) {
        appState.prefs.activeFilter = 'all';
      }
      appState.flipped = false;
      appState.hintUsed = false;
      appState.hintOpen = false;
      appState.viRevealed = false;
      appState.legacyBackExpanded = false;
      appState.sessionRequeues = {};
      savePrefs();
      if (isPreviewPackTheme(nextTheme)) {
        rebuildQueue(true);
      } else {
        rebuildQueue(false, curWord);
      }
      syncSettingsControls();
      updateFilterCounts();
      if (appState.prefs.studyMode === 'cloze') {
        prepareClozeQuestion(pickNextClozeWord(), false);
      } else if (appState.prefs.studyMode === 'sprint' && appState.sprint && !appState.sprint.done && !appState.sprint.clozeAnswered) {
        prepareCurrentSprintStep();
      }
      renderActiveMode();
      syncUrlState({ push: true });
    });
    document.getElementById('prefTheme')?.addEventListener('change', e => {
      appState.prefs.theme = VALID_THEMES.has(e.target.value) ? e.target.value : 'auto';
      savePrefs();
      applyTheme();
    });
    document.getElementById('prefViMode')?.addEventListener('change', e => {
      appState.prefs.viMode = VALID_VI_MODES.has(e.target.value) ? e.target.value : 'tap';
      savePrefs();
      renderActiveMode();
    });
    document.getElementById('prefOrder')?.addEventListener('change', e => {
      appState.prefs.orderMode = VALID_ORDERS.has(e.target.value) ? e.target.value : 'smart';
      if (appState.prefs.orderMode === 'smart') {
        appState.sessionOrderSeed = randomUint32();
      }
      appState.usingShuffle = false;
      appState.sessionRequeues = {};
      savePrefs();
      rebuildQueue(true);
      if (appState.prefs.studyMode === 'cloze') prepareClozeQuestion(pickNextClozeWord());
      updateFilterCounts();
      renderActiveMode();
      syncUrlState({ push: false });
    });
    document.getElementById('prefSlowRate')?.addEventListener('change', e => {
      const val = Number(e.target.value);
      appState.prefs.slowRate = VALID_SLOW_RATES.includes(val) ? val : 0.75;
      savePrefs();
      renderActiveMode();
    });
    document.getElementById('prefRetention')?.addEventListener('change', e => {
      const val = Number(e.target.value);
      appState.prefs.desiredRetention = VALID_RETENTIONS.includes(val) ? val : 0.90;
      appState.srs.desiredRetention = appState.prefs.desiredRetention;
      savePrefs();
      saveSrs();
      renderActiveMode();
    });
    document.getElementById('prefQuizAutoTts')?.addEventListener('change', e => {
      appState.prefs.quizAutoTts = Boolean(e.target.checked);
      savePrefs();
    });
    document.getElementById('prefCropBackLegacy')?.addEventListener('change', e => {
      appState.prefs.cropBackLegacy = Boolean(e.target.checked);
      savePrefs();
      renderActiveMode();
    });
    document.getElementById('prefLegacyClozeCrop')?.addEventListener('change', e => {
      appState.prefs.showLegacyClozeCrop = Boolean(e.target.checked);
      savePrefs();
      renderActiveMode();
    });

    document.getElementById('exportJsonBtn')?.addEventListener('click', exportProgressJson);
    document.getElementById('importJsonInput')?.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportFile(file);
      e.target.value = '';
    });
    document.getElementById('resetProgressBtn')?.addEventListener('click', handleResetProgress);
    document.getElementById('pwaInstallBtn')?.addEventListener('click', triggerPwaInstall);

    document.addEventListener('keydown', handleGlobalKeydown);

    // Browser Back/Forward deep-link navigation
    window.addEventListener('popstate', () => {
      const link = parseDeepLink(window.location.search, window.location.hash);
      if (link.hasAny) {
        applyDeepLink(link, { fromPopstate: true });
      } else {
        applyDeepLink({
          hasAny: true,
          mode: 'flashcard',
          word: null,
          rawWord: null,
          deck: 'all',
          filter: 'all',
          format: 'choose',
          theme: null,
          section: null
        }, { fromPopstate: true });
      }
    });

    // Cross-tab storage sync
    window.addEventListener('storage', e => {
      if (e.key === STORAGE_KEYS.srs || e.key === STORAGE_KEYS.streak || e.key === STORAGE_KEYS.prefs || e.key === STORAGE_KEYS.sprint) {
        const curWord = appState.queue[appState.idx] || null;
        loadAllState();
        applyTheme();
        updateStreakUI();
        rebuildQueue(false, curWord);
        if (appState.prefs.studyMode === 'cloze' && (!appState.clozeWord || !appState.queue.includes(appState.clozeWord))) {
          prepareClozeQuestion(pickNextClozeWord());
        }
        updateFilterCounts();
        renderBanners();
        const modal = document.getElementById('settingsModal');
        if (modal && !modal.hidden) syncSettingsControls();
        renderActiveMode();
      }
    });
  }

  function isStandalonePwa() {
    if (typeof window === 'undefined') return false;
    return window.navigator.standalone === true
      || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
  }

  function isIosDevice() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function updatePwaStatusUI() {
    const statusEl = document.getElementById('pwaStatusText');
    const installBtn = document.getElementById('pwaInstallBtn');
    const iosNote = document.getElementById('pwaIosStorageNote');
    const persistEl = document.getElementById('storagePersistText');
    const standalone = isStandalonePwa();
    const ios = isIosDevice();

    if (statusEl) {
      if (standalone) {
        statusEl.textContent = appState.swReady
          ? 'Installed as Home Screen app · Offline cache ready.'
          : 'Running in Home Screen app mode.';
      } else if (ios) {
        statusEl.textContent = 'On iPhone/iPad Safari: tap Share → Add to Home Screen for full-screen offline study.';
      } else if (appState.deferredInstallPrompt) {
        statusEl.textContent = 'Ready to install for full-screen offline study.';
      } else if (appState.swReady) {
        statusEl.textContent = 'Offline caching active. Use your browser menu (or Share → Add to Home Screen on iOS) to install.';
      } else {
        statusEl.textContent = 'Add to your Home Screen for full-screen offline study. On iPhone/iPad: tap Share → Add to Home Screen.';
      }
    }
    if (installBtn) {
      installBtn.hidden = standalone || !appState.deferredInstallPrompt;
    }
    if (iosNote) {
      iosNote.hidden = !ios && !standalone;
    }
    if (persistEl) {
      if (storageDegraded) {
        persistEl.textContent = 'Browser storage restricted — use Export JSON to keep a copy of your progress.';
      } else if (appState.storagePersisted === true) {
        persistEl.textContent = 'Persistent device storage granted (localStorage + IndexedDB backup active).';
      } else {
        persistEl.textContent = 'Saved locally on this device (localStorage + IndexedDB backup active).';
      }
    }
  }

  function triggerPwaInstall() {
    const promptEvent = appState.deferredInstallPrompt;
    if (!promptEvent || typeof promptEvent.prompt !== 'function') return;
    appState.deferredInstallPrompt = null;
    updatePwaStatusUI();
    Promise.resolve(promptEvent.prompt()).catch(() => {});
  }

  function ensurePersistentStorage() {
    if (typeof navigator === 'undefined' || !navigator.storage) return;
    const check = typeof navigator.storage.persisted === 'function'
      ? navigator.storage.persisted().catch(() => false)
      : Promise.resolve(false);
    check.then(already => {
      if (already) {
        appState.storagePersisted = true;
        updatePwaStatusUI();
        return;
      }
      if (typeof navigator.storage.persist === 'function') {
        return navigator.storage.persist().then(granted => {
          appState.storagePersisted = Boolean(granted);
          updatePwaStatusUI();
        }).catch(() => {});
      }
    });
  }

  function hydrateFromIdbIfNeeded(hadLocalSrs) {
    if (hadLocalSrs) {
      idbSyncReady = true;
      IDB_MIRROR_KEYS.forEach(k => {
        const raw = readStorage(k);
        if (typeof raw === 'string') idbPut(k, raw);
      });
      return;
    }
    idbReadAll().then(backup => {
      const hasInMemReviews = Object.keys(appState.srs.cards || {}).length > 0;
      if (backup && !hasInMemReviews && typeof backup[STORAGE_KEYS.srs] === 'string') {
        const parsed = parseJsonSafe(backup[STORAGE_KEYS.srs]);
        const hasSavedCards = isPlainObj(parsed) && isPlainObj(parsed.cards) && Object.keys(parsed.cards).length > 0;
        if (hasSavedCards) {
          idbSyncReady = false;
          Object.entries(backup).forEach(([k, v]) => {
            if (typeof v === 'string') writeStorage(k, v);
          });
          idbSyncReady = true;
          loadAllState();
          applyTheme();
          updateStreakUI();
          populateWordlistSelect();
          if (appState.initialDeepLink && appState.initialDeepLink.hasAny) {
            applyDeepLink(appState.initialDeepLink);
            syncUrlState({
              push: false,
              overrides: appState.initialDeepLink.word
                ? { omitWord: false, word: appState.initialDeepLink.word }
                : {}
            });
          } else {
            rebuildQueue(true);
            updateFilterCounts();
            renderBanners();
            renderActiveMode();
            syncUrlState({ push: false });
          }
          showToast('Restored your saved progress from local backup.');
          return;
        }
      }
      idbSyncReady = true;
      IDB_MIRROR_KEYS.forEach(k => {
        const raw = readStorage(k);
        if (typeof raw === 'string') idbPut(k, raw);
      });
    });
  }

  function initPwa() {
    if (typeof window === 'undefined') return;
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      appState.deferredInstallPrompt = e;
      updatePwaStatusUI();
    });
    window.addEventListener('appinstalled', () => {
      appState.deferredInstallPrompt = null;
      updatePwaStatusUI();
      showToast('vocabcards installed for offline study.');
    });
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onSchemeChange = () => { if (appState.prefs.theme === 'auto') applyTheme(); };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSchemeChange);
    }
    const isSecureOrigin = window.location.protocol === 'https:'
      || window.location.hostname === 'localhost'
      || window.location.hostname === '127.0.0.1';
    if (isSecureOrigin && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(() => {
          appState.swReady = true;
          updatePwaStatusUI();
        })
        .catch(() => {});
    }
    ensurePersistentStorage();
    updatePwaStatusUI();
  }

  function boot() {
    bindGlobalDataset();
    initSpeech();
    const hadLocalSrs = readStorage(STORAGE_KEYS.srs) !== null;
    loadAllState();
    buildFoldedIndex();
    populateWordlistSelect();
    appState.sessionOrderSeed = randomUint32();
    rebuildQueue(true);
    applyTheme();
    updateStreakUI();
    updateFilterCounts();
    renderBanners();
    wireEvents();

    const initialLink = typeof window !== 'undefined' && window.location
      ? parseDeepLink(window.location.search, window.location.hash)
      : { hasAny: false };
    appState.initialDeepLink = initialLink;

    if (initialLink.hasAny) {
      applyDeepLink(initialLink);
      syncUrlState({
        push: false,
        overrides: initialLink.word
          ? { omitWord: false, word: initialLink.word }
          : {}
      });
    } else {
      setMode(appState.prefs.studyMode, { replaceUrl: true });
    }

    hydrateFromIdbIfNeeded(hadLocalSrs);
    initPwa();
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    boot();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      W, DECAY, FACTOR, MIN_S, MAX_S,
      CULTURAL_THEMES,
      bindGlobalDataset,
      getActiveWordlistObj,
      getScopedWords,
      validatePrefs,
      validateSprintRecord,
      resolveWordParam,
      parseDeepLink,
      buildDeepLinkUrl,
      getMeta,
      getDef,
      getDisplayWord,
      getDisplayDef,
      getSentences,
      getThemePackEntry,
      getThemePackWordCount,
      getActiveLangPack,
      resolveImageUrl,
      fnv1a32,
      mulberry32,
      foldVi,
      levenshtein,
      localDateKey,
      dayIndex,
      computeStreak,
      retrievability,
      nextInterval,
      initD,
      nextD,
      sSameDay,
      sRecall,
      sFail,
      applyFsrsGrade,
      sanitizeCard,
      findTargetRanges,
      blankSentence,
      hasResidualLeak,
      LEARN_AHEAD_MS,
      getShape,
      pickDistractors,
      isIndependentRecallEligible,
      isClozeIndependentRecallEligible,
      getSafeDefinitionClue,
      evaluateTypedAttempt,
      buildSmartOrder,
      selectSprintWords,
      validateSrsEnvelope,
      isMastered,
      isDueOrLearning
    };
  }
})();
