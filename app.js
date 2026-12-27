(function () {
  "use strict";

  const STORAGE_KEY = "ielts_sprint_workbench_v1";

  const SF = {
    speaker: `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`,
    star: `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    starFill: `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    copy: `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`,
    spark: `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"></path></svg>`
  };

  // ==================== STATE ====================
  let state = loadState();
  let currentDayId = state.days[0]?.id || null;
  let currentCoreFilter = "all";
  let currentInspectedWord = null;
  let clozeMode = false;
  let clozeShowHints = false;
  let passageReading = false;
  let clozeActiveInput = null;
  let clozeLastWrongWords = [];
  let transMode = false;
  let hideVocabCn = false;
  let currentPracticeMode = "listening";
  let currentSpFilter = "all";
  let activeHighlightContainer = null;
  let savedSelectionRange = null;

  // Speaking Timer
  let timerSeconds = 60;
  let timerInitial = 60;
  let timerInterval = null;

  function mergeInitialDays(days) {
    (window.IELTS_INITIAL_DATA.days || []).forEach((initDay) => {
      const existing = days.find((d) => d.id === initDay.id);
      if (!existing) {
        days.unshift(structuredClone(initDay));
        return;
      }
      // Migrate rebased Day 1 start date (2026-11-23 / 2026-12-13 -> 2026-12-22) without touching user progress
      if (initDay.id === "day1" && (
        existing.date === "2026-11-23" ||
        existing.date === "2026-12-13" ||
        String(existing.label || "").includes("(11-23)") ||
        String(existing.label || "").includes("(12-13)")
      )) {
        existing.date = initDay.date;
        existing.label = initDay.label;
      }
      // Enrich dictionary fields on existing days without touching user task progress or highlights
      if (Array.isArray(initDay.words) && initDay.words.length) {
        const initMap = new Map(initDay.words.map((w) => [String(w.word || "").toLowerCase(), w]));
        if (!Array.isArray(existing.words) || !existing.words.length) {
          existing.words = structuredClone(initDay.words);
        } else {
          existing.words = existing.words.map((w) => {
            const richer = initMap.get(String(w.word || "").toLowerCase());
            return richer ? { ...w, ...structuredClone(richer) } : w;
          });
        }
      }
    });
    return days;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const days = Array.isArray(parsed.days) && parsed.days.length
          ? parsed.days
          : structuredClone(window.IELTS_INITIAL_DATA.days);
        mergeInitialDays(days);
        const speakingTopics = Array.isArray(parsed.speakingTopics)
          ? parsed.speakingTopics
          : structuredClone(window.IELTS_INITIAL_DATA.speakingTopics);
        (window.IELTS_INITIAL_DATA.speakingTopics || []).forEach((initSp) => {
          const existingSp = speakingTopics.find((s) => s.id === initSp.id);
          if (!existingSp) {
            speakingTopics.unshift(structuredClone(initSp));
          } else if (initSp.dayId && !existingSp.dayId) {
            existingSp.dayId = initSp.dayId;
          }
        });
        const migratedExamDate = (!parsed.examDate || parsed.examDate === "2027-01-20")
          ? window.IELTS_INITIAL_DATA.examDate
          : parsed.examDate;
        return {
          ...parsed, // keep extra module fields (writings, examTracker, etc.)
          examDate: migratedExamDate,
          days,
          vocabBook: Array.isArray(parsed.vocabBook) ? parsed.vocabBook : [],
          practiceRecords: Array.isArray(parsed.practiceRecords) ? parsed.practiceRecords : [],
          speakingTopics,
          passageHighlights: parsed.passageHighlights || {},
          wordNotes: parsed.wordNotes || {},
          wordStats: parsed.wordStats && typeof parsed.wordStats === "object" ? parsed.wordStats : {},
          dark: Boolean(parsed.dark)
        };
      }
    } catch (e) {
      console.error("Failed to load state:", e);
    }
    return {
      examDate: window.IELTS_INITIAL_DATA.examDate,
      days: structuredClone(window.IELTS_INITIAL_DATA.days),
      vocabBook: [],
      practiceRecords: [],
      speakingTopics: structuredClone(window.IELTS_INITIAL_DATA.speakingTopics),
      passageHighlights: {},
      wordNotes: {},
      wordStats: {},
      dark: false
    };
  }

  function saveState(scope = "all") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (scope !== "theme") document.dispatchEvent(new CustomEvent("ielts:saved", { detail: scope }));
    } catch (e) {
      showToast("本地存储空间不足，请先导出备份");
    }
  }

  // ==================== UTILS ====================
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add("hidden"), String(msg).length > 28 ? 3600 : 2400);
  }

  let activeDictAudio = null;
  let activeAudioTimer = null;
  let activeSpeakSeq = 0;
  const dictAudioCache = new Map();
  const dictAudioReady = new Set();

  function getYoudaoUkUrl(clean) {
    return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=1`;
  }

  function isShortSpeakable(clean) {
    if (!clean || clean.length > 48) return false;
    return clean.split(/\s+/).length <= 3 && /^[a-zA-Z0-9\s'-]+$/.test(clean);
  }

  function preloadWordAudio(text) {
    const clean = String(text || "").trim();
    if (!isShortSpeakable(clean)) return;
    const key = clean.toLowerCase();
    if (dictAudioCache.has(key)) return;
    if (dictAudioCache.size > 140) {
      const oldest = dictAudioCache.keys().next().value;
      dictAudioCache.delete(oldest);
      dictAudioReady.delete(oldest);
    }
    const audio = new Audio(getYoudaoUkUrl(clean));
    audio.preload = "auto";
    audio.addEventListener("canplaythrough", () => dictAudioReady.add(key), { once: true });
    audio.addEventListener("error", () => {
      if (dictAudioCache.get(key) === audio) dictAudioCache.delete(key);
      dictAudioReady.delete(key);
    }, { once: true });
    try { audio.load(); } catch (e) { /* ignore */ }
    dictAudioCache.set(key, audio);
  }

  function pickBestUkVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    const isGb = (v) => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith("en-gb");
    const gbVoices = voices.filter(isGb);
    const badNames = /albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|organ|ralph|trinoids|whisper|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
    const cleanGb = gbVoices.filter((v) => !badNames.test(v.name || ""));

    const preferred = [
      /google uk english female/i,
      /\bserena\b/i,
      /\bmartha\b/i,
      /\bkate\b/i,
      /\bstephanie\b/i,
      /\blibby\b/i,
      /\bsonia\b/i,
      /siri.*(british|uk|en-gb)/i,
      /google uk english male/i,
      /\barthur\b/i,
      /\boliver\b/i
    ];
    for (const pat of preferred) {
      const hit = cleanGb.find((v) => pat.test(v.name || ""));
      if (hit) return hit;
    }
    const nonDaniel = cleanGb.find((v) => !/\bdaniel\b/i.test(v.name || ""));
    if (nonDaniel) return nonDaniel;
    if (cleanGb[0]) return cleanGb[0];
    return voices.find((v) => /google us english|samantha|ava|allison/i.test(v.name || ""))
      || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
  }

  function speakViaWebSpeech(text, rate = 0.98) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-GB";
    utter.rate = rate;
    utter.pitch = 1.02;
    const gbVoice = pickBestUkVoice(window.speechSynthesis.getVoices());
    if (gbVoice) utter.voice = gbVoice;
    window.speechSynthesis.speak(utter);
  }

  function syncReadPassageBtn() {
    const btn = $("btnReadPassage");
    const lbl = $("btnReadPassageLbl");
    if (btn) btn.classList.toggle("active-toggle", passageReading);
    if (lbl) lbl.textContent = passageReading ? "停止朗读" : "英音朗读";
  }

  function stopSpeaking() {
    activeSpeakSeq++;
    passageReading = false;
    if (activeAudioTimer) {
      clearTimeout(activeAudioTimer);
      activeAudioTimer = null;
    }
    if (activeDictAudio) {
      try {
        activeDictAudio.onplaying = null;
        activeDictAudio.onerror = null;
        activeDictAudio.pause();
        activeDictAudio.currentTime = 0;
      } catch (e) { /* ignore */ }
      activeDictAudio = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    syncReadPassageBtn();
  }

  function speakPassageSentences(text, rate = 0.92) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读");
      return;
    }
    stopSpeaking();
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return;
    const chunks = clean.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    if (!chunks.length) return;
    const seq = ++activeSpeakSeq;
    passageReading = true;
    syncReadPassageBtn();
    const gbVoice = pickBestUkVoice(window.speechSynthesis.getVoices());
    let idx = 0;
    const next = () => {
      if (seq !== activeSpeakSeq || !passageReading || idx >= chunks.length) {
        if (seq === activeSpeakSeq) {
          passageReading = false;
          syncReadPassageBtn();
        }
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx++]);
      utter.lang = "en-GB";
      utter.rate = rate;
      utter.pitch = 1.02;
      if (gbVoice) utter.voice = gbVoice;
      utter.onend = () => next();
      utter.onerror = () => {
        if (seq === activeSpeakSeq) {
          passageReading = false;
          syncReadPassageBtn();
        }
      };
      window.speechSynthesis.speak(utter);
    };
    next();
  }

  function scheduleSpeech(text, rate, delay) {
    stopSpeaking();
    const seq = activeSpeakSeq;
    activeAudioTimer = setTimeout(() => {
      if (seq === activeSpeakSeq && !document.hidden) speakText(text, rate);
    }, delay);
  }

  function speakText(text, rate = 0.98) {
    const clean = String(text || "").trim();
    if (!clean) return;
    stopSpeaking();
    const seq = activeSpeakSeq;

    // Use consistent studio British RP human pronunciation for single words & short phrases
    // (Generous 2500ms network budget + monotonic seq prevents 1st-click TTS / 2nd-click RP mismatch)
    if (isShortSpeakable(clean)) {
      const key = clean.toLowerCase();
      let audio = dictAudioCache.get(key);
      if (!audio) {
        audio = new Audio(getYoudaoUkUrl(clean));
        audio.preload = "auto";
        dictAudioCache.set(key, audio);
      } else {
        try { audio.currentTime = 0; } catch (e) { /* ignore */ }
      }
      activeDictAudio = audio;
      let settled = false;
      const fallback = (evictCache = true) => {
        if (settled || seq !== activeSpeakSeq) return;
        settled = true;
        if (activeAudioTimer) { clearTimeout(activeAudioTimer); activeAudioTimer = null; }
        if (evictCache && dictAudioCache.get(key) === audio) {
          dictAudioCache.delete(key);
          dictAudioReady.delete(key);
        }
        if (activeDictAudio === audio) {
          try { audio.pause(); } catch (e) { /* ignore */ }
          activeDictAudio = null;
        }
        speakViaWebSpeech(clean, rate);
      };
      audio.onplaying = () => {
        if (seq !== activeSpeakSeq) {
          try { audio.pause(); } catch (e) { /* ignore */ }
          return;
        }
        settled = true;
        dictAudioReady.add(key);
        if (activeAudioTimer) { clearTimeout(activeAudioTimer); activeAudioTimer = null; }
      };
      audio.onerror = () => fallback(true);

      // Give studio RP audio up to 2500ms to buffer on first cold fetch so 1st & 2nd clicks share the exact same voice
      if (audio.readyState < 3 && !dictAudioReady.has(key)) {
        activeAudioTimer = setTimeout(() => fallback(true), 2500);
      }
      try {
        audio.play()?.catch(() => fallback(false));
      } catch (e) { fallback(true); }
      return;
    }

    speakViaWebSpeech(clean, rate);
  }

  if ("speechSynthesis" in window && typeof window.speechSynthesis.getVoices === "function") {
    window.speechSynthesis.getVoices();
  }

  function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function updateCountdown() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const examStr = state.examDate || "2027-01-23";
    const target = new Date(examStr + "T00:00:00");
    const diff = Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
    $("daysLeft").textContent = diff;
    const pill = $("countdownPill");
    if (pill) pill.title = `距离 ${examStr} 雅思正式考试剩余 ${diff} 天`;
  }

  function isSpeakingTopicForActiveDay(item, activeDay) {
    if (!item) return false;
    const act = activeDay || getActiveSequentialDay();
    const actId = act ? act.id : "";
    const actSeq = Math.max(1, parseInt(String(actId || "").replace(/\D+/g, ""), 10) || 1);
    const prefix = `sp-d${actSeq}-`;
    if (item.dayId) return item.dayId === actId;
    if (/^sp-d\d+-/.test(String(item.id || ""))) return String(item.id).startsWith(prefix);
    return item.tag === "今日必练";
  }

  function updateBadges() {
    const unmastered = state.vocabBook.filter((v) => !v.mastered).length;
    $("vocabCountBadge").textContent = unmastered > 0 ? `${unmastered}/${state.vocabBook.length}` : state.vocabBook.length;
    $("practiceCountBadge").textContent = state.practiceRecords.length;
    const actDay = getActiveSequentialDay();
    const pendingSp = state.speakingTopics.filter((s) => isSpeakingTopicForActiveDay(s, actDay) && String(s.draft || "").trim().length < 8 && !s.mastered).length;
    $("speakingCountBadge").textContent = pendingSp > 0 ? `${pendingSp}/${state.speakingTopics.length}` : state.speakingTopics.length;
  }

  function getCurrentDay() {
    return state.days.find((d) => d.id === currentDayId) || state.days[0];
  }

  function findWordObjInDay(day, rawText) {
    if (!day || !day.words) return null;
    const clean = rawText.trim().toLowerCase();
    return day.words.find((w) => {
      if (w.word.toLowerCase() === clean) return true;
      if (Array.isArray(w.forms) && w.forms.some((f) => f.toLowerCase() === clean)) return true;
      return false;
    });
  }

  function isWordInVocabBook(word) {
    const clean = word.trim().toLowerCase();
    return state.vocabBook.some((v) => v.word.toLowerCase() === clean);
  }

  // ==================== AUTO-DICTIONARY & CROSS-REFERENCE ENGINE ====================
  const DICT_CACHE_KEY = "bandup_dict_cache_v1";
  let dictCache = null;
  function getDictCache() {
    if (dictCache) return dictCache;
    try {
      dictCache = JSON.parse(localStorage.getItem(DICT_CACHE_KEY) || "{}") || {};
    } catch (e) {
      dictCache = {};
    }
    return dictCache;
  }
  function saveDictCache(key, val) {
    const cache = getDictCache();
    cache[key] = val;
    const keys = Object.keys(cache);
    if (keys.length > 320) {
      keys.slice(0, keys.length - 300).forEach((k) => delete cache[k]);
    }
    try {
      localStorage.setItem(DICT_CACHE_KEY, JSON.stringify(cache));
    } catch (e) { /* ignore quota */ }
  }

  function findCoreWordAcrossDays(rawTerm) {
    const low = String(rawTerm || "").trim().toLowerCase();
    if (!low) return null;
    for (const d of state.days || []) {
      for (const w of d.words || []) {
        if (w.word.toLowerCase() === low) return { ...w, dayId: d.id, dayLabel: d.label };
        if (Array.isArray(w.forms) && w.forms.some((f) => String(f).toLowerCase() === low)) {
          return { ...w, dayId: d.id, dayLabel: d.label };
        }
      }
    }
    return null;
  }

  function fetchWithTimeout(url, ms = 5500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, { signal: ctrl.signal })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }

  function mapPosShort(pos) {
    const p = String(pos || "").toLowerCase();
    if (p === "noun") return "n.";
    if (p === "verb") return "v.";
    if (p === "adjective") return "adj.";
    if (p === "adverb") return "adv.";
    if (p === "preposition") return "prep.";
    if (p === "conjunction") return "conj.";
    return p ? p + "." : "";
  }

  function mapGooglePosToShort(rawPos) {
    const p = String(rawPos || "").trim().toLowerCase();
    if (p === "noun" || p === "名词") return "n.";
    if (p === "verb" || p === "动词") return "v.";
    if (p === "adjective" || p === "形容词") return "adj.";
    if (p === "adverb" || p === "副词") return "adv.";
    if (p === "preposition" || p === "介词") return "prep.";
    if (p === "conjunction" || p === "连词") return "conj.";
    if (p === "pronoun" || p === "代词") return "pron.";
    if (p === "interjection" || p === "感叹词") return "interj.";
    return mapPosShort(p);
  }

  function hasChineseChars(str) {
    return /[\u4e00-\u9fff]/.test(String(str || ""));
  }

  async function fetchGoogleZhDict(enc, cleanLower) {
    const gData = await fetchWithTimeout(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&dt=bd&q=${enc}`,
      3800
    );
    if (!Array.isArray(gData)) return null;
    let primaryCn = "";
    if (Array.isArray(gData[0])) {
      primaryCn = gData[0]
        .map((seg) => (Array.isArray(seg) && seg[0] ? String(seg[0]) : ""))
        .join("")
        .trim()
        .replace(/[。.!！]+$/, "");
      if (primaryCn.toLowerCase() === cleanLower) primaryCn = "";
    }
    const senses = [];
    let firstPos = "";
    let firstDictCn = "";
    if (Array.isArray(gData[1])) {
      gData[1].forEach((entry) => {
        if (!Array.isArray(entry)) return;
        const p = mapGooglePosToShort(entry[0]);
        const terms = Array.isArray(entry[1])
          ? entry[1].map((t) => String(t || "").trim()).filter((t) => t && hasChineseChars(t)).slice(0, 5)
          : [];
        if (terms.length) {
          if (!firstPos && p) firstPos = p;
          if (!firstDictCn) firstDictCn = terms.slice(0, 4).join("，");
          senses.push(`${p ? p + " " : ""}${terms.join("，")}`);
        }
      });
    }
    let cn = "";
    if (firstDictCn) {
      cn = primaryCn && hasChineseChars(primaryCn) && !firstDictCn.includes(primaryCn)
        ? `${primaryCn}；${firstDictCn}`
        : firstDictCn;
    } else if (hasChineseChars(primaryCn)) {
      cn = primaryCn;
    }
    if (!cn && !senses.length) return null;
    return { cn, pos: firstPos, senses };
  }

  const inFlightLookups = new Map();

  function peekWordLookup(rawTerm) {
    const key = String(rawTerm || "").trim().replace(/\s+/g, " ").toLowerCase();
    if (!key) return false;
    if (findCoreWordAcrossDays(key)) return true;
    const cached = getDictCache()[key];
    return !!(cached && hasChineseChars(cached.cn));
  }

  function fetchMyMemoryCn(enc, key) {
    return fetchWithTimeout(`https://api.mymemory.translated.net/get?q=${enc}&langpair=en|zh-CN`, 3500).then((transData) => {
      if (transData && transData.responseData && transData.responseData.translatedText) {
        const rawCn = String(transData.responseData.translatedText).trim();
        if (rawCn && rawCn.toLowerCase() !== key && hasChineseChars(rawCn) && !/MYMEMORY WARNING/i.test(rawCn)) {
          return rawCn.replace(/[。.!！]+$/, "");
        }
      }
      return "";
    });
  }

  async function lookupWordOnline(rawTerm, opts = {}) {
    const clean = String(rawTerm || "").trim().replace(/\s+/g, " ");
    if (!clean) return null;
    const key = clean.toLowerCase();
    const onPartial = typeof opts.onPartial === "function" ? opts.onPartial : null;

    // 1) Local curated IELTS core word hit (0ms)
    const coreHit = findCoreWordAcrossDays(key);
    if (coreHit) {
      const synList = Array.isArray(coreHit.synonyms)
        ? coreHit.synonyms.map((s) => (typeof s === "string" ? s : s.en)).filter(Boolean)
        : [];
      const synNote = Array.isArray(coreHit.synonyms) && coreHit.synonyms.length
        ? "同义替换：" + coreHit.synonyms.map((s) => (typeof s === "string" ? s : `${s.en}${s.cn ? "(" + s.cn + ")" : ""}`)).join(" / ")
        : "";
      return {
        word: coreHit.word,
        phonetic: coreHit.phonetic || "",
        pos: coreHit.pos || "",
        cn: coreHit.cn || "",
        enDef: coreHit.enDef || "",
        senses: Array.isArray(coreHit.senses) ? coreHit.senses : [],
        synonyms: synList,
        example: coreHit.example || "",
        exampleCn: coreHit.exampleCn || "",
        noteText: [synNote, coreHit.tip || ""].filter(Boolean).join(" · "),
        source: "ielts-core"
      };
    }

    // 2) LocalStorage cache hit (0ms; only trust cached entries that have Chinese meaning)
    const cached = getDictCache()[key];
    if (cached && hasChineseChars(cached.cn)) return cached;

    // 3) Reuse in-flight request (e.g., started the instant Kai highlighted the word!)
    if (inFlightLookups.has(key)) {
      const entry = inFlightLookups.get(key);
      if (onPartial) {
        if (entry.partial) {
          try { onPartial(entry.partial); } catch (e) { /* ignore */ }
        } else {
          entry.listeners.add(onPartial);
        }
      }
      return entry.promise;
    }

    const isSingleWord = /^[a-z][a-z'-]*$/i.test(clean);
    const enc = encodeURIComponent(clean);
    const flight = { partial: null, listeners: new Set(), promise: null };
    if (onPartial) flight.listeners.add(onPartial);

    const emitPartial = (partialObj) => {
      flight.partial = partialObj;
      flight.listeners.forEach((fn) => {
        try { fn(partialObj); } catch (e) { /* ignore */ }
      });
      flight.listeners.clear();
    };

    const run = async () => {
      // Hedged backup: if Google is slow or unreachable, start MyMemory after 900ms instead of waiting for a full timeout
      let gSettled = false;
      let mmPromise = null;
      const hedgeTimer = setTimeout(() => {
        if (!gSettled) mmPromise = fetchMyMemoryCn(enc, key).then((mmCn) => {
          if (mmCn && !flight.partial) {
            emitPartial({ word: clean, phonetic: "", pos: "", cn: mmCn, enDef: "", senses: [], synonyms: [], example: "", noteText: "", source: "online-partial" });
          }
          return mmCn;
        });
      }, 900);
      // Launch fast Chinese dict + English dict + synonyms in parallel; stream Chinese immediately!
      const gZhPromise = fetchGoogleZhDict(enc, key).then((gZh) => {
        gSettled = true;
        clearTimeout(hedgeTimer);
        if (gZh && hasChineseChars(gZh.cn)) {
          emitPartial({
            word: clean,
            phonetic: "",
            pos: gZh.pos || "",
            cn: gZh.cn,
            enDef: "",
            senses: Array.isArray(gZh.senses) ? gZh.senses : [],
            synonyms: [],
            example: "",
            noteText: "",
            source: "online-partial"
          });
        }
        return gZh;
      });
      const dictPromise = isSingleWord
        ? fetchWithTimeout(`https://api.dictionaryapi.dev/api/v2/entries/en/${enc}`, 3200)
        : Promise.resolve(null);
      const dmPromise = isSingleWord
        ? fetchWithTimeout(`https://api.datamuse.com/words?rel_syn=${enc}&max=6`, 2600)
        : Promise.resolve(null);

      const [gZh, dictData, dmSyn] = await Promise.all([gZhPromise, dictPromise, dmPromise]);

      let phonetic = "";
      let pos = (gZh && gZh.pos) || "";
      let enDef = "";
      let example = "";
      const synSet = new Set();

      if (Array.isArray(dictData) && dictData[0]) {
        const entry = dictData[0];
        const phObj = (entry.phonetics || []).find((p) => p.text && (p.audio || "").includes("-uk"))
          || (entry.phonetics || []).find((p) => p.text);
        phonetic = (phObj && phObj.text) || entry.phonetic || "";
        const meanings = Array.isArray(entry.meanings) ? entry.meanings : [];
        if (meanings[0]) {
          if (!pos) pos = mapPosShort(meanings[0].partOfSpeech);
          const defObj = (meanings[0].definitions || [])[0];
          if (defObj) {
            enDef = defObj.definition || "";
            example = defObj.example || "";
          }
        }
        meanings.forEach((m) => {
          (m.synonyms || []).forEach((s) => { if (s && s.toLowerCase() !== key) synSet.add(s); });
          (m.definitions || []).forEach((d) => {
            if (!example && d.example) example = d.example;
            (d.synonyms || []).forEach((s) => { if (s && s.toLowerCase() !== key) synSet.add(s); });
          });
        });
      }

      if (Array.isArray(dmSyn)) {
        dmSyn.forEach((item) => {
          if (item && item.word && item.word.toLowerCase() !== key) synSet.add(item.word);
        });
      }

      let cn = (gZh && gZh.cn) || "";
      const senses = (gZh && Array.isArray(gZh.senses)) ? gZh.senses : [];

      // Secondary Chinese fallback via MyMemory only if Google Translate didn't return Chinese
      if (!hasChineseChars(cn)) {
        cn = (await (mmPromise || fetchMyMemoryCn(enc, key))) || cn;
      }

      const synonyms = Array.from(synSet).slice(0, 5);
      if (!cn && !enDef && !synonyms.length) return null;

      const noteParts = [];
      if (synonyms.length) noteParts.push(`同义替换：${synonyms.join(" / ")}`);
      if (example) noteParts.push(`例句：${example}`);

      const result = {
        word: clean,
        phonetic,
        pos,
        cn: cn || "",
        enDef,
        senses,
        synonyms,
        example,
        noteText: noteParts.join(" · "),
        source: "online"
      };
      if (hasChineseChars(result.cn)) {
        saveDictCache(key, result);
      }
      return result;
    };

    flight.promise = run().finally(() => {
      inFlightLookups.delete(key);
    });
    inFlightLookups.set(key, flight);
    return flight.promise;
  }

  function buildWordMatchRegex(rawWord, extraForms = []) {
    const variants = new Set();
    const addForms = (w) => {
      const t = String(w || "").trim().toLowerCase();
      if (!t || t.length < 2) return;
      variants.add(t);
      if (/^[a-z]+$/.test(t)) {
        if (t.endsWith("y") && t.length > 3) {
          variants.add(t.slice(0, -1) + "ies");
          variants.add(t.slice(0, -1) + "ied");
        } else if (t.endsWith("ies") && t.length > 4) {
          variants.add(t.slice(0, -3) + "y");
        }
        variants.add(t + "s");
        variants.add(t + "es");
        variants.add(t + "ed");
        variants.add(t + "ing");
        if (t.endsWith("e") && t.length > 3) {
          variants.add(t + "d");
          variants.add(t.slice(0, -1) + "ing");
        }
        if (t.endsWith("s") && t.length > 4) variants.add(t.slice(0, -1));
        if (t.endsWith("ed") && t.length > 5) {
          variants.add(t.slice(0, -2));
          variants.add(t.slice(0, -1));
        }
        if (t.endsWith("ing") && t.length > 6) {
          variants.add(t.slice(0, -3));
          variants.add(t.slice(0, -3) + "e");
        }
        if (/^[a-z]*[aeiou][bcdfghjklmnpqrstvwxz]$/.test(t) && t.length >= 3) {
          const last = t.slice(-1);
          variants.add(t + last + "ed");
          variants.add(t + last + "ing");
          variants.add(t + last + "er");
        }
      }
    };
    addForms(rawWord);
    (extraForms || []).forEach(addForms);
    const list = Array.from(variants)
      .sort((a, b) => b.length - a.length)
      .map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!list.length) return null;
    return new RegExp(`\\b(${list.join("|")})\\b`, "gi");
  }

  function extractSnippetWithMark(rawText, regex) {
    const clean = String(rawText || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    if (!clean || !regex) return "";
    const sentences = clean.split(/(?<=[.!?。！？])\s+/);
    let picked = "";
    for (const sent of sentences) {
      regex.lastIndex = 0;
      if (regex.test(sent)) {
        picked = sent;
        break;
      }
    }
    if (!picked) {
      regex.lastIndex = 0;
      const m = regex.exec(clean);
      if (!m) return "";
      const start = Math.max(0, m.index - 65);
      const end = Math.min(clean.length, m.index + m[0].length + 95);
      picked = (start > 0 ? "…" : "") + clean.slice(start, end) + (end < clean.length ? "…" : "");
    }
    if (picked.length > 210) picked = picked.slice(0, 206) + "…";
    regex.lastIndex = 0;
    return escapeHtml(picked).replace(regex, "<mark>$1</mark>");
  }

  function findWordOccurrences(rawWord, extraForms = []) {
    const regex = buildWordMatchRegex(rawWord, extraForms);
    if (!regex) return { totalSources: 0, days: [], practices: [] };

    const daysHits = [];
    (state.days || []).forEach((d) => {
      const fullText = (d.passageParagraphs || []).join(" ").replace(/\*\*/g, "");
      regex.lastIndex = 0;
      const matches = fullText.match(regex);
      const inWordList = (d.words || []).some((w) => w.word.toLowerCase() === String(rawWord || "").trim().toLowerCase());
      if ((matches && matches.length) || inWordList) {
        daysHits.push({
          kind: "day",
          dayId: d.id,
          label: d.label || d.id,
          shortLabel: (d.label || d.id).split(" · ")[0],
          count: matches ? matches.length : 1,
          snippetHtml: extractSnippetWithMark(fullText, regex)
        });
      }
    });

    const practiceHits = [];
    (state.practiceRecords || []).forEach((r) => {
      const excerpt = String(r.excerpt || "");
      const synRaw = String(r.synonyms || "");
      const notesRaw = String(r.notes || "");
      regex.lastIndex = 0;
      const exMatches = excerpt.match(regex) || [];
      const synLines = synRaw
        .split(/\n+/)
        .map((l) => l.trim())
        .filter((l) => {
          regex.lastIndex = 0;
          return l && regex.test(l);
        });
      regex.lastIndex = 0;
      const noteHit = regex.test(notesRaw);
      if (exMatches.length || synLines.length || noteHit) {
        practiceHits.push({
          kind: "practice",
          recId: r.id,
          type: r.type || "reading",
          typeLabel: r.type === "listening" ? "听力" : "阅读",
          source: r.source || "剑桥真题",
          date: r.date || "",
          count: exMatches.length || synLines.length || 1,
          snippetHtml: exMatches.length ? extractSnippetWithMark(excerpt, regex) : (synLines[0] ? escapeHtml(synLines[0]).replace(regex, "<mark>$1</mark>") : ""),
          synLines
        });
      }
    });

    return {
      totalSources: daysHits.length + practiceHits.length,
      days: daysHits,
      practices: practiceHits
    };
  }

  function getWordEncounterStats(rawWord, extraForms = []) {
    const key = String(rawWord || "").trim().toLowerCase();
    const occ = findWordOccurrences(rawWord, extraForms);
    const stat = (state.wordStats && state.wordStats[key]) || { status: "learning", weakMarks: 0, quizRight: 0, quizWrong: 0, lastReviewed: "" };
    const totalSeen = Math.max(1, occ.days.length + occ.practices.length);
    return {
      ...stat,
      dayCount: occ.days.length,
      practiceCount: occ.practices.length,
      totalSeen,
      occ
    };
  }

  function ensureWordStat(rawWord) {
    if (!state.wordStats || typeof state.wordStats !== "object") state.wordStats = {};
    const key = String(rawWord || "").trim().toLowerCase();
    if (key === "__proto__") return {};
    if (!Object.prototype.hasOwnProperty.call(state.wordStats, key)) {
      state.wordStats[key] = { status: "learning", weakMarks: 0, quizRight: 0, quizWrong: 0, lastReviewed: "" };
    }
    return state.wordStats[key];
  }

  function markWordWeak(wordInput, opts = {}) {
    const isObj = wordInput && typeof wordInput === "object";
    const word = String(isObj ? wordInput.word : wordInput || "").trim();
    if (!word) return;
    const st = ensureWordStat(word);
    const today = todayStr();

    // Clicking "标为不熟" again on the inspector card cleanly undoes the mark (no double-counting!)
    if (!opts.fromQuiz && st.status === "weak") {
      st.status = "learning";
      st.weakMarks = Math.max(0, (st.weakMarks || 1) - 1);
      delete st.weakMarkedDate;
      // Remove auto-added vocab entry if it was only created by this weak click
      state.vocabBook = state.vocabBook.filter(
        (v) => !(v.word.toLowerCase() === word.toLowerCase() && v.autoFromWeak && v.createdAt === today && !st.weakMarks)
      );
      saveState("vocab");
      renderVocabBook();
      renderCoreWordList();
      refreshSavedWordHighlights();
      updateBadges();
      if (currentInspectedWord && currentInspectedWord.word.toLowerCase() === word.toLowerCase()) {
        updateInspectorMasteryUI(currentInspectedWord);
      }
      if (!opts.silent) showToast(`已取消「${word}」的不熟标记`);
      return;
    }

    st.status = "weak";
    // Same-day dedupe: never inflate weakMarks to x2/x3 on repeated clicks in the same day
    if (opts.fromQuiz) {
      st.quizWrong = (st.quizWrong || 0) + 1;
      if (st.weakMarkedDate !== today || !st.weakMarks) {
        st.weakMarks = (st.weakMarks || 0) + 1;
      }
    } else if (st.weakMarkedDate !== today || !st.weakMarks) {
      st.weakMarks = (st.weakMarks || 0) + 1;
    }
    st.weakMarkedDate = today;
    st.lastReviewed = today;

    // Auto-sync into vocabBook as unmastered so it flows into tomorrow's AI review story
    const core = isObj && wordInput.cn ? wordInput : findCoreWordAcrossDays(word);
    const existingVb = state.vocabBook.find((v) => v.word.toLowerCase() === word.toLowerCase());
    if (existingVb) {
      existingVb.mastered = false;
    } else if (core) {
      const synList = Array.isArray(core.synonyms)
        ? core.synonyms.map((s) => (typeof s === "string" ? s : s.en)).filter(Boolean)
        : [];
      const synNote = Array.isArray(core.synonyms) && core.synonyms.length
        ? "同义替换：" + core.synonyms.map((s) => (typeof s === "string" ? s : `${s.en}${s.cn ? "(" + s.cn + ")" : ""}`)).join(" / ")
        : "";
      state.vocabBook.unshift({
        id: "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        word: core.word,
        phonetic: core.phonetic || "",
        meaning: `${core.pos ? core.pos + " " : ""}${core.cn}`,
        category: core.category || "听力拼写",
        synonyms: synList,
        enDef: core.enDef || "",
        example: core.example || "",
        note: [synNote, core.tip || ""].filter(Boolean).join(" · "),
        mastered: false,
        autoFromWeak: true,
        createdAt: today
      });
    } else if (isObj) {
      state.vocabBook.unshift({
        id: "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        word,
        phonetic: wordInput.phonetic || "",
        meaning: wordInput.meaning || wordInput.cn || "（待补充翻译）",
        category: wordInput.category || "拓展生词",
        synonyms: Array.isArray(wordInput.synonyms) ? wordInput.synonyms : [],
        enDef: wordInput.enDef || "",
        example: wordInput.example || "",
        note: wordInput.note || "",
        mastered: false,
        autoFromWeak: true,
        createdAt: today
      });
    }

    saveState("vocab");
    renderVocabBook();
    renderCoreWordList();
    refreshSavedWordHighlights();
    updateBadges();
    if (currentInspectedWord && currentInspectedWord.word.toLowerCase() === word.toLowerCase()) {
      updateInspectorMasteryUI(currentInspectedWord);
    }
    if (!opts.silent) showToast(`已标为不熟（再次点击可撤销）· 将加入明日复现队列`);
  }

  function markWordMastered(wordInput, opts = {}) {
    const isObj = wordInput && typeof wordInput === "object";
    const word = String(isObj ? wordInput.word : wordInput || "").trim();
    if (!word) return;
    const st = ensureWordStat(word);
    const today = todayStr();

    // Clicking "已背熟" again on the inspector card cleanly toggles it off
    if (!opts.fromQuiz && st.status === "mastered") {
      st.status = "learning";
      const saved = state.vocabBook.find((v) => v.word.toLowerCase() === word.toLowerCase());
      if (saved) saved.mastered = false;
      saveState("vocab");
      renderVocabBook();
      renderCoreWordList();
      refreshSavedWordHighlights();
      updateBadges();
      if (currentInspectedWord && currentInspectedWord.word.toLowerCase() === word.toLowerCase()) {
        updateInspectorMasteryUI(currentInspectedWord);
      }
      if (!opts.silent) showToast(`已取消「${word}」的已背熟标记`);
      return;
    }

    st.status = "mastered";
    if (opts.fromQuiz) st.quizRight = (st.quizRight || 0) + 1;
    // Clear same-day accidental weak mark when switching back to mastered
    if (st.weakMarkedDate === today) {
      st.weakMarks = Math.max(0, (st.weakMarks || 1) - 1);
      delete st.weakMarkedDate;
    }
    st.lastReviewed = today;

    const existingVb = state.vocabBook.find((v) => v.word.toLowerCase() === word.toLowerCase());
    if (existingVb) {
      if (existingVb.autoFromWeak && existingVb.createdAt === today) {
        state.vocabBook = state.vocabBook.filter((v) => v.id !== existingVb.id);
      } else {
        existingVb.mastered = true;
      }
    }

    saveState("vocab");
    renderVocabBook();
    renderCoreWordList();
    refreshSavedWordHighlights();
    updateBadges();
    if (currentInspectedWord && currentInspectedWord.word.toLowerCase() === word.toLowerCase()) {
      updateInspectorMasteryUI(currentInspectedWord);
    }
    if (!opts.silent) showToast(`已标为「已背熟」：${word}`);
  }

  function updateInspectorMasteryUI(wObj) {
    if (!wObj) return;
    const info = getWordEncounterStats(wObj.word, wObj.forms || []);
    const encEl = $("inspEncBadge");
    if (encEl) {
      const parts = [];
      parts.push(info.totalSeen > 1 ? `复现第 ${info.totalSeen} 次` : "第 1 次见");
      if (info.status === "weak" && info.weakMarks > 0) parts.push(`不熟 ×${info.weakMarks}`);
      else if (info.status === "mastered") parts.push("已背熟");
      else if (info.weakMarks > 0) parts.push(`曾标不熟 ×${info.weakMarks}`);
      encEl.textContent = parts.join(" · ");
      encEl.className = "encounter-pill" + (info.status === "weak" ? " is-weak" : info.totalSeen > 1 ? " is-repeat" : "");
      encEl.classList.remove("hidden");
    }
    const bar = $("inspMasteryBar");
    if (bar) bar.classList.remove("hidden");
    const weakBtn = $("btnInspWeak");
    const masterBtn = $("btnInspMaster");
    if (weakBtn) {
      weakBtn.classList.toggle("active", info.status === "weak");
      $("inspWeakLabel").textContent = info.status === "weak"
        ? "已标不熟 · 再点取消"
        : (info.weakMarks > 0 ? `不熟 ×${info.weakMarks} · 明日复现` : "标为不熟 · 明日复现");
    }
    if (masterBtn) {
      masterBtn.classList.toggle("active", info.status === "mastered");
      $("inspMasterLabel").textContent = info.status === "mastered" ? "已背熟" : "标为已背熟";
    }
    if ($("btnInspSave")) {
      $("btnInspSave").textContent = isWordInVocabBook(wObj.word) ? "✓ 已在生词本" : "存进生词本";
    }
  }

  async function enrichVocabById(vocabId, silent = false) {
    const item = state.vocabBook.find((v) => v.id === vocabId);
    if (!item) return null;
    const word = item.word;
    const res = await lookupWordOnline(word);
    if (item.word !== word || !state.vocabBook.includes(item)) return null;
    if (!res) {
      if (!silent) showToast(`未能在线查到「${item.word}」，可点击编辑手动补充`);
      return null;
    }
    const needMeaning = !item.meaning || item.meaning === "（待补充翻译）" || item.meaning === "正在自动查词…";
    if (needMeaning && res.cn) {
      item.meaning = `${res.pos ? res.pos + " " : ""}${res.cn}`;
    }
    if (res.phonetic && !item.phonetic) item.phonetic = res.phonetic;
    if (res.enDef && !item.enDef) item.enDef = res.enDef;
    if (res.example && !item.example) item.example = res.example;
    if (Array.isArray(res.synonyms) && res.synonyms.length && (!Array.isArray(item.synonyms) || !item.synonyms.length)) {
      item.synonyms = res.synonyms;
    }
    if (!item.note && res.noteText) {
      item.note = res.noteText;
    } else if (item.note && res.synonyms && res.synonyms.length && !item.note.includes("同义")) {
      item.note = `同义替换：${res.synonyms.join(" / ")} · ${item.note}`;
    }
    saveState("vocab");
    renderVocabBook();
    renderCoreWordList();
    if (!silent) showToast(`已自动补全「${item.word}」的释义与同义词`);
    return item;
  }

  // ==================== TABS, SMART SCROLL & THEME ====================
  function syncThemeMenuText() {
    const isDark = document.body.classList.contains("dark");
    const lbl = $("btnThemeMenuLabel");
    const st = $("btnThemeMenuState");
    if (lbl) lbl.textContent = isDark ? "切换浅色外观" : "切换深色外观";
    if (st) st.textContent = isDark ? "深色" : "浅色";
  }

  function closeTopbarMoreMenu() {
    const menu = $("topbarMoreMenu");
    const btn = $("btnTopbarMore");
    if (menu) menu.classList.add("hidden");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  const scrollBehavior = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  function smartScrollToEl(el, extraGap = 14) {
    if (!el) return;
    const topbar = document.querySelector(".topbar");
    const topbarH = topbar ? topbar.getBoundingClientRect().height : 0;
    const stickyOffset = topbarH + extraGap;
    const targetTop = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - stickyOffset));
    window.scrollTo({ top: targetTop, behavior: scrollBehavior() });
  }

  function closeMobileInspectorSheet() {
    const card = $("wordInspector");
    if (card) card.classList.remove("mobile-insp-sheet");
  }

  function initTabs() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const wasActive = btn.classList.contains("active");
        document.querySelectorAll(".nav-tab").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        $("tab-" + btn.dataset.tab).classList.add("active");
        closeTopbarMoreMenu();
        hideHlToolbar();
        closeMobileInspectorSheet();
        stopSpeaking();
        if (btn.dataset.tab === "vocab" && vocabDirty) renderVocabBook();
        if (btn.dataset.tab === "daily") {
          requestAnimationFrame(() => fitSelectWidth($("daySelect")));
        }
        if (!wasActive) {
          window.scrollTo({ top: 0, behavior: "instant" });
        }
      });
    });

    if ($("btnBrandHome")) {
      $("btnBrandHome").addEventListener("click", () => goTab("dashboard"));
    }

    const moreBtn = $("btnTopbarMore");
    const moreMenu = $("topbarMoreMenu");
    const moreWrap = $("topbarMoreWrap");
    if (moreBtn && moreMenu) {
      moreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = moreMenu.classList.contains("hidden");
        moreMenu.classList.toggle("hidden", !willOpen);
        moreBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
      moreMenu.addEventListener("click", (e) => {
        if (e.target.closest(".tmm-item")) {
          closeTopbarMoreMenu();
        }
      });
      document.addEventListener("click", (e) => {
        if (!moreMenu.classList.contains("hidden") && moreWrap && !moreWrap.contains(e.target)) {
          closeTopbarMoreMenu();
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !moreMenu.classList.contains("hidden")) {
          e.preventDefault();
          closeTopbarMoreMenu();
        }
      });
    }

    document.body.classList.remove("nav-collapsed");
    if (state.dark) document.body.classList.add("dark");
    syncThemeMenuText();
    $("btnTheme").addEventListener("click", () => {
      state.dark = !state.dark;
      document.body.classList.toggle("dark", state.dark);
      document.documentElement.classList.toggle("pre-dark", state.dark);
      syncThemeMenuText();
      saveState("theme");
    });
  }

  // Keep sticky panes rock-steady directly below the single-row topbar height
  function syncStickyTop() {
    const topbar = document.querySelector(".topbar");
    const h = topbar ? topbar.getBoundingClientRect().height : 56;
    document.documentElement.style.setProperty("--sticky-top", `${Math.round(h)}px`);
  }
  document.body.classList.remove("nav-hidden");
  let stickyRaf = 0;
  window.addEventListener("resize", () => {
    if (stickyRaf) return;
    stickyRaf = requestAnimationFrame(() => { stickyRaf = 0; syncStickyTop(); });
  }, { passive: true });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => syncStickyTop());
    ["topbar", "nav-tabs"].forEach((c) => { const el = document.querySelector("." + c); if (el) ro.observe(el); });
  }
  syncStickyTop();

  // ==================== TAB 1: DAILY PLAN & STORY ====================
  function renderDaySelect() {
    const sel = $("daySelect");
    if (!sel) return;
    const ordered = [...state.days].sort((a, b) => {
      const na = parseInt(String(a.id || "").replace(/\D+/g, ""), 10) || 0;
      const nb = parseInt(String(b.id || "").replace(/\D+/g, ""), 10) || 0;
      if (na !== nb) return na - nb;
      return String(a.date || "").localeCompare(String(b.date || ""));
    });
    const activeDay = getActiveSequentialDay();
    sel.innerHTML = ordered
      .map((d) => {
        const isDone = isDayCompleted(d);
        const suffix = state.days.length > 1
          ? (isDone ? " · 已完成" : (activeDay && d.id === activeDay.id ? " · 当前" : ""))
          : "";
        return `<option value="${escapeHtml(d.id)}" ${d.id === currentDayId ? "selected" : ""}>${escapeHtml(d.label + suffix)}</option>`;
      })
      .join("");
    fitSelectWidth(sel);
  }

  // Size a <select> to its current label when visible, without overflowing mobile viewports
  let measureCtx = null;
  function fitSelectWidth(sel) {
    if (!sel || !sel.options.length) return;
    sel.style.maxWidth = "100%";
    if (!sel.offsetParent) {
      sel.style.width = "";
      return;
    }
    const opt = sel.options[sel.selectedIndex] || sel.options[0];
    const cs = getComputedStyle(sel);
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const textW = measureCtx.measureText(opt.textContent || "").width;
    const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.borderLeftWidth) || 0) * 2;
    sel.style.width = `${Math.ceil(textW + pad + 4)}px`;
  }

  function renderDailyTasks() {
    const day = getCurrentDay();
    if (!day) return;
    const list = $("dailyTaskList");
    const completedList = $("dailyCompletedList");
    const completedFold = $("completedTasksFold");
    const completedSummary = $("completedTasksSummary");
    const pillsBox = $("dayCompactPills");
    const tasks = day.tasks || [];
    const doneTasks = tasks.filter((t) => t.done);
    const pendingTasks = tasks.filter((t) => !t.done);
    const doneCount = doneTasks.length;
    const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

    $("dayProgressText").textContent = `${doneCount}/${tasks.length}`;
    $("dayProgressFill").style.transform = `scaleX(${pct / 100})`;

    // Compact 1-line status pills: completed items softly dim; when all done, collapse into 1 clean pill
    if (pillsBox) {
      if (tasks.length > 0 && pendingTasks.length === 0) {
        pillsBox.innerHTML = `<span class="day-pill-all-done"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg><span>本日 ${doneCount} 项已全部完成</span></span>`;
      } else {
        pillsBox.innerHTML = tasks
          .map((t) => {
            const label = t.tag || String(t.text || "").slice(0, 6);
            return `<button type="button" class="day-task-pill ${t.done ? "is-done" : ""}" data-pill-toggle="${escapeHtml(t.id)}" title="${escapeHtml(t.text)}（点击切换完成状态）">
              <span class="dtp-dot">${t.done ? "✓" : ""}</span>
              <span>${escapeHtml(label)}</span>
            </button>`;
          })
          .join("");
      }
    }

    const renderRow = (t) => `
      <div class="task-item ${t.done ? "done" : ""}" data-tid="${escapeHtml(t.id)}">
        <label class="task-left">
          <input type="checkbox" ${t.done ? "checked" : ""} data-toggle-task="${escapeHtml(t.id)}" />
          <span class="task-text">
            ${t.tag ? `<span class="task-tag">${escapeHtml(t.tag)}</span>` : ""}${escapeHtml(t.text)}
          </span>
        </label>
        <button class="btn btn-ghost btn-sm" data-del-task="${escapeHtml(t.id)}" title="删除任务">✕</button>
      </div>
    `;

    // Active list only displays unfinished items so completing each task cleanly clears the canvas
    if (list) {
      list.innerHTML = pendingTasks.length
        ? pendingTasks.map(renderRow).join("")
        : (tasks.length ? `<div class="tasks-all-clear">今日待办已全部完成</div>` : "");
    }
    if (completedFold && completedList && completedSummary) {
      if (doneTasks.length) {
        completedSummary.textContent = `已完成 ${doneTasks.length} 项（点击查看或取消）`;
        completedList.innerHTML = doneTasks.map(renderRow).join("");
        completedFold.classList.remove("hidden");
      } else {
        completedList.innerHTML = "";
        completedFold.open = false;
        completedFold.classList.add("hidden");
      }
    }
  }

  function highlightHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    for (const el of template.content.querySelectorAll("*")) {
      if (!["P", "BR", "SPAN", "MARK", "STRONG", "EM", "B", "I"].includes(el.tagName)) {
        el.replaceWith(document.createTextNode(el.textContent));
        continue;
      }
      const classes = [...el.classList].filter((c) => /^(core-word|saved-word|user-hl-[a-z]+)$/.test(c));
      const word = el.getAttribute("data-word");
      for (const name of el.getAttributeNames()) el.removeAttribute(name);
      if (classes.length) el.className = classes.join(" ");
      if (word && el.tagName === "SPAN") el.dataset.word = word;
    }
    return template.innerHTML;
  }

  function buildPassageHtml(day) {
    const paragraphs = day.passageParagraphs || [];
    if (!clozeMode) {
      // Check if user has saved highlights for this day
      if (state.passageHighlights[day.id]) {
        return highlightHtml(state.passageHighlights[day.id]);
      }
      return paragraphs
        .map((p) => {
          const html = escapeHtml(p).replace(/\*\*(.+?)\*\*/g, (_, word) => {
            const wObj = findWordObjInDay(day, word);
            const key = wObj ? wObj.word : word;
            const savedClass = isWordInVocabBook(key) ? " saved-word" : "";
            return `<span class="core-word${savedClass}" data-word="${escapeHtml(key)}">${word}</span>`;
          });
          return `<p>${html}</p>`;
        })
        .join("");
    }

    // Cloze mode
    const scope = $("clozeScope").value;
    let idx = 0;
    return paragraphs
      .map((p) => {
        const html = escapeHtml(p).replace(/\*\*(.+?)\*\*/g, (_, word) => {
          const wObj = findWordObjInDay(day, word);
          const shouldBlank =
            scope === "all" || (wObj && wObj.category === "听力拼写");
          if (!shouldBlank) {
            return `<strong>${word}</strong>`;
          }
          idx++;
          const shortCn = wObj ? wObj.cn.split("；")[0].split("，")[0] : "";
          const hint = shortCn ? `${shortCn} (${word.length} 字母)` : `${word.length} 字母`;
          return `<input type="text" class="cloze-input" data-ans="${escapeHtml(word)}" data-idx="${idx}" placeholder="#${idx}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" title="${escapeHtml(hint)}" /><span class="cloze-hint${clozeShowHints ? "" : " hidden"}">[${escapeHtml(shortCn)}]</span>`;
        });
        return `<p>${html}</p>`;
      })
      .join("");
  }

  function syncInlineTranslations() {
    const container = $("passageContent");
    if (!container) return;
    container.querySelectorAll(".para-trans-inline").forEach((el) => el.remove());
    if (!transMode) return;
    const day = getCurrentDay();
    const transParas = (day && day.translationParagraphs) || [];
    if (!transParas.length) return;
    const paras = Array.from(container.querySelectorAll("p"));
    paras.forEach((pEl, idx) => {
      const cn = transParas[idx];
      if (!cn) return;
      const div = document.createElement("div");
      div.className = "para-trans-inline";
      div.textContent = cn;
      pEl.insertAdjacentElement("afterend", div);
    });
  }

  function serializeCleanPassageHtml(container) {
    const clone = container.cloneNode(true);
    clone.querySelectorAll(".para-trans-inline").forEach((el) => el.remove());
    clone.querySelectorAll(".passage-token, .user-saved-word").forEach((el) => {
      const parent = el.parentNode;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    });
    clone.querySelectorAll(".active-word").forEach((el) => el.classList.remove("active-word"));
    return clone.innerHTML;
  }

  function renderPassage() {
    ++inspLookupSeq;
    const day = getCurrentDay();
    if (!day) return;
    $("passageTitle").textContent = day.title || day.label;
    $("passageContent").innerHTML = buildPassageHtml(day);
    if (!clozeMode) wrapPassageWords($("passageContent"));
    refreshSavedWordHighlights();
    syncInlineTranslations();

    const transEl = $("translationContent");
    const transParas = day.translationParagraphs || [];
    transEl.innerHTML = transParas.length
      ? transParas.map((p) => `<p>${escapeHtml(p)}</p>`).join("")
      : `<p class="muted">本篇暂未录入中文译文。</p>`;
    if ($("translationBox")) {
      $("translationBox").classList.toggle("hidden", !(transMode && !transParas.length));
    }

    // Pre-populate right-hand word inspector with the first core word of the day (zero scroll, zero audio)
    if (Array.isArray(day.words) && day.words.length) {
      const stillInDay = currentInspectedWord && day.words.includes(currentInspectedWord);
      if (!stillInDay) {
        const firstSpan = document.querySelector("#passageContent .core-word");
        const firstKey = (firstSpan && firstSpan.dataset.word) || day.words[0].word;
        inspectWord(firstKey);
      } else {
        document.querySelectorAll(`#passageContent .core-word[data-word="${CSS.escape(currentInspectedWord.word)}"]`).forEach((el) => el.classList.add("active-word"));
      }
    }
  }

  // Keep the original text and highlight nodes. One word can cross an old <mark> boundary.
  function wrapPassageWords(container) {
    let id = 0;
    for (const paragraph of container.querySelectorAll("p")) {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let node;
      while ((node = walker.nextNode())) nodes.push(node);
      const words = paragraph.textContent.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g);
      let match = words.next().value;
      let offset = 0;
      for (const text of nodes) {
        const end = offset + text.length;
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        while (match && match.index < end) {
          const wordEnd = match.index + match[0].length;
          if (!text.parentElement.closest(".core-word")) {
            const from = Math.max(0, match.index - offset);
            const to = Math.min(text.length, wordEnd - offset);
            if (cursor < from) fragment.append(text.data.slice(cursor, from));
            const span = document.createElement("span");
            span.className = "passage-token";
            span.dataset.userWord = match[0].replace(/’/g, "'").toLowerCase();
            span.dataset.occurrence = id;
            span.textContent = text.data.slice(from, to);
            fragment.append(span);
            cursor = to;
          }
          if (wordEnd > end) break;
          match = words.next().value;
          id++;
        }
        if (cursor) {
          if (cursor < text.length) fragment.append(text.data.slice(cursor));
          text.replaceWith(fragment);
        }
        offset = end;
      }
    }
  }

  function refreshSavedWordHighlights() {
    document.querySelectorAll("#passageContent .core-word").forEach((el) => {
      const w = el.dataset.word || el.textContent;
      el.classList.toggle("saved-word", isWordInVocabBook(w));
    });

    const container = $("passageContent");
    if (!container) return;

    if (clozeMode) return;
    const userWords = new Set();
    (state.vocabBook || []).forEach((v) => {
      if (v.mastered) return;
      const w = String(v.word || "").trim().toLowerCase();
      if (w) userWords.add(w);
    });
    Object.entries(state.wordStats || {}).forEach(([word, st]) => {
      if (st?.status === "weak") userWords.add(word.trim().toLowerCase());
    });
    container.querySelectorAll(".passage-token").forEach(span => {
      span.classList.toggle("user-saved-word", userWords.has(span.dataset.userWord));
    });
  }

  function renderCoreWordList() {
    const day = getCurrentDay();
    if (!day) return;
    const words = day.words || [];
    const q = $("coreWordSearch").value.trim().toLowerCase();
    const filtered = words.filter((w) => {
      if (currentCoreFilter !== "all" && w.category !== currentCoreFilter) return false;
      if (q && !w.word.toLowerCase().includes(q) && !w.cn.toLowerCase().includes(q)) return false;
      return true;
    });

    $("coreWordCount").textContent = filtered.length;
    if (!$("coreWordDrawer").open) return;
    const list = $("coreWordList");
    if (!filtered.length) {
      list.innerHTML = `<div class="empty-state">没有匹配的词汇</div>`;
      return;
    }

    list.innerHTML = filtered
      .map((w) => {
        const saved = isWordInVocabBook(w.word);
        const st = (state.wordStats && state.wordStats[w.word.toLowerCase()]) || null;
        const dot = st && st.status === "weak"
          ? `<span class="cw-status-dot is-weak" title="已标不熟 ×${st.weakMarks || 1}"></span>`
          : st && st.status === "mastered"
            ? `<span class="cw-status-dot is-master" title="已背熟"></span>`
            : "";
        return `
          <div class="core-word-row" data-inspect-word="${escapeHtml(w.word)}">
            <div>
              <strong>${escapeHtml(w.word)}</strong>${dot}
              <span class="cat-badge ${escapeHtml(w.category)}">${escapeHtml(w.category.slice(0, 2))}</span>
              <div class="cw-cn">${escapeHtml(w.pos || "")} ${escapeHtml(w.cn)}</div>
            </div>
            <div style="display:inline-flex;align-items:center;gap:2px;">
              <button class="btn btn-ghost btn-sm" data-quick-speak="${escapeHtml(w.word)}" title="朗读">${SF.speaker}</button>
              <button class="btn btn-ghost btn-sm ${saved ? "is-starred" : ""}" data-quick-star="${escapeHtml(w.word)}" title="${saved ? "已在生词本" : "收录生词本"}">${saved ? SF.starFill : SF.star}</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  let inspLookupSeq = 0;

  function revealWordInspector() {
    const inspCard = $("wordInspector");
    const paneRight = $("paneRight") || document.querySelector(".pane-right");
    if (window.innerWidth <= 980) {
      if (inspCard) {
        inspCard.classList.add("mobile-insp-sheet");
        inspCard.scrollTop = 0;
      }
    } else {
      if (paneRight) paneRight.scrollTop = 0;
      if (inspCard || $("wordInspector")) (inspCard || $("wordInspector")).scrollTop = 0;
      if (inspCard) {
        inspCard.classList.remove("insp-flash");
        void inspCard.offsetWidth;
        inspCard.classList.add("insp-flash");
      }
    }
  }

  function inspectWord(wordKey) {
    const day = getCurrentDay();
    const wObj = findWordObjInDay(day, wordKey);
    if (!wObj) return;
    inspLookupSeq++;
    preloadWordAudio(wObj.word);
    renderInspectorWordObj(wObj);
  }

  // Instant reading glosses for the two bundled passages, independent of the online dictionary.
  const passageGlosses = {
    a: "一，一个（不定冠词）", about: "关于", academic: "学术的", afford: "负担得起",
    after: "在……之后", afternoon: "下午", air: "空气", airport: "机场", all: "所有的",
    along: "沿着", alongside: "与……同时；与……并列", although: "尽管，虽然",
    an: "一，一个（用于元音音素前）", and: "和；并且", answered: "回答了", apartment: "公寓",
    arrangement: "安排", arrive: "到达", arrived: "到达了", as: "作为；当……时",
    ask: "询问", asked: "询问了；请求了", at: "在（某时间或地点）", autumn: "秋天", away: "离开；远离",
    be: "是；处于某种状态", became: "变得，成为", because: "因为", been: "曾经是（be 的过去分词）",
    before: "在……之前", begun: "开始（begin 的过去分词）", beside: "在……旁边", book: "书；预订",
    breeze: "微风", bridge: "桥", browsed: "浏览了，随意看了看", bus: "公共汽车", buses: "公共汽车（复数）",
    busy: "繁忙的", by: "通过；乘坐；在……旁边", calm: "安静的，平静的", calmer: "更安静的",
    campsite: "露营地", campus: "校园", car: "汽车", carefully: "仔细地；小心地", cars: "汽车（复数）",
    case: "情况；in case 意为“以防”", caused: "引起了，导致了", ceramic: "陶瓷的", chatting: "聊天，闲谈",
    checked: "查看了，核对了", checking: "查看，核对", chose: "选择了", city: "城市", class: "课；班级",
    club: "社团，俱乐部", commercial: "商业的，商业化的", complete: "完成", completed: "完成了",
    completely: "完全地，彻底地", convinced: "确信的，深信的", could: "能，可以", "couldn't": "不能，无法",
    council: "地方议会，市政委员会", country: "乡村；国家", countryside: "乡村，农村", creating: "创造，营造",
    daily: "每日的，日常的", decade: "十年", decided: "决定了（decide 的过去式）", desk: "服务台；书桌",
    dinner: "晚餐", downtown: "在市中心", drove: "驾车，开车（drive 的过去式）", during: "在……期间",
    early: "早，提早", easily: "容易地，轻松地", electricity: "电，电力", enjoy: "享受，喜欢",
    enjoying: "享受，欣赏", escape: "短途度假；逃离", even: "甚至", evening: "傍晚，晚上",
    eventually: "最终，终于", every: "每一个", explore: "探索，探访", express: "快车，特快列车",
    "family-run": "家庭经营的", fastest: "最快的", feel: "感觉；给人……的感觉",
    feeling: "感到；感觉", felt: "感到，觉得（feel 的过去式）", finding: "找到，寻找",
    first: "第一；最初", flat: "公寓（英式英语）", following: "沿着；跟随", for: "为了；对于；持续……时间",
    found: "找到了", free: "免费的；空闲的", friendly: "友好的", friends: "朋友（复数）",
    from: "从；来自", full: "齐全的；满的", green: "绿色的，葱绿的", had: "有；与过去分词连用表示过去完成时",
    handmade: "手工制作的", harming: "损害，伤害", he: "他", heading: "前往；heading home 意为“回家”",
    helped: "帮助了", her: "她；她的", hills: "山丘，丘陵", him: "他（宾格）", his: "他的",
    historic: "有历史意义的，历史悠久的", home: "家；回家", hours: "小时；时段", how: "如何，怎样",
    however: "然而，不过", huge: "巨大的", in: "在……里；在……期间", included: "包括在内的",
    instead: "代替，反而；instead of 意为“而不是”", it: "它；也可作形式主语", juggling: "同时应付多件事",
    kept: "保留，保存了", lakeside: "湖畔的，湖边的", landed: "降落了，着陆了", lane: "小路；车道",
    later: "后来，之后", learned: "学会了，得知了", learning: "学习，学会", leaving: "离开，出发",
    leo: "利奥（人名）", library: "图书馆", life: "生活；生命", light: "轻便的；轻的", like: "例如；像",
    local: "当地的，本地的", luckily: "幸运的是", made: "使……成为；做了", managed: "设法做到，成功做成",
    maya: "玛雅（人名）", minutes: "分钟", misty: "薄雾笼罩的", modern: "现代的", monday: "星期一",
    month: "月，月份；一个月", monthly: "每月的", morning: "早晨，上午", most: "大多数的", mountain: "山，山地",
    moving: "搬家，搬迁；移动", near: "在……附近", nearby: "在附近；附近的", needed: "需要",
    new: "新的", night: "夜晚，晚上", noise: "噪音，喧闹声", noted: "指出，提到", occasionally: "偶尔",
    of: "……的；属于……", offer: "提供", offered: "提供了", on: "在……上；在某一天",
    once: "一旦；曾经，有一次", online: "在线的，网上的", only: "只，仅仅", outdoor: "户外的",
    over: "在……期间；超过", overlooking: "俯瞰，眺望", packed: "收拾了，打包了", paper: "论文；纸",
    park: "公园", pass: "度过，消磨；通过", past: "过去的；经过", pay: "支付，缴纳",
    peaceful: "宁静的，安静的", peak: "高峰的；顶峰", photography: "摄影", pick: "挑选；pick up 意为“领取，拿取”",
    picked: "挑选了；picked up 可指“领取了，买了”", pitched: "搭起了（帐篷）", planned: "计划了，规划了",
    plans: "计划，方案（复数）", politely: "礼貌地", priority: "优先事项", private: "私人的，私有的",
    proved: "事实证明是", public: "公共的", quality: "质量，品质", quickly: "迅速地，很快地",
    quiet: "安静的，宁静的", quite: "相当，颇为", rail: "铁路，轨道", rain: "雨，雨水", reached: "到达了",
    recently: "最近，近来", recharged: "恢复精力的，重新充满活力的", recovered: "恢复了",
    regional: "地区的，区域性的", regular: "经常的，固定的", rental: "租用的；租赁", rising: "上升的，增加的",
    room: "房间；空间", saturday: "星期六", seeking: "寻找，寻求", semester: "学期", session: "一场活动；一节课",
    severe: "严重的，严峻的", shared: "分享了，共同享用了", sharp: "急剧的，显著的", she: "她",
    shopkeepers: "店主，商店老板", short: "短暂的；短的", simple: "简单的", small: "小的，小型的",
    so: "所以，因此", sometimes: "有时", spent: "度过了；花费了", square: "广场；正方形",
    staff: "全体工作人员", stay: "保持；停留", stayed: "住了，停留了", steady: "稳定的，持续的",
    still: "仍然，依然", stone: "石头；石制的", stood: "坐落于；站立", strict: "严格的",
    students: "学生（复数）", study: "学习，研究", summer: "夏季", sunday: "星期日", supportive: "给予支持的，有帮助的",
    taking: "拿，带；taking in 在此指“欣赏”", terminal: "航站楼；终点站", that: "那个；也可引导从句",
    the: "这，那（定冠词，表示特指）", they: "他们，她们，它们", thirty: "三十", though: "虽然，尽管",
    ticket: "票，车票", tight: "紧张的，有限的", time: "时间", to: "到，向；也可引出动词不定式",
    took: "乘坐；花费了（take 的过去式）", top: "首要的；顶端", tour: "旅游，游览", tourism: "旅游业",
    trail: "小径，步道", train: "火车，列车", trains: "火车，列车（复数）", travel: "旅行，出行",
    trip: "旅行，短途出行", trucks: "卡车，货车", truly: "真正地，确实", tutor: "导师，辅导老师",
    unfortunately: "不幸的是", up: "向上；与 pick 连用可表示领取、拿取", valley: "山谷，谷地",
    village: "村庄", visited: "到访了，参观了", visiting: "游览，参观", visitors: "游客，来访者",
    walking: "步行，散步", was: "是，处于（be 的过去式）", wasteful: "浪费资源的", water: "水",
    weekend: "周末", went: "去了（go 的过去式）", were: "是，处于（be 的过去式）", when: "当……时",
    where: "在……的地方；哪里", whether: "是否", which: "哪一个；也可引导定语从句", while: "当……时；而",
    who: "谁；也可指代前面提到的人", wide: "宽的，宽阔的", with: "和……一起；带有", without: "没有，不",
    workshops: "工作坊，研讨课", zones: "区域，地带"
  };

  async function inspectAnyWord(rawTerm, occurrence) {
    const clean = String(rawTerm || "").trim().replace(/\s+/g, " ");
    if (!clean) return;
    const day = getCurrentDay();
    const reqId = ++inspLookupSeq;
    const key = clean.toLowerCase();
    const bundled = (day?.id === "day1" || day?.id === "day2") && Object.hasOwn(passageGlosses, key)
      ? passageGlosses[key] : "";
    const localHit = findWordObjInDay(day, clean) || findCoreWordAcrossDays(clean);
    // Some core entries group related words under forms. Keep the word the reader clicked.
    if (localHit && (!bundled || localHit.word.toLowerCase() === key)) {
      renderInspectorWordObj(localHit, occurrence);
      revealWordInspector();
      return;
    }

    const saved = state.vocabBook.find(v => v.word.toLowerCase() === key);
    const savedCn = saved?.meaning && !/待补充翻译|正在自动查词|正在联网查询/.test(saved.meaning) ? saved.meaning : "";
    const meaning = savedCn || bundled;
    const show = (result, loading = false) => {
      if (reqId !== inspLookupSeq) return;
      const cn = meaning || result?.cn || result?.enDef;
      renderInspectorWordObj({
        ...result,
        word: clean,
        pos: meaning ? "" : result?.pos,
        cn: cn || (loading ? "正在查词…" : "暂未查到释义，请联网后重试"),
        category: cn ? "拓展生词" : "划词查义",
        phonetic: result?.phonetic || saved?.phonetic || "",
        synonyms: result?.synonyms || saved?.synonyms || [],
        enDef: result?.enDef || saved?.enDef || "",
        example: result?.example || saved?.example || ""
      }, occurrence);
      // A status message must never be copied into the vocabulary book.
      $("btnInspSave").disabled = $("btnInspWeak").disabled = !cn;
    };
    const cached = getDictCache()[key];
    const hit = cached && hasChineseChars(cached.cn);
    show(hit ? cached : null, !hit);
    revealWordInspector();
    if (hit || localHit) return;
    const result = await lookupWordOnline(clean, {
      onPartial: partial => { if (!meaning) show(partial); }
    }).catch(() => null);
    if (result || !meaning) show(result);
  }

  function renderInspectorWordObj(wObj, occurrence) {
    if (!wObj) return;
    const sameWord = currentInspectedWord?.word?.toLowerCase() === wObj.word.toLowerCase();
    currentInspectedWord = wObj;
    // Preload studio British RP audio immediately while Kai reads the meaning so clicking "英音" is 0ms instant
    preloadWordAudio(wObj.word);

    const passage = $("passageContent");
    passage.querySelectorAll(".active-word").forEach(el => el.classList.remove("active-word"));
    const target = occurrence != null
      ? `.passage-token[data-occurrence="${CSS.escape(occurrence)}"]`
      : `.core-word[data-word="${CSS.escape(wObj.word)}"], .user-saved-word[data-user-word="${CSS.escape(wObj.word.toLowerCase())}"]`;
    passage.querySelectorAll(target).forEach(el => el.classList.add("active-word"));
    $("btnInspWeak").disabled = false;

    $("inspWord").textContent = wObj.word;
    $("inspPhonetic").textContent = wObj.phonetic || "";
    const catEl = $("inspCat");
    catEl.textContent = wObj.category || "核心词";
    catEl.className = `cat-badge ${wObj.category || ""}`;
    catEl.classList.remove("hidden");
    updateInspectorMasteryUI(wObj);

    const posPrefix = wObj.pos && !(wObj.cn || "").startsWith(wObj.pos) ? `${wObj.pos} ` : "";
    $("inspMeaning").textContent = `${posPrefix}${wObj.cn || ""}`;

    // English definition
    const enDefEl = $("inspEnDef");
    if (enDefEl) {
      if (wObj.enDef) {
        enDefEl.textContent = wObj.enDef;
        enDefEl.classList.remove("hidden");
      } else {
        enDefEl.classList.add("hidden");
      }
    }

    // Detailed multi-sense breakdown
    const sensesEl = $("inspSenses");
    if (sensesEl) {
      if (Array.isArray(wObj.senses) && wObj.senses.length) {
        sensesEl.innerHTML = wObj.senses
          .map((s, idx) => `<li><span class="insp-sense-num">${idx + 1}.</span><span>${escapeHtml(s)}</span></li>`)
          .join("");
        sensesEl.classList.remove("hidden");
      } else {
        sensesEl.classList.add("hidden");
      }
    }

    // Standardized IELTS Synonyms & Antonyms
    const synBox = $("inspSynBox");
    const synList = $("inspSynList");
    const antRow = $("inspAntRow");
    if (synBox && synList) {
      const syns = Array.isArray(wObj.synonyms) ? wObj.synonyms : [];
      const ants = Array.isArray(wObj.antonyms) ? wObj.antonyms : [];
      if (syns.length || ants.length) {
        synList.innerHTML = syns
          .map((s) => {
            const en = typeof s === "string" ? s : s.en;
            const cn = typeof s === "string" ? "" : (s.cn || "");
            return `<button type="button" class="insp-syn-chip" data-speak-phrase="${escapeHtml(en)}" title="点击朗读 ${escapeHtml(en)}"><span class="insp-syn-en">${escapeHtml(en)}</span>${cn ? `<span class="insp-syn-cn">${escapeHtml(cn)}</span>` : ""}</button>`;
          })
          .join("");
        if (antRow) {
          if (ants.length) {
            antRow.innerHTML = `<span class="insp-ant-label">反义对照：</span>` + ants
              .map((a) => {
                const en = typeof a === "string" ? a : a.en;
                const cn = typeof a === "string" ? "" : (a.cn || "");
                return `<button type="button" class="insp-ant-chip" data-speak-phrase="${escapeHtml(en)}"><span>${escapeHtml(en)}</span>${cn ? `<span class="insp-syn-cn">${escapeHtml(cn)}</span>` : ""}</button>`;
              })
              .join("");
            antRow.classList.remove("hidden");
          } else {
            antRow.classList.add("hidden");
          }
        }
        synBox.classList.remove("hidden");
      } else {
        synBox.classList.add("hidden");
      }
    }

    // Standard Collocations
    const colBox = $("inspCollocBox");
    const colList = $("inspCollocList");
    if (colBox && colList) {
      const cols = Array.isArray(wObj.collocations) ? wObj.collocations : [];
      if (cols.length) {
        colList.innerHTML = cols.map((c) => `<span class="insp-colloc-pill">${escapeHtml(c)}</span>`).join("");
        colBox.classList.remove("hidden");
      } else {
        colBox.classList.add("hidden");
      }
    }

    // Example Sentence
    const exBox = $("inspExampleBox");
    if (exBox) {
      if (wObj.example) {
        $("inspExampleEn").textContent = wObj.example;
        $("inspExampleCn").textContent = wObj.exampleCn || "";
        exBox.classList.remove("hidden");
      } else {
        exBox.classList.add("hidden");
      }
    }

    if (wObj.tip) {
      $("inspTip").textContent = wObj.tip;
      $("inspTip").classList.remove("hidden");
    } else {
      $("inspTip").classList.add("hidden");
    }

    // Cross-reference occurrences across all Days & saved Cambridge Listening/Reading records
    const occBox = $("inspOccBox");
    const occList = $("inspOccList");
    const occCount = $("inspOccCount");
    if (occBox && occList) {
      const occ = findWordOccurrences(wObj.word, wObj.forms || []);
      const rows = [];
      occ.practices.forEach((p) => {
        rows.push(`
          <div class="occ-item">
            <div class="occ-item-head">
              <button type="button" class="occ-badge is-practice" data-occ-practice="${escapeHtml(p.recId)}">${escapeHtml(p.source)} · ${escapeHtml(p.typeLabel)}</button>
              <span class="occ-meta">出现 ${p.count} 次</span>
            </div>
            ${p.snippetHtml ? `<div class="occ-snippet">${p.snippetHtml}</div>` : ""}
          </div>
        `);
      });
      occ.days.forEach((d) => {
        rows.push(`
          <div class="occ-item">
            <div class="occ-item-head">
              <button type="button" class="occ-badge is-day" data-occ-day="${escapeHtml(d.dayId)}">${escapeHtml(d.label)}</button>
              <span class="occ-meta">串文 · ${d.count} 次</span>
            </div>
          </div>
        `);
      });
      if (!occ.practices.length) {
        rows.push(`<div class="occ-empty-hint">在顶部「真题雷达」或「精听精读」存入剑桥原文后，这里会自动关联剑雅具体书目、题号与原句。</div>`);
      }
      if (occCount) occCount.textContent = occ.practices.length ? `串文 ${occ.days.length} · 真题 ${occ.practices.length}` : `串文 ${occ.days.length} 处`;
      occList.innerHTML = rows.join("");
      occBox.classList.remove("hidden");
    }

    $("btnInspSpeak").disabled = false;
    $("btnInspSave").disabled = false;
    const saved = isWordInVocabBook(wObj.word);
    $("btnInspSave").textContent = saved ? "✓ 已在生词本" : "存进生词本";

    $("inspNoteWrap").classList.remove("hidden");
    if (!sameWord || !$("inspNoteInput").matches(":focus")) {
      $("inspNoteInput").value = state.wordNotes[wObj.word.toLowerCase()] || "";
    }
  }

  function addWordToVocabBook(entry) {
    const clean = entry.word.trim();
    if (!clean) return false;
    const rawMeaning = (entry.meaning || "").trim();
    const autoEnrichNeeded = entry.autoEnrich !== false && (!rawMeaning || rawMeaning === "（待补充翻译）");
    const existing = state.vocabBook.find((v) => v.word.toLowerCase() === clean.toLowerCase());
    if (existing) {
      if (rawMeaning && (!existing.meaning || existing.meaning === "（待补充翻译）" || existing.meaning === "正在自动查词…")) {
        existing.meaning = rawMeaning;
      }
      if (entry.phonetic && !existing.phonetic) existing.phonetic = entry.phonetic;
      if (Array.isArray(entry.synonyms) && entry.synonyms.length) existing.synonyms = entry.synonyms;
      if (entry.enDef && !existing.enDef) existing.enDef = entry.enDef;
      if (entry.example && !existing.example) existing.example = entry.example;
      if (entry.note) existing.note = entry.note;
      existing.mastered = false;
      saveState("vocab");
      renderVocabBook();
      renderCoreWordList();
      refreshSavedWordHighlights();
      updateBadges();
      showToast(`已更新生词本中的「${clean}」`);
      if (autoEnrichNeeded || !existing.meaning || existing.meaning === "（待补充翻译）") {
        enrichVocabById(existing.id, true);
      }
      return existing.id;
    }
    const newId = "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
    state.vocabBook.unshift({
      id: newId,
      word: clean,
      phonetic: (entry.phonetic || "").trim(),
      meaning: rawMeaning || (autoEnrichNeeded ? "正在自动查词…" : "（待补充翻译）"),
      category: entry.category || "雅思哥生词",
      synonyms: Array.isArray(entry.synonyms) ? entry.synonyms : [],
      enDef: (entry.enDef || "").trim(),
      example: (entry.example || "").trim(),
      note: (entry.note || "").trim(),
      mastered: false,
      createdAt: todayStr()
    });
    saveState("vocab");
    renderVocabBook();
    renderCoreWordList();
    refreshSavedWordHighlights();
    updateBadges();
    showToast(autoEnrichNeeded ? `已收录「${clean}」，正在自动补全释义与同义词…` : `已收录「${clean}」到我的生词本`);
    if (autoEnrichNeeded) {
      enrichVocabById(newId, false);
    }
    return newId;
  }

  // ==================== IELTS HIGHLIGHTING ENGINE ====================
  function hideHlToolbar() {
    $("hlToolbar").classList.add("hidden");
    savedSelectionRange = null;
    activeHighlightContainer = null;
  }

  function handleSelectionMouseUp(e) {
    // Ignore clicks on toolbar itself
    if (e.target.closest("#hlToolbar")) return;

    // Never re-open highlight toolbar when clicking buttons/controls outside the reading text (e.g., right inspector)
    if (!e.target.closest("#passageContent, .record-excerpt")) {
      hideHlToolbar();
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) {
      hideHlToolbar();
      return;
    }

    const range = sel.getRangeAt(0);
    const common = range.commonAncestorContainer.nodeType === 1
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;

    const passageEl = common.closest("#passageContent");
    const excerptEl = common.closest(".record-excerpt");

    if ((!passageEl && !excerptEl) || (passageEl && clozeMode)) {
      hideHlToolbar();
      return;
    }

    activeHighlightContainer = passageEl || excerptEl;
    savedSelectionRange = range.cloneRange();

    const rect = range.getBoundingClientRect();
    const toolbar = $("hlToolbar");
    toolbar.classList.remove("hidden");
    const tw = toolbar.offsetWidth || 240;
    const th = toolbar.offsetHeight || 40;
    const topbarEl = document.querySelector(".topbar");
    const minViewportTop = (topbarEl ? topbarEl.getBoundingClientRect().height : 56) + 8;
    const left = Math.max(12, Math.min(window.innerWidth - tw - 12, rect.left + rect.width / 2 - tw / 2 + window.scrollX));
    const placeBelow = rect.top - th - 10 < minViewportTop;
    const top = placeBelow
      ? rect.bottom + window.scrollY + 10
      : Math.max(8, rect.top + window.scrollY - th - 8);
    toolbar.style.left = `${left}px`;
    toolbar.style.top = `${top}px`;

    // Speculatively warm up dictionary & British RP audio the moment Kai selects a short English word
    const selWord = sel.toString().trim();
    if (isShortSpeakable(selWord)) {
      preloadWordAudio(selWord);
      lookupWordOnline(selWord);
    }
  }

  function applyHighlightColor(color) {
    if (!savedSelectionRange || !activeHighlightContainer || !activeHighlightContainer.isConnected ||
        !activeHighlightContainer.contains(savedSelectionRange.commonAncestorContainer)) return;

    const range = savedSelectionRange;
    if (color === "clear") {
      // Unwrap any user-hl-* marks intersecting selection
      const marks = Array.from(activeHighlightContainer.querySelectorAll("mark[class^='user-hl-']"));
      marks.forEach((m) => {
        if (range.intersectsNode(m)) {
          const parent = m.parentNode;
          while (m.firstChild) parent.insertBefore(m.firstChild, m);
          parent.removeChild(m);
        }
      });
    } else {
      // Walk all text nodes intersecting range safely
      const root = range.commonAncestorContainer.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentNode;

      const textNodes = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (node.parentElement && node.parentElement.closest(".para-trans-inline")) return NodeFilter.FILTER_REJECT;
          return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      let n;
      while ((n = walker.nextNode())) textNodes.push(n);

      textNodes.forEach((textNode) => {
        let start = textNode === range.startContainer ? range.startOffset : 0;
        let end = textNode === range.endContainer ? range.endOffset : textNode.nodeValue.length;
        if (start >= end) return;

        let target = textNode;
        if (end < target.nodeValue.length) target.splitText(end);
        if (start > 0) target = target.splitText(start);

        const mark = document.createElement("mark");
        mark.className = `user-hl-${color}`;
        target.parentNode.insertBefore(mark, target);
        mark.appendChild(target);
      });
    }

    // Persist highlights (strip transient inline translations before saving)
    if (activeHighlightContainer.id === "passageContent") {
      const day = getCurrentDay();
      if (day) {
        state.passageHighlights[day.id] = serializeCleanPassageHtml(activeHighlightContainer);
        saveState("notes");
      }
    } else if (activeHighlightContainer.dataset.prId) {
      const rec = state.practiceRecords.find((r) => r.id === activeHighlightContainer.dataset.prId);
      if (rec) {
        rec.excerptHtml = activeHighlightContainer.innerHTML;
        saveState("notes");
      }
    }

    window.getSelection().removeAllRanges();
    hideHlToolbar();
  }

  // ==================== TAB 2: VOCAB BOOK ====================
  function updateVocabStats() {
    const pending = state.vocabBook.filter((v) => !v.mastered).length;
    $("vocabStats").textContent = `共 ${state.vocabBook.length} 词 · 待掌握 ${pending} 词`;
  }

  let vocabDirty = false;
  function renderVocabBook() {
    vocabDirty = !$("tab-vocab").classList.contains("active") || document.body.classList.contains("fc-open");
    if (vocabDirty) return;
    const q = $("vbSearch").value.trim().toLowerCase();
    const cat = $("vbFilterCat").value;
    const status = $("vbFilterStatus").value;

    const total = state.vocabBook.length;
    updateVocabStats();

    const filtered = state.vocabBook.filter((v) => {
      if (cat !== "all" && v.category !== cat) return false;
      if (status === "unmastered" && v.mastered) return false;
      if (status === "mastered" && !v.mastered) return false;
      if (q && !v.word.toLowerCase().includes(q) && ![v.meaning, v.note, v.synonyms].some((field) => String(field || "").toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });

    const container = $("vocabList");
    if (!filtered.length && total) {
      container.innerHTML = `<div class="empty-state">没有匹配的生词，试试其他关键词或筛选条件。</div>`;
      return;
    }
    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state">还没有生词。在串文里点词收藏，或在上方直接添加。</div>`;
      return;
    }

    container.innerHTML = filtered
      .map((v) => {
        const occ = findWordOccurrences(v.word);
        const occBadges = [
          ...occ.practices.map((p) => `<span class="occ-badge is-practice" data-occ-practice="${escapeHtml(p.recId)}">${escapeHtml(p.source)} · ${escapeHtml(p.typeLabel)}</span>`),
          ...occ.days.map((d) => `<span class="occ-badge is-day" data-occ-day="${escapeHtml(d.dayId)}">${escapeHtml(d.shortLabel)}</span>`)
        ].join("");
        const occSnippets = [
          ...occ.practices.filter((p) => p.snippetHtml).map((p) => `<div class="occ-snippet"><b>${escapeHtml(p.source)}：</b>${p.snippetHtml}</div>`),
          ...occ.days.filter((d) => d.snippetHtml).slice(0, 1).map((d) => `<div class="occ-snippet"><b>${escapeHtml(d.shortLabel)}：</b>${d.snippetHtml}</div>`)
        ].join("");
        const synChips = Array.isArray(v.synonyms) && v.synonyms.length
          ? `<div class="vb-syn-row">${v.synonyms.map((s) => `<button type="button" class="vb-syn-pill" data-vb-speak="${escapeHtml(s)}" title="点击朗读">${escapeHtml(s)}</button>`).join("")}</div>`
          : "";
        const needsEnrich = !v.phonetic || !Array.isArray(v.synonyms) || !v.synonyms.length || v.meaning === "（待补充翻译）";
        return `
        <div class="vocab-card ${v.mastered ? "mastered" : ""}" data-vid="${escapeHtml(v.id)}">
          <div class="vocab-card-top">
            <div>
              <span class="vocab-word-title">${escapeHtml(v.word)}</span>
              ${v.phonetic ? `<span class="vb-phonetic">${escapeHtml(v.phonetic)}</span>` : ""}
              <span class="cat-badge ${escapeHtml(v.category)}">${escapeHtml(v.category)}</span>
            </div>
            <button class="btn btn-ghost btn-sm" data-vb-speak="${escapeHtml(v.word)}" title="英音朗读">${SF.speaker}</button>
          </div>
          <div class="${hideVocabCn ? "vocab-meaning-blur" : ""}" onclick="this.classList.toggle('revealed')">
            ${escapeHtml(v.meaning)}
          </div>
          ${synChips}
          ${v.note ? `<div class="vocab-note-text">${escapeHtml(v.note)}</div>` : ""}
          ${occBadges ? `<div class="vb-occ-bar">${occBadges}</div>` : ""}
          ${occSnippets ? `<details class="vb-occ-details"><summary>查看原句出处 (${occ.practices.length + occ.days.length})</summary>${occSnippets}</details>` : ""}
          <div class="vocab-card-actions">
            <span class="muted">${escapeHtml(v.createdAt || "")}</span>
            <div>
              ${needsEnrich ? `<button class="btn btn-ghost btn-sm" data-vb-enrich="${escapeHtml(v.id)}">自动补全</button>` : ""}
              <button class="btn btn-outline btn-sm" data-vb-toggle="${escapeHtml(v.id)}">${v.mastered ? "标为未掌握" : "✓ 已掌握"}</button>
              <button class="btn btn-ghost btn-sm" data-vb-edit="${escapeHtml(v.id)}">编辑</button>
              <button class="btn btn-danger-ghost btn-sm" data-vb-del="${escapeHtml(v.id)}">删</button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");
  }

  let quizQueue = [];
  let quizIndex = 0;

  function startVocabQuiz() {
    quizQueue = state.vocabBook.filter((v) => !v.mastered);
    if (!quizQueue.length) {
      showToast("目前没有未掌握的词");
      return;
    }
    quizQueue = [...quizQueue].sort(() => Math.random() - 0.5).slice(0, 15);
    quizIndex = 0;
    $("vocabQuizBox").classList.remove("hidden");
    renderQuizStep();
  }

  function renderQuizStep() {
    const body = $("vocabQuizBody");
    if (quizIndex >= quizQueue.length) {
      body.innerHTML = `<p>✓ 本轮 ${quizQueue.length} 词抽测完成</p>`;
      return;
    }
    const item = quizQueue[quizIndex];
    body.innerHTML = `
      <div class="muted">进度：${quizIndex + 1} / ${quizQueue.length} · 分类：${escapeHtml(item.category)}</div>
      <div class="quiz-prompt">中文释义：${escapeHtml(item.meaning)} ${item.note ? `<span class="muted">(${escapeHtml(item.note)})</span>` : ""}</div>
      <div class="quiz-row">
        <button class="btn btn-outline btn-sm" id="btnQuizSpeak">${SF.speaker} <span>听发音</span></button>
        <input type="text" id="quizInput" class="text-input" placeholder="输入英文拼写后回车..." autocomplete="off" />
        <button class="btn btn-primary btn-sm" id="btnQuizSubmit">核对</button>
        <button class="btn btn-ghost btn-sm" id="btnQuizSkip">看答案/跳过</button>
      </div>
      <div id="quizFeedback" style="margin-top:8px;font-size:13px;font-weight:600;"></div>
    `;
    speakText(item.word);
    const input = $("quizInput");
    input.focus();

    const check = () => {
      const val = input.value.trim().toLowerCase();
      const ans = item.word.trim().toLowerCase();
      if (val === ans) {
        $("quizFeedback").innerHTML = `<span style="color:var(--success)">✓ 正确 · ${escapeHtml(item.word)}</span>`;
        setTimeout(() => {
          quizIndex++;
          renderQuizStep();
        }, 700);
      } else {
        $("quizFeedback").innerHTML = `<span style="color:var(--danger)">拼写有误，再听一遍或查看答案</span>`;
      }
    };

    $("btnQuizSpeak").onclick = () => speakText(item.word);
    $("btnQuizSubmit").onclick = check;
    input.onkeydown = (e) => {
      if (!e.isComposing && e.key === "Enter") check();
    };
    $("btnQuizSkip").onclick = () => {
      $("quizFeedback").innerHTML = `正确答案：<strong>${escapeHtml(item.word)}</strong> <button class="btn btn-sm btn-outline" id="btnQuizNext" style="margin-left:8px;">下一题 →</button>`;
      $("btnQuizNext").onclick = () => {
        quizIndex++;
        renderQuizStep();
      };
    };
  }

  // ==================== TAB 3: PRACTICE LOG ====================
  // ==================== CAMBRIDGE 10-19 LISTENING & READING SCHEDULE ====================
  function getSprintTotalDays() {
    const start = new Date("2026-12-22T00:00:00");
    const end = new Date((state.examDate || "2027-01-23") + "T00:00:00");
    const diff = Math.round((end - start) / 86400000);
    return Math.max(15, Math.min(60, isNaN(diff) ? 32 : diff));
  }

  function getActiveDaySeqNumber() {
    const active = getActiveSequentialDay();
    if (!active) return 1;
    const n = parseInt(String(active.id || "").replace(/\D+/g, ""), 10);
    return n > 0 ? n : 1;
  }

  function getCambridgePlanForDay(daySeq, mode) {
    const maxDays = getSprintTotalDays();
    const d = Math.max(1, Math.min(maxDays, Number(daySeq) || 1));

    // Prefer actual task defined on loaded Day N if available so preview & banner match 100%
    const loadedDay = (state.days || []).find((x) => x.id === `day${d}`);
    if (loadedDay && Array.isArray(loadedDay.tasks)) {
      const tag = mode === "listening" ? "听力" : "阅读";
      const t = findTaskByTag(loadedDay, tag);
      if (t && t.text) {
        const req = parseRequiredPracticeParts(t.text, mode);
        if (req.book && req.test && req.items.length) {
          const displaySrc = `${req.prefix} ${req.items.map((x) => x.short).join(" + ")}`;
          const firstItem = req.items[0];
          const isL = mode === "listening";
          return {
            src: firstItem.full,
            displaySrc,
            book: req.book,
            test: req.test,
            part: firstItem.num,
            total: firstItem.defaultTotal,
            min: isL ? (firstItem.num <= 2 ? 8 : 9) * req.items.length : 20 * req.items.length,
            singleMin: isL ? (firstItem.num <= 2 ? 8 : 9) : 20,
            itemCount: req.items.length,
            note: isL
              ? (firstItem.num <= 2 ? "生活对话 + 独白地图 · 保分冲 8–9/10" : "学术讨论 + 讲座 · 抓同义替换")
              : (firstItem.num === 1 ? "Passage 1 · 稳准冲 10+/13" : firstItem.num === 2 ? "Passage 2 · 抓同义替换" : "Passage 3 · 练定位与取舍")
          };
        }
      }
    }

    if (mode === "listening") {
      // Stage 1 focuses on Part 1 + Part 2 pairs across 剑10-13 first, then Part 3 + Part 4 pairs
      const pairCatalog = [
        ...[10, 11].flatMap((book) => [1, 2, 3, 4].map((test) => ({ book, test, p1: 1, p2: 2 }))),
        ...[5, 6, 7, 8].map((test) => ({ book: 12, test, p1: 1, p2: 2 })),
        ...[1, 2, 3, 4].map((test) => ({ book: 13, test, p1: 1, p2: 2 })),
        ...[10, 11].flatMap((book) => [1, 2, 3, 4].map((test) => ({ book, test, p1: 3, p2: 4 }))),
        ...[5, 6, 7, 8].map((test) => ({ book: 12, test, p1: 3, p2: 4 })),
        ...[1, 2, 3, 4].map((test) => ({ book: 13, test, p1: 3, p2: 4 }))
      ];
      const item = pairCatalog[Math.min(d - 1, pairCatalog.length - 1)];
      const singleMin = item.p1 <= 2 ? 8 : 9;
      return {
        src: `剑${item.book} Test ${item.test} Part ${item.p1}`,
        displaySrc: `剑${item.book} Test ${item.test} Part ${item.p1} + Part ${item.p2}`,
        book: item.book,
        test: item.test,
        part: item.p1,
        total: 10,
        min: singleMin * 2,
        singleMin,
        itemCount: 2,
        note: item.p1 <= 2 ? "Part 1 + 2 保分双篇 · 单篇冲 8–9/10" : "Part 3 + 4 学术双篇 · 抓态度与替换"
      };
    }

    // READING SCHEDULE (One Passage at a time: 剑10 -> 剑19)
    const readTests = [
      { book: 10, test: 1 }, { book: 10, test: 2 }, { book: 10, test: 3 }, { book: 10, test: 4 },
      { book: 11, test: 1 }, { book: 11, test: 2 }, { book: 11, test: 3 }, { book: 11, test: 4 },
      { book: 12, test: 5 }, { book: 12, test: 6 }, { book: 12, test: 7 }, { book: 12, test: 8 },
      { book: 13, test: 1 }, { book: 13, test: 2 }, { book: 13, test: 3 }, { book: 13, test: 4 },
      { book: 14, test: 1 }, { book: 14, test: 2 }, { book: 15, test: 1 }, { book: 16, test: 1 }
    ];
    const pIdx = d - 1;
    const pNum = (pIdx % 3) + 1;
    const tObj = readTests[Math.min(Math.floor(pIdx / 3), readTests.length - 1)];
    const total = pNum === 3 ? 14 : 13;
    const singleSrc = `剑${tObj.book} Test ${tObj.test} Passage ${pNum}`;
    return {
      src: singleSrc,
      displaySrc: singleSrc,
      book: tObj.book,
      test: tObj.test,
      part: pNum,
      total,
      min: 20,
      singleMin: 20,
      itemCount: 1,
      note: pNum === 1 ? "Passage 1 · 稳准冲 10+/13" : pNum === 2 ? "Passage 2 · 抓同义替换" : "Passage 3 · 练定位与取舍"
    };
  }

  function hasPracticeScore(r) {
    const c = Number(r.correct), total = Number(r.total);
    return /^\d+$/.test(String(r.correct ?? "").trim()) && Number.isInteger(total) &&
      total > 0 && total <= 40 && c <= total;
  }

  function estimatePracticeBand(records, type) {
    const valid = records.filter(hasPracticeScore);
    if (!valid.length) return "--";
    const recent = valid.slice(0, 6);
    const avgRatio = recent.reduce((s, r) => s + Number(r.correct) / Number(r.total), 0) / recent.length;
    const eq40 = Math.round(avgRatio * 40);
    const table = type === "listening"
      ? [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4]]
      : [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4]];
    for (const [minScore, band] of table) {
      if (eq40 >= minScore) return `${band.toFixed(1)}`;
    }
    return "3.5";
  }

  function syncPracticeModeUI() {
    const isListen = currentPracticeMode === "listening";
    if ($("prType")) $("prType").value = currentPracticeMode;

    if ($("practiceModeSwitch")) {
      $("practiceModeSwitch").dataset.mode = currentPracticeMode;
    }
    document.querySelectorAll("#practiceModeSwitch .pr-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.prMode === currentPracticeMode);
    });

    const isEditing = !!($("prEditId") && $("prEditId").value);
    if (!isEditing) {
      if ($("practiceFormTitle")) $("practiceFormTitle").textContent = isListen ? "单篇听力训练工作台" : "单篇阅读训练工作台";
      if ($("practiceFormSub")) {
        $("practiceFormSub").textContent = isListen
          ? "一篇一篇来：填首做成绩 → 贴原文/题目扫生词查意译 → 核对答案写同义替换 → 存档完成。"
          : "一篇一篇来：填首做成绩 → 贴文章/题目扫生词查意译 → 核对答案写同义替换 → 存档完成。";
      }
      if ($("btnSavePractice")) $("btnSavePractice").textContent = "完成本篇并存档";
    }

    if ($("prStage1Title")) $("prStage1Title").textContent = "填限时首做成绩";
    if ($("prStage1Hint")) {
      $("prStage1Hint").textContent = isListen
        ? "在雅思哥限时盲做完这一篇（10 题）后，填真实首做对题数"
        : "在雅思哥 20 分钟限时做完这一篇后，填真实首做对题数";
    }
    if ($("prSourceLabel")) $("prSourceLabel").textContent = isListen ? "听力篇目" : "阅读篇目";
    if ($("prSource")) $("prSource").placeholder = isListen ? "例如：剑10 Test 1 Part 1" : "例如：剑10 Test 1 Passage 1";
    if ($("prCorrectLabel")) $("prCorrectLabel").textContent = "做对题数";
    if ($("prStage2Title")) $("prStage2Title").textContent = isListen ? "贴入听力原文与问题 · 原地扫生词与双语翻译" : "贴入阅读原文与题目 · 原地扫生词与双语翻译";
    if ($("prExcerptLabel")) {
      $("prExcerptLabel").textContent = "支持直接粘贴雅思哥中英混排，原文与题目里的生词一并扫描";
    }
    if ($("prPasteMainLbl")) {
      $("prPasteMainLbl").textContent = isListen ? "听力原文（支持雅思哥中英双语全文）" : "阅读原文（支持中英双语全文）";
    }
    if ($("prPasteQLbl")) {
      $("prPasteQLbl").textContent = isListen ? "听力问题（选填 · 题干与选项同步扫生词）" : "阅读题目（选填 · 题干与选项同步扫生词）";
    }
    if ($("prExcerpt")) {
      $("prExcerpt").placeholder = isListen
        ? "把刚做完的这一篇听力原文粘贴到这里（支持英文+中文混贴，自动去序号分离）…"
        : "把刚做完的这一篇阅读文章粘贴到这里（支持英文+中文混贴，自动去序号分离）…";
    }
    if ($("prQuestions")) {
      $("prQuestions").placeholder = isListen
        ? "把这一篇的听力题干和选项粘贴到这里（如 Q11–Q20），扫描后可点不会的词查文中意译，也方便与原文上下对照…"
        : "把这一篇的阅读题干和选项粘贴到这里，扫描后可点不会的词查文中意译，也方便与原文对照找同义替换…";
    }
    if ($("btnPrInlineScanLbl")) {
      $("btnPrInlineScanLbl").textContent = isListen ? "扫描生词并开始精听" : "扫描生词并开始精读";
    }
    if ($("prAddCat")) $("prAddCat").value = isListen ? "听力拼写" : "阅读同义";
    if ($("prSynLabel")) $("prSynLabel").textContent = "同义替换总结（每行：题干词 = 原文词）";
    if ($("prNotesLabel")) $("prNotesLabel").textContent = "错题笔记（哪题错、为什么错）";
    if ($("prNotes")) {
      $("prNotes").placeholder = isListen
        ? "如：Q7 receipt 拼错；Q4 漏听 however 后的改口答案"
        : "如：Q5 把 Not Given 选成 False；Q11 没认出题干同义替换";
    }

    // Update Daily Cambridge Schedule Banner & Quick Part/Passage Switcher
    const daySeq = getActiveDaySeqNumber();
    const todayPlan = getCambridgePlanForDay(daySeq, currentPracticeMode);
    const totalDays = getSprintTotalDays();
    const nextPlan = daySeq < totalDays ? getCambridgePlanForDay(daySeq + 1, currentPracticeMode) : null;
    // Banner mirrors exactly what today's completion check requires (task text), not just the catalog default
    const planDay = getActiveSequentialDay();
    const planTask = planDay ? findTaskByTag(planDay, isListen ? "听力" : "阅读") : null;
    const planReq = parseRequiredPracticeParts((planTask && planTask.text) || todayPlan.src, currentPracticeMode);
    const planProg = planDay ? evaluateStepProgress(planDay, isListen ? "3" : "4") : null;
    const reqTitle = planReq.prefix && planReq.items.length
      ? `${planReq.prefix} ${planReq.items.map((x) => x.short).join(" + ")}`
      : todayPlan.src;
    if ($("prPlanDayTag")) $("prPlanDayTag").textContent = `Day ${daySeq} · 今日${isListen ? "听力" : "阅读"}`;
    if ($("prPlanTodayTitle")) $("prPlanTodayTitle").textContent = reqTitle;
    if ($("prPlanTodayMeta")) {
      const perItem = isListen ? `每篇 10 题 · 约 ${todayPlan.singleMin || 8} 分钟` : "每篇 20 分钟";
      $("prPlanTodayMeta").textContent = planProg ? `已完成 ${planProg.done}/${planProg.total} · ${perItem}` : perItem;
    }
    if ($("prPlanNextLine")) {
      $("prPlanNextLine").textContent = planProg && planProg.complete
        ? `今日${isListen ? "听力" : "阅读"}已全部完成`
        : planProg && planProg.nextMissingSrc
        ? `接下来做：${planProg.nextMissingSrc}`
        : nextPlan ? `明天：${nextPlan.displaySrc || nextPlan.src}` : "考前最后一天，保持节奏";
    }

    // Auto-prefill empty source & total when not editing
    const activeBook = planReq.book || todayPlan.book;
    const activeTest = planReq.test || todayPlan.test;
    const defaultSrc = (planProg && planProg.nextMissingSrc) || (planReq.items[0] && planReq.items[0].full) || todayPlan.src;
    const defaultTotal = (planProg && planProg.nextMissingTotal) || (planReq.items[0] && planReq.items[0].defaultTotal) || todayPlan.total;
    if (!isEditing && $("prSource") && !$("prSource").value.trim()) {
      $("prSource").value = defaultSrc;
      if ($("prTotal")) $("prTotal").value = String(defaultTotal);
    }

    // Render quick single-part / single-passage pills for the active Test
    const quickBox = $("prQuickParts");
    if (quickBox && activeBook && activeTest) {
      const curSrcVal = ($("prSource") && $("prSource").value.trim()) || defaultSrc;
      const doneSet = new Set(
        (state.practiceRecords || [])
          .filter((r) => r.type === currentPracticeMode)
          .map((r) => String(r.source || "").trim().toLowerCase())
      );
      const count = isListen ? 4 : 3;
      const pills = [];
      for (let i = 1; i <= count; i++) {
        const label = isListen ? `Part ${i}` : `Passage ${i}`;
        const fullSrc = `剑${activeBook} Test ${activeTest} ${label}`;
        const totalQ = isListen ? 10 : (i === 3 ? 14 : 13);
        const mins = isListen ? (i <= 2 ? 8 : 9) : 20;
        const isActive = curSrcVal.toLowerCase() === fullSrc.toLowerCase();
        const isDone = doneSet.has(fullSrc.toLowerCase());
        const isReq = planReq.items.some((x) => x.num === i) && (!planReq.book || planReq.book === activeBook) && (!planReq.test || planReq.test === activeTest);
        pills.push(
          `<button type="button" class="pr-part-pill ${isActive ? "active" : ""} ${isDone ? "is-done" : ""} ${isReq ? "" : "is-extra"}" data-quick-src="${escapeHtml(fullSrc)}" data-quick-total="${totalQ}" data-quick-min="${mins}" title="切换到 ${escapeHtml(fullSrc)}">${label}${isDone ? `<span class="pr-part-chk">✓</span>` : ""}</button>`
        );
      }
      quickBox.innerHTML = pills.join("");
    }

    if ($("prScheduleDrawer")) {
      const rows = [];
      const totalDays = getSprintTotalDays();
      for (let d = daySeq; d <= Math.min(totalDays, daySeq + 7); d++) {
        const p = getCambridgePlanForDay(d, currentPracticeMode);
        const qCountLabel = p.itemCount > 1 ? `${p.itemCount} 篇 × ${p.total} 题` : `${p.total} 题`;
        rows.push(`
          <div class="pr-sched-row ${d === daySeq ? "is-today" : ""}" data-apply-sched="${escapeHtml(p.src)}" data-apply-total="${p.total}" data-apply-min="${p.singleMin || p.min}">
            <span class="pr-sched-day">Day ${d}${d === daySeq ? " · 今日" : ""}</span>
            <strong class="pr-sched-src">${escapeHtml(p.displaySrc || p.src)}</strong>
            <span class="pr-sched-meta">${qCountLabel} · ${p.min}m · ${escapeHtml(p.note)}</span>
            <button type="button" class="btn btn-ghost btn-sm">${p.itemCount > 1 ? "选首篇" : "选这篇"}</button>
          </div>
        `);
      }
      $("prScheduleDrawer").innerHTML = `<div class="pr-sched-head">未来 8 天${isListen ? "单篇听力" : "单篇阅读"}排期（点任意一行切换篇目）</div>${rows.join("")}`;
    }

    if ($("prStatCountLabel")) $("prStatCountLabel").textContent = isListen ? "累计听力" : "累计阅读";
    if ($("prStatBandLabel")) $("prStatBandLabel").textContent = isListen ? "估算听力" : "估算阅读";
    if ($("prArchiveTitle")) $("prArchiveTitle").textContent = isListen ? "已存档的听力记录" : "已存档的阅读记录";
  }

  function parseAnswerLines(raw) {
    const text = String(raw || "").replace(/\r\n?/g, "\n").trim();
    if (!text) return [];
    let lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    // Support compact single-line paste like "A, B, C, D" or "11.B 12.C 13.A"
    if (lines.length === 1 && /[,，;；]/.test(lines[0])) {
      lines = lines[0].split(/[,，;；]+/).map((s) => s.trim()).filter(Boolean);
    } else if (lines.length === 1 && (lines[0].match(/(?:^|\s)Q?\d{1,2}[.、)）:：\s]/gi) || []).length >= 2) {
      lines = lines[0].split(/\s+(?=Q?\d{1,2}[.、)）:：\s])/i).map((s) => s.trim()).filter(Boolean);
    }
    return lines.map((line, idx) => {
      const m = line.match(/^(?:Q\s*)?(\d{1,2})(?:\s*[.、)）:：\-]\s*|\s+)(.*)$/i);
      if (m) {
        return { key: m[1], label: `Q${m[1]}`, val: (m[2] || "").trim() };
      }
      return { key: String(idx + 1), label: `#${idx + 1}`, val: line };
    });
  }

  function normAnswerToken(v) {
    return String(v || "")
      .trim()
      .toLowerCase()
      .replace(/[’'`]/g, "'")
      .replace(/\s+/g, " ")
      .replace(/^[.,;:!?]+|[.,;:!?]+$/g, "");
  }

  function isAnswerMatch(mine, std) {
    const m = normAnswerToken(mine);
    const s = normAnswerToken(std);
    if (!m || !s) return false;
    // Support IELTS slash alternatives like "25 / twenty-five" and optional "(the) park"
    const alts = s.split(/\s*[/|｜或]\s*/).filter(Boolean);
    for (const alt of alts) {
      const bare = normAnswerToken(alt.replace(/\([^)]*\)/g, ""));
      const full = normAnswerToken(alt.replace(/[()]/g, ""));
      if (m === bare || m === full) return true;
    }
    return m === s;
  }

  function comparePracticeAnswers(myRaw, stdRaw) {
    const mine = parseAnswerLines(myRaw);
    const std = parseAnswerLines(stdRaw);
    if (!mine.length && !std.length) return null;
    const useKeyed = mine.some((x) => x.label.startsWith("Q")) && std.some((x) => x.label.startsWith("Q"));
    const items = [];
    if (useKeyed) {
      const myMap = new Map(mine.map((x) => [x.key, x]));
      const stdMap = new Map(std.map((x) => [x.key, x]));
      const keys = Array.from(new Set([...std.map((x) => x.key), ...mine.map((x) => x.key)]))
        .sort((a, b) => Number(a) - Number(b));
      keys.forEach((k) => {
        const mv = myMap.get(k) ? myMap.get(k).val : "";
        const sv = stdMap.get(k) ? stdMap.get(k).val : "";
        items.push({ label: `Q${k}`, mine: mv, std: sv, ok: sv ? isAnswerMatch(mv, sv) : null });
      });
    } else {
      const len = Math.max(mine.length, std.length);
      for (let i = 0; i < len; i++) {
        const mv = mine[i] ? mine[i].val : "";
        const sv = std[i] ? std[i].val : "";
        const lbl = (std[i] && std[i].label.startsWith("Q") ? std[i].label : (mine[i] && mine[i].label.startsWith("Q") ? mine[i].label : `#${i + 1}`));
        items.push({ label: lbl, mine: mv, std: sv, ok: sv ? isAnswerMatch(mv, sv) : null });
      }
    }
    const graded = items.filter((it) => it.ok !== null);
    const correctCount = graded.filter((it) => it.ok).length;
    const wrongCount = graded.filter((it) => !it.ok).length;
    return { items, correctCount, wrongCount, totalCount: graded.length };
  }

  function renderAnswerDiffHtml(diff, showSyncBtn = false) {
    if (!diff || !diff.items.length) return "";
    const hasGraded = diff.totalCount > 0;
    const summary = hasGraded
      ? `<span class="pr-ans-summary">已比对 <b>${diff.totalCount}</b> 题 · <em class="is-ok">对 ${diff.correctCount}</em> / <em class="is-err">错 ${diff.wrongCount}</em></span>`
      : `<span class="pr-ans-summary muted">填入标准答案后自动标出错题</span>`;
    const syncBtn = showSyncBtn && hasGraded
      ? `<button type="button" class="btn btn-outline btn-sm pr-ans-sync-btn" data-sync-ans-score="${diff.correctCount}/${diff.totalCount}">同步到做对题数</button>`
      : "";
    const pills = diff.items
      .map((it) => {
        if (it.ok === true) {
          return `<span class="pr-ans-pill is-ok"><b>${escapeHtml(it.label)}</b> ${escapeHtml(it.mine || it.std)} ✓</span>`;
        }
        if (it.ok === false) {
          return `<span class="pr-ans-pill is-err"><b>${escapeHtml(it.label)}</b> <s>${escapeHtml(it.mine || "空")}</s> → <strong>${escapeHtml(it.std)}</strong></span>`;
        }
        return `<span class="pr-ans-pill"><b>${escapeHtml(it.label)}</b> ${escapeHtml(it.mine || it.std)}</span>`;
      })
      .join("");
    return `<div class="pr-ans-diff-head">${summary}${syncBtn}</div><div class="pr-ans-pills">${pills}</div>`;
  }

  let currentAnswerShot = "";
  let shotRevision = 0;
  let tesseractLoadPromise = null;

  function openImageLightbox(src, title = "答案核对截图") {
    const modal = $("modalImgLightbox");
    const img = $("imgLightboxImg");
    const ttl = $("imgLightboxTitle");
    if (!modal || !img || !src) return;
    img.src = src;
    if (ttl) ttl.textContent = title || "答案核对截图";
    openModal("modalImgLightbox");
  }

  function compressAnswerScreenshot(fileOrBlob) {
    return new Promise((resolve, reject) => {
      if (!fileOrBlob) return reject(new Error("empty"));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("read_fail"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("img_fail"));
        img.onload = () => {
          const encode = (maxW, quality) => {
            const scale = img.width > maxW ? maxW / img.width : 1;
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            return canvas.toDataURL("image/jpeg", quality);
          };
          let dataUrl = encode(1120, 0.78);
          if (dataUrl.length > 165000) dataUrl = encode(960, 0.62);
          if (dataUrl.length > 220000) dataUrl = encode(820, 0.52);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(fileOrBlob);
    });
  }

  function setPracticeAnswerShot(dataUrl) {
    shotRevision++;
    currentAnswerShot = String(dataUrl || "");
    const drop = $("prAnsShotDrop");
    const prevWrap = $("prAnsShotPreviewWrap");
    const img = $("prAnsShotImg");
    const hint = $("prAnsShotMetaHint");
    const ocrBox = $("prOcrResultBox");
    if (ocrBox) {
      ocrBox.classList.add("hidden");
      ocrBox.innerHTML = "";
    }
    if (currentAnswerShot) {
      if (drop) drop.classList.add("hidden");
      if (prevWrap) prevWrap.classList.remove("hidden");
      if (img) img.src = currentAnswerShot;
      if (hint) {
        const kb = Math.max(1, Math.round((currentAnswerShot.length * 0.75) / 1024));
        hint.textContent = `已压缩至 ${kb} KB（支持云同步）· 点缩略图可放大，或点左侧 OCR 自动识别`;
      }
    } else {
      if (drop) drop.classList.remove("hidden");
      if (prevWrap) prevWrap.classList.add("hidden");
      if (img) img.removeAttribute("src");
      if ($("prAnsShotFile")) $("prAnsShotFile").value = "";
    }
  }

  function loadTesseractJs() {
    if (window.Tesseract && typeof window.Tesseract.recognize === "function") {
      return Promise.resolve(window.Tesseract);
    }
    if (tesseractLoadPromise) return tesseractLoadPromise;
    tesseractLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      script.async = true;
      script.onload = () => {
        if (window.Tesseract) resolve(window.Tesseract);
        else reject(new Error("tesseract_missing"));
      };
      script.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error("tesseract_load_failed"));
      };
      document.head.appendChild(script);
    });
    return tesseractLoadPromise;
  }

  function parseIeltsOcrAnswerText(rawText) {
    const cleanJunk = (s) =>
      String(s || "")
        .replace(/[✓✔×✗✕√●○•▪■□◆◇©®™]/g, " ")
        .replace(/[|｜丨]/g, "   ")
        .replace(/\s+/g, " ")
        .trim();

    const rawLines = String(rawText || "")
      .replace(/\r/g, "\n")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const paired = [];
    const single = [];

    for (const line of rawLines) {
      // Match leading question number 1..40 (e.g. "11. B   C", "Q12 tent  theme", "13 NOT GIVEN  FALSE")
      const m = line.match(/^(?:Q\s*)?([1-9]|[1-3]\d|40)(?:[\s.):：、-]+)(.+)$/i);
      if (!m) continue;
      const qNum = m[1];
      const restRaw = m[2].replace(/[✓✔×✗✕√●○•▪■□◆◇©®™]/g, " ").trim();
      if (!restRaw) continue;

      // Try splitting into 2 columns by multi-space / tab / pipe first
      let cols = restRaw
        .split(/\t+|\s{2,}|[|｜丨]+/)
        .map((c) => cleanJunk(c))
        .filter((c) => c && !/^[-_—–]+$/.test(c));

      if (cols.length >= 2) {
        paired.push({ q: qNum, colA: cols[0], colB: cols[1] });
        continue;
      }

      // Check well-known multi-word IELTS labels (NOT GIVEN / TRUE / FALSE / YES / NO)
      const tfMatch = cleanJunk(restRaw).match(
        /^(NOT GIVEN|TRUE|FALSE|YES|NO|[A-H]{1,2})\s+(NOT GIVEN|TRUE|FALSE|YES|NO|[A-H]{1,2})$/i
      );
      if (tfMatch) {
        paired.push({ q: qNum, colA: tfMatch[1], colB: tfMatch[2] });
        continue;
      }

      // Simple two-word line (e.g. "12 tent theme")
      const simpleParts = cleanJunk(restRaw).split(/\s+/).filter(Boolean);
      if (simpleParts.length === 2) {
        paired.push({ q: qNum, colA: simpleParts[0], colB: simpleParts[1] });
      } else {
        single.push({ q: qNum, val: cleanJunk(restRaw) });
      }
    }

    return {
      paired,
      single,
      cleanedRaw: rawLines.map(cleanJunk).filter(Boolean).join("\n")
    };
  }

  async function runAnswerShotOcr() {
    if (!currentAnswerShot) return showToast("请先粘贴或上传答案截图");
    const revision = shotRevision;
    const btn = $("btnPrOcrShot");
    const lbl = $("btnPrOcrShotLbl");
    const ocrBox = $("prOcrResultBox");
    if (btn) btn.disabled = true;
    if (lbl) lbl.textContent = "载入识别引擎…";
    try {
      const Tesseract = await loadTesseractJs();
      if (revision !== shotRevision) return;
      if (lbl) lbl.textContent = "识别图中文字…";
      const res = await Tesseract.recognize(currentAnswerShot, "eng", {
        logger: (m) => {
          if (revision === shotRevision && m && m.status === "recognizing text" && typeof m.progress === "number" && lbl) {
            lbl.textContent = `识别中 ${Math.round(m.progress * 100)}%`;
          }
        }
      });
      if (revision !== shotRevision) return;
      const rawText = (res && res.data && res.data.text) || "";
      const parsed = parseIeltsOcrAnswerText(rawText);
      if (!ocrBox) return;
      ocrBox.classList.remove("hidden");

      if (parsed.paired.length) {
        const colAText = parsed.paired.map((p) => `${p.q}. ${p.colA}`).join("\n");
        const colBText = parsed.paired.map((p) => `${p.q}. ${p.colB}`).join("\n");
        ocrBox.dataset.colA = colAText;
        ocrBox.dataset.colB = colBText;
        ocrBox.innerHTML = `
          <div class="pr-ocr-head">
            <span>识别到 <b>${parsed.paired.length}</b> 题双列答案（填入后可微调个别字符）</span>
            <div class="pr-ocr-btns">
              <button type="button" class="btn btn-primary btn-sm" data-ocr-apply="normal">一键填入左右框</button>
              <button type="button" class="btn btn-outline btn-sm" data-ocr-apply="swap" title="如果截图里标准答案在左、我的答案在右，点此对调填入">对调填入</button>
            </div>
          </div>
          <textarea class="textarea-input full-width pr-ocr-raw" rows="3" readonly>${escapeHtml(parsed.cleanedRaw)}</textarea>
        `;
        showToast(`识别完成：提取到 ${parsed.paired.length} 题，点「一键填入左右框」即可核对`);
      } else if (parsed.single.length) {
        const sText = parsed.single.map((p) => `${p.q}. ${p.val}`).join("\n");
        ocrBox.dataset.colA = sText;
        ocrBox.dataset.colB = "";
        ocrBox.innerHTML = `
          <div class="pr-ocr-head">
            <span>识别到 <b>${parsed.single.length}</b> 行单列答案，请选择填入哪一栏</span>
            <div class="pr-ocr-btns">
              <button type="button" class="btn btn-outline btn-sm" data-ocr-apply="mine">填入我的答案</button>
              <button type="button" class="btn btn-primary btn-sm" data-ocr-apply="std">填入标准答案</button>
            </div>
          </div>
          <textarea class="textarea-input full-width pr-ocr-raw" rows="3" readonly>${escapeHtml(parsed.cleanedRaw)}</textarea>
        `;
        showToast(`识别到 ${parsed.single.length} 行答案`);
      } else {
        ocrBox.innerHTML = `
          <div class="pr-ocr-head">
            <span>已提取原始识别文字（表格较复杂时可直接看大图核对，或从下方复制修改）</span>
          </div>
          <textarea class="textarea-input full-width pr-ocr-raw" rows="4">${escapeHtml(parsed.cleanedRaw || rawText || "未识别到清晰英文/数字文字，建议放大截图查看。")}</textarea>
        `;
      }
    } catch (e) {
      if (revision === shotRevision) showToast("识别引擎加载失败，可直接点缩略图放大对照（截图已保存）");
    } finally {
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = "识别图中答案";
    }
  }

  function updateAnswerDiffPreview() {
    const box = $("prAnsDiffBox");
    if (!box) return;
    const myRaw = ($("prMyAnswers") && $("prMyAnswers").value) || "";
    const stdRaw = ($("prStdAnswers") && $("prStdAnswers").value) || "";
    const diff = comparePracticeAnswers(myRaw, stdRaw);
    if (!diff || !diff.items.length) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = renderAnswerDiffHtml(diff, true);
  }

  function filterArchive() {
    const q = $("prArchiveSearch").value.trim().toLowerCase();
    const list = $("practiceRecordsList");
    let count = 0;
    const cards = list.querySelectorAll("[data-rec-card]");
    cards.forEach((card) => {
      const match = !q || card.textContent.toLowerCase().includes(q);
      card.classList.toggle("hidden", !match);
      if (match) count++;
    });
    const empty = list.querySelector(".archive-empty");
    if (empty) empty.classList.toggle("hidden", count > 0);
  }

  function renderPracticeRecords() {
    const all = state.practiceRecords;
    const listen = all.filter((r) => r.type === "listening");
    const read = all.filter((r) => r.type === "reading");

    if ($("prSegListenCnt")) $("prSegListenCnt").textContent = listen.length;
    if ($("prSegReadCnt")) $("prSegReadCnt").textContent = read.length;
    if ($("statListenCount")) $("statListenCount").textContent = `${listen.length} 篇`;
    if ($("statReadCount")) $("statReadCount").textContent = `${read.length} 篇`;

    const calcAcc = (arr) => {
      const valid = arr.filter(hasPracticeScore);
      if (!valid.length) return "--";
      const avg = valid.reduce((s, r) => s + (Number(r.correct) / Number(r.total)) * 100, 0) / valid.length;
      return `${Math.round(avg)}%`;
    };
    if ($("statListenAcc")) $("statListenAcc").textContent = calcAcc(listen);
    if ($("statReadAcc")) $("statReadAcc").textContent = calcAcc(read);

    const activeList = currentPracticeMode === "listening" ? listen : read;
    if ($("prStatCount")) $("prStatCount").textContent = `${activeList.length} 篇`;
    if ($("prStatAcc")) $("prStatAcc").textContent = calcAcc(activeList);
    if ($("prStatBand")) $("prStatBand").textContent = estimatePracticeBand(activeList, currentPracticeMode);

    const isListen = currentPracticeMode === "listening";
    if ($("prArchiveTitle")) {
      $("prArchiveTitle").textContent = `${isListen ? "已存档的听力记录" : "已存档的阅读记录"} (${activeList.length})`;
    }
    const list = $("practiceRecordsList");
    if (!activeList.length) {
      const daySeq = getActiveDaySeqNumber();
      const plan = getCambridgePlanForDay(daySeq, currentPracticeMode);
      list.innerHTML = `<div class="card empty-state">还没有${isListen ? "听力" : "阅读"}存档。先做完 <b>${escapeHtml(plan.src)}</b>，在上方按 01 → 02 → 03 填成绩、贴原文扫词翻译，点「完成本篇并存档」就会显示在这里。</div>`;
      return;
    }

    list.innerHTML = activeList
      .map((r) => {
        const isRecListen = r.type === "listening";
        const typeLabel = isRecListen ? "听力精听" : "阅读精读";
        const switchLabel = isRecListen ? "转为阅读" : "转为听力";
        const openLabel = isRecListen ? "载入精听" : "载入精读";
        const pct = hasPracticeScore(r) ? Math.round((Number(r.correct) / Number(r.total)) * 100) : null;
        const synLines = (r.synonyms || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        const hasExcerpt = Boolean(r.excerptHtml || r.excerpt);
        const hasQuestions = Boolean((r.questions || "").trim());
        const ansDiff = comparePracticeAnswers(r.myAnswers || "", r.stdAnswers || "");
        const hasAns = Boolean(ansDiff && ansDiff.items.length);
        const hasShot = Boolean(r.answerShot);
        const hasMeta = Boolean(synLines.length || r.notes || hasAns || hasShot);
        const rawText = r.excerpt || "";
        const lineCount = rawText ? rawText.split(/\n/).length : 0;
        const isLongExcerpt = rawText.length > 420 || lineCount > 7;
        const hasSavedTrans = Array.isArray(r.translations) && r.translations.length > 0;
        const canLoadInline = Boolean(r.excerpt || hasQuestions);

        const excerptBlock = (hasExcerpt || hasQuestions) ? `
          <div class="pr-rec-excerpt-col">
            ${hasExcerpt ? `
              <div class="pr-rec-col-head">
                <span class="field-label" style="margin:0;">${isRecListen ? "精听原文" : "精读文章"}${hasSavedTrans ? " · 已含中文译文" : ""}${hasQuestions ? " · 含题目" : ""}</span>
                ${isLongExcerpt ? `<button type="button" class="btn btn-ghost btn-sm pr-expand-btn" data-pr-expand="${escapeHtml(r.id)}">展开全文</button>` : ""}
              </div>
              <div class="record-excerpt ${isLongExcerpt ? "is-clamped" : ""}" data-pr-id="${escapeHtml(r.id)}">${r.excerptHtml ? highlightHtml(r.excerptHtml) : escapeHtml(r.excerpt)}</div>
            ` : ""}
            ${hasQuestions ? `
              <details class="pr-rec-q-fold"${!hasExcerpt ? " open" : ""}>
                <summary class="pr-rec-q-sum">${isRecListen ? "查看已存听力问题" : "查看已存阅读题目"}</summary>
                <div class="record-excerpt pr-rec-q-body">${escapeHtml(r.questions)}</div>
              </details>
            ` : ""}
          </div>
        ` : "";

        const metaBlock = hasMeta ? `
          <div class="pr-rec-meta-col">
            ${hasShot ? `
              <div class="pr-rec-meta-section">
                <span class="field-label">答案核对截图（点击放大）</span>
                <button type="button" class="pr-rec-shot-btn" data-pr-zoom-shot="${escapeHtml(r.id)}" title="点击放大查看答案截图">
                  <img src="${escapeHtml(r.answerShot)}" alt="答案核对截图" loading="lazy" />
                </button>
              </div>
            ` : ""}
            ${hasAns ? `
              <div class="pr-rec-meta-section">
                <span class="field-label">答案核对</span>
                <div class="pr-rec-ans-box">${renderAnswerDiffHtml(ansDiff, false)}</div>
              </div>
            ` : ""}
            ${synLines.length ? `
              <div class="pr-rec-meta-section">
                <span class="field-label">同义替换总结</span>
                <div class="synonym-chips">
                  ${synLines.map((line) => `<span class="syn-chip">${escapeHtml(line)}</span>`).join("")}
                </div>
              </div>
            ` : ""}
            ${r.notes ? `
              <div class="pr-rec-meta-section">
                <span class="field-label">错题笔记</span>
                <div class="record-notes">${escapeHtml(r.notes)}</div>
              </div>
            ` : ""}
          </div>
        ` : "";

        const bodyClass = (hasExcerpt || hasQuestions) && hasMeta
          ? "pr-rec-body has-both"
          : (hasMeta && !hasExcerpt && !hasQuestions && (synLines.length || hasAns) && r.notes ? "pr-rec-body is-meta-only" : "pr-rec-body");

        return `
          <div class="record-card pr-record-card" data-rec-card="${escapeHtml(r.id)}">
            <div class="record-top">
              <div class="pr-rec-head-left">
                <span class="pill-tag ${isRecListen ? "is-listen" : "is-read"}">${typeLabel}</span>
                <h3 class="pr-rec-title">${escapeHtml(r.source)}</h3>
                <span class="muted pr-rec-date">${escapeHtml(r.date || "")}${r.minutes ? ` · 限时 ${escapeHtml(r.minutes)} 分钟` : ""}</span>
                ${hasPracticeScore(r) ? `<span class="record-score-badge">首做 ${escapeHtml(r.correct)} / ${escapeHtml(r.total)}${pct !== null ? ` (${pct}%)` : ""}</span>` : ""}
              </div>
              <div class="pr-rec-actions">
                ${canLoadInline ? `<button class="btn btn-outline btn-sm" data-pr-open-inline="${escapeHtml(r.id)}">${SF.spark} <span>${openLabel}</span></button>` : ""}
                <button class="btn btn-ghost btn-sm" data-pr-switch-type="${escapeHtml(r.id)}" title="移动这条记录到${isRecListen ? "阅读工作台" : "听力工作台"}">${switchLabel}</button>
                <button class="btn btn-ghost btn-sm" data-pr-edit="${escapeHtml(r.id)}">编辑</button>
                <button class="btn btn-danger-ghost btn-sm" data-pr-del="${escapeHtml(r.id)}">删</button>
              </div>
            </div>
            ${(hasExcerpt || hasQuestions || hasMeta) ? `<div class="${bodyClass}">${excerptBlock}${metaBlock}</div>` : ""}
          </div>
        `;
      })
      .join("");
    list.insertAdjacentHTML("beforeend", '<div class="empty-state archive-empty hidden">没有匹配的存档</div>');
    filterArchive();
  }

  function resetPracticeForm() {
    const plan = getCambridgePlanForDay(getActiveDaySeqNumber(), currentPracticeMode);
    const activeDay = getActiveSequentialDay();
    const strictProg = activeDay
      ? evaluateStepProgress(activeDay, currentPracticeMode === "listening" ? "3" : "4")
      : null;
    const nextPendingSrc = strictProg && strictProg.nextMissingSrc ? strictProg.nextMissingSrc : (plan ? plan.src : "");
    const nextTotal = strictProg && strictProg.nextMissingTotal
      ? String(strictProg.nextMissingTotal)
      : (plan ? String(plan.total) : (currentPracticeMode === "listening" ? "10" : "13"));
    $("prEditId").value = "";
    $("prSource").value = nextPendingSrc;
    $("prCorrect").value = "";
    $("prTotal").value = nextTotal;
    $("prMinutes").value = "";
    $("prSynonyms").value = "";
    $("prNotes").value = "";
    $("prExcerpt").value = "";
    if ($("prQuestions")) $("prQuestions").value = "";
    if ($("prMyAnswers")) $("prMyAnswers").value = "";
    if ($("prStdAnswers")) $("prStdAnswers").value = "";
    setPracticeAnswerShot("");
    updateAnswerDiffPreview();
    $("prDate").value = todayStr();
    $("btnCancelPracticeEdit").classList.add("hidden");
    if ($("btnSavePractice")) $("btnSavePractice").textContent = "完成本篇并存档";
    if ($("prLiveScorePreview")) $("prLiveScorePreview").classList.add("hidden");
    if ($("prErrDrawer")) $("prErrDrawer").open = false;
    if (window.IELTSPracticeReader) window.IELTSPracticeReader.reset();
    syncPracticeModeUI();
  }

  // ==================== TAB 4: SPEAKING BANK ====================
  function getSpeakingItemDayNum(item) {
    if (!item) return null;
    if (item.dayId) {
      const n = parseInt(String(item.dayId).replace(/\D+/g, ""), 10);
      if (n > 0) return n;
    }
    const m = String(item.id || "").match(/^sp-d(\d+)-/);
    return m ? parseInt(m[1], 10) : null;
  }

  const speakingDrafts = new Map();
  function renderSpeakingList() {
    const q = $("spSearch").value.trim().toLowerCase();
    const activeDay = getActiveSequentialDay();
    const filtered = state.speakingTopics.filter((item) => {
      if (currentSpFilter === "今日必练") {
        if (!isSpeakingTopicForActiveDay(item, activeDay)) return false;
      } else if (currentSpFilter === "万能串题素材") {
        if (item.tag !== "万能串题素材") return false;
      } else if (currentSpFilter !== "all" && item.part !== currentSpFilter) {
        return false;
      }
      if (q && !item.topic.toLowerCase().includes(q) && !item.question.toLowerCase().includes(q) && !(item.draft || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const list = $("speakingList");
    if (!filtered.length) {
      list.innerHTML = `<div class="card empty-state">当前筛选下没有口语题，可切换上方标签或在左侧添加新题。</div>`;
      return;
    }

    list.innerHTML = filtered
      .map((item) => {
        const dayNum = getSpeakingItemDayNum(item);
        const isTodayTarget = isSpeakingTopicForActiveDay(item, activeDay);
        const tagLabel = isTodayTarget
          ? (dayNum ? `Day ${dayNum} · 今日必练` : (item.tag || "今日必练"))
          : (dayNum && item.tag === "今日必练" ? `Day ${dayNum} 题库` : (item.tag || "练习"));
        return `
        <div class="record-card">
          <div class="record-top">
            <div>
              <span class="pill-tag">${escapeHtml(item.part)}</span>
              <span class="cat-badge${isTodayTarget ? " 口语活词" : ""}">${escapeHtml(tagLabel)}</span>
              ${item.mastered ? `<span class="cat-badge 阅读同义">✓ 已练熟</span>` : ""}
              <h3 style="margin-top:5px;font-size:15.5px;">${escapeHtml(item.topic)} — ${escapeHtml(item.question)}</h3>
            </div>
            <div style="display:flex;gap:4px;flex-shrink:0;">
              <button class="btn btn-outline btn-sm" data-sp-speak="${escapeHtml(item.question)}" title="朗读题目">${SF.speaker}</button>
              <button class="btn btn-outline btn-sm" data-sp-copy="${escapeHtml(item.id)}" title="复制题目和草稿发给AI批改">${SF.copy} <span>发 AI 批改</span></button>
              <button class="btn btn-ghost btn-sm" data-sp-toggle="${escapeHtml(item.id)}">${item.mastered ? "重练" : "✓ 熟了"}</button>
              <button class="btn btn-ghost btn-sm" data-sp-edit="${escapeHtml(item.id)}">编辑</button>
              <button class="btn btn-danger-ghost btn-sm" data-sp-del="${escapeHtml(item.id)}">删</button>
            </div>
          </div>
          ${item.keywords ? `
            <div class="synonym-chips">
              ${item.keywords.split(/[,，]/).map((k) => k.trim()).filter(Boolean).map((k) => `<span class="syn-chip">${escapeHtml(k)}</span>`).join("")}
            </div>
          ` : ""}
          ${item.draft ? `
            <div class="sp-answer-block">
              <div class="field-label">我的口语草稿：</div>
              ${escapeHtml(item.draft)}
            </div>
          ` : `
            <div class="sp-inline-draft">
              <textarea class="textarea-input full-width" rows="2" data-sp-inline-input="${escapeHtml(item.id)}" placeholder="直接在这里打字或语音转文字填入你的回答草稿…">${escapeHtml(speakingDrafts.get(item.id))}</textarea>
              <div class="sp-inline-actions">
                <button class="btn btn-primary btn-sm" data-sp-inline-save="${escapeHtml(item.id)}">保存草稿</button>
                <button class="btn btn-outline btn-sm" data-sp-inline-ai="${escapeHtml(item.id)}">${SF.copy} <span>保存并复制发 AI 批改</span></button>
              </div>
            </div>
          `}
          ${item.polished ? `
            <div class="sp-answer-block polished">
              <div class="field-label" style="color:var(--success);display:flex;justify-content:space-between;align-items:center;">
                <span>6.0–6.5 地道升级版（跟读背诵）：</span>
                <button class="btn btn-ghost btn-sm" data-sp-speak="${escapeHtml(item.polished)}">${SF.speaker} <span>听升级版</span></button>
              </div>
              ${escapeHtml(item.polished)}
            </div>
          ` : ""}
        </div>
      `;
      })
      .join("");
  }

  function resetSpeakingForm() {
    $("spEditId").value = "";
    $("spFormTitle").textContent = "从雅思哥添加今日口语题";
    $("spTopic").value = "";
    $("spQuestion").value = "";
    $("spDraft").value = "";
    $("spPolished").value = "";
    $("spKeywords").value = "";
    $("btnCancelSpEdit").classList.add("hidden");
  }

  function updateTimerDisplay() {
    const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
    const s = String(timerSeconds % 60).padStart(2, "0");
    $("timerDisplay").textContent = `${m}:${s}`;
  }

  // ==================== MODALS & IMPORT/EXPORT ====================
  const modalStack = [];
  function openModal(id) {
    const modal = $(id);
    if (!modal || !modal.classList.contains("hidden")) return;
    const opener = document.activeElement;
    if (opener && opener !== document.body) opener.blur();
    modalStack.push({ modal, opener });
    modal.style.zIndex = String(300 + modalStack.length);
    modal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    modal.tabIndex = -1;
    modal.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (!modal.classList.contains("hidden")) return;
      observer.disconnect();
      stopSpeaking();
      const idx = modalStack.findIndex((layer) => layer.modal === modal);
      if (idx < 0) return;
      modalStack.splice(idx, 1);
      document.body.classList.toggle("modal-open", modalStack.length > 0);
      if (idx === modalStack.length && opener?.isConnected && !opener.closest(".hidden")) {
        opener.focus({ preventScroll: true });
      }
    });
    observer.observe(modal, { attributes: true, attributeFilter: ["class"] });
  }

  function topModal() {
    for (let i = modalStack.length - 1; i >= 0; i--) {
      if (!modalStack[i].modal.classList.contains("hidden")) return modalStack[i].modal;
    }
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
  }

  // ==================== EVENT BINDING ====================
  function bindEvents() {
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopSpeaking(); });
    window.addEventListener("pagehide", stopSpeaking);
    // Selection highlight listener (Desktop mouseup + iPhone touchend)
    document.addEventListener("mouseup", handleSelectionMouseUp);
    document.addEventListener("touchend", (e) => {
      setTimeout(() => handleSelectionMouseUp(e), 80);
    });

    $("hlToolbar").addEventListener("click", (e) => {
      const hlBtn = e.target.closest("[data-hl]");
      if (hlBtn) {
        applyHighlightColor(hlBtn.dataset.hl);
        return;
      }
      if (e.target.closest("#hlSpeakBtn")) {
        const text = savedSelectionRange ? savedSelectionRange.toString().trim() : "";
        if (text) speakText(text);
        return;
      }
      if (e.target.closest("#hlSearchBtn")) {
        const text = savedSelectionRange ? savedSelectionRange.toString().trim() : "";
        const inPassage = activeHighlightContainer && activeHighlightContainer.id === "passageContent";
        hideHlToolbar();
        try { window.getSelection().removeAllRanges(); } catch (err) { /* ignore */ }
        if (text) {
          if (inPassage) {
            inspectAnyWord(text);
          } else if (window.IELTSApp && window.IELTSApp.openSearch) {
            window.IELTSApp.openSearch(text);
          }
        }
        return;
      }
      if (e.target.closest("#hlAddWordBtn")) {
        const text = savedSelectionRange ? savedSelectionRange.toString().trim() : "";
        if (text) {
          const day = getCurrentDay();
          const matched = findWordObjInDay(day, text) || findCoreWordAcrossDays(text);
          if (matched) {
            const synList = Array.isArray(matched.synonyms)
              ? matched.synonyms.map((s) => (typeof s === "string" ? s : s.en)).filter(Boolean)
              : [];
            const synNote = Array.isArray(matched.synonyms) && matched.synonyms.length
              ? "同义替换：" + matched.synonyms.map((s) => (typeof s === "string" ? s : `${s.en}${s.cn ? "(" + s.cn + ")" : ""}`)).join(" / ")
              : "";
            addWordToVocabBook({
              word: matched.word,
              phonetic: matched.phonetic || "",
              meaning: `${matched.pos ? matched.pos + " " : ""}${matched.cn}`,
              category: matched.category || "听力拼写",
              synonyms: synList,
              enDef: matched.enDef || "",
              example: matched.example || "",
              note: [synNote, matched.tip || ""].filter(Boolean).join(" · "),
              autoEnrich: false
            });
          } else {
            const fromPr = activeHighlightContainer && activeHighlightContainer.dataset.prId
              ? state.practiceRecords.find((r) => r.id === activeHighlightContainer.dataset.prId)
              : null;
            addWordToVocabBook({
              word: text,
              meaning: "",
              category: fromPr ? (fromPr.type === "listening" ? "听力拼写" : "阅读同义") : "雅思哥生词",
              note: fromPr ? `来自真题：${fromPr.source}` : (day ? `来自串文：${(day.label || "").split(" · ")[0]}` : ""),
              autoEnrich: true
            });
          }
        }
        hideHlToolbar();
      }
    });

    // Day selector & tasks
    $("daySelect").addEventListener("change", (e) => {
      stopSpeaking();
      hideHlToolbar();
      closeMobileInspectorSheet();
      currentDayId = e.target.value;
      fitSelectWidth(e.target);
      clozeMode = false;
      $("clozeBar").classList.add("hidden");
      $("btnToggleCloze").classList.remove("active-toggle");
      syncClozeAssistVisibility();
      renderDailyTasks();
      renderPassage();
      renderCoreWordList();
    });

    const taskDrawerEl = $("dailyTaskDrawer");
    const handleTaskToggle = (tid, forceChecked) => {
      const day = getCurrentDay();
      if (day) toggleTaskDone(day.id, tid, forceChecked);
    };

    if ($("dayCompactPills")) {
      $("dayCompactPills").addEventListener("click", (e) => {
        const pill = e.target.closest("[data-pill-toggle]");
        if (!pill) return;
        handleTaskToggle(pill.dataset.pillToggle);
      });
    }

    if ($("btnToggleTaskDrawer") && taskDrawerEl) {
      $("btnToggleTaskDrawer").addEventListener("click", () => {
        const isOpen = !taskDrawerEl.classList.toggle("hidden");
        $("btnToggleTaskDrawer").classList.toggle("is-open", isOpen);
        $("btnToggleTaskDrawer").setAttribute("aria-expanded", String(isOpen));
      });
    }

    if (taskDrawerEl) {
      taskDrawerEl.addEventListener("change", (e) => {
        const tid = e.target.dataset.toggleTask;
        if (tid) handleTaskToggle(tid, e.target.checked);
      });
      taskDrawerEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-del-task]");
        if (!btn) return;
        const day = getCurrentDay();
        day.tasks = day.tasks.filter((t) => t.id !== btn.dataset.delTask);
        syncDayCompletionGlobal(day);
        saveState();
        renderDailyTasks();
      });
    }

    $("coreWordDrawer").addEventListener("toggle", () => {
      if ($("coreWordDrawer").open) renderCoreWordList();
    });

    // Dismissible passage hint bar
    const hintBar = $("passageHintBar");
    if (hintBar) {
      try {
        if (localStorage.getItem("bandup_hide_passage_hint") === "1") {
          hintBar.classList.add("hidden");
        }
      } catch (e) { /* ignore */ }
      const btnDismissHint = $("btnDismissHint");
      if (btnDismissHint) {
        btnDismissHint.addEventListener("click", () => {
          hintBar.classList.add("hidden");
          try { localStorage.setItem("bandup_hide_passage_hint", "1"); } catch (e) { /* ignore */ }
        });
      }
    }

    const addTask = () => {
      const val = $("newTaskInput").value.trim();
      if (!val) return;
      const day = getCurrentDay();
      day.tasks.push({ id: "t-" + Date.now(), tag: "自添", text: val, done: false });
      $("newTaskInput").value = "";
      syncDayCompletionGlobal(day);
      saveState();
      renderDailyTasks();
    };
    $("btnAddTask").addEventListener("click", addTask);
    $("newTaskInput").addEventListener("keydown", (e) => {
      if (!e.isComposing && e.key === "Enter") addTask();
    });

    // Delegate single-word lookup without intercepting native selection or cloze input.
    $("passageContent").addEventListener("click", (e) => {
      if (clozeMode || window.getSelection()?.toString().trim()) return;
      const token = e.target.closest(".core-word, .passage-token");
      if (!token) return;
      document.querySelectorAll("#coreWordList .core-word-row.active-row").forEach(r => r.classList.remove("active-row"));
      if (token.classList.contains("passage-token")) {
        const key = token.dataset.userWord;
        const proper = /^(leo|maya|monday|saturday|sunday|i)$/.test(key);
        inspectAnyWord(proper ? key[0].toUpperCase() + key.slice(1) : key, token.dataset.occurrence);
        return;
      }

      const key = token.dataset.word || token.textContent;
      if (!findWordObjInDay(getCurrentDay(), key)) {
        inspectAnyWord(token.textContent);
        return;
      }
      inspectWord(key);
      trackCoreWordSeen(key);
      document.querySelector(`#coreWordList .core-word-row[data-inspect-word="${CSS.escape(key)}"]`)?.classList.add("active-row");
      revealWordInspector();
    });

    if ($("btnCloseMobileInsp")) {
      $("btnCloseMobileInsp").addEventListener("click", (e) => {
        e.stopPropagation();
        closeMobileInspectorSheet();
      });
    }
    document.addEventListener("click", (e) => {
      const inspCard = $("wordInspector");
      if (!inspCard || !inspCard.classList.contains("mobile-insp-sheet")) return;
      if (e.target.closest("#wordInspector") || e.target.closest("#hlToolbar") || e.target.closest(".core-word, .passage-token") || e.target.closest("[data-inspect-word]")) return;
      closeMobileInspectorSheet();
    });

    // Cloze Dictation Assistant (spoiler-free right panel)
    function syncClozeAssistVisibility() {
      const caCard = $("clozeAssistCard");
      const inspCard = $("wordInspector");
      const quickAdd = $("quickAddDetails");
      const drawer = $("coreWordDrawer");
      if (caCard) caCard.classList.toggle("hidden", !clozeMode);
      if (inspCard) inspCard.classList.toggle("hidden", clozeMode);
      if (quickAdd) quickAdd.classList.toggle("hidden", clozeMode);
      if (drawer) {
        drawer.classList.toggle("hidden", clozeMode);
        if (clozeMode) drawer.open = false;
      }
      if (!clozeMode) {
        clozeActiveInput = null;
        clozeLastWrongWords = [];
        if ($("caReviewBox")) $("caReviewBox").classList.add("hidden");
      }
    }

    function updateClozeProgressPill() {
      const pill = $("caProgressPill");
      if (!pill) return;
      const inputs = Array.from(document.querySelectorAll("#passageContent .cloze-input"));
      const filled = inputs.filter((i) => i.value.trim().length > 0).length;
      pill.textContent = `已填 ${filled} / ${inputs.length}`;
    }

    function buildSpellingDiffHtml(rawTyped, rawAns) {
      const a = String(rawTyped || "").trim();
      const b = String(rawAns || "").trim();
      const aLow = a.toLowerCase();
      const bLow = b.toLowerCase();
      const m = aLow.length;
      const n = bLow.length;
      const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = aLow[i] === bLow[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      let typedHtml = "";
      let ansHtml = "";
      let i = 0;
      let j = 0;
      let wrongCnt = 0;
      let missCnt = 0;
      while (i < m || j < n) {
        if (i < m && j < n && aLow[i] === bLow[j]) {
          typedHtml += `<span class="cd-ok">${escapeHtml(a[i])}</span>`;
          ansHtml += `<span class="cd-ok">${escapeHtml(b[j])}</span>`;
          i++;
          j++;
        } else if (j < n && (i === m || dp[i][j + 1] >= dp[i + 1][j])) {
          ansHtml += `<span class="cd-add">${escapeHtml(b[j])}</span>`;
          missCnt++;
          j++;
        } else {
          typedHtml += `<span class="cd-del">${escapeHtml(a[i])}</span>`;
          wrongCnt++;
          i++;
        }
      }
      return { typedHtml, ansHtml, wrongCnt, missCnt };
    }

    function renderLiveClozeSlots(inp) {
      if (!inp || !$("caMask")) return;
      const ans = String(inp.dataset.ans || "").trim();
      const val = inp.value.trim();
      const total = ans.length;
      const slots = [];
      for (let k = 0; k < Math.max(total, val.length); k++) {
        if (k < val.length) {
          const over = k >= total ? " is-over" : "";
          slots.push(`<span class="ca-slot is-filled${over}">${escapeHtml(val[k])}</span>`);
        } else if (k === 0 && !val.length && ans[0]) {
          slots.push(`<span class="ca-slot is-hint">${escapeHtml(ans[0])}</span>`);
        } else {
          slots.push(`<span class="ca-slot">_</span>`);
        }
      }
      $("caMask").innerHTML = slots.join("");
      if ($("caLenBadge")) {
        const day = getCurrentDay();
        const wObj = findWordObjInDay(day, ans);
        const cat = wObj && wObj.category ? wObj.category : "听力拼写";
        const diffLen = val.length - total;
        const lenHint = !val.length
          ? `${total} 个字母`
          : diffLen === 0
            ? `已输 ${val.length} / ${total} 字母（长度吻合）`
            : diffLen < 0
              ? `已输 ${val.length} / ${total} 字母（还差 ${-diffLen} 个）`
              : `已输 ${val.length} / ${total} 字母（多出 ${diffLen} 个）`;
        $("caLenBadge").textContent = `${lenHint} · ${cat}`;
      }
    }

    function renderBlankDiffBox(inp) {
      const box = $("caDiffBox");
      if (!box) return;
      if (!inp) {
        box.classList.add("hidden");
        box.innerHTML = "";
        return;
      }
      const ans = String(inp.dataset.ans || "").trim();
      const day = getCurrentDay();
      const wObj = findWordObjInDay(day, ans);
      const userVal = inp.dataset.revealed === "1" ? (inp.dataset.prevTyped || "") : inp.value.trim();

      if (inp.classList.contains("correct") && inp.dataset.revealed !== "1") {
        box.innerHTML = `<div class="ca-diff-ok">✓ 拼写完全正确：<strong>${escapeHtml(ans)}</strong></div>`;
        box.classList.remove("hidden");
        return;
      }

      if (inp.dataset.revealed === "1" || inp.classList.contains("wrong")) {
        const diff = buildSpellingDiffHtml(userVal, ans);
        const summaryParts = [];
        if (userVal) {
          if (diff.wrongCnt) summaryParts.push(`写错/多写 ${diff.wrongCnt} 处`);
          if (diff.missCnt) summaryParts.push(`漏写/少写 ${diff.missCnt} 处`);
        } else {
          summaryParts.push("未填写，已显示标准拼写");
        }
        box.innerHTML = `
          <div class="ca-diff-summary">${escapeHtml(summaryParts.join(" · "))}</div>
          ${userVal ? `<div class="ca-diff-row"><span class="ca-diff-lbl">你填的</span><span class="ca-diff-word">${diff.typedHtml}</span></div>` : ""}
          <div class="ca-diff-row"><span class="ca-diff-lbl">标准词</span><span class="ca-diff-word">${diff.ansHtml}</span></div>
          ${wObj && wObj.tip ? `<div class="ca-diff-tip">${escapeHtml(wObj.tip)}</div>` : ""}
        `;
        box.classList.remove("hidden");
        return;
      }

      box.classList.add("hidden");
      box.innerHTML = "";
    }

    function focusClozeBlank(inp, autoPlay = false) {
      if (!clozeMode) return;
      const inputs = Array.from(document.querySelectorAll("#passageContent .cloze-input"));
      const target = inp || inputs[0] || null;
      clozeActiveInput = target;
      updateClozeProgressPill();
      if (!target) return;

      const idx = inputs.indexOf(target);
      const ans = String(target.dataset.ans || "").trim();
      const day = getCurrentDay();
      const wObj = findWordObjInDay(day, ans);

      preloadWordAudio(ans);
      if (inputs[idx + 1] && inputs[idx + 1].dataset.ans) {
        preloadWordAudio(inputs[idx + 1].dataset.ans);
      }

      if ($("caIdxBadge")) $("caIdxBadge").textContent = `第 ${idx + 1} / ${inputs.length} 空`;
      renderLiveClozeSlots(target);
      renderBlankDiffBox(target);
      if ($("caCn")) {
        $("caCn").textContent = wObj ? `${wObj.pos ? wObj.pos + " " : ""}${wObj.cn}` : "请根据上下文与英音拼写该词";
      }
      if ($("caPhonetic")) {
        if (wObj && wObj.phonetic) {
          $("caPhonetic").textContent = wObj.phonetic;
          $("caPhonetic").classList.remove("hidden");
        } else {
          $("caPhonetic").classList.add("hidden");
        }
      }
      if (autoPlay && $("caAutoSpeak") && $("caAutoSpeak").checked && ans) {
        speakText(ans);
      }
    }

    function renderClozeWrongReview(wrongItems) {
      const box = $("caReviewBox");
      const list = $("caReviewList");
      const title = $("caReviewTitle");
      if (!box || !list) return;
      clozeLastWrongWords = wrongItems.map((x) => x.wObj || x.ans).filter(Boolean);
      if (!wrongItems.length) {
        title.textContent = "全部拼写正确";
        list.innerHTML = `<div class="ca-all-right">本组拼写全部正确。</div>`;
        if ($("btnCaMarkAllWeak")) $("btnCaMarkAllWeak").classList.add("hidden");
        if ($("btnCaRetryWrong")) $("btnCaRetryWrong").classList.add("hidden");
        box.classList.remove("hidden");
        return;
      }
      title.textContent = `本次错词 / 漏填 (${wrongItems.length})`;
      if ($("btnCaMarkAllWeak")) $("btnCaMarkAllWeak").classList.remove("hidden");
      if ($("btnCaRetryWrong")) $("btnCaRetryWrong").classList.remove("hidden");
      list.innerHTML = wrongItems
        .map((it) => {
          const diff = it.userVal ? buildSpellingDiffHtml(it.userVal, it.ans) : null;
          return `
          <div class="ca-wrong-row" data-ca-jump="${it.idx}">
            <div class="ca-wrong-top">
              <div class="ca-wrong-words">
                <span class="ca-wrong-num">#${it.idx + 1}</span>
                ${diff ? `<span class="ca-diff-inline">${diff.typedHtml}</span><span class="ca-wrong-arrow">→</span><span class="ca-diff-inline">${diff.ansHtml}</span>` : `<span class="ca-wrong-empty">${it.revealed ? "看过答案 →" : "未填 →"}</span><strong class="ca-wrong-ans">${escapeHtml(it.ans)}</strong>`}
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-ca-speak="${escapeHtml(it.ans)}" title="听英音">${SF.speaker}</button>
            </div>
            ${it.wObj && it.wObj.cn ? `<div class="ca-wrong-cn">${escapeHtml((it.wObj.pos ? it.wObj.pos + " " : "") + it.wObj.cn)}</div>` : ""}
            ${it.wObj && it.wObj.tip ? `<div class="ca-wrong-tip">${escapeHtml(it.wObj.tip)}</div>` : ""}
          </div>
        `;
        })
        .join("");
      box.classList.remove("hidden");
    }

    $("passageContent").addEventListener("focusin", (e) => {
      const inp = e.target.closest(".cloze-input");
      if (inp && clozeMode) focusClozeBlank(inp, true);
    });
    $("passageContent").addEventListener("input", (e) => {
      const inp = e.target.closest(".cloze-input");
      if (inp && clozeMode) {
        clozeActiveInput = inp;
        if (inp.dataset.revealed !== "1") {
          inp.classList.remove("correct", "wrong");
        }
        updateClozeProgressPill();
        renderLiveClozeSlots(inp);
        renderBlankDiffBox(inp);
      }
    });

    function revealSingleClozeBlank(inp) {
      const target = inp || clozeActiveInput || document.querySelector("#passageContent .cloze-input");
      if (!target) return;
      const ans = String(target.dataset.ans || "").trim();
      if (!ans) return;
      const typed = target.value.trim();
      const alreadyRight = typed.toLowerCase() === ans.toLowerCase() && target.dataset.revealed !== "1";
      if (alreadyRight) {
        target.classList.remove("wrong", "revealed");
        target.classList.add("correct");
        renderLiveClozeSlots(target);
        renderBlankDiffBox(target);
        speakText(ans);
        target.focus();
        showToast(`拼写正确：${ans}`);
        return;
      }
      // Preserve what the user typed BEFORE filling answer so we can show letter-by-letter diff!
      if (target.dataset.revealed !== "1") {
        target.dataset.prevTyped = typed;
      }
      target.value = ans;
      target.dataset.revealed = "1";
      target.classList.remove("correct", "wrong");
      target.classList.add("revealed");
      updateClozeProgressPill();
      renderLiveClozeSlots(target);
      renderBlankDiffBox(target);
      speakText(ans);
      target.focus();
      showToast(typed ? `已标出「${typed}」与「${ans}」的逐字母差异（本空不计分）` : `已显示本空答案「${ans}」（本空不计分）`);
    }

    function resetSingleClozeBlank(inp) {
      const target = inp || clozeActiveInput || document.querySelector("#passageContent .cloze-input");
      if (!target) return;
      target.value = "";
      delete target.dataset.revealed;
      delete target.dataset.prevTyped;
      target.classList.remove("correct", "wrong", "revealed");
      updateClozeProgressPill();
      renderLiveClozeSlots(target);
      renderBlankDiffBox(target);
      target.focus();
      showToast("已清空当前空，可以独立重默这一词");
    }

    if ($("btnCaSpeak")) {
      $("btnCaSpeak").addEventListener("click", () => {
        const target = clozeActiveInput || document.querySelector("#passageContent .cloze-input");
        if (target && target.dataset.ans) {
          speakText(target.dataset.ans);
          target.focus();
        }
      });
    }
    if ($("btnCaRevealOne")) {
      $("btnCaRevealOne").addEventListener("click", () => revealSingleClozeBlank());
    }
    if ($("btnCaResetOne")) {
      $("btnCaResetOne").addEventListener("click", () => resetSingleClozeBlank());
    }
    if ($("btnCaRetryWrong")) {
      $("btnCaRetryWrong").addEventListener("click", () => {
        const inputs = Array.from(document.querySelectorAll("#passageContent .cloze-input"));
        let cleared = 0;
        let firstCleared = null;
        inputs.forEach((inp) => {
          const isRight = inp.classList.contains("correct") && inp.dataset.revealed !== "1";
          if (!isRight) {
            inp.value = "";
            delete inp.dataset.revealed;
            delete inp.dataset.prevTyped;
            inp.classList.remove("correct", "wrong", "revealed");
            cleared++;
            if (!firstCleared) firstCleared = inp;
          }
        });
        if ($("caReviewBox")) $("caReviewBox").classList.add("hidden");
        updateClozeProgressPill();
        if (firstCleared) {
          focusClozeBlank(firstCleared, false);
          firstCleared.focus();
          showToast(`已清空 ${cleared} 个错词空，已拼对的词已保留`);
        }
      });
    }
    if ($("btnRevealOneCloze")) {
      $("btnRevealOneCloze").addEventListener("click", () => revealSingleClozeBlank());
    }
    if ($("btnResetCloze")) {
      $("btnResetCloze").addEventListener("click", () => {
        if (!clozeMode) return;
        renderPassage();
        if ($("caReviewBox")) $("caReviewBox").classList.add("hidden");
        $("clozeScore").textContent = "已清空，请独立默写后点核对";
        const firstInp = document.querySelector("#passageContent .cloze-input");
        focusClozeBlank(firstInp, false);
        if (firstInp) firstInp.focus();
      });
    }
    if ($("btnCaMarkAllWeak")) {
      $("btnCaMarkAllWeak").addEventListener("click", () => {
        if (!clozeLastWrongWords.length) return;
        clozeLastWrongWords.forEach((w) => markWordWeak(w, { fromQuiz: true, silent: true }));
        showToast(`已将 ${clozeLastWrongWords.length} 个错词标为不熟，加入闪卡与明日复现队列`);
      });
    }
    if ($("caReviewList")) {
      $("caReviewList").addEventListener("click", (e) => {
        const sp = e.target.closest("[data-ca-speak]");
        if (sp) {
          e.stopPropagation();
          speakText(sp.dataset.caSpeak);
          return;
        }
        const row = e.target.closest("[data-ca-jump]");
        if (row) {
          const all = Array.from(document.querySelectorAll("#passageContent .cloze-input"));
          const target = all[Number(row.dataset.caJump)];
          if (target) {
            target.focus();
            target.select();
          }
        }
      });
    }

    // Cloze mode keyboard flow: Enter moves to next input; Alt replays British audio; Enter on last checks answers
    $("passageContent").addEventListener("keydown", (e) => {
      const inp = e.target.closest(".cloze-input");
      if (!inp) return;
      if (e.key === "Alt") {
        e.preventDefault();
        if (inp.dataset.ans) speakText(inp.dataset.ans);
        return;
      }
      if (!e.isComposing && e.key === "Enter") {
        e.preventDefault();
        const all = Array.from(document.querySelectorAll("#passageContent .cloze-input"));
        const i = all.indexOf(inp);
        if (i >= 0 && i < all.length - 1) {
          all[i + 1].focus();
          all[i + 1].select();
        } else {
          $("btnCheckCloze").click();
        }
      }
    });

    // Passage controls: Inline paragraph-by-paragraph bilingual translation & Core Word Drawer shortcut
    $("btnToggleTrans").addEventListener("click", () => {
      transMode = !transMode;
      $("btnToggleTrans").classList.toggle("active-toggle", transMode);
      syncInlineTranslations();
      const day = getCurrentDay();
      const hasParas = day && Array.isArray(day.translationParagraphs) && day.translationParagraphs.length > 0;
      if ($("translationBox")) {
        $("translationBox").classList.toggle("hidden", !(transMode && !hasParas));
      }
      showToast(transMode ? "已开启逐段双语对照译文" : "已收起双语译文");
    });

    if ($("btnJumpCoreList")) {
      $("btnJumpCoreList").addEventListener("click", () => {
        const drawer = $("coreWordDrawer");
        if (!drawer) return;
        drawer.open = true;
        smartScrollToEl(drawer, 14);
      });
    }

    $("btnReadPassage").addEventListener("click", () => {
      if (passageReading) {
        stopSpeaking();
        showToast("已停止朗读");
        return;
      }
      const day = getCurrentDay();
      const plain = (day.passageParagraphs || []).join(" ").replace(/\*\*/g, "");
      speakPassageSentences(plain, 0.92);
      showToast("正在英音朗读本篇串文，再点一次可停止");
    });

    if ($("btnToggleClozeHints")) {
      $("btnToggleClozeHints").addEventListener("click", () => {
        clozeShowHints = !clozeShowHints;
        $("btnToggleClozeHints").classList.toggle("active-toggle", clozeShowHints);
        document.querySelectorAll("#passageContent .cloze-hint").forEach((el) => {
          el.classList.toggle("hidden", !clozeShowHints);
        });
        showToast(clozeShowHints ? "已显示词旁中文提示" : "已隐藏词旁中文提示");
      });
    }

    $("btnClearPassageHl").addEventListener("click", () => {
      const day = getCurrentDay();
      if (!day) return;
      delete state.passageHighlights[day.id];
      saveState();
      renderPassage();
      showToast("已清除本篇手动高亮");
    });

    $("btnToggleCloze").addEventListener("click", () => {
      stopSpeaking();
      clozeMode = !clozeMode;
      $("btnToggleCloze").classList.toggle("active-toggle", clozeMode);
      $("clozeBar").classList.toggle("hidden", !clozeMode);
      $("clozeScore").textContent = "填写后点击核对";
      syncClozeAssistVisibility();
      renderPassage();
      if (clozeMode) {
        if ($("caReviewBox")) $("caReviewBox").classList.add("hidden");
        const firstInp = document.querySelector("#passageContent .cloze-input");
        focusClozeBlank(firstInp, false);
        if (firstInp) setTimeout(() => {
          if (firstInp.isConnected && $("tab-daily").classList.contains("active") && !topModal()) firstInp.focus();
        }, 60);
      }
    });

    $("clozeScope").addEventListener("change", () => {
      if (clozeMode) {
        renderPassage();
        if ($("caReviewBox")) $("caReviewBox").classList.add("hidden");
        focusClozeBlank(document.querySelector("#passageContent .cloze-input"), false);
      }
    });

    $("btnCheckCloze").addEventListener("click", () => {
      const inputs = Array.from(document.querySelectorAll("#passageContent .cloze-input"));
      const day = getCurrentDay();
      let correct = 0;
      let revealedCount = 0;
      const wrongItems = [];
      inputs.forEach((inp, idx) => {
        const userVal = inp.value.trim();
        const ans = inp.dataset.ans.trim();
        const wasRevealed = inp.dataset.revealed === "1";
        inp.classList.remove("correct", "wrong", "revealed");
        if (wasRevealed) {
          revealedCount++;
          inp.classList.add("revealed");
          wrongItems.push({ idx, userVal: inp.dataset.prevTyped || "", ans, revealed: true, wObj: findWordObjInDay(day, ans) });
        } else if (userVal.toLowerCase() === ans.toLowerCase()) {
          inp.classList.add("correct");
          correct++;
        } else {
          inp.classList.add("wrong");
          wrongItems.push({ idx, userVal, ans, wObj: findWordObjInDay(day, ans) });
        }
      });
      renderClozeWrongReview(wrongItems);
      if (clozeActiveInput) renderBlankDiffBox(clozeActiveInput);
      const pass = inputs.length > 0 && correct / inputs.length >= 0.8;
      const revSuffix = revealedCount > 0 ? `（含看答案 ${revealedCount} 空不计分）` : "";
      $("clozeScore").textContent = `独立拼对：${correct} / ${inputs.length}${revSuffix}${pass ? " · 已达标" : inputs.length ? ` · 需独立拼对 ≥ ${Math.ceil(inputs.length * 0.8)} 个才算通关` : ""}`;
      const active = getActiveSequentialDay();
      if (active && active.id === currentDayId && inputs.length) {
        if (!state.clozeBest || typeof state.clozeBest !== "object") state.clozeBest = {};
        const prev = String(state.clozeBest[active.id] || "0/1").split("/").map(Number);
        if (!prev[1] || correct / inputs.length >= prev[0] / prev[1]) state.clozeBest[active.id] = `${correct}/${inputs.length}`;
        if (pass) setStepDone("2", true, `独立拼写达标 ${correct}/${inputs.length}`);
        else saveState();
      }
    });

    $("btnRevealCloze").addEventListener("click", () => {
      let count = 0;
      document.querySelectorAll("#passageContent .cloze-input").forEach((inp) => {
        if (inp.value.trim().toLowerCase() !== inp.dataset.ans.trim().toLowerCase()) {
          inp.value = inp.dataset.ans;
          inp.dataset.revealed = "1";
          inp.classList.remove("wrong", "correct");
          inp.classList.add("revealed");
          count++;
        }
      });
      updateClozeProgressPill();
      showToast(count ? `已显示剩余 ${count} 空答案（这些空不计入通关分，点「重做」可清零重默）` : "全部已填正确");
    });

    // Word inspector buttons
    $("btnInspSpeak").addEventListener("click", () => {
      if (currentInspectedWord) speakText(currentInspectedWord.word);
    });

    if ($("btnInspWeak")) {
      $("btnInspWeak").addEventListener("click", () => {
        if (currentInspectedWord) markWordWeak(currentInspectedWord);
      });
    }
    if ($("btnInspMaster")) {
      $("btnInspMaster").addEventListener("click", () => {
        if (currentInspectedWord) markWordMastered(currentInspectedWord);
      });
    }

    $("btnInspSave").addEventListener("click", () => {
      if (!currentInspectedWord) return;
      const customNote = $("inspNoteInput").value.trim();
      const synList = Array.isArray(currentInspectedWord.synonyms)
        ? currentInspectedWord.synonyms.map((s) => (typeof s === "string" ? s : s.en)).filter(Boolean)
        : [];
      const synSummary = Array.isArray(currentInspectedWord.synonyms) && currentInspectedWord.synonyms.length
        ? "同义替换：" + currentInspectedWord.synonyms.map((s) => (typeof s === "string" ? s : `${s.en}${s.cn ? "(" + s.cn + ")" : ""}`)).join(" / ")
        : "";
      const autoNote = [synSummary, currentInspectedWord.tip || ""].filter(Boolean).join(" · ");
      addWordToVocabBook({
        word: currentInspectedWord.word,
        phonetic: currentInspectedWord.phonetic || "",
        meaning: `${currentInspectedWord.pos ? currentInspectedWord.pos + " " : ""}${currentInspectedWord.cn}`,
        category: currentInspectedWord.category,
        synonyms: synList,
        enDef: currentInspectedWord.enDef || "",
        example: currentInspectedWord.example || "",
        note: customNote || autoNote,
        autoEnrich: false
      });
      $("btnInspSave").textContent = "✓ 已在生词本";
    });

    const occBoxEl = $("inspOccBox");
    if (occBoxEl) {
      occBoxEl.addEventListener("click", (e) => {
        const dayBtn = e.target.closest("[data-occ-day]");
        if (dayBtn) {
          selectDay(dayBtn.dataset.occDay);
          goTab("daily");
          return;
        }
        const prBtn = e.target.closest("[data-occ-practice]");
        if (prBtn) {
          const rec = state.practiceRecords.find((r) => r.id === prBtn.dataset.occPractice);
          $("prArchiveSearch").value = "";
          if (rec && (rec.type === "listening" || rec.type === "reading")) {
            currentPracticeMode = rec.type;
            syncPracticeModeUI();
            renderPracticeRecords();
          }
          goTab("practice");
          setTimeout(() => {
            const target = document.querySelector(`[data-pr-id="${CSS.escape(prBtn.dataset.occPractice)}"]`);
            if (target) smartScrollToEl(target.closest(".record-card") || target, 16);
          }, 80);
        }
      });
    }

    const synBoxEl = $("inspSynBox");
    if (synBoxEl) {
      synBoxEl.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-speak-phrase]");
        if (!chip) return;
        const phrase = (chip.dataset.speakPhrase || "").split("/")[0].trim();
        if (phrase) speakText(phrase);
      });
    }

    const exSpeakBtn = $("btnInspExSpeak");
    if (exSpeakBtn) {
      exSpeakBtn.addEventListener("click", () => {
        if (currentInspectedWord && currentInspectedWord.example) {
          speakText(currentInspectedWord.example, 0.92);
        }
      });
    }

    $("btnSaveInspNote").addEventListener("click", () => {
      if (!currentInspectedWord) return;
      state.wordNotes[currentInspectedWord.word.toLowerCase()] = $("inspNoteInput").value.trim();
      saveState("notes");
      showToast("记忆笔记已保存");
    });

    // Quick add word + 1-click Auto-Lookup
    function bindWordLookup(prefix, buttonId) {
      const word = $(prefix + "Word"), meaning = $(prefix + "Meaning"), note = $(prefix + "Note");
      const btn = $(buttonId);
      let revision = 0;
      const reset = () => { btn.disabled = false; btn.textContent = "自动查词"; };
      for (const input of [word, meaning, note]) {
        input.addEventListener("input", () => { revision++; if (btn.disabled) reset(); });
      }
      btn.addEventListener("click", async () => {
        const term = word.value.trim();
        if (!term) return showToast("请先输入英文单词");
        const request = ++revision;
        btn.disabled = true;
        btn.textContent = "查词中…";
        const res = await lookupWordOnline(term).catch(() => null);
        if (request !== revision) return;
        reset();
        if (word.value.trim() !== term) return;
        if (!res) return showToast(`未能在线查到「${term}」，可手动填写`);
        meaning.value = `${res.pos ? res.pos + " " : ""}${res.cn || ""}`.trim();
        if (!note.value.trim() && res.noteText) note.value = res.noteText;
        showToast(`已查到「${term}」的释义与同义词`);
      });
    }
    bindWordLookup("quick", "btnQuickLookup");
    $("quickWord").addEventListener("keydown", (e) => {
      if (!e.isComposing && e.key === "Enter") { e.preventDefault(); $("btnQuickAddWord").click(); }
    });

    $("btnQuickAddWord").addEventListener("click", () => {
      const w = $("quickWord").value.trim();
      if (!w) {
        showToast("请先输入英文单词");
        return;
      }
      addWordToVocabBook({
        word: w,
        meaning: $("quickMeaning").value.trim(),
        category: $("quickCategory").value,
        note: $("quickNote").value.trim(),
        autoEnrich: true
      });
      $("quickWord").value = "";
      $("quickMeaning").value = "";
      $("quickNote").value = "";
    });

    // Core word list filter & click
    $("coreFilterPills").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      $("coreFilterPills").querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      currentCoreFilter = pill.dataset.cat;
      renderCoreWordList();
    });

    $("coreWordSearch").addEventListener("input", renderCoreWordList);

    $("coreWordList").addEventListener("click", (e) => {
      const speakBtn = e.target.closest("[data-quick-speak]");
      if (speakBtn) {
        e.stopPropagation();
        speakText(speakBtn.dataset.quickSpeak);
        return;
      }
      const starBtn = e.target.closest("[data-quick-star]");
      if (starBtn) {
        e.stopPropagation();
        const day = getCurrentDay();
        const wObj = findWordObjInDay(day, starBtn.dataset.quickStar);
        if (wObj) {
          addWordToVocabBook({
            word: wObj.word,
            meaning: `${wObj.pos ? wObj.pos + " " : ""}${wObj.cn}`,
            category: wObj.category,
            note: wObj.tip || ""
          });
        }
        return;
      }
      const row = e.target.closest("[data-inspect-word]");
      if (row) {
        document.querySelectorAll("#coreWordList .core-word-row.active-row").forEach((r) => r.classList.remove("active-row"));
        row.classList.add("active-row");
        inspectWord(row.dataset.inspectWord);
        const inspCard = $("wordInspector");
        if (window.innerWidth <= 980) {
          if (inspCard) {
            inspCard.classList.add("mobile-insp-sheet");
            inspCard.scrollTop = 0;
          }
        } else {
          const paneRight = $("paneRight") || document.querySelector(".pane-right");
          if (paneRight) paneRight.scrollTop = 0;
          if (inspCard || $("wordInspector")) (inspCard || $("wordInspector")).scrollTop = 0;
          if (inspCard) {
            inspCard.classList.remove("insp-flash");
            void inspCard.offsetWidth;
            inspCard.classList.add("insp-flash");
          }
        }
      }
    });

    // TAB 2: Vocab Book + 1-click Auto-Lookup
    bindWordLookup("vb", "btnVbLookup");
    $("vbWord").addEventListener("keydown", (e) => {
      if (!e.isComposing && e.key === "Enter") { e.preventDefault(); $("btnAddVocab").click(); }
    });

    $("btnAddVocab").addEventListener("click", () => {
      const word = $("vbWord").value.trim();
      if (!word) return showToast("请输入英文单词");
      addWordToVocabBook({
        word,
        meaning: $("vbMeaning").value.trim(),
        category: $("vbCategory").value,
        note: $("vbNote").value.trim(),
        autoEnrich: true
      });
      $("vbWord").value = "";
      $("vbMeaning").value = "";
      $("vbNote").value = "";
    });

    let searchFrame;
    $("vbSearch").addEventListener("input", () => {
      cancelAnimationFrame(searchFrame);
      searchFrame = requestAnimationFrame(renderVocabBook);
    });
    $("prArchiveSearch").addEventListener("input", filterArchive);
    $("vbFilterCat").addEventListener("change", renderVocabBook);
    $("vbFilterStatus").addEventListener("change", renderVocabBook);

    $("btnToggleHideCn").addEventListener("click", () => {
      hideVocabCn = !hideVocabCn;
      $("btnToggleHideCn").classList.toggle("active-toggle", hideVocabCn);
      renderVocabBook();
    });

    $("btnStartVocabQuiz").addEventListener("click", startVocabQuiz);
    $("btnCloseQuiz").addEventListener("click", () => $("vocabQuizBox").classList.add("hidden"));

    $("btnCopyUnmastered").addEventListener("click", () => {
      const list = state.vocabBook.filter((v) => !v.mastered);
      if (!list.length) return showToast("当前没有未掌握的生词");
      const text = "这是我最近不会/未掌握的雅思生词，请帮我编进明天的情景串文里复习：\n" +
        list.map((v) => `- ${v.word}: ${v.meaning}${v.note ? ` (${v.note})` : ""}`).join("\n");
      navigator.clipboard.writeText(text).then(
        () => showToast(`已复制 ${list.length} 个未掌握生词，可直接粘贴发送`),
        () => showToast("复制失败，请手动查看生词本")
      );
    });

    $("vocabList").addEventListener("click", (e) => {
      const spk = e.target.closest("[data-vb-speak]");
      if (spk) return speakText(spk.dataset.vbSpeak);

      const enr = e.target.closest("[data-vb-enrich]");
      if (enr) {
        enr.disabled = true;
        enr.textContent = "补全中…";
        enrichVocabById(enr.dataset.vbEnrich, false).finally(() => {
          enr.disabled = false;
          enr.textContent = "自动补全";
        });
        return;
      }

      const dayChip = e.target.closest("[data-occ-day]");
      if (dayChip) {
        selectDay(dayChip.dataset.occDay);
        goTab("daily");
        return;
      }

      const prChip = e.target.closest("[data-occ-practice]");
      if (prChip) {
        const rec = state.practiceRecords.find((r) => r.id === prChip.dataset.occPractice);
        $("prArchiveSearch").value = "";
        if (rec && (rec.type === "listening" || rec.type === "reading")) {
          currentPracticeMode = rec.type;
          syncPracticeModeUI();
          renderPracticeRecords();
        }
        goTab("practice");
        setTimeout(() => {
          const target = document.querySelector(`[data-pr-id="${CSS.escape(prChip.dataset.occPractice)}"]`);
          if (target) smartScrollToEl(target.closest(".record-card") || target, 16);
        }, 80);
        return;
      }

      const tog = e.target.closest("[data-vb-toggle]");
      if (tog) {
        const item = state.vocabBook.find((v) => v.id === tog.dataset.vbToggle);
        if (item) {
          item.mastered = !item.mastered;
          saveState("vocab");
          if ($("vbFilterStatus").value === "all") {
            tog.closest(".vocab-card").classList.toggle("mastered", item.mastered);
            tog.textContent = item.mastered ? "标为未掌握" : "✓ 已掌握";
            updateVocabStats();
          } else renderVocabBook();
          updateBadges();
        }
        return;
      }

      const edt = e.target.closest("[data-vb-edit]");
      if (edt) {
        const item = state.vocabBook.find((v) => v.id === edt.dataset.vbEdit);
        if (!item) return;
        const newMeaning = prompt(`修改「${item.word}」的中文翻译：`, item.meaning);
        if (newMeaning !== null) {
          item.meaning = newMeaning.trim() || item.meaning;
          const newNote = prompt(`修改「${item.word}」的备注/同义词：`, item.note || "");
          if (newNote !== null) item.note = newNote.trim();
          saveState("vocab");
          renderVocabBook();
        }
        return;
      }

      const del = e.target.closest("[data-vb-del]");
      if (del) {
        state.vocabBook = state.vocabBook.filter((v) => v.id !== del.dataset.vbDel);
        saveState("vocab");
        renderVocabBook();
        renderCoreWordList();
        refreshSavedWordHighlights();
        updateBadges();
      }
    });

    // Batch import vocab modal
    $("btnOpenBatchVocab").addEventListener("click", () => openModal("modalBatchVocab"));
    $("btnConfirmBatchVocab").addEventListener("click", () => {
      const raw = $("batchVocabText").value.trim();
      if (!raw) return showToast("请先粘贴生词列表");
      const cat = $("batchVocabCat").value;
      const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
      let count = 0;
      lines.forEach((line) => {
        const parts = line.split(/\s*[-:：\t]\s*/);
        let word = parts[0] || "";
        let meaning = parts[1] || "";
        let note = parts.slice(2).join(" - ");
        if (!meaning && line.includes(" ")) {
          const idx = line.search(/[\u4e00-\u9fa5]/);
          if (idx > 0) {
            word = line.slice(0, idx).trim();
            meaning = line.slice(idx).trim();
          }
        }
        if (word) {
          addWordToVocabBook({ word, meaning, category: cat, note });
          count++;
        }
      });
      $("batchVocabText").value = "";
      closeAllModals();
      showToast(`已导入 ${count} 个生词`);
    });

    // TAB 3: Separated Listening & Reading Workspaces
    $("prDate").value = todayStr();

    function updatePrLiveScorePreview() {
      const el = $("prLiveScorePreview");
      if (!el) return;
      const c = Number($("prCorrect") ? $("prCorrect").value : "");
      const t = Number($("prTotal") ? $("prTotal").value : "");
      if ($("prCorrect") && $("prCorrect").value !== "" && t > 0 && c >= 0 && c <= t) {
        const pct = Math.round((c / t) * 100);
        const est = estimatePracticeBand([{ correct: c, total: t }], currentPracticeMode);
        el.textContent = `首做 ${c}/${t} (${pct}%) · 约 ${est} 分`;
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    }
    if ($("prCorrect")) $("prCorrect").addEventListener("input", updatePrLiveScorePreview);
    if ($("prTotal")) $("prTotal").addEventListener("input", updatePrLiveScorePreview);

    function switchPracticeWorkspace(mode, forcePrefill = false) {
      if (mode !== currentPracticeMode) $("prArchiveSearch").value = "";
      const m = mode === "reading" ? "reading" : "listening";
      const changed = currentPracticeMode !== m;
      currentPracticeMode = m;
      const isEditing = !!($("prEditId") && $("prEditId").value);
      if ((changed || forcePrefill) && !isEditing) {
        const plan = getCambridgePlanForDay(getActiveDaySeqNumber(), m);
        if ($("prSource")) $("prSource").value = plan.src;
        if ($("prTotal")) $("prTotal").value = String(plan.total);
        if (changed && window.IELTSPracticeReader) window.IELTSPracticeReader.reset();
      }
      syncPracticeModeUI();
      renderPracticeRecords();
    }

    if ($("practiceModeSwitch")) {
      $("practiceModeSwitch").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pr-mode]");
        if (!btn) return;
        switchPracticeWorkspace(btn.dataset.prMode, true);
      });
    }
    if ($("prType")) {
      $("prType").addEventListener("change", () => {
        const v = $("prType").value;
        if (v === "listening" || v === "reading") {
          switchPracticeWorkspace(v, false);
        }
      });
    }
    if ($("prQuickParts")) {
      $("prQuickParts").addEventListener("click", (e) => {
        const pill = e.target.closest("[data-quick-src]");
        if (!pill) return;
        $("prEditId").value = "";
        if ($("btnCancelPracticeEdit")) $("btnCancelPracticeEdit").classList.add("hidden");
        if ($("prSource")) $("prSource").value = pill.dataset.quickSrc;
        if ($("prTotal")) $("prTotal").value = pill.dataset.quickTotal || (currentPracticeMode === "listening" ? "10" : "13");
        if ($("prCorrect")) $("prCorrect").value = "";
        if ($("prMinutes")) {
          $("prMinutes").value = "";
          $("prMinutes").placeholder = `如 ${pill.dataset.quickMin || "8"}`;
        }
        if ($("prExcerpt")) $("prExcerpt").value = "";
        if ($("prQuestions")) $("prQuestions").value = "";
        if ($("prMyAnswers")) $("prMyAnswers").value = "";
        if ($("prStdAnswers")) $("prStdAnswers").value = "";
        if ($("prNotes")) $("prNotes").value = "";
        if ($("prSynonyms")) $("prSynonyms").value = "";
        updateAnswerDiffPreview();
        if ($("prErrDrawer")) $("prErrDrawer").open = false;
        if (window.IELTSPracticeReader) window.IELTSPracticeReader.reset();
        updatePrLiveScorePreview();
        syncPracticeModeUI();
        if ($("prCorrect")) $("prCorrect").focus();
      });
    }
    if ($("btnToggleSchedule") && $("prScheduleDrawer")) {
      const setScheduleToggleUi = (open) => {
        const btn = $("btnToggleSchedule");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        const lbl = btn.querySelector(".pr-sched-toggle-lbl");
        if (lbl) lbl.textContent = open ? "收起排期" : "排期预览";
      };
      $("btnToggleSchedule").addEventListener("click", () => {
        const open = !$("prScheduleDrawer").classList.toggle("hidden");
        setScheduleToggleUi(open);
      });
      $("prScheduleDrawer").addEventListener("click", (e) => {
        const row = e.target.closest("[data-apply-sched]");
        if (!row) return;
        if ($("prSource")) $("prSource").value = row.dataset.applySched;
        if ($("prTotal")) $("prTotal").value = row.dataset.applyTotal || (currentPracticeMode === "listening" ? "10" : "13");
        $("prScheduleDrawer").classList.add("hidden");
        setScheduleToggleUi(false);
        syncPracticeModeUI();
        showToast(`已切换到：${row.dataset.applySched}`);
      });
    }

    ["prMyAnswers", "prStdAnswers"].forEach((id) => {
      if ($(id)) $(id).addEventListener("input", updateAnswerDiffPreview);
    });

    async function handleAnswerShotFile(file) {
      if (!file || !/^image\//i.test(file.type || "")) {
        return showToast("请选择或粘贴图片格式的答案截图");
      }
      const revision = ++shotRevision;
      try {
        const compressed = await compressAnswerScreenshot(file);
        if (revision !== shotRevision) return;
        setPracticeAnswerShot(compressed);
        if ($("prErrDrawer")) $("prErrDrawer").open = true;
        showToast("已附加答案截图，点缩略图可放大或点「识别图中答案」");
      } catch (e) {
        if (revision === shotRevision) showToast("图片读取失败，请重试");
      }
    }

    if ($("prAnsShotDrop") && $("prAnsShotFile")) {
      $("prAnsShotDrop").addEventListener("click", () => $("prAnsShotFile").click());
      $("prAnsShotDrop").addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          $("prAnsShotFile").click();
        }
      });
      $("prAnsShotDrop").addEventListener("dragover", (e) => {
        e.preventDefault();
        $("prAnsShotDrop").classList.add("is-dragover");
      });
      $("prAnsShotDrop").addEventListener("dragleave", () => {
        $("prAnsShotDrop").classList.remove("is-dragover");
      });
      $("prAnsShotDrop").addEventListener("drop", (e) => {
        e.preventDefault();
        $("prAnsShotDrop").classList.remove("is-dragover");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleAnswerShotFile(f);
      });
      $("prAnsShotFile").addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) handleAnswerShotFile(f);
      });
    }

    if ($("btnPrShotReplace") && $("prAnsShotFile")) {
      $("btnPrShotReplace").addEventListener("click", () => $("prAnsShotFile").click());
    }
    if ($("btnPrShotRemove")) {
      $("btnPrShotRemove").addEventListener("click", () => {
        setPracticeAnswerShot("");
        showToast("已移除答案截图");
      });
    }
    if ($("btnPrShotZoom")) {
      $("btnPrShotZoom").addEventListener("click", () => {
        const srcTitle = ($("prSource") && $("prSource").value.trim()) || "答案核对截图";
        openImageLightbox(currentAnswerShot, `${srcTitle} · 答案截图`);
      });
    }
    if ($("btnPrShotZoomImg")) {
      $("btnPrShotZoomImg").addEventListener("click", () => {
        const srcTitle = ($("prSource") && $("prSource").value.trim()) || "答案核对截图";
        openImageLightbox(currentAnswerShot, `${srcTitle} · 答案截图`);
      });
    }
    if ($("btnPrOcrShot")) {
      $("btnPrOcrShot").addEventListener("click", runAnswerShotOcr);
    }
    if ($("prOcrResultBox")) {
      $("prOcrResultBox").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-ocr-apply]");
        if (!btn) return;
        const mode = btn.dataset.ocrApply;
        const colA = $("prOcrResultBox").dataset.colA || "";
        const colB = $("prOcrResultBox").dataset.colB || "";
        if (mode === "normal") {
          if ($("prMyAnswers")) $("prMyAnswers").value = colA;
          if ($("prStdAnswers")) $("prStdAnswers").value = colB;
          updateAnswerDiffPreview();
          showToast("已填入我的答案与标准答案（如有错字可直接修改）");
        } else if (mode === "swap") {
          if ($("prMyAnswers")) $("prMyAnswers").value = colB;
          if ($("prStdAnswers")) $("prStdAnswers").value = colA;
          updateAnswerDiffPreview();
          showToast("已对调填入我的答案与标准答案");
        } else if (mode === "mine") {
          if ($("prMyAnswers")) $("prMyAnswers").value = colA;
          updateAnswerDiffPreview();
          showToast("已填入我的答案");
        } else if (mode === "std") {
          if ($("prStdAnswers")) $("prStdAnswers").value = colA;
          updateAnswerDiffPreview();
          showToast("已填入标准答案");
        }
      });
    }

    // Intercept Cmd+V image paste anywhere inside Practice tab (plain text paste untouched)
    document.addEventListener("paste", (e) => {
      const prPanel = $("tab-practice");
      if (!prPanel || !prPanel.classList.contains("active")) return;
      if (document.querySelector(".modal-backdrop:not(.hidden)")) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items || !items.length) return;
      for (const item of items) {
        if (item.kind === "file" && /^image\//i.test(item.type || "")) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            handleAnswerShotFile(blob);
            return;
          }
        }
      }
    });

    if ($("prAnsDiffBox")) {
      $("prAnsDiffBox").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-sync-ans-score]");
        if (!btn) return;
        const [c, t] = String(btn.dataset.syncAnsScore || "").split("/");
        if ($("prCorrect") && c !== undefined) $("prCorrect").value = c;
        if ($("prTotal") && t) $("prTotal").value = t;
        updatePrLiveScorePreview();
        showToast(`已同步成绩：做对 ${c} / ${t} 题`);
      });
    }

    $("btnSavePractice").addEventListener("click", () => {
      const source = $("prSource").value.trim();
      if (!source) return showToast("请填写篇目名称（如：剑10 Test 1 Part 1）");

      const total = Number($("prTotal").value || (currentPracticeMode === "listening" ? 10 : 13));
      const correct = $("prCorrect").value;
      if (!Number.isInteger(total) || total < 1 || total > 40 || $("prCorrect").validity.badInput ||
          (correct !== "" && !hasPracticeScore({ correct, total }))) {
        return showToast("总题数为 1–40，做对题数应为 0 至总题数之间的整数");
      }
      const editId = $("prEditId").value;
      let savedTrans = window.IELTSPracticeReader ? window.IELTSPracticeReader.getTranslations() : null;
      let savedQTrans = window.IELTSPracticeReader && window.IELTSPracticeReader.getQuestionTranslations
        ? window.IELTSPracticeReader.getQuestionTranslations()
        : null;
      let excerptVal = $("prExcerpt").value.trim();
      let questionsVal = ($("prQuestions") && $("prQuestions").value.trim()) || "";
      if (!savedTrans && excerptVal && window.IELTSPracticeReader && window.IELTSPracticeReader.cleanText) {
        const pAuto = window.IELTSPracticeReader.cleanText(excerptVal);
        if (pAuto && pAuto.hasBilingual) {
          excerptVal = pAuto.text;
          savedTrans = pAuto.translations;
        }
      }
      if (!savedQTrans && questionsVal && window.IELTSPracticeReader && window.IELTSPracticeReader.cleanQuestions) {
        const qAuto = window.IELTSPracticeReader.cleanQuestions(questionsVal);
        if (qAuto && qAuto.hasBilingual) {
          questionsVal = qAuto.text;
          savedQTrans = qAuto.translations;
        }
      }
      const payload = {
        id: editId || "pr-" + Date.now(),
        type: currentPracticeMode,
        date: $("prDate").value || todayStr(),
        source,
        correct: $("prCorrect").value,
        total: $("prTotal").value || (currentPracticeMode === "listening" ? 10 : 13),
        minutes: $("prMinutes").value,
        synonyms: $("prSynonyms").value.trim(),
        notes: $("prNotes").value.trim(),
        excerpt: excerptVal,
        questions: questionsVal,
        myAnswers: ($("prMyAnswers") && $("prMyAnswers").value.trim()) || "",
        stdAnswers: ($("prStdAnswers") && $("prStdAnswers").value.trim()) || "",
        answerShot: currentAnswerShot || ""
      };
      if (Array.isArray(savedTrans) && savedTrans.length) {
        payload.translations = savedTrans;
      }
      if (Array.isArray(savedQTrans) && savedQTrans.length) {
        payload.questionTranslations = savedQTrans;
      }

      const normStr = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
      let mergedDuplicate = false;
      let savedRecordId = payload.id;

      if (editId) {
        const idx = state.practiceRecords.findIndex((r) => r.id === editId);
        if (idx >= 0) {
          if (state.practiceRecords[idx].excerpt === payload.excerpt) {
            if (state.practiceRecords[idx].excerptHtml) payload.excerptHtml = state.practiceRecords[idx].excerptHtml;
            if (!payload.translations && state.practiceRecords[idx].translations) {
              payload.translations = state.practiceRecords[idx].translations;
            }
          }
          if (state.practiceRecords[idx].questions === payload.questions && !payload.questionTranslations && state.practiceRecords[idx].questionTranslations) {
            payload.questionTranslations = state.practiceRecords[idx].questionTranslations;
          }
          state.practiceRecords[idx] = payload;
          savedRecordId = payload.id;
        }
      } else {
        const srcKey = normStr(payload.source);
        const excKey = normStr(payload.excerpt).slice(0, 260);
        const dupIdx = state.practiceRecords.findIndex((r) => {
          if (r.type !== payload.type) return false;
          if (excKey.length >= 40 && normStr(r.excerpt).slice(0, 260) === excKey) return true;
          return normStr(r.source) === srcKey && r.date === payload.date;
        });
        if (dupIdx >= 0) {
          const prev = state.practiceRecords[dupIdx];
          const nextExcerpt = payload.excerpt || prev.excerpt || "";
          const nextRec = {
            ...prev,
            ...payload,
            id: prev.id,
            correct: payload.correct !== "" ? payload.correct : prev.correct,
            total: payload.correct === "" && hasPracticeScore(prev) ? prev.total : payload.total,
            minutes: payload.minutes !== "" ? payload.minutes : prev.minutes,
            synonyms: payload.synonyms || prev.synonyms || "",
            notes: payload.notes || prev.notes || "",
            excerpt: nextExcerpt,
            questions: payload.questions || prev.questions || "",
            myAnswers: payload.myAnswers || prev.myAnswers || "",
            stdAnswers: payload.stdAnswers || prev.stdAnswers || "",
            answerShot: payload.answerShot || prev.answerShot || "",
            translations: payload.translations || prev.translations,
            questionTranslations: payload.questionTranslations || prev.questionTranslations
          };
          if (prev.excerpt === nextExcerpt && prev.excerptHtml) {
            nextRec.excerptHtml = prev.excerptHtml;
          }
          state.practiceRecords[dupIdx] = nextRec;
          savedRecordId = prev.id;
          mergedDuplicate = true;
        } else {
          state.practiceRecords.unshift(payload);
        }
      }

      saveState();
      $("prArchiveSearch").value = "";
      const stepNo = payload.type === "listening" ? "3" : "4";
      const subjectLabel = payload.type === "listening" ? "听力" : "阅读";
      const checkRes = reconcileStepByProgress(stepNo, { notifyOnComplete: true });
      if (editId || mergedDuplicate) reconcileAllStrictProgress();
      resetPracticeForm();
      renderPracticeRecords();
      updateBadges();
      if (!checkRes.justCompleted) {
        if (checkRes.progress && !checkRes.progress.complete) {
          const miss = checkRes.progress.missing && checkRes.progress.missing.length
            ? `，还差 ${checkRes.progress.missing.join("、")}`
            : "";
          const scoreHint = payload.correct === "" ? "（未填首做对题数暂不计入达标）" : "";
          showToast(
            `${mergedDuplicate ? "已更新" : "已存档"}（今日${subjectLabel}进度 ${checkRes.progress.done}/${checkRes.progress.total}${miss}）${scoreHint}`
          );
        } else {
          showToast(mergedDuplicate ? `已更新同篇${subjectLabel}存档` : `本篇${subjectLabel}已存档`);
        }
      }
      // Smoothly bring the newly archived card into view & pulse it once
      requestAnimationFrame(() => {
        const card = document.querySelector(`[data-rec-card="${CSS.escape(savedRecordId)}"]`);
        if (card) {
          card.classList.add("is-just-saved");
          smartScrollToEl(card, 16);
          setTimeout(() => card.classList.remove("is-just-saved"), 1400);
        }
      });
    });

    $("btnCancelPracticeEdit").addEventListener("click", resetPracticeForm);

    function loadRecordIntoWorkbench(rec, autoScanInline = false) {
      if (!rec) return;
      currentPracticeMode = rec.type === "reading" ? "reading" : "listening";
      $("prEditId").value = rec.id;
      $("practiceFormTitle").textContent = rec.type === "reading" ? `精读中 · ${rec.source}` : `精听中 · ${rec.source}`;
      $("prType").value = currentPracticeMode;
      $("prDate").value = rec.date || todayStr();
      $("prSource").value = rec.source || "";
      $("prCorrect").value = rec.correct ?? "";
      $("prTotal").value = rec.total ?? (currentPracticeMode === "listening" ? 10 : 13);
      $("prMinutes").value = rec.minutes ?? "";
      $("prSynonyms").value = rec.synonyms || "";
      $("prNotes").value = rec.notes || "";
      $("prExcerpt").value = rec.excerpt || "";
      if ($("prQuestions")) $("prQuestions").value = rec.questions || "";
      if ($("prMyAnswers")) $("prMyAnswers").value = rec.myAnswers || "";
      if ($("prStdAnswers")) $("prStdAnswers").value = rec.stdAnswers || "";
      setPracticeAnswerShot(rec.answerShot || "");
      updateAnswerDiffPreview();
      $("btnCancelPracticeEdit").classList.remove("hidden");
      if ($("btnSavePractice")) $("btnSavePractice").textContent = "保存修改并更新存档";
      if ($("prErrDrawer")) {
        $("prErrDrawer").open = Boolean(
          (rec.notes || "").trim() ||
          (rec.synonyms || "").trim() ||
          (rec.myAnswers || "").trim() ||
          (rec.stdAnswers || "").trim() ||
          rec.answerShot
        );
      }
      updatePrLiveScorePreview();
      syncPracticeModeUI();
      renderPracticeRecords();
      if (window.IELTSPracticeReader) {
        if (autoScanInline && (rec.excerpt || rec.questions)) {
          window.IELTSPracticeReader.scan(
            rec.excerpt || "",
            rec.translations || null,
            null,
            rec.questions || "",
            rec.questionTranslations || null,
            null
          );
        } else {
          window.IELTSPracticeReader.reset();
        }
      }
      const formCard = document.querySelector("#tab-practice .practice-form-card");
      if (formCard) smartScrollToEl(formCard, 12);
    }

    $("practiceRecordsList").addEventListener("click", (e) => {
      const shotBtn = e.target.closest("[data-pr-zoom-shot]");
      if (shotBtn) {
        const rec = state.practiceRecords.find((r) => r.id === shotBtn.dataset.prZoomShot);
        if (rec && rec.answerShot) {
          openImageLightbox(rec.answerShot, `${rec.source || "真题"} · 答案截图`);
        }
        return;
      }
      const openBtn = e.target.closest("[data-pr-open-inline]");
      if (openBtn) {
        const rec = state.practiceRecords.find((r) => r.id === openBtn.dataset.prOpenInline);
        if (rec) loadRecordIntoWorkbench(rec, true);
        return;
      }
      const expBtn = e.target.closest("[data-pr-expand]");
      if (expBtn) {
        const card = expBtn.closest(".pr-record-card");
        const box = card && card.querySelector(".record-excerpt");
        if (box) {
          const expanded = box.classList.toggle("is-expanded");
          expBtn.textContent = expanded ? "收起原文" : "展开全文";
        }
        return;
      }
      const swBtn = e.target.closest("[data-pr-switch-type]");
      if (swBtn) {
        const rec = state.practiceRecords.find((r) => r.id === swBtn.dataset.prSwitchType);
        if (!rec) return;
        const nextType = rec.type === "listening" ? "reading" : "listening";
        rec.type = nextType;
        if (rec.correct === "" || rec.correct === null || rec.correct === undefined) {
          rec.total = nextType === "listening" ? 10 : 13;
        }
        saveState();
        reconcileAllStrictProgress({ silent: true });
        renderPracticeRecords();
        syncPracticeModeUI();
        updateBadges();
        showToast(`已移至「${nextType === "listening" ? "听力工作台" : "阅读工作台"}」`);
        return;
      }
      const edt = e.target.closest("[data-pr-edit]");
      if (edt) {
        const rec = state.practiceRecords.find((r) => r.id === edt.dataset.prEdit);
        if (rec) loadRecordIntoWorkbench(rec, false);
        return;
      }
      const del = e.target.closest("[data-pr-del]");
      if (del) {
        if (!confirm("确定删除这条存档吗？")) return;
        state.practiceRecords = state.practiceRecords.filter((r) => r.id !== del.dataset.prDel);
        saveState();
        reconcileAllStrictProgress({ silent: true });
        renderPracticeRecords();
        syncPracticeModeUI();
        updateBadges();
      }
    });

    // TAB 4: Speaking
    document.querySelectorAll(".timer-presets [data-sec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clearInterval(timerInterval);
        timerInterval = null;
        timerInitial = Number(btn.dataset.sec);
        timerSeconds = timerInitial;
        updateTimerDisplay();
      });
    });

    $("btnTimerStart").addEventListener("click", () => {
      if (timerInterval) return;
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds--;
          updateTimerDisplay();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          showToast("时间到");
        }
      }, 1000);
    });

    $("btnTimerPause").addEventListener("click", () => {
      clearInterval(timerInterval);
      timerInterval = null;
    });

    $("btnTimerReset").addEventListener("click", () => {
      clearInterval(timerInterval);
      timerInterval = null;
      timerSeconds = timerInitial;
      updateTimerDisplay();
    });

    $("btnSaveSpeaking").addEventListener("click", () => {
      const topic = $("spTopic").value.trim();
      const question = $("spQuestion").value.trim();
      if (!question) return showToast("请填写口语题目内容");

      const editId = $("spEditId").value;
      const activeDay = getActiveSequentialDay();
      const payload = {
        id: editId || "sp-" + Date.now(),
        part: $("spPart").value,
        tag: $("spTag").value,
        topic: topic || "口语话题",
        question,
        draft: $("spDraft").value.trim(),
        polished: $("spPolished").value.trim(),
        keywords: $("spKeywords").value.trim(),
        mastered: false
      };

      if (editId) {
        const idx = state.speakingTopics.findIndex((s) => s.id === editId);
        if (idx >= 0) {
          const prev = state.speakingTopics[idx];
          state.speakingTopics[idx] = {
            ...prev,
            ...payload,
            mastered: prev.mastered
          };
        }
      } else {
        if (payload.tag === "今日必练" && activeDay) {
          payload.dayId = activeDay.id;
        }
        state.speakingTopics.unshift(payload);
      }
      saveState();
      const spRes = reconcileStepByProgress("6", { notifyOnComplete: true });
      if (editId) reconcileAllStrictProgress();
      resetSpeakingForm();
      renderSpeakingList();
      updateBadges();
      if (!spRes.justCompleted) {
        if (payload.draft && spRes.progress && !spRes.progress.complete) {
          showToast(`口语草稿已保存（今日进度 ${spRes.progress.done}/${spRes.progress.total} 题，全部完成才打勾）`);
        } else {
          showToast("口语题已保存");
        }
      }
    });

    $("btnCancelSpEdit").addEventListener("click", resetSpeakingForm);

    $("spFilterPart").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      $("spFilterPart").querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      currentSpFilter = pill.dataset.part;
      renderSpeakingList();
    });

    $("speakingList").addEventListener("input", (e) => {
      const id = e.target.dataset.spInlineInput;
      if (id) speakingDrafts.set(id, e.target.value);
    });
    $("spSearch").addEventListener("input", renderSpeakingList);

    $("speakingList").addEventListener("click", (e) => {
      const spk = e.target.closest("[data-sp-speak]");
      if (spk) return speakText(spk.dataset.spSpeak);

      const inSave = e.target.closest("[data-sp-inline-save]");
      const inAi = e.target.closest("[data-sp-inline-ai]");
      if (inSave || inAi) {
        const id = (inSave || inAi).dataset.spInlineSave || (inSave || inAi).dataset.spInlineAi;
        const ta = $("speakingList").querySelector(`textarea[data-sp-inline-input="${CSS.escape(id)}"]`);
        const val = ta ? ta.value.trim() : "";
        if (!val) return showToast("请先输入你的口语回答草稿");
        const item = state.speakingTopics.find((s) => s.id === id);
        if (!item) return;
        item.draft = val;
        speakingDrafts.delete(id);
        saveState();
        const block = ta.closest(".sp-inline-draft");
        block.className = "sp-answer-block";
        block.innerHTML = '<div class="field-label">我的口语草稿：</div>';
        block.append(val);
        updateBadges();
        const spRes = reconcileStepByProgress("6", { notifyOnComplete: true });
        if (inAi) {
          const msg = `请按雅思口语 6.0–6.5 标准帮我批改并升级这道题：\n【${item.part} · ${item.topic}】\n题目：${item.question}\n我的回答：${item.draft}`;
          navigator.clipboard.writeText(msg).then(
            () => showToast(spRes.progress && !spRes.progress.complete
              ? `草稿已保存并复制（口语进度 ${spRes.progress.done}/${spRes.progress.total} 题）`
              : "草稿已保存并复制，可直接粘贴给 AI 批改"),
            () => { if (!spRes.justCompleted) showToast("草稿已保存"); }
          );
        } else if (!spRes.justCompleted) {
          showToast(spRes.progress && !spRes.progress.complete
            ? `口语草稿已保存（进度 ${spRes.progress.done}/${spRes.progress.total} 题，全部完成才打勾）`
            : "口语草稿已保存");
        }
        return;
      }

      const cpy = e.target.closest("[data-sp-copy]");
      if (cpy) {
        const item = state.speakingTopics.find((s) => s.id === cpy.dataset.spCopy);
        if (!item) return;
        const msg = `请按雅思口语 6.0–6.5 标准帮我批改并升级这道题：\n【${item.part} · ${item.topic}】\n题目：${item.question}\n我的回答：${item.draft || "（还没写，请先给我一个 6.5 分参考示范和思路）"}`;
        navigator.clipboard.writeText(msg).then(
          () => showToast("已复制题目与回答，可直接粘贴批改"),
          () => showToast("复制失败")
        );
        return;
      }

      const tog = e.target.closest("[data-sp-toggle]");
      if (tog) {
        const item = state.speakingTopics.find((s) => s.id === tog.dataset.spToggle);
        if (item) {
          item.mastered = !item.mastered;
          saveState();
          renderSpeakingList();
        }
        return;
      }

      const edt = e.target.closest("[data-sp-edit]");
      if (edt) {
        const item = state.speakingTopics.find((s) => s.id === edt.dataset.spEdit);
        if (!item) return;
        $("spEditId").value = item.id;
        $("spFormTitle").textContent = "编辑口语题与草稿";
        $("spPart").value = item.part;
        $("spTag").value = item.tag || "今日必练";
        $("spTopic").value = item.topic || "";
        $("spQuestion").value = item.question || "";
        $("spDraft").value = item.draft || "";
        $("spPolished").value = item.polished || "";
        $("spKeywords").value = item.keywords || "";
        $("btnCancelSpEdit").classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
        return;
      }

      const del = e.target.closest("[data-sp-del]");
      if (del) {
        if (!confirm("确定删除这道口语题吗？")) return;
        state.speakingTopics = state.speakingTopics.filter((s) => s.id !== del.dataset.spDel);
        saveState();
        reconcileAllStrictProgress();
        renderSpeakingList();
        updateBadges();
      }
    });

    // Modals: Close only the target modal so stacked modals (e.g. lightbox) don't slam underlying modals shut
    document.querySelectorAll(".modal-close").forEach((b) => {
      b.addEventListener("click", () => {
        const ownModal = b.closest(".modal-backdrop");
        if (ownModal) ownModal.classList.add("hidden");
        else closeAllModals();
      });
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (bd.id === "modalFlashcard") return;
        if (e.target === bd) bd.classList.add("hidden");
      });
    });

    // Import Daily JSON Pack
    $("btnImportDaily").addEventListener("click", () => openModal("modalImportDaily"));
    $("btnConfirmImportDaily").addEventListener("click", () => {
      try {
        const pack = JSON.parse($("importDailyJson").value.trim());
        if (!pack.id || !pack.label || typeof pack.id !== "string" || Object.prototype.hasOwnProperty.call(Object.prototype, pack.id)) {
          throw new Error("缺少有效的 id 或 label");
        }
        const existingIdx = state.days.findIndex((d) => d.id === pack.id);
        for (const field of ["tasks", "words", "passageParagraphs"]) {
          if (pack[field] == null) pack[field] = state.days[existingIdx]?.[field] || [];
          if (!Array.isArray(pack[field])) throw new Error("请检查任务、词表和串文格式");
        }
        if (existingIdx >= 0) {
          const prior = state.days[existingIdx];
          const previousTasks = new Map((prior.tasks || []).map((t) => [t.id, t]));
          pack.tasks = pack.tasks.map((task) => {
            const old = previousTasks.get(task.id);
            return old ? { ...task, done: old.done, doneAt: old.doneAt } : task;
          });
          const extra = (prior.tasks || []).filter((t) => ["自添", "自定"].includes(t.tag) && !pack.tasks.some((p) => p.id === t.id));
          pack.tasks.push(...extra);
          state.days[existingIdx] = { ...prior, ...pack };
          syncDayCompletionGlobal(state.days[existingIdx]);
        } else {
          state.days.unshift(pack);
        }
        if (Array.isArray(pack.speakingTopics)) {
          pack.speakingTopics.forEach((st) => {
            if (!state.speakingTopics.some((x) => x.id === st.id)) {
              state.speakingTopics.unshift(st);
            }
          });
        }
        currentDayId = pack.id;
        saveState();
        renderDaySelect();
        renderDailyTasks();
        renderPassage();
        renderCoreWordList();
        renderSpeakingList();
        updateBadges();
        $("importDailyJson").value = "";
        closeAllModals();
        showToast(`成功导入：${pack.label}`);
      } catch (err) {
        showToast("JSON 格式不对：" + err.message);
      }
    });

    // Manual New Day
    $("btnNewDay").addEventListener("click", () => openModal("modalNewDay"));
    $("btnConfirmNewDay").addEventListener("click", () => {
      const label = $("newDayLabel").value.trim();
      if (!label) return showToast("请填写这一天的标题");
      const passage = $("newDayPassage").value.trim();
      const trans = $("newDayTrans").value.trim();
      const id = "day-" + Date.now();
      const newDay = {
        id,
        date: todayStr(),
        label,
        title: label,
        tasks: [
          { id: id + "-t1", tag: "词汇", text: "背诵今日高频词串文", done: false },
          { id: id + "-t2", tag: "听力", text: "剑雅听力真题 + 精听复盘", done: false },
          { id: id + "-t3", tag: "阅读", text: "剑雅阅读真题 + 同义替换", done: false },
          { id: id + "-t4", tag: "口语", text: "雅思哥口语练习", done: false }
        ],
        passageParagraphs: passage ? passage.split(/\n+/).filter(Boolean) : ["（暂未输入正文）"],
        translationParagraphs: trans ? trans.split(/\n+/).filter(Boolean) : [],
        words: []
      };
      state.days.unshift(newDay);
      currentDayId = id;
      saveState();
      renderDaySelect();
      renderDailyTasks();
      renderPassage();
      renderCoreWordList();
      $("newDayLabel").value = "";
      $("newDayPassage").value = "";
      $("newDayTrans").value = "";
      closeAllModals();
      showToast(`已新建：${label}`);
    });

    // Backup & Restore
    $("btnExportAll").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ielts-sprint-backup-${todayStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("备份文件已导出");
    });

    $("inputRestoreFile").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!Array.isArray(parsed.days) || !parsed.days.length) throw new Error("备份文件格式无效");
          if (typeof parsed.dark === "boolean") {
            state.dark = parsed.dark;
            document.body.classList.toggle("dark", state.dark);
            syncThemeMenuText();
          }
          applyCloudState(parsed);
          saveState();
          closeAllModals();
          showToast("备份已恢复并自动合并最新词文包");
        } catch (err) {
          showToast("恢复失败：" + err.message);
        } finally {
          e.target.value = "";
        }
      };
      reader.readAsText(file);
    });
  }

  function initRenderAll() {
    updateCountdown();
    updateBadges();
    renderDaySelect();
    renderDailyTasks();
    renderPassage();
    renderCoreWordList();
    renderVocabBook();
    syncPracticeModeUI();
    renderPracticeRecords();
    renderSpeakingList();
    updateTimerDisplay();
  }

  function goTab(name) {
    const btn = document.querySelector(`.nav-tab[data-tab="${name}"]`);
    if (btn) btn.click();
  }

  function selectDay(dayId) {
    if (!state.days.some((d) => d.id === dayId)) return;
    stopSpeaking();
    currentDayId = dayId;
    renderDaySelect();
    renderDailyTasks();
    renderPassage();
    renderCoreWordList();
  }

  function applyCloudState(incoming) {
    if (!incoming || typeof incoming !== "object") return false;
    const prevDark = state.dark;
    const days = Array.isArray(incoming.days) && incoming.days.length
      ? structuredClone(incoming.days)
      : structuredClone(window.IELTS_INITIAL_DATA.days);
    mergeInitialDays(days);
    const speakingTopics = Array.isArray(incoming.speakingTopics)
      ? structuredClone(incoming.speakingTopics)
      : structuredClone(window.IELTS_INITIAL_DATA.speakingTopics);
    (window.IELTS_INITIAL_DATA.speakingTopics || []).forEach((initSp) => {
      const existingSp = speakingTopics.find((s) => s.id === initSp.id);
      if (!existingSp) {
        speakingTopics.unshift(structuredClone(initSp));
      } else if (initSp.dayId && !existingSp.dayId) {
        existingSp.dayId = initSp.dayId;
      }
    });
    const migratedCloudExamDate = (!incoming.examDate || incoming.examDate === "2027-01-20")
      ? window.IELTS_INITIAL_DATA.examDate
      : incoming.examDate;
    state = {
      ...incoming,
      examDate: migratedCloudExamDate,
      days,
      vocabBook: Array.isArray(incoming.vocabBook) ? incoming.vocabBook : [],
      practiceRecords: Array.isArray(incoming.practiceRecords) ? incoming.practiceRecords : [],
      speakingTopics,
      passageHighlights: incoming.passageHighlights || {},
      wordNotes: incoming.wordNotes || {},
      wordStats: incoming.wordStats && typeof incoming.wordStats === "object" ? incoming.wordStats : {},
      dark: prevDark
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore */ }
    reconcileAllStrictProgress();
    const activeSeqDay = getActiveSequentialDay();
    const curDayObj = state.days.find((d) => d.id === currentDayId);
    if (!curDayObj || (!$("tab-daily").classList.contains("active") && activeSeqDay?.id !== currentDayId)) {
      currentDayId = activeSeqDay ? activeSeqDay.id : (state.days[0]?.id || null);
    }
    initRenderAll();
    return true;
  }

  function getActiveSequentialDay() {
    const ordered = [...(state.days || [])].sort((a, b) => {
      const na = parseInt(String(a.id || "").replace(/\D+/g, ""), 10) || 0;
      const nb = parseInt(String(b.id || "").replace(/\D+/g, ""), 10) || 0;
      if (na !== nb) return na - nb;
      return String(a.date || "").localeCompare(String(b.date || ""));
    });
    return ordered.find((d) => !isDayCompleted(d)) || ordered[ordered.length - 1] || getCurrentDay();
  }

  function isDayCompleted(day) {
    if (!day?.tasks?.length || !day.tasks.every((t) => t.done)) return false;
    // Preserve stamped completions from older task-only versions until an explicit rollback.
    if (day.completedAt || !day.words?.length) return true;
    return STEP_ORDER.every((n) => isStepDone(day, n));
  }

  function syncDayCompletionGlobal(day) {
    if (!day || !Array.isArray(day.tasks)) return;
    const allDone = isDayCompleted(day);
    if (allDone) {
      if (!day.completedAt) day.completedAt = todayStr();
    } else {
      delete day.completedAt;
    }
  }

  function findTaskByTag(day, tag, pendingOnly = false) {
    if (!day || !Array.isArray(day.tasks)) return null;
    const pool = pendingOnly ? day.tasks.filter((t) => !t.done) : day.tasks;
    const exact = day.tasks.filter((t) => t.tag === tag);
    if (exact.length) return pool.find((t) => t.tag === tag) || null;
    return pool.find((t) => !t.tag && String(t.text || "").includes(tag)) || null;
  }

  function autoCheckTaskByTag(tag, reason = "") {
    const day = getActiveSequentialDay() || getCurrentDay();
    const target = findTaskByTag(day, tag, true);
    if (!target) return false;
    target.done = true;
    target.doneAt = todayStr();
    syncDayCompletionGlobal(day);
    saveState();
    renderDailyTasks();
    showToast(`已自动勾选今日「${tag}」任务${reason ? "（" + reason + "）" : ""}`);
    return true;
  }

  // ==================== DAILY 8-STEP ROUTE ENGINE（每一步完成都有追踪） ====================
  const STEP_ORDER = ["1", "2", "3", "4", "5", "6", "7", "8"];
  const STEP_TASK_TAG = { "1": "词汇", "2": "词汇", "3": "听力", "4": "阅读", "5": "写作", "6": "口语" };
  const STEP_SHORT = {
    "1": "精读串文", "2": "拼写听写", "3": "听力复盘", "4": "阅读复盘",
    "5": "机考写作", "6": "口语练习", "7": "闪卡回顾", "8": "今日汇报"
  };
  const READ_SEEN_TARGET = 10;

  function getStepLog(dayId, create = false) {
    if (!state.stepLog || typeof state.stepLog !== "object") state.stepLog = {};
    if (!state.stepLog[dayId]) {
      const legacy = state.guideSteps && state.guideSteps[dayId];
      const migrated = {};
      if (legacy && typeof legacy === "object") {
        Object.keys(legacy).forEach((k) => { if (legacy[k] === true) migrated[k] = { at: "", via: "manual" }; });
      }
      if (!create && !Object.keys(migrated).length) return {};
      state.stepLog[dayId] = migrated;
    }
    return state.stepLog[dayId];
  }

  function stepsOfTag(tag) {
    return STEP_ORDER.filter((n) => STEP_TASK_TAG[n] === tag);
  }

  function isStepDone(day, n) {
    if (!day) return false;
    const log = getStepLog(day.id);
    if (log[n]) return true;
    const tag = STEP_TASK_TAG[n];
    if (!tag) return false;
    const task = findTaskByTag(day, tag);
    return !!(task && task.done);
  }

  // ==================== STRICT MULTI-ITEM PROGRESS EVALUATOR ====================
  function parseRequiredPracticeParts(taskText, type) {
    const text = String(taskText || "");
    const bookMatch = text.match(/剑\s*(\d+)/);
    const testMatch = text.match(/Test\s*(\d+)/i);
    const book = bookMatch ? Number(bookMatch[1]) : null;
    const test = testMatch ? Number(testMatch[1]) : null;
    const prefix = book && test ? `剑${book} Test ${test}` : "";

    const nums = new Set();
    const isListen = type === "listening";
    const unit = isListen ? "Part" : "Passage";
    const rangeRe = isListen
      ? /Part\s*([1-4])\s*[-–—~至到]\s*(?:Part\s*)?([1-4])/gi
      : /Passage\s*([1-3])\s*[-–—~至到]\s*(?:Passage\s*)?([1-3])/gi;
    let m;
    while ((m = rangeRe.exec(text)) !== null) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) nums.add(i);
    }
    const singleRe = isListen ? /Part\s*([1-4])/gi : /Passage\s*([1-3])/gi;
    while ((m = singleRe.exec(text)) !== null) {
      nums.add(Number(m[1]));
    }
    if (!nums.size) {
      if (/全套|整套/.test(text)) {
        const max = isListen ? 4 : 3;
        for (let i = 1; i <= max; i++) nums.add(i);
      } else {
        nums.add(1);
      }
    }
    const sorted = Array.from(nums).sort((a, b) => a - b);
    return {
      book,
      test,
      prefix,
      unit,
      items: sorted.map((n) => ({
        num: n,
        short: `${unit} ${n}`,
        full: prefix ? `${prefix} ${unit} ${n}` : `${unit} ${n}`,
        defaultTotal: isListen ? 10 : (n === 3 ? 14 : 13)
      }))
    };
  }

  function recordMatchesPracticeItem(rec, req, item, type) {
    if (!rec || rec.type !== type) return false;
    // Strict rule: must have a real numeric raw score filled (not an empty-score radar dump)
    if (!hasPracticeScore(rec)) return false;

    const src = String(rec.source || "");
    const parsed = parseRequiredPracticeParts(src, type);
    if ((req.book && parsed.book !== req.book) || (req.test && parsed.test !== req.test)) return false;
    if (!/全套|整套/.test(src) && !(type === "listening" ? /Part\s*[1-4]\b/i : /Passage\s*[1-3]\b/i).test(src)) return false;
    const coveredNums = parsed.items.map((x) => x.num);
    if (!coveredNums.includes(item.num)) return false;

    // Anti-shortcut: if a single record claims multiple Parts/Passages (e.g. "Part 1 & Part 2"),
    // its total must actually reflect multi-part questions (>= 18 for 2 listening parts, >= 24 for 2 reading passages)
    if (coveredNums.length > 1) {
      const minExpected = type === "listening" ? coveredNums.length * 9 : coveredNums.length * 12;
      if (Number(rec.total || 0) < minExpected) {
        return coveredNums[0] === item.num;
      }
    }
    return true;
  }

  function countWords(text) {
    const words = String(text || "").match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:[.,]\d+)*%?/g);
    return words ? words.length : 0;
  }

  function evaluateStepProgress(day, stepNum) {
    day = day || getActiveSequentialDay();
    if (!day) return null;
    const n = String(stepNum);

    if (n === "3" || n === "4") {
      const type = n === "3" ? "listening" : "reading";
      const tag = n === "3" ? "听力" : "阅读";
      const task = findTaskByTag(day, tag);
      const daySeq = Math.max(1, parseInt(String(day.id || "").replace(/\D+/g, ""), 10) || 1);
      const fallbackPlan = getCambridgePlanForDay(daySeq, type);
      const req = parseRequiredPracticeParts((task && task.text) || fallbackPlan.src, type);
      const recs = Array.isArray(state.practiceRecords) ? state.practiceRecords : [];
      const doneItems = [];
      const missingItems = [];
      req.items.forEach((it) => {
        const hit = recs.some((r) => recordMatchesPracticeItem(r, req, it, type));
        if (hit) doneItems.push(it);
        else missingItems.push(it);
      });
      const total = req.items.length;
      const done = doneItems.length;
      const firstMissing = missingItems[0] || null;
      return {
        done,
        total,
        unit: "篇",
        complete: total > 0 && done >= total,
        missing: missingItems.map((x) => x.short),
        nextMissingSrc: firstMissing ? firstMissing.full : "",
        nextMissingTotal: firstMissing ? firstMissing.defaultTotal : null,
        label: done >= total
          ? `${done}/${total} 篇`
          : `${done}/${total} 篇 · 差 ${missingItems.map((x) => x.short).join("、")}`
      };
    }

    if (n === "5") {
      // Older essays had no Day association. Never infer it from a postponed calendar date.
      const essays = (state.writings || []).filter((w) => w.dayId === day.id);
      if (!essays.length && !getStepLog(day.id)[n]?.writingId) return null;
      const hit = essays.find((w) => countWords(w.essay) >= 40);
      return { done: hit ? 1 : 0, total: 1, unit: "篇", complete: !!hit, writingId: hit?.id };
    }

    if (n === "6") {
      const task = findTaskByTag(day, "口语");
      const text = task ? String(task.text || "") : "";
      const cntMatch = text.match(/(\d+)\s*题/);
      const daySeq = Math.max(1, parseInt(String(day.id || "").replace(/\D+/g, ""), 10) || 1);
      const dayPrefix = `sp-d${daySeq}-`;
      const topics = Array.isArray(state.speakingTopics) ? state.speakingTopics : [];
      const dayScoped = topics.filter((s) => s.dayId === day.id || String(s.id || "").startsWith(dayPrefix));
      const targetList = dayScoped.length ? dayScoped : topics.filter((s) =>
        !s.dayId && !/^sp-d\d+-/.test(s.id) && s.tag === "今日必练");
      const required = cntMatch ? Number(cntMatch[1]) : Math.max(1, targetList.length);
      const done = targetList.filter((s) => String(s.draft || "").trim().length >= 8).length;
      const capped = Math.min(done, required);
      return {
        done: capped,
        total: required,
        unit: "题",
        complete: required > 0 && done >= required,
        missing: done < required ? [`还差 ${required - done} 题`] : [],
        label: `${capped}/${required} 题`
      };
    }

    if (n === "7") {
      const rounds = (state.fcRounds && state.fcRounds[day.id]) || {};
      const done = (rounds.visual ? 1 : 0) + (rounds.audio ? 1 : 0);
      const missing = [];
      if (!rounds.visual) missing.push("看词选义");
      if (!rounds.audio) missing.push("听音盲选");
      return {
        done,
        total: 2,
        unit: "轮",
        complete: done >= 2,
        missing,
        label: done >= 2 ? "2/2 轮" : `${done}/2 轮 · 差${missing.join("、")}`
      };
    }

    return null;
  }

  function reconcileStepByProgress(stepNum, { day = null, notifyOnComplete = false, silent = false } = {}) {
    const n = String(stepNum);
    const active = day || getActiveSequentialDay();
    if (!active) return { progress: null, justCompleted: false, revoked: false };
    const prog = evaluateStepProgress(active, n);
    if (!prog) return { progress: null, justCompleted: false, revoked: false };

    const log = getStepLog(active.id);
    const entry = log[n];
    // Task-only legacy checks carry no evidence that they were automatic.
    const isManual = !entry || entry.via === "manual";
    const wasDone = isStepDone(active, n);

    if (prog.complete) {
      if (!wasDone) {
        setStepDone(n, true, `全部达标 (${prog.done}/${prog.total}${prog.unit})`, {
          day: active, silent: !notifyOnComplete, writingId: prog.writingId
        });
        return { progress: prog, justCompleted: true, revoked: false };
      }
      return { progress: prog, justCompleted: false, revoked: false };
    }

    // Strict control: if previously auto-checked (not manually forced by user), revoke premature completion
    if (wasDone && !isManual) {
      setStepDone(n, false, "", { day: active, silent: true });
      return { progress: prog, justCompleted: false, revoked: true };
    }
    return { progress: prog, justCompleted: false, revoked: false };
  }

  function reconcileAllStrictProgress({ day = null, silent = true } = {}) {
    // Recheck earlier automatic checks too, even after advancing to another Day.
    const active = day || getActiveSequentialDay();
    for (const target of day ? [day] : state.days) {
      const log = getStepLog(target.id);
      for (const n of ["3", "4", "5", "6", "7"]) {
        if (!day && !log[n] && target !== active) continue;
        reconcileStepByProgress(n, { day: target, silent });
      }
    }
  }

  function recordFlashcardRoundDone(mode) {
    const active = getActiveSequentialDay();
    if (!active) return { progress: null, justCompleted: false };
    if (!state.fcRounds || typeof state.fcRounds !== "object") state.fcRounds = {};
    if (!state.fcRounds[active.id]) state.fcRounds[active.id] = {};
    const key = mode === "audio" ? "audio" : "visual";
    state.fcRounds[active.id][key] = true;
    const result = reconcileStepByProgress("7", { day: active, notifyOnComplete: true });
    if (!result.justCompleted) saveState();
    return result;
  }

  function getStepStatus(day) {
    day = day || getActiveSequentialDay();
    const log = day ? getStepLog(day.id) : {};
    const progress = {
      "3": evaluateStepProgress(day, "3"),
      "4": evaluateStepProgress(day, "4"),
      "6": evaluateStepProgress(day, "6"),
      "7": evaluateStepProgress(day, "7")
    };
    const steps = STEP_ORDER.map((n) => {
      const entry = log[n];
      const tag = STEP_TASK_TAG[n];
      const task = day && tag ? findTaskByTag(day, tag) : null;
      return {
        num: n,
        done: isStepDone(day, n),
        at: entry && entry.at ? entry.at : "",
        via: entry ? entry.via : (task && task.done ? "task" : ""),
        task,
        progress: progress[n] || null
      };
    });
    const next = steps.find((x) => !x.done) || null;
    const seen = day && state.readSeen && Array.isArray(state.readSeen[day.id]) ? state.readSeen[day.id].length : 0;
    const seenTarget = day && Array.isArray(day.words) ? Math.min(READ_SEEN_TARGET, day.words.length || READ_SEEN_TARGET) : READ_SEEN_TARGET;
    const cloze = day && state.clozeBest ? state.clozeBest[day.id] || "" : "";
    return { day, steps, next, doneCount: steps.filter((x) => x.done).length, seen, seenTarget, cloze, progress };
  }

  function setStepDone(n, done, reason = "", opts = {}) {
    n = String(n);
    const day = opts.day || getActiveSequentialDay();
    if (!day || !STEP_ORDER.includes(n)) return false;
    const log = getStepLog(day.id, true);
    const wasDone = isStepDone(day, n);
    const tag = STEP_TASK_TAG[n];
    let taskChecked = false;
    if (done) {
      if (!log[n]) log[n] = { at: new Date().toISOString(), via: reason || "auto" };
      if (opts.writingId) log[n].writingId = opts.writingId;
      if (tag) {
        const group = stepsOfTag(tag);
        // Reading and cloze are independent. Both must be done to complete the vocabulary task.
        if (group.every((g) => log[g])) {
          const task = findTaskByTag(day, tag, true);
          if (task) {
            task.done = true;
            task.doneAt = todayStr();
            taskChecked = true;
          }
        }
      }
    } else {
      delete day.completedAt;
      delete log[n];
      if (state.guideSteps && state.guideSteps[day.id]) delete state.guideSteps[day.id][n];
      if (tag) {
        const task = findTaskByTag(day, tag);
        if (task && task.done) {
          task.done = false;
          delete task.doneAt;
        }
      }
    }
    syncDayCompletionGlobal(day);
    saveState();
    renderDailyTasks();
    renderDaySelect();
    updateBadges();
    if (opts.silent) return !wasDone && done;
    if (done && !wasDone) {
      const status = getStepStatus(day);
      const nextTxt = status.next ? `下一步：第 ${status.next.num} 步 ${STEP_SHORT[status.next.num]}` : "今日 8 步全部完成";
      showToast(`第 ${n} 步「${STEP_SHORT[n]}」已完成${taskChecked ? `，已勾选「${tag}」任务` : ""} · ${nextTxt}`);
      document.dispatchEvent(new CustomEvent("bandup:step-done", { detail: { step: n, dayId: day.id } }));
    } else if (!done && wasDone) {
      showToast(`已取消第 ${n} 步完成状态`);
    }
    return done && !wasDone;
  }

  function markStepDone(n, reason = "") {
    return setStepDone(n, true, reason);
  }

  function clearStepsForTask(day, task) {
    if (!day || !task || !task.tag) return;
    const log = getStepLog(day.id);
    stepsOfTag(task.tag).forEach((n) => {
      delete log[n];
      if (state.guideSteps?.[day.id]) delete state.guideSteps[day.id][n];
    });
  }

  function trackCoreWordSeen(wordKey) {
    const active = getActiveSequentialDay();
    if (!active || active.id !== currentDayId || !wordKey) return;
    if (isStepDone(active, "1")) return;
    if (!state.readSeen || typeof state.readSeen !== "object") state.readSeen = {};
    const arr = Array.isArray(state.readSeen[active.id]) ? state.readSeen[active.id] : [];
    const k = String(wordKey).toLowerCase();
    if (arr.includes(k)) return;
    arr.push(k);
    state.readSeen[active.id] = arr;
    const target = Math.min(READ_SEEN_TARGET, (active.words || []).length || READ_SEEN_TARGET);
    if (arr.length >= target) {
      setStepDone("1", true, `已查看 ${arr.length} 个高频词`);
    } else {
      saveState();
    }
  }

  function toggleTaskDone(dayId, taskId, checked) {
    const day = (state.days || []).find((d) => d.id === dayId);
    if (!day || !Array.isArray(day.tasks)) return false;
    const target = day.tasks.find((t) => t.id === taskId);
    if (!target) return false;
    target.done = typeof checked === "boolean" ? checked : !target.done;
    if (target.done) {
      target.doneAt = todayStr();
      const log = getStepLog(day.id, true);
      stepsOfTag(target.tag).forEach((n) => { log[n] = { at: new Date().toISOString(), via: "manual" }; });
    }
    else {
      delete target.doneAt;
      clearStepsForTask(day, target);
    }
    syncDayCompletionGlobal(day);
    saveState();
    renderDaySelect();
    renderDailyTasks();
    updateBadges();
    return true;
  }

  // Public API for modules.js (dashboard / writing / global search / cloud sync)
  window.IELTSApp = {
    get state() { return state; },
    save: saveState,
    applyCloudState,
    toast: showToast,
    speak: speakText,
    scheduleSpeech,
    preloadAudio: preloadWordAudio,
    escapeHtml,
    todayStr,
    addWord: addWordToVocabBook,
    lookupWordOnline,
    peekWordLookup,
    findWordOccurrences,
    enrichVocabById,
    getWordEncounterStats,
    markWordWeak,
    markWordMastered,
    autoCheckTaskByTag,
    toggleTaskDone,
    getStepStatus,
    countWords,
    hasPracticeScore,
    isDayCompleted,
    refreshTasks: renderDailyTasks,
    refreshPractice: renderPracticeRecords,
    refreshBadges: updateBadges,
    refreshVocab: renderVocabBook,
    updateCountdown,
    setStepDone,
    markStepDone,
    reconcileStepByProgress,
    reconcileAllStrictProgress,
    recordFlashcardRoundDone,
    stepShort: STEP_SHORT,
    getActiveDayId: () => (getActiveSequentialDay() || {}).id,
    stopSpeak: stopSpeaking,
    refresh: initRenderAll,
    goTab,
    scrollToEl: smartScrollToEl,
    scrollBehavior,
    selectDay,
    openModal,
    topModal,
    closeAllModals,
    getCurrentDayId: () => currentDayId
  };

  // Boot
  initTabs();
  bindEvents();
  // Always open the first unfinished sequential day so progress is never skipped
  reconcileAllStrictProgress();
  currentDayId = getActiveSequentialDay()?.id || currentDayId;
  initRenderAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitSelectWidth($("daySelect")));
})();
