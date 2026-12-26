/* =========================================================
 * IELTS Sprint · 扩展模块
 * 1) 🏠 冲刺总览 Dashboard   2) ✍️ 写作批改   3) 🔍 全局查词
 * 依赖 app.js 暴露的 window.IELTSApp
 * ========================================================= */
(function () {
  "use strict";
  const App = window.IELTSApp;
  if (!App) return;
  const $ = (id) => document.getElementById(id);
  const esc = App.escapeHtml;
  const S = () => App.state;
  const SF_SPEAK = `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;
  const SF_COPY = `<svg class="sf-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;

  // ==================== 常量与动态冲刺排期 ====================
  const START = "2026-12-22";
  function getSprintSchedule(examDateStr) {
    const examDate = examDateStr || "2027-01-23";
    const totalDays = Math.max(15, diffDays(START, examDate));
    const d1End = Math.max(6, Math.round(totalDays * 0.34));
    const d2End = Math.max(d1End + 6, Math.round(totalDays * 0.74));
    const p1From = START;
    const p1To = addDays(START, d1End - 1);
    const p2From = addDays(START, d1End);
    const p2To = addDays(START, d2End - 1);
    const p3From = addDays(START, d2End);
    const p3To = addDays(START, totalDays - 1);
    const phases = [
      {
        name: "阶段一 · 夯实保分基石", from: p1From, to: p1To, startDay: 1, endDay: d1End, range: `Day 1–${d1End}`,
        desc: "听力死磕剑 10–13 Part 1 & 2 单篇精听（冲 8–9/10）；阅读攻 Passage 1 & 2 同义替换；口语刷 Part 1 高频题；写作每周 1 大 1 小保手感。",
        focus: [
          "听力：剑10–13 Part 1 & 2 单篇精听，稳冲 8–9/10",
          "阅读：Passage 1 & 2 限时 20 分钟 + 同义替换",
          "口语：Part 1 高频必考题逐题定稿跟读",
          "写作：每周 1 大 1 小稳住 6.0 基本盘"
        ]
      },
      {
        name: "阶段二 · 整套限时与串题", from: p2From, to: p2To, startDay: d1End + 1, endDay: d2End, range: `Day ${d1End + 1}–${d2End}`,
        desc: "剑 14–16 整套限时；听力重点攻 Part 3/4；阅读严格 60 分钟/套；口语搭建 6–8 个 Part 2 万能串题素材 + Part 3 逻辑拓展。",
        focus: [
          "听力：剑14–16 整套限时，重点攻 Part 3/4",
          "阅读：严格 60 分钟/套，练定位与取舍",
          "口语：搭 6–8 个 Part 2 万能串题素材 + Part 3",
          "写作：每周 1 大 1 小，盯紧 TR/CC 与准确度"
        ]
      },
      {
        name: "阶段三 · 全真模考与稳分", from: p3From, to: p3To, startDay: d2End + 1, endDay: totalDays, range: `Day ${d2End + 1}–${totalDays}`,
        desc: "剑 17–19 全真机考连考校准生物钟；紧盯雅思哥 1–4 月换题季新题全真模拟，生词本与错题本回炉收口。",
        focus: [
          "模考：剑17–19 全真机考连考固化节奏",
          "口语：紧盯雅思哥 1–4 月换题季新题模拟",
          "复盘：生词本 + 错题本高频错词全面回炉",
          "状态：考前 2 天减量保温、按考试时间调作息"
        ]
      }
    ];
    return { totalDays, examDate, phases };
  }
  function syncGuideScheduleDom(sched, activePhaseIdx) {
    if (!sched) return;
    if ($("guideEyebrow")) $("guideEyebrow").textContent = `BANDUP PLAYBOOK · ${sched.totalDays} DAYS TO 6.0`;
    if ($("guideRoadmapTabBtn")) $("guideRoadmapTabBtn").textContent = `${sched.totalDays} 天三阶段`;
    if ($("guideMenuSub")) $("guideMenuSub").textContent = `${sched.totalDays} 天手册`;
    if ($("guideScoreKicker")) $("guideScoreKicker").textContent = `提分目标拆解（2026-08 裸考 5.0 → ${sched.examDate} 目标 6.0）`;
    if ($("guidePhasesMount")) {
      $("guidePhasesMount").innerHTML = sched.phases
        .map((p, i) => `
          <div class="gp-card${i === activePhaseIdx ? " is-current" : ""}">
            <div class="gp-top">
              <span class="gp-tag">${esc(p.name.split(" · ")[0])}${i === activePhaseIdx ? " · 当前" : ""}</span>
              <span class="gp-date">${mmdd(p.from)} – ${mmdd(p.to)}</span>
            </div>
            <h4>${esc(p.range)} · ${esc(p.name.split(" · ")[1] || "")}</h4>
            <p>${esc(p.desc)}</p>
          </div>
        `)
        .join("");
    }
  }
  const BASE = { L: 4.5, R: 5.0, S: 5.0, W: 6.0 };
  const TARGET = { L: 5.5, R: 6.0, S: 6.0, W: 6.0 };
  const LISTEN_TABLE = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]];
  const READ_TABLE = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]];
  const COACH_TIPS = [
    "听力 Part 1 先看题干预测词性：数字、日期、拼写名词最常考。",
    "阅读先读题再定位：专有名词、数字、大写词是最快的定位锚点。",
    "同义替换是阅读的命门：每做一篇至少记 5 组替换。",
    "口语 Part 1 公式：直接回答 + 1 个原因 + 1 个小例子，20–30 秒刚好。",
    "听力拼写错 = 白听。机考打字前在脑中默念一遍字母。",
    "写作别追求生僻词，准确 + 清晰的段落逻辑才是 6.0 的保障。",
    "TFNG：NOT GIVEN 是“文中没提”，FALSE 是“文中说反了”。",
    "每天的生词当天就加进生词本，第二天抽测才能真正记住。",
    "Part 2 卡壳时用万能素材：人物 / 地点 / 经历都能套同一个故事。",
    "机考听力有 2 分钟检查时间，用来核对拼写和单复数。"
  ];

  // ==================== 工具 ====================
  const parseDate = (s) => new Date(s + "T00:00:00");
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return fmt(d); };
  const diffDays = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);
  const today = () => App.todayStr();
  const dayIndex = (date = today()) => diffDays(START, date) + 1;
  const mmdd = (s) => s.slice(5).replace("-", "/");

  function rawToBand(correct, total, type) {
    const c = Number(correct), t = Number(total) || 40;
    if (!t || isNaN(c)) return null;
    const scaled = Math.round((c / t) * 40);
    const table = type === "reading" ? READ_TABLE : LISTEN_TABLE;
    for (const [min, band] of table) if (scaled >= min) return band;
    return 0;
  }

  function roundBand(x) {
    // 雅思四舍五入规则：.25 → .5，.75 → 下一整数
    const f = Math.floor(x);
    const r = x - f;
    if (r < 0.25) return f;
    if (r < 0.75) return f + 0.5;
    return f + 1;
  }

  function copyText(text) {
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); App.toast("已复制，直接粘贴发给 AI 教练"); }
      catch (e) { App.toast("复制失败，请手动选择复制"); }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => App.toast("已复制，直接粘贴发给 AI 教练"), fallback);
    } else fallback();
  }

  function ensureFields() {
    const s = S();
    if (!Array.isArray(s.writings)) s.writings = [];
    if (!s.examTracker || typeof s.examTracker !== "object") {
      s.examTracker = {
        lastCheck: "",
        booked: true,
        bookedInfo: "2027-01-23（周六）· 上午口语 / 下午机考",
        log: [],
        autoSeeded: true
      };
    } else if (!s.examTracker.booked && !s.examTracker.lastCheck && !s.examTracker.userCleared) {
      s.examTracker.booked = true;
      s.examTracker.bookedInfo = `${s.examDate || "2027-01-23"}（周六）· 上午口语 / 下午机考`;
      s.examTracker.autoSeeded = true;
    }
    if (!Array.isArray(s.examTracker.log)) s.examTracker.log = [];
    if (!s.checkins || typeof s.checkins !== "object") s.checkins = {};
  }

  // ==================== 顺序进度与活跃度计算（进度不可跳过） ====================
  function getOrderedDays() {
    return [...(S().days || [])].sort((a, b) => {
      const na = parseInt(String(a.id || "").replace(/\D+/g, ""), 10) || 0;
      const nb = parseInt(String(b.id || "").replace(/\D+/g, ""), 10) || 0;
      if (na !== nb) return na - nb;
      return String(a.date || "").localeCompare(String(b.date || ""));
    });
  }

  function isDayCompleted(day) {
    return !!(day && Array.isArray(day.tasks) && day.tasks.length > 0 && day.tasks.every((t) => t.done));
  }

  function getDayCompletedDate(day) {
    if (!isDayCompleted(day)) return null;
    let cd = day.completedAt;
    if (!cd) {
      const dates = day.tasks.map((t) => t.doneAt).filter(Boolean).sort();
      cd = dates.length ? dates[dates.length - 1] : day.date || today();
    }
    return cd && cd < START ? START : cd;
  }

  function getSprintProgress() {
    const ordered = getOrderedDays();
    const completedByDate = {};
    let completedCount = 0;
    let activeDay = null;
    let activeSeq = 1;

    ordered.forEach((d, idx) => {
      const seq = idx + 1;
      if (isDayCompleted(d)) {
        completedCount++;
        const cd = getDayCompletedDate(d);
        if (cd) {
          if (!completedByDate[cd]) completedByDate[cd] = [];
          completedByDate[cd].push({ seq, day: d });
        }
      } else if (!activeDay) {
        activeDay = d;
        activeSeq = seq;
      }
    });

    const allLoadedDone = !activeDay && ordered.length > 0;
    if (!activeDay && ordered.length) {
      activeDay = ordered[ordered.length - 1];
      activeSeq = ordered.length;
    }

    return { ordered, completedCount, completedByDate, activeDay, activeSeq, allLoadedDone };
  }

  function activityFor(date, progCache) {
    const s = S();
    const prog = progCache || getSprintProgress();
    let score = 0;
    const detail = [];

    const completedList = prog.completedByDate[date] || [];
    if (completedList.length) {
      score += 4;
      detail.push(`完成 ${completedList.map((x) => `Day ${x.seq}`).join("、")}`);
    }

    let taskDoneOnDate = 0;
    (s.days || []).forEach((d) => {
      (d.tasks || []).forEach((t) => {
        if (!t.done) return;
        const stamp = t.doneAt || d.date;
        if (stamp === date) taskDoneOnDate++;
      });
    });
    if (taskDoneOnDate) {
      score += taskDoneOnDate;
      detail.push(`完成任务 ${taskDoneOnDate} 项`);
    }

    const pr = s.practiceRecords.filter((r) => r.date === date).length;
    if (pr) { score += pr; detail.push(`精听精读 ${pr}`); }
    const wr = s.writings.filter((w) => w.date === date).length;
    if (wr) { score += wr; detail.push(`写作 ${wr}`); }
    const vb = s.vocabBook.filter((v) => v.createdAt === date).length;
    if (vb) { score += 1; detail.push(`生词 +${vb}`); }
    if (s.checkins[date]) { score += 1; detail.push("已打卡"); }
    const level = score === 0 ? 0 : score <= 1 ? 1 : score <= 3 ? 2 : score <= 5 ? 3 : 4;
    return { score, level, detail, completedList };
  }

  function streak() {
    const prog = getSprintProgress();
    let n = 0;
    let d = today();
    if (activityFor(d, prog).score === 0) d = addDays(d, -1); // 今天还没开始不算断
    while (diffDays(START, d) >= 0 && activityFor(d, prog).score > 0) { n++; d = addDays(d, -1); }
    return n;
  }

  function estimateBand(type) {
    const recs = S().practiceRecords
      .filter((r) => r.type === type && r.correct !== "" && r.correct != null && Number(r.total) > 0)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 3);
    if (!recs.length) return null;
    const avg = recs.reduce((s, r) => s + rawToBand(r.correct, r.total, type), 0) / recs.length;
    return roundBand(avg);
  }

  function writingAvg() {
    const ws = S().writings.filter((w) => w.overall).slice(0, 3);
    if (!ws.length) return null;
    return roundBand(ws.reduce((s, w) => s + Number(w.overall), 0) / ws.length);
  }

  function weekRange(date = today()) {
    const d = parseDate(date);
    const wd = (d.getDay() + 6) % 7; // Monday = 0
    const mon = addDays(date, -wd);
    return [mon, addDays(mon, 6)];
  }

  // ==================== 今日汇报（复制给 AI） ====================
  function buildReport() {
    const s = S();
    const t = today();
    const prog = getSprintProgress();
    const day = prog.activeDay || s.days.find((d) => d.id === App.getCurrentDayId());
    const n = prog.activeSeq;
    const lines = [`【Day ${n} 学习汇报 · ${t}】`, ""];
    if (day) {
      const tasks = day.tasks || [];
      lines.push(`【任务】当前进度 Day ${n} 任务 ${tasks.filter((x) => x.done).length}/${tasks.length}`);
      tasks.forEach((x) => lines.push(`  ${x.done ? "☑" : "☐"} [${x.tag}] ${x.text}`));
      const st = App.getStepStatus(day);
      lines.push(`【8 步路线】已完成 ${st.doneCount}/8`);
      st.steps.forEach((x) => lines.push(`  ${x.done ? "☑" : "☐"} 第 ${x.num} 步 ${App.stepShort[x.num]}${x.num === "2" && st.cloze ? `（拼写最佳 ${st.cloze}）` : ""}`));
      lines.push("");
    }
    const prs = s.practiceRecords.filter((r) => r.date === t);
    lines.push("【今日精听 / 精读】");
    if (prs.length) {
      prs.forEach((r) => {
        lines.push(`  - ${r.type === "reading" ? "阅读" : "听力"} ${r.source}：${r.correct || "?"}/${r.total}${r.minutes ? `，用时 ${r.minutes} 分钟` : ""}`);
        if (r.notes) lines.push(`    错因：${r.notes.replace(/\n/g, "；")}`);
        if (r.synonyms) lines.push(`    同义替换：${r.synonyms.replace(/\n/g, "；")}`);
      });
    } else lines.push("  （今天还没录入）");
    lines.push("");
    const actPrefix = `sp-d${n}-`;
    const sps = s.speakingTopics.filter((x) => {
      if (x.dayId) return x.dayId === (day && day.id);
      if (/^sp-d\d+-/.test(String(x.id || ""))) return String(x.id).startsWith(actPrefix);
      return x.tag === "今日必练" && !x.mastered;
    });
    lines.push(`【Day ${n} 口语作答】（请帮我批改升级）`);
    if (sps.length) {
      sps.forEach((x, i) => {
        lines.push(`  Q${i + 1} [${x.part} · ${x.topic}] ${x.question}`);
        lines.push(`  我的回答：${x.draft || "（未填写）"}`);
      });
    } else lines.push("  （今日暂无待批改的口语题）");
    lines.push("");
    const ws = s.writings.filter((w) => w.date === t);
    if (ws.length) {
      lines.push("【今日写作】（请按四项标准批改）");
      ws.forEach((w) => {
        lines.push(`  ${w.task}｜题目：${w.prompt}`);
        lines.push(`  正文（${countWords(w.essay)} 词）：\n${w.essay}`);
      });
      lines.push("");
    }
    const un = s.vocabBook.filter((v) => !v.mastered);
    const stats = s.wordStats || {};
    const weakEntries = Object.entries(stats)
      .filter(([, st]) => st && (st.status === "weak" || (st.weakMarks || 0) > 0))
      .sort((a, b) => (b[1].weakMarks || 0) - (a[1].weakMarks || 0));
    lines.push(`生词本未掌握 ${un.length} 词（请编进明天的串文并抽测）`);
    if (un.length) {
      lines.push("  " + un.slice(0, 80).map((v) => {
        const st = stats[v.word.toLowerCase()];
        return st && st.weakMarks ? `${v.word}(不熟×${st.weakMarks})` : v.word;
      }).join(", "));
    }
    if (weakEntries.length) {
      lines.push(`重点标注不熟词 ${weakEntries.length} 个（优先次日复现 & 周度长文大串烧）：`);
      lines.push("  " + weakEntries.slice(0, 40).map(([w, st]) => `${w}×${st.weakMarks || 1}`).join(", "));
    }
    const et = s.examTracker;
    lines.push("");
    lines.push(`【考位】${et.booked ? "已报名 " + (et.bookedInfo || "") : et.lastCheck ? "最近刷官网 " + et.lastCheck : "还没刷过官网"}`);
    return lines.join("\n");
  }

  // ==================== 1) 冲刺总览 ====================
  function renderDashboard() {
    ensureFields();
    const root = $("dashboardRoot");
    if (!root) return;
    const s = S();
    const t = today();
    const examDate = s.examDate || "2027-01-23";
    const sched = getSprintSchedule(examDate);
    const totalDays = sched.totalDays;
    const phases = sched.phases;
    const prog = getSprintProgress();
    const daysLeft = Math.max(0, diffDays(t, examDate));
    // Follow actual sequential study day so Day 1 always starts cleanly in Phase 1
    const seqForPhase = Math.max(1, Math.min(totalDays, prog.activeSeq || 1));
    const phaseIdx = phases.findIndex((p) => seqForPhase >= p.startDay && seqForPhase <= p.endDay);
    const safePhaseIdx = phaseIdx >= 0 ? phaseIdx : 0;
    const phase = phases[safePhaseIdx];
    syncGuideScheduleDom(sched, safePhaseIdx);

    // 当前顺序进度（严格按 Day 1 → Day 2 → ... 推进，未完成不跳过）
    const dayObj = prog.activeDay;
    const tasks = dayObj ? dayObj.tasks || [] : [];
    const stepStat = dayObj ? App.getStepStatus(dayObj) : null;
    const doneCount = stepStat ? stepStat.doneCount : tasks.filter((x) => x.done).length;
    const stepTotal = stepStat ? 8 : tasks.length;
    const pct = stepTotal ? Math.round((doneCount / stepTotal) * 100) : 0;
    const C = 2 * Math.PI * 52;

    // 统计
    const vocabTotal = s.vocabBook.length;
    const vocabMastered = s.vocabBook.filter((v) => v.mastered).length;
    const coreWords = s.days.reduce((sum, d) => sum + (d.words ? d.words.length : 0), 0);
    const [wkMon, wkSun] = weekRange(t);
    const wkW = s.writings.filter((w) => w.date >= wkMon && w.date <= wkSun);
    const wkT1 = wkW.filter((w) => w.task === "Task 1").length;
    const wkT2 = wkW.filter((w) => w.task === "Task 2").length;

    const estL = estimateBand("listening");
    const estR = estimateBand("reading");
    const estW = writingAvg();
    const spPracticed = s.speakingTopics.filter((x) => String(x.draft || "").trim().length >= 8 || x.polished || x.mastered).length;
    const spPolished = s.speakingTopics.filter((x) => x.polished).length;

    // 考位提醒
    const et = s.examTracker;
    const sinceCheck = et.lastCheck ? diffDays(et.lastCheck, t) : null;
    const examWarn = !et.booked && (sinceCheck === null || sinceCheck >= 2);

    const tip = COACH_TIPS[(Math.max(prog.activeSeq, 1) - 1) % COACH_TIPS.length];

    const skill = (key, label, est, extra) => {
      const base = BASE[key], target = TARGET[key];
      const cur = est != null ? est : base;
      const p = Math.max(0, Math.min(100, ((cur - 4) / (7 - 4)) * 100));
      const tp = ((target - 4) / 3) * 100;
      const reached = cur >= target;
      return `
        <div class="skill-card ${reached ? "reached" : ""}">
          <div class="skill-top">
            <span class="skill-name">${label}</span>
            <span class="skill-est">${cur.toFixed(1)}<small>${est != null ? "近期模考估分" : "当前基准 Band"}</small></span>
          </div>
          <div class="skill-bar">
            <div class="skill-fill" style="width:${p}%"></div>
            <div class="skill-target" style="left:${tp}%" title="目标 Band ${target.toFixed(1)}"></div>
          </div>
          <div class="skill-foot"><span>起点 ${base.toFixed(1)}</span><span>${extra}</span><span>目标 <b>${target.toFixed(1)}</b></span></div>
        </div>`;
    };

    // 真实 7 列周历（周一至周日 · 进度按天顺延、不可跳过）
    const calStartD = parseDate(START);
    const startOffset = (calStartD.getDay() + 6) % 7; // Mon=0..Sun=6
    const gridStart = addDays(START, -startOffset);
    const calEndD = parseDate(examDate);
    const endOffset = 6 - ((calEndD.getDay() + 6) % 7);
    const gridEnd = addDays(examDate, endOffset);
    const totalGridDays = diffDays(gridStart, gridEnd) + 1;

    let calCells = "";
    for (let i = 0; i < totalGridDays; i++) {
      const d = addDays(gridStart, i);
      const inRange = d >= START && d <= examDate;
      if (!inRange) {
        calCells += `<div class="cal-cell is-pad" aria-hidden="true"></div>`;
        continue;
      }
      const isExam = d === examDate;
      const isToday = d === t;
      const isPast = d < t;
      const isFuture = d > t;
      const a = activityFor(d, prog);
      const dayNum = parseInt(d.slice(8), 10);
      const monthNum = parseInt(d.slice(5, 7), 10);
      const showMonth = dayNum === 1 || d === START;

      const comp = a.completedList || [];
      let badgeHtml = "";
      let linkDayId = "";
      let tipLines = [`${monthNum}月${dayNum}日 (${d})`];

      if (isExam) {
        badgeHtml = `<span class="cal-tag is-exam">考</span>`;
        tipLines.push("目标机考日 · Band 6.0");
      } else if (comp.length && isToday && !prog.allLoadedDone && prog.activeDay) {
        const tagTxt = `D${comp[comp.length - 1].seq}·D${prog.activeSeq}`;
        badgeHtml = `<span class="cal-tag is-active">${tagTxt}</span>`;
        linkDayId = prog.activeDay.id;
        tipLines.push(`今日接续进度：Day ${prog.activeSeq}（不可跳过）`);
      } else if (comp.length) {
        const tagTxt = comp.length === 1 ? `D${comp[0].seq}` : `D${comp[0].seq}-${comp[comp.length - 1].seq}`;
        badgeHtml = `<span class="cal-tag is-done">${tagTxt}</span>`;
        linkDayId = comp[comp.length - 1].day.id;
      } else if (isToday && !prog.allLoadedDone && prog.activeDay) {
        badgeHtml = `<span class="cal-tag is-active">D${prog.activeSeq}</span>`;
        linkDayId = prog.activeDay.id;
        tipLines.push(`今日接续进度：Day ${prog.activeSeq}（不可跳过）`);
      } else if (isPast && a.score === 0) {
        tipLines.push("未打卡（进度不跳过，自动顺延）");
      }

      if (a.detail.length) tipLines.push(a.detail.join(" · "));

      const cls = [
        "cal-cell",
        `lv${a.level}`,
        isToday ? "is-today" : "",
        isExam ? "is-exam-day" : "",
        isPast && a.score === 0 ? "is-missed" : "",
        isFuture && !isExam ? "is-future" : "",
        comp.length ? "is-completed" : "",
        linkDayId ? "is-clickable" : ""
      ].filter(Boolean).join(" ");

      calCells += `
        <div class="${cls}" ${linkDayId ? `data-cal-day="${esc(linkDayId)}"` : ""} title="${esc(tipLines.join("\n"))}">
          ${showMonth ? `<span class="cal-month">${monthNum}月</span>` : ""}
          <span class="cal-num">${dayNum}</span>
          ${badgeHtml}
        </div>`;
    }

    const heroKicker = t < START
      ? `闭关即将开始 · ${t}`
      : prog.allLoadedDone
      ? `已完成 ${prog.completedCount} / ${totalDays} 天 · ${t}`
      : `当前进度 Day ${prog.activeSeq} / ${totalDays} · 已完成 ${prog.completedCount} 天 · ${t}`;

    root.innerHTML = `
      <div class="dash-grid">
        <div class="card dash-hero">
          <div class="hero-left">
            <div class="hero-kicker">${heroKicker}</div>
            <h2 class="hero-title">${phase.name} <span class="hero-range">${phase.range}</span></h2>
            <ul class="hero-focus">${phase.focus.map((f) => `<li><span class="focus-dot"></span>${esc(f)}</li>`).join("")}</ul>
            <div class="hero-actions">
              <button class="btn btn-primary" data-dash="go-daily">${prog.allLoadedDone ? `回顾 Day ${prog.activeSeq} →` : `继续 Day ${prog.activeSeq} 计划 →`}</button>
              <button class="btn btn-outline" data-dash="report">生成今日汇报</button>
              <button class="btn btn-outline ${s.checkins[t] ? "active-toggle" : ""}" data-dash="checkin">${s.checkins[t] ? "✓ 今日已打卡" : "今日打卡"}</button>
            </div>
          </div>
          <div class="hero-right">
            <div class="ring-wrap" title="当前顺延计划完成度">
              <svg viewBox="0 0 120 120" class="ring">
                <circle cx="60" cy="60" r="52" class="ring-bg"></circle>
                <circle cx="60" cy="60" r="52" class="ring-fg" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct / 100)}"></circle>
              </svg>
              <div class="ring-text"><strong>${pct}%</strong><span>Day ${prog.activeSeq} · ${doneCount}/${stepTotal} 步</span></div>
            </div>
            <div class="hero-mini">
              <div><strong>${daysLeft}</strong><span>天后考试</span></div>
              <div><strong>${prog.completedCount}</strong><span>已完成天</span></div>
            </div>
          </div>
        </div>

        <div class="card dash-tip">
          <div class="tip-head">
            <svg class="sf-icon-title" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"></path></svg>
            <span>今日提醒</span>
          </div>
          <p>${esc(tip)}</p>
          ${examWarn ? `<div class="exam-alert">${sinceCheck === null ? "尚未锁定正式考期" : `已 ${sinceCheck} 天未确认考位`} · 可在下方考位卡片记录正式场次。</div>` : ""}
        </div>
      </div>

      <div id="routeCardMount"></div>

      <div class="skill-grid">
        ${skill("L", "Listening · 听力", estL, `${s.practiceRecords.filter((r) => r.type === "listening").length} 次精听`)}
        ${skill("R", "Reading · 阅读", estR, `${s.practiceRecords.filter((r) => r.type === "reading").length} 次精读`)}
        ${skill("S", "Speaking · 口语", null, `已练 ${spPracticed}/${s.speakingTopics.length} 题${spPolished ? ` · 定稿 ${spPolished}` : ""}`)}
        ${skill("W", "Writing · 写作", estW, `${s.writings.length} 篇`)}
      </div>

      <div class="dash-grid two">
        <div class="card">
          <div class="card-head-row cal-card-head">
            <div class="cal-title-group">
              <h3 class="card-section-title">备考日历</h3>
              <span class="cal-prog-pill">已完成 ${prog.completedCount} / ${totalDays}</span>
            </div>
            <div class="heat-legend">少 <i class="lv0"></i><i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><i class="lv4"></i> 多</div>
          </div>
          <div class="phase-strip">
            ${phases.map((p, i) => `<div class="phase-seg ph${i} ${i === safePhaseIdx ? "current" : ""}" style="flex:${diffDays(p.from, p.to) + 1}"><b>${p.name.split(" · ")[0]}</b><span>${mmdd(p.from)}–${mmdd(p.to)}</span></div>`).join("")}
          </div>
          <div class="cal-weekdays"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
          <div class="cal-grid">${calCells}</div>
          <p class="muted heat-note">进度按天顺延、不可跳过：若前一天未完成，今天仍从 <b>Day ${prog.activeSeq}</b> 接续；全部勾选后将在当天日历点亮 <b>D${prog.activeSeq}</b> 完成徽章。</p>
        </div>

        <div class="card">
          <h3 class="card-section-title">听力 / 阅读正确率走势</h3>
          ${trendChart()}
        </div>
      </div>

      <div class="dash-grid three">
        <div class="card stat-card">
          <h3 class="card-section-title">词汇积累</h3>
          <div class="big-stats">
            <div><strong>${coreWords}</strong><span>串文高频词</span></div>
            <div><strong>${vocabTotal}</strong><span>生词本</span></div>
            <div><strong>${vocabMastered}</strong><span>已掌握</span></div>
          </div>
          <div class="mini-bar"><div style="width:${vocabTotal ? (vocabMastered / vocabTotal) * 100 : 0}%"></div></div>
          <button class="btn btn-sm btn-outline full-width" data-dash="go-vocab">去生词本抽测 →</button>
        </div>

        <div class="card stat-card">
          <h3 class="card-section-title">本周写作配额 <small class="muted">${mmdd(wkMon)}–${mmdd(wkSun)}</small></h3>
          <div class="quota-row ${wkT1 >= 1 ? "ok" : ""}"><span>小作文 Task 1</span><b>${wkT1} / 1</b></div>
          <div class="quota-row ${wkT2 >= 1 ? "ok" : ""}"><span>大作文 Task 2</span><b>${wkT2} / 1</b></div>
          <button class="btn btn-sm btn-outline full-width" data-dash="go-writing">去写作批改 →</button>
        </div>

        <div class="card stat-card">
          <h3 class="card-section-title">正式考期与场次</h3>
          ${et.booked
            ? `<div class="booked-box">✓ 已锁定考场<br><b>${esc(et.bookedInfo || "")}</b></div>
               <button class="btn btn-sm btn-ghost full-width" data-dash="unbook">修改场次信息</button>`
            : `<p class="muted">记录正式考试日期与上下午场次，便于倒计时与模考生物钟对齐。</p>
               <div class="check-status ${examWarn ? "warn" : "ok"}">${et.lastCheck ? `上次确认：${et.lastCheck}（${sinceCheck === 0 ? "今天" : sinceCheck + " 天前"}）` : "尚未填写场次信息"}</div>
               <div class="btn-row">
                 <button class="btn btn-sm btn-primary" data-dash="book">填写考期场次</button>
                 <button class="btn btn-sm btn-outline" data-dash="checked">已确认</button>
               </div>`}
        </div>
      </div>
    `;
  }

  function trendChart() {
    const recs = S().practiceRecords
      .filter((r) => r.correct !== "" && r.correct != null && Number(r.total) > 0)
      .map((r) => ({ ...r, acc: Math.min(100, (Number(r.correct) / Number(r.total)) * 100) }))
      .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
    if (!recs.length) {
      return `
        <div class="empty-chart apple-ghost-chart">
          <svg viewBox="0 0 420 120" class="ghost-wave-svg" aria-hidden="true">
            <defs>
              <linearGradient id="gwGrad" x1="0" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#0071e3" stop-opacity="0.08"/>
                <stop offset="50%" stop-color="#0071e3" stop-opacity="0.38"/>
                <stop offset="100%" stop-color="#6366f1" stop-opacity="0.1"/>
              </linearGradient>
            </defs>
            <line x1="20" x2="400" y1="30" y2="30" class="grid-line" stroke-dasharray="3 4"/>
            <line x1="20" x2="400" y1="60" y2="60" class="grid-line" stroke-dasharray="3 4"/>
            <line x1="20" x2="400" y1="90" y2="90" class="grid-line" stroke-dasharray="3 4"/>
            <path d="M 24 86 C 95 82, 130 48, 205 54 C 275 60, 320 26, 396 22" fill="none" stroke="url(#gwGrad)" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="205" cy="54" r="3.5" fill="#0071e3" opacity="0.45"/>
            <circle cx="396" cy="22" r="4" fill="#6366f1" opacity="0.6"/>
          </svg>
          <p class="ghost-chart-title">暂无精听 / 精读曲线数据</p>
          <span class="muted">在「精听 &amp; 精读记录」录入对题数后，将自动绘制正确率走势并折算 Band 分数</span>
        </div>`;
    }
    const W = 520, H = 220, pl = 34, pr = 12, pt = 14, pb = 26;
    const iw = W - pl - pr, ih = H - pt - pb;
    const x = (i) => pl + (recs.length === 1 ? iw / 2 : (i / (recs.length - 1)) * iw);
    const y = (v) => pt + ih - (v / 100) * ih;
    const series = (type) => recs.map((r, i) => ({ r, i })).filter((p) => p.r.type === type);
    const path = (pts) => pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.r.acc).toFixed(1)}`).join(" ");
    const L = series("listening"), R = series("reading");
    const target = 57.5; // ≈ 23/40 → 6.0
    let grid = "";
    [0, 25, 50, 75, 100].forEach((v) => {
      grid += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="grid-line"/><text x="${pl - 6}" y="${y(v) + 4}" class="axis-text" text-anchor="end">${v}</text>`;
    });
    const dots = (pts, cls) => pts.map((p) => `<circle cx="${x(p.i)}" cy="${y(p.r.acc)}" r="4" class="${cls}"><title>${p.r.date} ${p.r.source}\n${p.r.correct}/${p.r.total}（≈ ${rawToBand(p.r.correct, p.r.total, p.r.type)} 分）</title></circle>`).join("");
    const labels = recs.map((r, i) => (recs.length <= 8 || i % Math.ceil(recs.length / 8) === 0 ? `<text x="${x(i)}" y="${H - 6}" class="axis-text" text-anchor="middle">${mmdd(r.date)}</text>` : "")).join("");
    const last = (pts) => (pts.length ? pts[pts.length - 1].r : null);
    const lr = last(L), rr = last(R);
    return `
      <svg viewBox="0 0 ${W} ${H}" class="trend-svg">
        ${grid}
        <line x1="${pl}" x2="${W - pr}" y1="${y(target)}" y2="${y(target)}" class="target-line"/>
        <text x="${W - pr}" y="${y(target) - 5}" class="target-text" text-anchor="end">6.0 分线 ≈ 58%</text>
        ${L.length > 1 ? `<path d="${path(L)}" class="line-l"/>` : ""}
        ${R.length > 1 ? `<path d="${path(R)}" class="line-r"/>` : ""}
        ${dots(L, "dot-l")}${dots(R, "dot-r")}
        ${labels}
      </svg>
      <div class="trend-legend">
        <span><i class="lg-l"></i>听力${lr ? ` · 最近 ${lr.correct}/${lr.total} ≈ <b>${rawToBand(lr.correct, lr.total, "listening")}</b>` : ""}</span>
        <span><i class="lg-r"></i>阅读${rr ? ` · 最近 ${rr.correct}/${rr.total} ≈ <b>${rawToBand(rr.correct, rr.total, "reading")}</b>` : ""}</span>
      </div>
      <p class="muted">分数按剑桥官方 40 题换算表估算（非 40 题的部分练习按比例折算）。</p>`;
  }

  function bindDashboard() {
    $("dashboardRoot").addEventListener("click", (e) => {
      const calCell = e.target.closest("[data-cal-day]");
      if (calCell) {
        App.selectDay(calCell.dataset.calDay);
        App.goTab("daily");
        return;
      }
      const b = e.target.closest("[data-dash]");
      if (!b) return;
      const s = S();
      const act = b.dataset.dash;
      if (act === "go-daily") {
        const prog = getSprintProgress();
        if (prog.activeDay) App.selectDay(prog.activeDay.id);
        App.goTab("daily");
      } else if (act === "go-vocab") App.goTab("vocab");
      else if (act === "go-writing") App.goTab("writing");
      else if (act === "report") openReport();
      else if (act === "checkin") {
        const t = today();
        if (s.checkins[t]) delete s.checkins[t]; else s.checkins[t] = true;
        App.save();
        if (s.checkins[t]) App.toast("打卡成功，继续稳步推进");
      } else if (act === "checked") {
        s.examTracker.lastCheck = today();
        s.examTracker.log.unshift(today());
        App.save();
        App.toast("已记录，后天记得再刷一次");
      } else if (act === "book") {
        const info = prompt("填写正式考期与场次（如：2027-01-23（周六）· 上午口语 / 下午机考）", `${s.examDate || "2027-01-23"}（周六）· 上午口语 / 下午机考`);
        if (info === null) return;
        s.examTracker.booked = true;
        s.examTracker.bookedInfo = info.trim();
        s.examTracker.userCleared = false;
        const m = info.match(/20\d\d-\d{2}-\d{2}/);
        if (m) s.examDate = m[0];
        App.save();
        App.refresh();
        App.toast("考期与场次已更新，倒计时已同步");
      } else if (act === "unbook") {
        const info = prompt("修改正式考期与场次（清空则切回待定状态）", s.examTracker.bookedInfo || "");
        if (info === null) return;
        s.examTracker.booked = Boolean(info.trim());
        s.examTracker.bookedInfo = info.trim();
        s.examTracker.userCleared = !s.examTracker.booked;
        const m = info.match(/20\d\d-\d{2}-\d{2}/);
        if (m) s.examDate = m[0];
        App.save();
        App.refresh();
      }
    });
  }

  function openReport() {
    const text = buildReport();
    let modal = $("modalReport");
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "modal-backdrop hidden";
      modal.id = "modalReport";
      modal.innerHTML = `
        <div class="modal-dialog">
          <div class="modal-header"><h3>今日学习汇报</h3><button class="cloud-close-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button></div>
          <div class="modal-body">
            <p class="muted">自动汇总了今天的任务、精听精读、口语草稿、写作和未掌握生词。复制后直接发给 AI 教练即可批改 + 生成明天的计划。</p>
            <textarea id="reportText" class="textarea-input full-width code-area" rows="16"></textarea>
          </div>
          <div class="modal-footer"><button class="btn btn-ghost" data-close>关闭</button><button class="btn btn-primary" id="btnCopyReport">${SF_COPY} <span>复制汇报</span></button></div>
        </div>`;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("[data-close]")) modal.classList.add("hidden");
      });
      modal.querySelector("#btnCopyReport").addEventListener("click", () => {
        copyText($("reportText").value);
        setTimeout(() => App.markStepDone("8", "已复制今日汇报"), 900);
      });
    }
    $("reportText").value = text;
    modal.classList.remove("hidden");
  }

  // ==================== 2) 写作批改 ====================
  let writingFilter = "all";
  let writingTimer = null;
  let writingTimerLeft = 0;

  function countWords(text) {
    const m = String(text || "").trim().match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:[.,]\d+)*%?/g);
    return m ? m.length : 0;
  }

  const BAND_OPTS = ["", "4.0", "4.5", "5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0"];
  const CRITERIA = [
    ["tr", "TR / TA", "任务回应"],
    ["cc", "CC", "连贯衔接"],
    ["lr", "LR", "词汇丰富"],
    ["gra", "GRA", "语法准确"]
  ];

  function renderWritingShell() {
    const root = $("writingRoot");
    root.innerHTML = `
      <div class="writing-layout">
        <div class="card writing-editor">
          <div class="card-head-row">
            <h2 class="card-section-title" id="wrFormTitle">新写一篇（仿机考打字）</h2>
            <div class="wr-timer">
              <span id="wrTimerDisplay">--:--</span>
              <button class="btn btn-sm btn-outline" data-wr-timer="1200">20 分</button>
              <button class="btn btn-sm btn-outline" data-wr-timer="2400">40 分</button>
              <button class="btn btn-sm btn-ghost" data-wr-timer="0">停</button>
            </div>
          </div>
          <input type="hidden" id="wrEditId" />
          <div class="form-row-3">
            <div>
              <label class="field-label">类型</label>
              <select id="wrTask" class="select-input full-width">
                <option value="Task 2">大作文 Task 2（≥250 词 · 40 分钟）</option>
                <option value="Task 1">小作文 Task 1（≥150 词 · 20 分钟）</option>
              </select>
            </div>
            <div>
              <label class="field-label">日期</label>
              <input type="date" id="wrDate" class="text-input full-width" />
            </div>
            <div>
              <label class="field-label">来源</label>
              <input type="text" id="wrSource" class="text-input full-width" placeholder="如：剑10 Test 1" />
            </div>
          </div>
          <label class="field-label">题目</label>
          <textarea id="wrPrompt" class="textarea-input full-width" rows="2" placeholder="粘贴作文题目..."></textarea>
          <div class="essay-head">
            <label class="field-label">正文</label>
            <span class="word-count" id="wrWordCount">0 词</span>
          </div>
          <textarea id="wrEssay" class="textarea-input full-width essay-area" rows="14" spellcheck="false" placeholder="在这里打字（机考没有拼写检查，这里也关掉了）..."></textarea>
          <details class="score-details" id="wrScoreBox">
            <summary>批改结果（AI 批改后填这里）</summary>
            <div class="criteria-grid">
              ${CRITERIA.map(([k, a, b]) => `
                <div><label class="field-label">${a} <small>${b}</small></label>
                <select id="wr_${k}" class="select-input full-width">${BAND_OPTS.map((o) => `<option value="${o}">${o || "—"}</option>`).join("")}</select></div>`).join("")}
              <div class="overall-box"><span>总分</span><strong id="wrOverall">—</strong></div>
            </div>
            <label class="field-label">批改意见 / 升级版</label>
            <textarea id="wrFeedback" class="textarea-input full-width" rows="5" placeholder="把 AI 的批改意见、高分改写句粘贴到这里..."></textarea>
          </details>
          <div class="form-actions">
            <button class="btn btn-primary" id="btnSaveWriting">保存作文</button>
            <button class="btn btn-outline" id="btnCopyWriting">${SF_COPY} <span>复制给 AI 批改</span></button>
            <button class="btn btn-ghost hidden" id="btnCancelWriting">取消编辑</button>
          </div>
        </div>

        <div class="writing-side">
          <div class="card">
            <div class="summary-stats wr-stats" id="wrStats"></div>
            <div class="filter-pills" id="wrFilter">
              <button class="pill active" data-f="all">全部</button>
              <button class="pill" data-f="Task 2">大作文</button>
              <button class="pill" data-f="Task 1">小作文</button>
            </div>
          </div>
          <div class="records-stack" id="wrList"></div>
        </div>
      </div>`;
    $("wrDate").value = today();
  }

  function calcOverall() {
    const vals = CRITERIA.map(([k]) => parseFloat($("wr_" + k).value)).filter((v) => !isNaN(v));
    if (vals.length < 4) return "";
    return roundBand(vals.reduce((a, b) => a + b, 0) / 4).toFixed(1);
  }

  function resetWritingForm() {
    $("wrEditId").value = "";
    $("wrTask").value = "Task 2";
    $("wrDate").value = today();
    ["wrSource", "wrPrompt", "wrEssay", "wrFeedback"].forEach((id) => ($(id).value = ""));
    CRITERIA.forEach(([k]) => ($("wr_" + k).value = ""));
    $("wrOverall").textContent = "—";
    $("wrFormTitle").textContent = "新写一篇（仿机考打字）";
    $("btnCancelWriting").classList.add("hidden");
    $("wrScoreBox").open = false;
    updateWordCount();
  }

  function updateWordCount() {
    const n = countWords($("wrEssay").value);
    const min = $("wrTask").value === "Task 1" ? 150 : 250;
    const el = $("wrWordCount");
    el.textContent = `${n} / ${min} 词`;
    el.classList.toggle("ok", n >= min);
  }

  function renderWritingList() {
    ensureFields();
    const s = S();
    const list = s.writings.filter((w) => writingFilter === "all" || w.task === writingFilter);
    const scored = s.writings.filter((w) => w.overall);
    const avg = scored.length ? (scored.reduce((a, w) => a + Number(w.overall), 0) / scored.length).toFixed(1) : "--";
    const best = scored.length ? Math.max(...scored.map((w) => Number(w.overall))).toFixed(1) : "--";
    $("wrStats").innerHTML = `
      <div class="stat-box"><span class="stat-label">大作文</span><strong>${s.writings.filter((w) => w.task === "Task 2").length} 篇</strong></div>
      <div class="stat-box"><span class="stat-label">小作文</span><strong>${s.writings.filter((w) => w.task === "Task 1").length} 篇</strong></div>
      <div class="stat-box"><span class="stat-label">平均分</span><strong>${avg}</strong></div>
      <div class="stat-box"><span class="stat-label">最高分</span><strong>${best}</strong></div>`;
    const badge = $("writingCountBadge");
    if (badge) badge.textContent = s.writings.length;
    if (!list.length) {
      $("wrList").innerHTML = `<div class="card empty-state">还没有作文。每周至少 1 大 1 小，写完点「复制给 AI 批改」发给教练。</div>`;
      return;
    }
    $("wrList").innerHTML = list.map((w) => `
      <div class="card record-card wr-card">
        <div class="wr-card-head">
          <span class="pill-tag ${w.task === "Task 1" ? "t1" : "t2"}">${w.task === "Task 1" ? "小作文" : "大作文"}</span>
          <span class="muted">${esc(w.date)}${w.source ? " · " + esc(w.source) : ""} · ${countWords(w.essay)} 词</span>
          <span class="wr-score ${w.overall ? "" : "pending"}">${w.overall ? w.overall : "待批改"}</span>
        </div>
        <p class="wr-prompt">${esc(w.prompt || "（无题目）")}</p>
        ${w.overall ? `<div class="wr-crit">${CRITERIA.map(([k, a]) => `<span>${a} <b>${w[k] || "—"}</b></span>`).join("")}</div>` : ""}
        <details><summary>展开正文${w.feedback ? " & 批改" : ""}</summary>
          <div class="wr-essay">${esc(w.essay).replace(/\n/g, "<br>")}</div>
          ${w.feedback ? `<div class="wr-feedback"><b>批改意见：</b><br>${esc(w.feedback).replace(/\n/g, "<br>")}</div>` : ""}
        </details>
        <div class="record-actions">
          <button class="btn btn-sm btn-ghost" data-wr-edit="${w.id}">编辑 / 填分</button>
          <button class="btn btn-sm btn-ghost" data-wr-copy="${w.id}">${SF_COPY} <span>复制给 AI</span></button>
          <button class="btn btn-sm btn-danger-ghost" data-wr-del="${w.id}">删除</button>
        </div>
      </div>`).join("");
  }

  function writingToAiText(w) {
    return `请按雅思官方四项标准（TR/TA、CC、LR、GRA）批改我的${w.task === "Task 1" ? "小作文 Task 1" : "大作文 Task 2"}，给出各项分数、主要扣分点、逐句修改和一段 Band 6.5–7 的升级版：\n\n【题目】${w.prompt}\n\n【正文】（${countWords(w.essay)} 词）\n${w.essay}`;
  }

  function bindWriting() {
    $("wrEssay").addEventListener("input", updateWordCount);
    $("wrTask").addEventListener("change", updateWordCount);
    CRITERIA.forEach(([k]) => $("wr_" + k).addEventListener("change", () => ($("wrOverall").textContent = calcOverall() || "—")));

    // 自动草稿：防止误关页面丢稿
    const DRAFT_KEY = "ielts_sprint_writing_draft";
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d && d.essay) { $("wrPrompt").value = d.prompt || ""; $("wrEssay").value = d.essay; $("wrTask").value = d.task || "Task 2"; updateWordCount(); }
    } catch (e) { /* ignore */ }
    const saveDraft = () => {
      if ($("wrEditId").value) return;
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ prompt: $("wrPrompt").value, essay: $("wrEssay").value, task: $("wrTask").value }));
    };
    ["wrPrompt", "wrEssay"].forEach((id) => $(id).addEventListener("input", saveDraft));

    $("btnSaveWriting").addEventListener("click", () => {
      const essay = $("wrEssay").value.trim();
      if (!essay) return App.toast("请先输入作文正文");
      const s = S();
      const id = $("wrEditId").value;
      const payload = {
        id: id || "wr-" + Date.now(),
        task: $("wrTask").value,
        date: $("wrDate").value || today(),
        source: $("wrSource").value.trim(),
        prompt: $("wrPrompt").value.trim(),
        essay,
        feedback: $("wrFeedback").value.trim(),
        overall: calcOverall()
      };
      CRITERIA.forEach(([k]) => (payload[k] = $("wr_" + k).value));
      if (id) {
        const i = s.writings.findIndex((w) => w.id === id);
        if (i >= 0) s.writings[i] = payload;
      } else s.writings.unshift(payload);
      s.writings.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
      localStorage.removeItem(DRAFT_KEY);
      App.save();
      resetWritingForm();
      const wordCnt = essay.split(/\s+/).filter(Boolean).length;
      if (wordCnt >= 40 || essay.length >= 120) {
        if (!App.markStepDone("5", `已保存作文 (${wordCnt} 词)`)) App.toast(id ? "作文已更新" : "作文已保存");
      } else {
        App.toast(id ? "作文草稿已更新（满 40 词后自动打勾第 5 步）" : "作文草稿已保存（满 40 词后自动打勾第 5 步）");
      }
    });

    $("btnCopyWriting").addEventListener("click", () => {
      const essay = $("wrEssay").value.trim();
      if (!essay) return App.toast("请先输入作文正文");
      copyText(writingToAiText({ task: $("wrTask").value, prompt: $("wrPrompt").value.trim(), essay }));
    });
    $("btnCancelWriting").addEventListener("click", resetWritingForm);

    $("wrFilter").addEventListener("click", (e) => {
      const p = e.target.closest(".pill");
      if (!p) return;
      $("wrFilter").querySelectorAll(".pill").forEach((x) => x.classList.remove("active"));
      p.classList.add("active");
      writingFilter = p.dataset.f;
      renderWritingList();
    });

    $("wrList").addEventListener("click", (e) => {
      const s = S();
      const ed = e.target.closest("[data-wr-edit]");
      const cp = e.target.closest("[data-wr-copy]");
      const dl = e.target.closest("[data-wr-del]");
      if (ed) {
        const w = s.writings.find((x) => x.id === ed.dataset.wrEdit);
        if (!w) return;
        $("wrEditId").value = w.id;
        $("wrTask").value = w.task;
        $("wrDate").value = w.date;
        $("wrSource").value = w.source || "";
        $("wrPrompt").value = w.prompt || "";
        $("wrEssay").value = w.essay || "";
        $("wrFeedback").value = w.feedback || "";
        CRITERIA.forEach(([k]) => ($("wr_" + k).value = w[k] || ""));
        $("wrOverall").textContent = calcOverall() || "—";
        $("wrFormTitle").textContent = "编辑作文 / 填写批改分数";
        $("btnCancelWriting").classList.remove("hidden");
        $("wrScoreBox").open = true;
        updateWordCount();
        if (App && typeof App.scrollToEl === "function") App.scrollToEl($("writingRoot"), 14);
        else $("writingRoot").scrollIntoView({ behavior: "smooth" });
      } else if (cp) {
        const w = s.writings.find((x) => x.id === cp.dataset.wrCopy);
        if (w) copyText(writingToAiText(w));
      } else if (dl) {
        if (!confirm("确定删除这篇作文？")) return;
        s.writings = s.writings.filter((x) => x.id !== dl.dataset.wrDel);
        App.save();
      }
    });

    document.querySelectorAll("[data-wr-timer]").forEach((b) =>
      b.addEventListener("click", () => {
        clearInterval(writingTimer);
        writingTimerLeft = Number(b.dataset.wrTimer);
        const disp = $("wrTimerDisplay");
        const draw = () => {
          const m = Math.floor(writingTimerLeft / 60), sec = writingTimerLeft % 60;
          disp.textContent = `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
          disp.classList.toggle("urgent", writingTimerLeft > 0 && writingTimerLeft <= 300);
        };
        if (!writingTimerLeft) { disp.textContent = "--:--"; disp.classList.remove("urgent"); return; }
        draw();
        writingTimer = setInterval(() => {
          writingTimerLeft--;
          draw();
          if (writingTimerLeft <= 0) { clearInterval(writingTimer); App.toast("时间到，停笔检查"); }
        }, 1000);
      })
    );
  }

  // ==================== 3) 全局查词 ====================
  function formatSynonymsInline(w) {
    if (!w || !Array.isArray(w.synonyms) || !w.synonyms.length) return "";
    return w.synonyms
      .map((s) => (typeof s === "string" ? s : `${s.en}${s.cn ? "（" + s.cn + "）" : ""}`))
      .join(" · ");
  }

  // Search index is built once and reused until the next save (typing no longer re-joins every word)
  let searchIndexCache = null;
  const occPillCache = new Map();
  function invalidateSearchCache() {
    searchIndexCache = null;
    occPillCache.clear();
  }

  function getCoreSearchIndex() {
    if (searchIndexCache) return searchIndexCache;
    const list = [];
    S().days.forEach((d) => (d.words || []).forEach((w) => {
      const synText = formatSynonymsInline(w);
      const antText = Array.isArray(w.antonyms)
        ? w.antonyms.map((a) => (typeof a === "string" ? a : `${a.en} ${a.cn || ""}`)).join(" ")
        : "";
      const hay = [w.word, ...(w.forms || []), w.cn, w.enDef || "", ...(w.senses || []), synText, antText, ...(w.collocations || []), w.tip].join(" ").toLowerCase();
      list.push({ item: { ...w, day: d, synText }, hay });
    }));
    searchIndexCache = list;
    return list;
  }

  function searchAll(q) {
    const s = S();
    const query = q.trim().toLowerCase();
    const core = [];
    getCoreSearchIndex().forEach((x) => {
      if (!query || x.hay.includes(query)) core.push(x.item);
    });
    const vocab = s.vocabBook.filter((v) => !query || [v.word, v.meaning, v.note].join(" ").toLowerCase().includes(query));
    const syn = [];
    s.practiceRecords.forEach((r) => (r.synonyms || "").split(/\n+/).forEach((line) => {
      const l = line.trim();
      if (l && (!query || l.toLowerCase().includes(query))) syn.push({ line: l, rec: r });
    }));
    return { core, vocab, syn };
  }

  function hl(text, q) {
    const t = esc(text || "");
    if (!q) return t;
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return t.replace(new RegExp(`(${esc(safe)})`, "ig"), "<mark>$1</mark>");
  }

  let srLiveTimer = null;
  let srLoadingTimer = null;
  let srLiveQueryId = 0;
  let srInputRaf = 0;

  function renderOccPillsHtml(word, forms) {
    if (!App || typeof App.findWordOccurrences !== "function") return "";
    const key = String(word || "").toLowerCase() + "|" + (forms || []).join(",");
    if (occPillCache.has(key)) return occPillCache.get(key);
    const occ = App.findWordOccurrences(word, forms || []);
    let html = "";
    if (occ.totalSources) {
      const pills = [
        ...occ.practices.map((p) => `<span class="sr-occ-pill is-pr">真题：${esc(p.source)} (${esc(p.typeLabel)})</span>`),
        ...occ.days.map((d) => `<span class="sr-occ-pill">${esc(d.shortLabel)}</span>`)
      ];
      html = `<div class="sr-occ-row">${pills.join("")}</div>`;
    }
    occPillCache.set(key, html);
    return html;
  }

  function renderSearch() {
    const q = $("globalSearchInput").value.trim();
    const { core, vocab, syn } = searchAll(q);
    const isEn = /^[a-z][a-z\s'-]*$/i.test(q);
    const box = $("globalSearchResults");
    const lim = q ? 40 : 12;
    let html = "";
    if (q) {
      html += `<div class="search-online">
        <span class="muted">在线词典：</span>
        <a href="https://dictionary.cambridge.org/zhs/词典/英语-汉语-简体/${encodeURIComponent(q)}" target="_blank" rel="noopener">剑桥词典 ↗</a>
        <a href="https://www.youdao.com/result?word=${encodeURIComponent(q)}&lang=en" target="_blank" rel="noopener">有道 ↗</a>
        ${isEn ? `<button class="btn btn-sm btn-ghost" data-s-speak="${esc(q)}">${SF_SPEAK} <span>朗读</span></button>` : ""}
        ${isEn && !s_inVocab(q) ? `<button class="btn btn-sm btn-outline" data-s-add="${esc(q)}">+ 一键自动收录</button>` : ""}
      </div>`;
      if (isEn && q.length >= 2 && !core.some((w) => w.word.toLowerCase() === q.toLowerCase())) {
        html += `<div id="srLiveOnlineSlot"></div>`;
      }
    }
    html += `<div class="search-group"><div class="sg-title">串文高频词 <span>${core.length}</span></div>`;
    html += core.length ? core.slice(0, lim).map((w) => `
      <div class="sr-item">
        <div class="sr-main">
          <b class="sr-word">${hl(w.word, q)}</b><span class="phonetic">${esc(w.phonetic || "")}</span><span class="muted">${esc(w.pos || "")}</span>
          <span class="cat-chip">${esc(w.category || "")}</span>
        </div>
        <div class="sr-cn">${hl(w.cn, q)}</div>
        ${w.synText ? `<div class="sr-tip"><b>高频同义替换：</b>${hl(w.synText, q)}</div>` : ""}
        ${w.tip ? `<div class="sr-tip">${hl(w.tip, q)}</div>` : ""}
        ${renderOccPillsHtml(w.word, w.forms)}
        <div class="sr-actions">
          <button class="btn btn-sm btn-ghost" data-s-speak="${esc(w.word)}" title="朗读">${SF_SPEAK}</button>
          <button class="btn btn-sm btn-ghost" data-s-goday="${esc(w.day.id)}">${esc((w.day.label || "").split(" · ")[0])} →</button>
          ${s_inVocab(w.word) ? `<span class="muted">✓ 已在生词本</span>` : `<button class="btn btn-sm btn-ghost" data-s-addcore="${esc(w.word)}" data-cn="${esc(w.cn)}" data-cat="${esc(w.category || "")}">存生词本</button>`}
        </div>
      </div>`).join("") : `<div class="sr-empty">站内暂无匹配，上方将自动联网查词</div>`;
    html += `</div>`;

    html += `<div class="search-group"><div class="sg-title">我的生词本 <span>${vocab.length}</span></div>`;
    html += vocab.length ? vocab.slice(0, lim).map((v) => `
      <div class="sr-item">
        <div class="sr-main"><b class="sr-word">${hl(v.word, q)}</b>${v.phonetic ? `<span class="phonetic">${esc(v.phonetic)}</span>` : ""}<span class="cat-chip">${esc(v.category)}</span>${v.mastered ? `<span class="ok-chip">已掌握</span>` : ""}</div>
        <div class="sr-cn">${hl(v.meaning, q)}</div>
        ${v.note ? `<div class="sr-tip">${hl(v.note, q)}</div>` : ""}
        ${renderOccPillsHtml(v.word)}
        <div class="sr-actions"><button class="btn btn-sm btn-ghost" data-s-speak="${esc(v.word)}" title="朗读">${SF_SPEAK}</button></div>
      </div>`).join("") : `<div class="sr-empty">${q ? "生词本里没有" : "生词本还是空的"}</div>`;
    html += `</div>`;

    html += `<div class="search-group"><div class="sg-title">同义替换库（来自精听精读记录） <span>${syn.length}</span></div>`;
    html += syn.length ? syn.slice(0, lim * 2).map((x) => `
      <div class="sr-item syn"><span>${hl(x.line, q)}</span><span class="muted">${esc(x.rec.source)}</span></div>`).join("") : `<div class="sr-empty">在精听精读记录里填“同义替换”，这里会自动汇总成你的专属替换库</div>`;
    html += `</div>`;
    const prevSlot = $("srLiveOnlineSlot");
    const prevLive = prevSlot ? prevSlot.innerHTML : "";
    box.innerHTML = html;

    // Live debounced online dictionary lookup for unknown English words
    clearTimeout(srLiveTimer);
    clearTimeout(srLoadingTimer);
    const slot = $("srLiveOnlineSlot");
    if (slot && isEn && q.length >= 2 && App && typeof App.lookupWordOnline === "function") {
      const myReq = ++srLiveQueryId;
      const instant = typeof App.peekWordLookup === "function" && App.peekWordLookup(q);
      // Keep the previous card on screen (dimmed) instead of flashing a loading line on every keystroke
      if (prevLive) {
        slot.innerHTML = prevLive;
        slot.classList.add("is-stale");
      }
      if (!instant) {
        srLoadingTimer = setTimeout(() => {
          const cur = $("srLiveOnlineSlot");
          if (myReq !== srLiveQueryId || !cur) return;
          if (!cur.innerHTML.trim()) cur.innerHTML = `<div class="sr-online-card"><span class="muted">正在联网查词「${esc(q)}」的音标、中文释义与同义词…</span></div>`;
        }, 260);
      }
      srLiveTimer = setTimeout(async () => {
        const renderLiveCard = (res) => {
          if (myReq !== srLiveQueryId) return;
          const curSlot = $("srLiveOnlineSlot");
          if (!curSlot) return;
          curSlot.classList.remove("is-stale");
          if (!res) {
            curSlot.innerHTML = "";
            return;
          }
          const synLine = Array.isArray(res.synonyms) && res.synonyms.length
            ? `<div class="sr-tip"><b>高频同义词：</b>${esc(res.synonyms.join(" / "))}</div>` : "";
          const sensesLine = Array.isArray(res.senses) && res.senses.length > 1
            ? `<div class="sr-tip" style="margin-top:3px;">${res.senses.map((s) => esc(s)).join(" · ")}</div>` : "";
          const occHtml = renderOccPillsHtml(res.word);
          const cnDisplay = res.cn ? `${res.pos && !res.cn.startsWith(res.pos) ? res.pos + " " : ""}${res.cn}` : "（暂未获取到中文释义，可点击上方有道/剑桥查看）";
          curSlot.innerHTML = `
            <div class="sr-online-card">
              <div class="sr-online-head">
                <div><b class="sr-word">${esc(res.word)}</b> <span class="phonetic">${esc(res.phonetic || "")}</span> <span class="muted">${esc(res.pos || "")}</span></div>
                <div style="display:flex;gap:6px;align-items:center;">
                  <button class="btn btn-sm btn-ghost" data-s-speak="${esc(res.word)}" title="朗读">${SF_SPEAK}</button>
                  ${s_inVocab(res.word) ? `<span class="muted">✓ 已在生词本</span>` : `<button class="btn btn-sm btn-primary" data-s-add="${esc(res.word)}">+ 存入生词本</button>`}
                </div>
              </div>
              <div class="sr-cn" style="font-weight:600;color:var(--text);">${esc(cnDisplay)}</div>
              ${sensesLine}
              ${res.enDef && res.enDef !== res.cn ? `<div class="muted" style="font-size:11.5px;margin-top:3px;">${esc(res.enDef)}</div>` : ""}
              ${res.example ? `<div class="muted" style="font-size:11.5px;margin-top:3px;font-style:italic;">e.g. ${esc(res.example)}</div>` : ""}
              ${synLine}
              ${occHtml}
            </div>`;
        };
        const res = await App.lookupWordOnline(q, { onPartial: renderLiveCard });
        renderLiveCard(res);
      }, instant ? 0 : 220);
    } else if (prevSlot && !slot) {
      ++srLiveQueryId;
    }
  }

  function s_inVocab(word) {
    const w = word.trim().toLowerCase();
    return S().vocabBook.some((v) => v.word.toLowerCase() === w);
  }

  function openSearch(prefill) {
    App.openModal("modalSearch");
    const inp = $("globalSearchInput");
    if (typeof prefill === "string") inp.value = prefill;
    renderSearch();
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }
  App.openSearch = openSearch;

  function bindSearch() {
    $("btnGlobalSearch").addEventListener("click", () => openSearch());
    $("globalSearchInput").addEventListener("input", () => {
      if (srInputRaf) return;
      srInputRaf = requestAnimationFrame(() => {
        srInputRaf = 0;
        renderSearch();
      });
    });
    document.addEventListener("keydown", (e) => {
      if (document.body.classList.contains("auth-locked")) return;
      const fcModal = $("modalFlashcard");
      const fcOpen = fcModal && !fcModal.classList.contains("hidden");
      const tag = (e.target.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        if (fcOpen) return;
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape") {
        // Flashcards handles its own layered Escape (menu -> modal); also close topmost overlay first
        if (fcOpen) return;
        const lightbox = $("modalImgLightbox");
        if (lightbox && !lightbox.classList.contains("hidden")) {
          lightbox.classList.add("hidden");
          return;
        }
        const r = $("modalReport");
        if (r && !r.classList.contains("hidden")) {
          r.classList.add("hidden");
          return;
        }
        const openModals = Array.from(document.querySelectorAll(".modal-backdrop:not(.hidden)"));
        if (openModals.length) {
          openModals[openModals.length - 1].classList.add("hidden");
        }
      }
    });
    $("globalSearchResults").addEventListener("click", (e) => {
      const sp = e.target.closest("[data-s-speak]");
      const gd = e.target.closest("[data-s-goday]");
      const ad = e.target.closest("[data-s-add]");
      const ac = e.target.closest("[data-s-addcore]");
      if (sp) App.speak(sp.dataset.sSpeak);
      else if (gd) { App.closeAllModals(); App.selectDay(gd.dataset.sGoday); App.goTab("daily"); }
      else if (ad) {
        App.addWord({ word: ad.dataset.sAdd, meaning: "", category: "雅思哥生词", autoEnrich: true });
        renderSearch();
      } else if (ac) {
        App.addWord({ word: ac.dataset.sAddcore, meaning: ac.dataset.cn, category: ac.dataset.cat || "雅思哥生词", autoEnrich: true });
        renderSearch();
      }
    });
  }

  // ==================== 4) 云端同步 + 4 设备在线控制 + 私人密码锁 ====================
  const SB_URL = "https://istontudjeojsheagpdl.supabase.co";
  const SB_KEY = "sb_publishable_LImM964KweOMgvVRnepJiw_SJVgc-BP";
  const LEGACY_AUTH_KEY = "ielts_sprint_auth_token_v2";
  const CLOUD_SESSION_KEY = "bandup_cloud_session_v1";
  const DEVICE_ID_KEY = "bandup_device_id_v1";
  const MAX_ONLINE_DEVICES = 4;

  const cloudState = {
    status: "idle",
    devices: [],
    lastCloudUpdatedAt: null,
    applyingCloud: false,
    pushing: false,
    pushTimer: null,
    pendingAuth: null,
    dedupedOnce: false,
    deduping: false
  };

  function hashString36(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0xdeadbeef;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193);
      h2 = Math.imul(h2 ^ c, 0x85ebca6b);
    }
    return (h1 >>> 0).toString(36).padStart(7, "0") + (h2 >>> 0).toString(36).padStart(7, "0");
  }

  function buildHardwareFingerprint() {
    const ua = navigator.userAgent || "";
    const plat = String(navigator.platform || "").trim();
    const isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const isIphone = /iPhone/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isMac = !isIpad && !isIphone && (/Mac/i.test(plat) || /Macintosh/i.test(ua));
    const isWin = /Win/i.test(plat) || /Windows/i.test(ua);
    const cls = isIphone ? "iPhone" : isIpad ? "iPad" : isAndroid ? "Android" : isMac ? "Mac" : isWin ? "Windows" : "Device";
    const sw = Math.round(Number(window.screen && window.screen.width) || 0);
    const sh = Math.round(Number(window.screen && window.screen.height) || 0);
    const w = Math.min(sw, sh);
    const h = Math.max(sw, sh);
    const dpr = Math.round(Number(window.devicePixelRatio || 1) * 10);
    return `${cls}|${w}x${h}@${dpr}|${plat}`;
  }

  function getHardwareDeviceId() {
    return "dev_hw_" + hashString36(buildHardwareFingerprint());
  }

  let fallbackDeviceId = null;
  function getDeviceId() {
    // Mobile (iOS Safari vs Home Screen PWA / private tab / ITP eviction) uses a stable hardware ID
    // so the exact same physical phone never creates multiple online device slots.
    if (!isCurrentDeviceDesktop()) {
      const hwId = getHardwareDeviceId();
      try { localStorage.setItem(DEVICE_ID_KEY, hwId); } catch (e) { /* ignore */ }
      return hwId;
    }
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (id && id.length >= 8) return id;
      id = "dev_" + (window.crypto && crypto.randomUUID
        ? crypto.randomUUID()
        : (Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 12)));
      localStorage.setItem(DEVICE_ID_KEY, id);
      return id;
    } catch (e) {
      if (!fallbackDeviceId) {
        fallbackDeviceId = "dev_mem_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      }
      return fallbackDeviceId;
    }
  }

  function getActiveDeviceId() {
    const sess = getCloudSession();
    if (sess && sess.deviceId) return sess.deviceId;
    return getDeviceId();
  }

  const DEVICE_LABEL_KEY = "bandup_device_label_v1";
  const DEVICE_NET_CACHE_KEY = "bandup_device_net_v2";
  const DEVICE_NET_TTL_MS = 5 * 60 * 1000;

  function isCurrentDeviceDesktop() {
    const ua = navigator.userAgent || "";
    const isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    if (/iPhone|Android|Mobile/i.test(ua) || isIpad) return false;
    return true;
  }

  function isDesktopDeviceName(name = "") {
    if (/iPhone|iPad|Android|手机|平板/i.test(name)) return false;
    if (/Mac|Windows|Linux|Desktop|电脑|PC/i.test(name)) return true;
    return false;
  }

  const TZ_CITY_MAP = {
    "Europe/Minsk": { city: "明斯克", cc: "BY" },
    "Asia/Shanghai": { city: "中国", cc: "CN" },
    "Asia/Chongqing": { city: "重庆", cc: "CN" },
    "Asia/Urumqi": { city: "乌鲁木齐", cc: "CN" },
    "Asia/Hong_Kong": { city: "香港", cc: "HK" },
    "Asia/Macau": { city: "澳门", cc: "MO" },
    "Asia/Taipei": { city: "台北", cc: "TW" },
    "Asia/Singapore": { city: "新加坡", cc: "SG" },
    "Asia/Tokyo": { city: "东京", cc: "JP" },
    "Asia/Seoul": { city: "首尔", cc: "KR" },
    "Europe/London": { city: "伦敦", cc: "GB" },
    "Europe/Moscow": { city: "莫斯科", cc: "RU" },
    "Europe/Berlin": { city: "柏林", cc: "DE" },
    "Europe/Paris": { city: "巴黎", cc: "FR" },
    "Europe/Warsaw": { city: "华沙", cc: "PL" },
    "Europe/Amsterdam": { city: "阿姆斯特丹", cc: "NL" },
    "America/New_York": { city: "纽约", cc: "US" },
    "America/Los_Angeles": { city: "洛杉矶", cc: "US" },
    "America/Chicago": { city: "芝加哥", cc: "US" },
    "America/Toronto": { city: "多伦多", cc: "CA" },
    "America/Vancouver": { city: "温哥华", cc: "CA" },
    "Australia/Sydney": { city: "悉尼", cc: "AU" },
    "Australia/Melbourne": { city: "墨尔本", cc: "AU" }
  };

  function getUtcOffsetLabel() {
    const mins = -new Date().getTimezoneOffset();
    const sign = mins >= 0 ? "+" : "-";
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m ? `UTC${sign}${h}:${String(m).padStart(2, "0")}` : `UTC${sign}${h}`;
  }

  function getLocalTimezoneInfo() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const offset = getUtcOffsetLabel();
      const hit = TZ_CITY_MAP[tz];
      if (hit) {
        return {
          tz,
          city: hit.city,
          cc: hit.cc,
          offset,
          label: `${hit.city} (${offset})`,
          regionFallback: `${hit.city} · ${hit.cc}`
        };
      }
      const tail = tz.includes("/") ? tz.split("/").pop().replace(/_/g, " ") : "";
      return {
        tz,
        city: tail,
        cc: "",
        offset,
        label: tail ? `${tail} (${offset})` : offset,
        regionFallback: tail || ""
      };
    } catch (e) {
      return { tz: "", city: "", cc: "", offset: "", label: "", regionFallback: "" };
    }
  }

  function inferRegionFromTimezone() {
    return getLocalTimezoneInfo().regionFallback || "";
  }

  function maskIpAddress(ip = "") {
    const s = String(ip || "").trim();
    if (!s) return "";
    if (s.includes(".")) {
      const parts = s.split(".");
      if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
    }
    if (s.includes(":")) {
      const parts = s.split(":").filter(Boolean);
      if (parts.length >= 2) return `${parts.slice(0, 2).join(":")}:…`;
    }
    return "";
  }

  function cleanIspName(org = "") {
    return String(org || "")
      .replace(/^AS\d+\s+/i, "")
      .replace(/\s+(LLC|Inc\.?|Ltd\.?|Corp\.?|Limited|Co\.?,?\s*Ltd\.?)$/i, "")
      .trim()
      .slice(0, 28);
  }

  function computeProxyMismatch(net) {
    if (!net || !net.label) return false;
    const local = getLocalTimezoneInfo();
    if (local.cc && net.countryCode) {
      return local.cc.toUpperCase() !== net.countryCode.toUpperCase();
    }
    if (local.tz && net.timezone && local.tz !== net.timezone) {
      const lCont = local.tz.split("/")[0];
      const gCont = net.timezone.split("/")[0];
      if (lCont !== gCont) return true;
    }
    return false;
  }

  let cachedDeviceNet = null;
  function getDeviceNetworkSync() {
    if (cachedDeviceNet) return cachedDeviceNet;
    try {
      const raw = sessionStorage.getItem(DEVICE_NET_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.label) {
          cachedDeviceNet = parsed;
          return parsed;
        }
      }
    } catch (e) { /* ignore */ }
    const local = getLocalTimezoneInfo();
    return {
      city: local.city,
      countryCode: local.cc,
      label: local.regionFallback || "未知地区",
      ipMasked: "",
      isp: "",
      timezone: local.tz,
      proxyMismatch: false,
      fromGeo: false,
      fetchedAt: 0
    };
  }

  function getDeviceRegionSync() {
    return getDeviceNetworkSync().label || "未知地区";
  }

  async function detectDeviceRegionAsync(forceRefresh = false) {
    if (!forceRefresh) {
      try {
        const raw = sessionStorage.getItem(DEVICE_NET_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.fromGeo && parsed.fetchedAt && Date.now() - parsed.fetchedAt < DEVICE_NET_TTL_MS) {
            parsed.proxyMismatch = computeProxyMismatch(parsed);
            cachedDeviceNet = parsed;
            return parsed.label;
          }
        }
      } catch (e) { /* ignore */ }
    }

    const tryFetch = (url) => {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3800);
      return fetch(url, { signal: ctrl.signal, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .finally(() => clearTimeout(t));
    };

    let net = null;
    const g1 = await tryFetch("https://get.geojs.io/v1/ip/geo.json");
    if (g1 && (g1.city || g1.country)) {
      const city = g1.city || g1.region || "";
      const cc = g1.country_code || g1.country || "";
      net = {
        city,
        countryCode: cc,
        label: [city, cc].filter(Boolean).join(" · "),
        ipMasked: maskIpAddress(g1.ip),
        isp: cleanIspName(g1.organization_name || g1.organization || ""),
        timezone: g1.timezone || "",
        fromGeo: true,
        fetchedAt: Date.now()
      };
    } else {
      const g2 = await tryFetch("https://ipwho.is/");
      if (g2 && g2.success !== false && (g2.city || g2.country)) {
        const city = g2.city || g2.region || "";
        const cc = g2.country_code || g2.country || "";
        net = {
          city,
          countryCode: cc,
          label: [city, cc].filter(Boolean).join(" · "),
          ipMasked: maskIpAddress(g2.ip),
          isp: cleanIspName((g2.connection && (g2.connection.isp || g2.connection.org)) || ""),
          timezone: (g2.timezone && g2.timezone.id) || "",
          fromGeo: true,
          fetchedAt: Date.now()
        };
      }
    }

    if (!net || !net.label) {
      const local = getLocalTimezoneInfo();
      net = {
        city: local.city,
        countryCode: local.cc,
        label: local.regionFallback || "未知地区",
        ipMasked: "",
        isp: "",
        timezone: local.tz,
        fromGeo: false,
        fetchedAt: Date.now()
      };
    }
    net.proxyMismatch = computeProxyMismatch(net);
    cachedDeviceNet = net;
    try { sessionStorage.setItem(DEVICE_NET_CACHE_KEY, JSON.stringify(net)); } catch (e) { /* ignore */ }
    return net.label;
  }

  function detectGpuChip() {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) return "";
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const raw = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
      const lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      if (!raw) return "";
      const mChip = raw.match(/Apple\s+M\d+(?:\s+(?:Pro|Max|Ultra))?/i);
      if (mChip) return mChip[0].replace(/\s+/g, " ");
      if (/Apple\s+GPU/i.test(raw)) return "Apple Silicon";
      const nv = raw.match(/(?:NVIDIA\s+)?(GeForce\s+(?:RTX|GTX)\s+\d{3,4}(?:\s+(?:Ti|SUPER|Laptop))?)/i);
      if (nv) return nv[1].replace(/\s+/g, " ");
      const amd = raw.match(/(Radeon\s+(?:RX\s+)?[A-Z0-9]+(?:\s+[A-Z0-9]+)?)/i);
      if (amd) return amd[1].replace(/\s+/g, " ");
      const intel = raw.match(/(Intel(?:\(R\))?\s+(?:Iris|UHD|Arc)[^,)/]*)/i);
      if (intel) return intel[1].replace(/\(R\)/gi, "").replace(/\s+/g, " ").trim().slice(0, 24);
    } catch (e) { /* ignore */ }
    return "";
  }

  function detectDisplaySpec(isApple) {
    try {
      const w = Math.round(window.screen && window.screen.width ? window.screen.width : 0);
      const h = Math.round(window.screen && window.screen.height ? window.screen.height : 0);
      if (!w || !h) return "";
      const dpr = Number(window.devicePixelRatio || 1);
      const dprTag = dpr >= 2
        ? (isApple && w >= 1024 ? "Retina" : `@${Number.isInteger(dpr) ? dpr : dpr.toFixed(1)}x`)
        : (dpr > 1.05 ? `@${dpr.toFixed(1)}x` : "");
      return dprTag ? `${w}×${h} ${dprTag}` : `${w}×${h}`;
    } catch (e) {
      return "";
    }
  }

  function trimVersion(ver = "", maxParts = 2) {
    const parts = String(ver || "").split(/[._]/).filter((x) => /^\d+$/.test(x));
    while (parts.length > maxParts) parts.pop();
    while (parts.length > 1 && parts[parts.length - 1] === "0") parts.pop();
    return parts.join(".");
  }

  function isStandalonePwa() {
    try {
      return Boolean(
        (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
        window.navigator.standalone === true
      );
    } catch (e) {
      return false;
    }
  }

  let cachedDeviceSpecs = null;
  let deviceSpecsPromise = null;

  function buildDeviceSpecsSync(highEntropy = null, isBrave = false) {
    const ua = navigator.userAgent || "";
    const plat = navigator.platform || "";
    const isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const isIphone = /iPhone/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isMac = !isIpad && !isIphone && (/Mac/i.test(plat) || /Macintosh/i.test(ua));
    const isWin = /Win/i.test(plat) || /Windows/i.test(ua);
    const isLinux = !isAndroid && /Linux/i.test(ua);
    const isApple = isIphone || isIpad || isMac;

    const hePlat = (highEntropy && highEntropy.platform) || "";
    const heVer = (highEntropy && highEntropy.platformVersion) || "";
    const heArch = (highEntropy && highEntropy.architecture) || "";
    const heBitness = (highEntropy && highEntropy.bitness) || "";
    const heModel = ((highEntropy && highEntropy.model) || "").trim();

    let deviceType = "Desktop";
    let os = "";

    if (isIphone) {
      deviceType = "iPhone";
      const m = ua.match(/OS\s+(\d+[_.]\d+(?:[_.]\d+)?)\s+like Mac OS X/i);
      const v = m ? trimVersion(m[1], 2) : "";
      os = v ? `iOS ${v}` : "iOS";
    } else if (isIpad) {
      deviceType = "iPad";
      const m = ua.match(/OS\s+(\d+[_.]\d+(?:[_.]\d+)?)\s+like Mac OS X/i);
      const v = m ? trimVersion(m[1], 2) : "";
      os = v ? `iPadOS ${v}` : "iPadOS";
    } else if (isAndroid) {
      const uaModel = (ua.match(/;\s*([^;)]+?)\s+Build\//i) || [])[1] || "";
      const model = heModel || (uaModel && !/^K$/i.test(uaModel.trim()) ? uaModel.trim() : "");
      deviceType = model || "Android";
      const v = trimVersion(heVer || (ua.match(/Android\s+(\d+(?:\.\d+)?)/i) || [])[1] || "", 2);
      os = v ? `Android ${v}` : "Android";
    } else if (isMac) {
      const sw = window.screen ? window.screen.width : 0;
      const sh = window.screen ? window.screen.height : 0;
      const ratio = sh ? sw / sh : 0;
      const dpr = Number(window.devicePixelRatio || 1);
      const looksLaptop = dpr >= 2 && sw <= 2056 && ratio >= 1.5 && ratio <= 1.65;
      deviceType = looksLaptop ? "MacBook" : "Mac";
      if (/mac/i.test(hePlat) && heVer) {
        const v = trimVersion(heVer, 2);
        os = v ? `macOS ${v}` : "macOS";
      } else {
        const m = ua.match(/Mac OS X\s+(\d+)[_.](\d+)(?:[_.](\d+))?/i);
        if (m) {
          const major = parseInt(m[1], 10);
          const minor = parseInt(m[2], 10);
          // Modern Safari/Chrome freeze UA at 10_15_7; avoid misreporting Catalina on modern macOS
          if (major >= 11) os = `macOS ${major}.${minor}`;
          else os = "macOS";
        } else {
          os = "macOS";
        }
      }
    } else if (isWin) {
      deviceType = "Windows PC";
      if (/win/i.test(hePlat) && heVer) {
        const major = parseInt(String(heVer).split(".")[0], 10);
        if (!isNaN(major) && major >= 13) os = "Windows 11";
        else if (!isNaN(major) && major >= 1) os = "Windows 10";
        else os = "Windows";
      } else {
        os = /Windows NT 10\.0/i.test(ua) ? "Windows 10/11" : "Windows";
      }
    } else if (isLinux) {
      deviceType = "Linux PC";
      os = "Linux";
    }

    let browser = "Browser";
    let browserVer = "";
    const brands = (highEntropy && Array.isArray(highEntropy.fullVersionList) ? highEntropy.fullVersionList : [])
      .filter((b) => b && b.brand && !/Not[^a-z]*A[^a-z]*Brand|Chromium/i.test(b.brand));

    if (/MicroMessenger/i.test(ua)) {
      browser = "微信";
      browserVer = trimVersion((ua.match(/MicroMessenger\/([\d.]+)/i) || [])[1] || "", 2);
    } else if (isBrave || /Brave/i.test(ua)) {
      browser = "Brave";
      const br = brands.find((b) => /Brave/i.test(b.brand)) || brands.find((b) => /Chrome/i.test(b.brand));
      browserVer = trimVersion((br && br.version) || (ua.match(/Chrome\/([\d.]+)/i) || [])[1] || "", 1);
    } else if (/Edg\//i.test(ua) || /EdgiOS/i.test(ua)) {
      browser = "Edge";
      const br = brands.find((b) => /Edge/i.test(b.brand));
      browserVer = trimVersion((br && br.version) || (ua.match(/Edg(?:iOS)?\/([\d.]+)/i) || [])[1] || "", 1);
    } else if (/OPR\//i.test(ua)) {
      browser = "Opera";
      browserVer = trimVersion((ua.match(/OPR\/([\d.]+)/i) || [])[1] || "", 1);
    } else if (/CriOS\//i.test(ua) || (/Chrome\//i.test(ua) && !/Edg\//i.test(ua))) {
      browser = "Chrome";
      const br = brands.find((b) => /Google Chrome/i.test(b.brand));
      browserVer = trimVersion((br && br.version) || (ua.match(/(?:CriOS|Chrome)\/([\d.]+)/i) || [])[1] || "", 1);
    } else if (/FxiOS\//i.test(ua) || /Firefox\//i.test(ua)) {
      browser = "Firefox";
      browserVer = trimVersion((ua.match(/(?:FxiOS|Firefox)\/([\d.]+)/i) || [])[1] || "", 1);
    } else if (/Safari\//i.test(ua)) {
      browser = "Safari";
      browserVer = trimVersion((ua.match(/Version\/([\d.]+)/i) || [])[1] || "", 2);
    }

    const browserLabel = browserVer ? `${browser} ${browserVer}` : browser;
    const isPwa = isStandalonePwa();

    let chip = detectGpuChip();
    if (isMac) {
      if (!chip && /arm/i.test(heArch)) chip = "Apple Silicon";
      else if (!chip && /x86/i.test(heArch)) chip = "Intel";
    } else if (!chip && !isIphone && !isIpad) {
      if (/arm/i.test(heArch)) chip = heBitness === "64" ? "ARM64" : "ARM";
      else if (/x86/i.test(heArch)) chip = heBitness === "64" ? "x64" : "x86";
    }
    if (isIphone || isIpad) chip = "";

    const screen = detectDisplaySpec(isApple);

    return {
      deviceType,
      os,
      chip,
      browser,
      browserLabel,
      isPwa,
      screen,
      enriched: Boolean(highEntropy)
    };
  }

  function getDeviceSpecsSync() {
    if (!cachedDeviceSpecs) {
      cachedDeviceSpecs = buildDeviceSpecsSync(null, false);
    }
    return cachedDeviceSpecs;
  }

  async function detectDeviceSpecsAsync() {
    if (cachedDeviceSpecs && cachedDeviceSpecs.enriched) return cachedDeviceSpecs;
    if (deviceSpecsPromise) return deviceSpecsPromise;
    deviceSpecsPromise = (async () => {
      let he = null;
      let isBrave = false;
      try {
        if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === "function") {
          he = await navigator.userAgentData.getHighEntropyValues([
            "platform",
            "platformVersion",
            "architecture",
            "bitness",
            "model",
            "fullVersionList",
            "mobile"
          ]);
        }
      } catch (e) { /* ignore */ }
      try {
        if (navigator.brave && typeof navigator.brave.isBrave === "function") {
          isBrave = await navigator.brave.isBrave();
        }
      } catch (e) { /* ignore */ }
      cachedDeviceSpecs = buildDeviceSpecsSync(he, isBrave);
      return cachedDeviceSpecs;
    })().finally(() => {
      deviceSpecsPromise = null;
    });
    return deviceSpecsPromise;
  }

  function getCustomDeviceLabel() {
    try { return (localStorage.getItem(DEVICE_LABEL_KEY) || "").trim(); } catch (e) { return ""; }
  }

  function detectBaseDeviceLabel() {
    const custom = getCustomDeviceLabel();
    if (custom) return custom;
    const sp = getDeviceSpecsSync();
    const client = sp.isPwa ? "桌面 Web App" : (sp.browserLabel || sp.browser);
    return `${sp.deviceType} · ${client}`;
  }

  function detectDeviceName() {
    const base = detectBaseDeviceLabel();
    const reg = getDeviceRegionSync();
    return reg && reg !== "未知地区" ? `${base} (${reg})` : base;
  }

  function buildMyDeviceProfile() {
    const sp = getDeviceSpecsSync();
    const net = getDeviceNetworkSync();
    const tz = getLocalTimezoneInfo();
    return {
      label: detectBaseDeviceLabel(),
      customNamed: Boolean(getCustomDeviceLabel()),
      hwKey: buildHardwareFingerprint(),
      deviceType: sp.deviceType,
      os: sp.os,
      chip: sp.chip,
      browser: sp.browserLabel || sp.browser,
      isPwa: sp.isPwa,
      screen: sp.screen,
      region: net.label || "未知地区",
      ipMasked: net.ipMasked || "",
      isp: net.isp || "",
      geoCc: net.countryCode || "",
      tzLabel: tz.label || "",
      tzCity: tz.city || "",
      tzCc: tz.cc || "",
      proxyMismatch: Boolean(net.proxyMismatch),
      isDesktop: isCurrentDeviceDesktop(),
      updatedAt: new Date().toISOString()
    };
  }

  function syncMyDeviceProfile(forcePush = false) {
    const st = S();
    if (!st.deviceProfiles || typeof st.deviceProfiles !== "object") st.deviceProfiles = {};
    const myId = getActiveDeviceId();
    const next = buildMyDeviceProfile();
    const prev = st.deviceProfiles[myId];
    const keys = [
      "label", "customNamed", "hwKey", "deviceType", "os", "chip", "browser",
      "isPwa", "screen", "region", "ipMasked", "isp", "geoCc",
      "tzLabel", "proxyMismatch", "isDesktop"
    ];
    const changed = !prev || keys.some((k) => prev[k] !== next[k]);
    if (changed || forcePush) {
      st.deviceProfiles[myId] = next;
      if (isUnlocked()) {
        App.save();
        renderOnlineDevices();
        updateLaunchSplashMeta();
      }
    }
  }

  function isSamePhysicalDeviceRow(devRow, myId, myProf, profiles) {
    if (!devRow || !devRow.device_id || devRow.device_id === myId) return false;
    const otherProf = (profiles && profiles[devRow.device_id]) || null;
    if (otherProf && otherProf.hwKey && myProf.hwKey && otherProf.hwKey === myProf.hwKey) {
      return true;
    }
    const rawName = String(devRow.device_name || "");
    const otherIsDesktop = otherProf ? !!otherProf.isDesktop : isDesktopDeviceName(rawName);
    if (!myProf.isDesktop) {
      if (otherIsDesktop) return false;
      const myType = String(myProf.deviceType || "").toLowerCase();
      const otherType = String((otherProf && otherProf.deviceType) || "").toLowerCase();
      const sameType = otherType
        ? otherType === myType
        : Boolean(myType && rawName.toLowerCase().includes(myType));
      if (!sameType) return false;
      if (otherProf && otherProf.screen && myProf.screen) {
        return otherProf.screen === myProf.screen;
      }
      return true;
    }
    if (otherProf && otherProf.isDesktop) {
      return Boolean(
        otherProf.deviceType &&
        otherProf.deviceType === myProf.deviceType &&
        otherProf.screen &&
        otherProf.screen === myProf.screen &&
        (otherProf.chip || "") === (myProf.chip || "") &&
        (otherProf.tzLabel || "") === (myProf.tzLabel || "")
      );
    }
    return false;
  }

  async function cleanupSameDeviceDuplicates({ force = false, silent = false } = {}) {
    if (cloudState.deduping) return 0;
    if (!force && cloudState.dedupedOnce) return 0;
    const sess = getCloudSession();
    if (!sess || !Array.isArray(cloudState.devices) || cloudState.devices.length <= 1) {
      cloudState.dedupedOnce = true;
      return 0;
    }
    const myId = sess.deviceId;
    const myProf = buildMyDeviceProfile();
    const profiles = (S().deviceProfiles && typeof S().deviceProfiles === "object") ? S().deviceProfiles : {};
    const dups = cloudState.devices.filter((d) => isSamePhysicalDeviceRow(d, myId, myProf, profiles));
    cloudState.dedupedOnce = true;
    if (!dups.length) return 0;

    cloudState.deduping = true;
    let kicked = 0;
    try {
      for (const d of dups) {
        try {
          const res = await sbRpc("bandup_kick", {
            p_device_id: sess.deviceId,
            p_token: sess.token,
            p_target_device_id: d.device_id
          });
          if (res && res.ok) {
            kicked++;
            if (Array.isArray(res.devices)) cloudState.devices = res.devices;
            if (S().deviceProfiles && S().deviceProfiles[d.device_id]) {
              delete S().deviceProfiles[d.device_id];
            }
          }
        } catch (e) { /* best-effort */ }
      }
      if (kicked > 0) {
        App.save();
        renderOnlineDevices();
        setCloudUiStatus(cloudState.status);
        if (!silent) App.toast(`已自动合并本机 ${kicked} 条重复登录记录`);
      }
    } finally {
      cloudState.deduping = false;
    }
    return kicked;
  }

  function deviceIconSvg(name = "", deviceType = "") {
    const target = `${deviceType} ${name}`;
    if (/iPhone|Android|Pixel|Xiaomi|Huawei|OPPO|vivo|SM-/i.test(target)) {
      return `<svg class="sf-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.8"></rect><line x1="10.5" y1="18.2" x2="13.5" y2="18.2"></line></svg>`;
    }
    if (/iPad/i.test(target)) {
      return `<svg class="sf-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"></rect><line x1="10.5" y1="17.8" x2="13.5" y2="17.8"></line></svg>`;
    }
    if (/^(Mac|Windows PC|Linux PC|Desktop)$/i.test(String(deviceType || "").trim())) {
      return `<svg class="sf-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.5" width="19" height="13" rx="2"></rect><path d="M8.5 20.5h7"></path><path d="M12 16.5v4"></path></svg>`;
    }
    return `<svg class="sf-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12.5" rx="2"></rect><path d="M2 19.5h20"></path></svg>`;
  }

  function fmtRelativeTime(iso) {
    if (!iso) return "刚刚";
    const ts = new Date(iso).getTime();
    if (isNaN(ts)) return "刚刚";
    const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (sec < 45) return "刚刚活跃";
    if (sec < 3600) return `${Math.floor(sec / 60)} 分钟前`;
    if (sec < 86400) return `${Math.floor(sec / 3600)} 小时前`;
    const d = new Date(ts);
    return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function fmtClockNow() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
  }

  async function sbRpc(fn, body) {
    const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: {
        apikey: SB_KEY,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(body || {})
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { /* ignore */ }
    if (!res.ok) {
      throw new Error((data && data.message) || `HTTP ${res.status}`);
    }
    return data;
  }

  function getCloudSession() {
    try {
      const sRaw = sessionStorage.getItem(CLOUD_SESSION_KEY);
      if (sRaw) {
        const sObj = JSON.parse(sRaw);
        if (sObj && sObj.token && sObj.deviceId) return sObj;
      }
      const lRaw = localStorage.getItem(CLOUD_SESSION_KEY);
      if (lRaw) {
        const lObj = JSON.parse(lRaw);
        if (lObj && lObj.token && lObj.deviceId && (!lObj.expires || lObj.expires > Date.now())) {
          return lObj;
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function saveCloudSession(token, deviceId, remember) {
    const payload = { token, deviceId, expires: Date.now() + 7 * 86400000 };
    try {
      localStorage.removeItem(LEGACY_AUTH_KEY);
      sessionStorage.removeItem(LEGACY_AUTH_KEY);
      sessionStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify(payload));
      if (remember) {
        localStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify(payload));
      } else {
        localStorage.removeItem(CLOUD_SESSION_KEY);
      }
    } catch (e) { /* ignore */ }
  }

  function clearCloudSession() {
    try {
      sessionStorage.removeItem(CLOUD_SESSION_KEY);
      localStorage.removeItem(CLOUD_SESSION_KEY);
      sessionStorage.removeItem(LEGACY_AUTH_KEY);
      localStorage.removeItem(LEGACY_AUTH_KEY);
    } catch (e) { /* ignore */ }
  }

  function isMeaningfulCloudState(st) {
    return !!(st && typeof st === "object" && Array.isArray(st.days) && st.days.length > 0);
  }

  function isUserTypingInApp() {
    const el = document.activeElement;
    if (!el || el.closest("#authGate")) return false;
    const tag = (el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function setCloudUiStatus(status, subText) {
    cloudState.status = status;
    const dotTop = $("cloudSyncDot");
    const dotModal = $("cloudModalDot");
    [dotTop, dotModal].forEach((dot) => {
      if (!dot) return;
      dot.classList.remove("is-synced", "is-syncing", "is-offline");
      if (status === "synced") dot.classList.add("is-synced");
      else if (status === "syncing") dot.classList.add("is-syncing");
      else if (status === "offline") dot.classList.add("is-offline");
    });

    const titleEl = $("cloudStatusTitle");
    const subEl = $("cloudStatusText");
    if (titleEl) {
      titleEl.textContent =
        status === "syncing"
          ? "正在与云端同步..."
          : status === "offline"
          ? "云端暂未连上（本地仍已保存）"
          : "云端实时同步中";
    }
    if (subEl && subText) subEl.textContent = subText;

    const count = cloudState.devices.length;
    const badge = $("cloudDeviceBadge");
    if (badge) {
      if (count > 0) {
        badge.textContent = `${count}/${MAX_ONLINE_DEVICES}`;
        badge.classList.remove("hidden");
      } else {
        badge.classList.add("hidden");
      }
    }
    const cntEl = $("cloudDeviceCount");
    if (cntEl) cntEl.textContent = `${count} / ${MAX_ONLINE_DEVICES}`;
  }

  function renderOnlineDevices() {
    const listEl = $("cloudDeviceList");
    if (!listEl) return;
    const myId = getActiveDeviceId();
    const myIsMaster = isCurrentDeviceDesktop();
    const profiles = (S().deviceProfiles && typeof S().deviceProfiles === "object") ? S().deviceProfiles : {};
    const devs = Array.isArray(cloudState.devices) ? [...cloudState.devices] : [];

    devs.sort((a, b) => {
      const aProf = profiles[a.device_id];
      const bProf = profiles[b.device_id];
      const aMaster = aProf ? !!aProf.isDesktop : isDesktopDeviceName(a.device_name || "");
      const bMaster = bProf ? !!bProf.isDesktop : isDesktopDeviceName(b.device_name || "");
      if (aMaster !== bMaster) return aMaster ? -1 : 1;
      if (a.device_id === myId) return -1;
      if (b.device_id === myId) return 1;
      return new Date(b.last_seen || 0) - new Date(a.last_seen || 0);
    });

    const otherDevs = devs.filter((d) => d.device_id !== myId);
    const kickAllBtn = $("btnKickAllOthers");
    if (kickAllBtn) {
      kickAllBtn.classList.toggle("hidden", !(myIsMaster && otherDevs.length > 0));
    }
    const roleHint = $("cloudDeviceRoleHint");
    if (roleHint) {
      roleHint.textContent = myIsMaster
        ? "当前为电脑主控端：可管理全部在线设备；同一台手机在网页与主屏幕已自动合并为 1 个名额（最多 4 台在线）。"
        : "同一台手机在 Safari 与主屏幕 Web App 已自动合并为 1 个名额，可移除其他移动端会话；电脑主控端需在电脑端管理。";
    }

    if (!devs.length) {
      listEl.innerHTML = `<div class="device-empty">暂无在线设备记录，点右上角「刷新」重新获取。</div>`;
      return;
    }

    listEl.innerHTML = devs
      .map((d) => {
        const isSelf = d.device_id === myId;
        const storedProf = profiles[d.device_id] || null;
        const prof = isSelf ? buildMyDeviceProfile() : storedProf;
        const rawName = d.device_name || "未知设备";
        const parenRegionMatch = rawName.match(/\(([^)]+)\)\s*$/);
        const displayName = (prof && prof.label) || rawName.replace(/\s*\([^)]+\)\s*$/, "") || rawName;
        const region = (prof && prof.region) || (parenRegionMatch ? parenRegionMatch[1] : "");
        const isMaster = prof ? !!prof.isDesktop : isDesktopDeviceName(rawName);

        const specParts = [];
        if (prof) {
          if (prof.os) specParts.push(prof.os);
          if (prof.chip) specParts.push(prof.chip);
          if (prof.browser && (prof.customNamed || prof.isPwa || !displayName.includes(prof.browser.split(" ")[0]))) {
            specParts.push(prof.browser);
          }
          if (prof.screen) specParts.push(prof.screen);
        }

        const netPieces = [];
        const hasRegion = region && region !== "未知地区";
        const tzLabel = prof && prof.tzLabel ? prof.tzLabel : "";
        const ipMasked = prof && prof.ipMasked ? prof.ipMasked : "";
        const isp = prof && prof.isp ? prof.isp : "";
        const exitTip = [isp ? `网络：${isp}` : "", ipMasked ? `IP：${ipMasked}` : ""].filter(Boolean).join(" · ");

        if (prof && prof.proxyMismatch && hasRegion) {
          if (tzLabel) {
            netPieces.push(`<span class="device-region-tag" title="设备系统时区">${esc(tzLabel)}</span>`);
          }
          netPieces.push(`<span class="device-exit-tag" title="${esc(exitTip || "当前网络出口位置")}">出口 ${esc(region)}</span>`);
        } else if (hasRegion) {
          netPieces.push(`<span class="device-region-tag" title="${esc(exitTip || "当前位置")}">${esc(region)}</span>`);
        } else if (tzLabel) {
          netPieces.push(`<span class="device-region-tag">${esc(tzLabel)}</span>`);
        }
        if (ipMasked) {
          netPieces.push(`<span class="device-ip-mono" title="${esc(isp ? `网络服务商：${isp}` : "已脱敏公网 IP")}">${esc(ipMasked)}</span>`);
        }
        netPieces.push(`<span>${esc(fmtRelativeTime(d.last_seen))}</span>`);

        return `
          <div class="device-row ${isSelf ? "is-self" : ""}">
            <div class="device-icon">${deviceIconSvg(displayName + " " + rawName, prof && prof.deviceType)}</div>
            <div class="device-meta">
              <div class="device-name-line">
                <strong class="device-name">${esc(displayName)}</strong>
                ${isMaster ? `<span class="device-master-badge">主控端</span>` : ""}
                ${prof && prof.isPwa ? `<span class="device-pwa-badge">PWA</span>` : ""}
                ${isSelf ? `<span class="device-self-badge">本机</span>` : `<span class="device-online-pill">在线</span>`}
              </div>
              ${specParts.length ? `<div class="device-spec-row">${esc(specParts.join(" · "))}</div>` : ""}
              <div class="device-sub-row">
                ${netPieces.join(`<span class="device-dot-sep">·</span>`)}
              </div>
            </div>
            <div class="device-act">
              ${
                isSelf
                  ? `<button type="button" class="device-rename-btn" data-rename-self="1" title="修改此设备显示名称">重命名</button>`
                  : (myIsMaster || !isMaster)
                    ? `<button class="btn btn-sm btn-danger-ghost" data-kick-device="${esc(d.device_id)}" data-kick-master="${isMaster ? "1" : "0"}">强制下线</button>`
                    : `<span class="device-readonly-note">主控端</span>`
              }
            </div>
          </div>`;
      })
      .join("");
  }

  function handleSessionKicked(msg) {
    clearTimeout(cloudState.pushTimer);
    cloudState.pushTimer = null;
    cloudState.devices = [];
    cloudState.dedupedOnce = false;
    clearCloudSession();
    setCloudUiStatus("offline", "当前设备登录状态已失效");
    App.closeAllModals();
    lockGate();
    App.toast(msg || "此设备已被移出在线列表，请重新登录");
  }

  async function cloudPull({ silent = true, forceApply = false } = {}) {
    const sess = getCloudSession();
    if (!sess) return false;
    setCloudUiStatus("syncing");
    try {
      const res = await sbRpc("bandup_pull", {
        p_device_id: sess.deviceId,
        p_token: sess.token
      });
      if (!res || !res.ok) {
        if (res && res.error === "SESSION_EXPIRED") {
          handleSessionKicked();
          return false;
        }
        setCloudUiStatus("offline", "云端返回异常，稍后自动重试");
        return false;
      }
      cloudState.devices = Array.isArray(res.devices) ? res.devices : [];
      renderOnlineDevices();

      const hasCloudData = isMeaningfulCloudState(res.state);
      const isNewer = res.updated_at && res.updated_at !== cloudState.lastCloudUpdatedAt;
      const busyEditing = !forceApply && (cloudState.pushing || cloudState.pushTimer || isUserTypingInApp());

      if (hasCloudData && (forceApply || isNewer) && !busyEditing) {
        cloudState.applyingCloud = true;
        try {
          App.applyCloudState(res.state);
          renderAll(true);
        } finally {
          cloudState.applyingCloud = false;
        }
        cloudState.lastCloudUpdatedAt = res.updated_at || null;
      } else if (!hasCloudData) {
        // Cloud has not been initialized yet; seed it with local state
        cloudPush(true);
        return true;
      }

      setCloudUiStatus("synced", `已同步 · ${fmtClockNow()}`);
      if (!silent) App.toast("已从云端拉取最新学习进度");
      if (!cloudState.dedupedOnce) {
        cleanupSameDeviceDuplicates({ force: false, silent: false });
      }
      return true;
    } catch (e) {
      setCloudUiStatus("offline", "网络波动，待恢复后自动同步");
      if (!silent) App.toast("拉取失败，请检查网络连接");
      return false;
    }
  }

  async function cloudPush(immediate = false, { notify = false } = {}) {
    const sess = getCloudSession();
    if (!sess || cloudState.applyingCloud) return false;

    if (!immediate) {
      clearTimeout(cloudState.pushTimer);
      cloudState.pushTimer = setTimeout(() => {
        cloudState.pushTimer = null;
        cloudPush(true);
      }, 1200);
      return true;
    }

    clearTimeout(cloudState.pushTimer);
    cloudState.pushTimer = null;
    cloudState.pushing = true;
    setCloudUiStatus("syncing", "正在上传最新改动...");
    try {
      const payload = structuredClone(App.state);
      delete payload.dark; // Keep light/dark theme per device
      const res = await sbRpc("bandup_push", {
        p_device_id: sess.deviceId,
        p_token: sess.token,
        p_state: payload
      });
      if (!res || !res.ok) {
        if (res && res.error === "SESSION_EXPIRED") {
          handleSessionKicked();
          return false;
        }
        setCloudUiStatus("offline", "上传未成功，稍后自动重试");
        return false;
      }
      cloudState.lastCloudUpdatedAt = res.updated_at || cloudState.lastCloudUpdatedAt;
      if (Array.isArray(res.devices)) {
        cloudState.devices = res.devices;
        renderOnlineDevices();
      }
      setCloudUiStatus("synced", `已同步 · ${fmtClockNow()}`);
      if (notify) App.toast("已上传当前进度到云端");
      return true;
    } catch (e) {
      setCloudUiStatus("offline", "离线模式：已保存本地，连网后请点上传");
      if (notify) App.toast("上传失败，请检查网络");
      return false;
    } finally {
      cloudState.pushing = false;
    }
  }

  async function cloudKick(targetDeviceId) {
    const sess = getCloudSession();
    if (!sess || !targetDeviceId) return;
    try {
      const res = await sbRpc("bandup_kick", {
        p_device_id: sess.deviceId,
        p_token: sess.token,
        p_target_device_id: targetDeviceId
      });
      if (!res || !res.ok) {
        if (res && res.error === "SESSION_EXPIRED") {
          handleSessionKicked();
          return;
        }
        App.toast("移除失败，请重试");
        return;
      }
      cloudState.devices = Array.isArray(res.devices) ? res.devices : [];
      if (S().deviceProfiles && S().deviceProfiles[targetDeviceId]) {
        delete S().deviceProfiles[targetDeviceId];
        App.save();
      }
      renderOnlineDevices();
      setCloudUiStatus("synced", `已同步 · ${fmtClockNow()}`);
      App.toast("已将该设备移出在线列表");
    } catch (e) {
      App.toast("网络异常，移除设备失败");
    }
  }

  async function cloudLogout() {
    const sess = getCloudSession();
    clearTimeout(cloudState.pushTimer);
    cloudState.pushTimer = null;
    clearCloudSession();
    cloudState.devices = [];
    cloudState.dedupedOnce = false;
    setCloudUiStatus("idle");
    if (!sess) return;
    try {
      await sbRpc("bandup_logout", {
        p_device_id: sess.deviceId,
        p_token: sess.token
      });
    } catch (e) { /* best-effort */ }
  }

  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(str);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    // Pure JS SHA-256 fallback for non-secure file:// contexts if subtle is unavailable
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = str.length * 8;
    let hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    str += "\x80";
    while ((str.length % 64) - 56) str += "\x00";
    for (let i = 0; i < str.length; i++) {
      const j = str.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? 0 : "") + b.toString(16);
      }
    }
    return result;
  }

  function isUnlocked() {
    return !!getCloudSession();
  }

  let authParticles = null;

  function unlockGate(instant = false) {
    const gate = $("authGate");
    if (!gate) return;
    if (instant) {
      gate.classList.add("hidden");
      document.body.classList.remove("auth-locked");
      if (authParticles) authParticles.stop();
      return;
    }
    gate.classList.add("unlocking");
    document.body.classList.remove("auth-locked");
    document.body.classList.add("auth-revealing");
    setTimeout(() => {
      gate.classList.add("hidden");
      gate.classList.remove("unlocking");
      document.body.classList.remove("auth-revealing");
      if (authParticles) authParticles.stop();
    }, 430);
  }

  const APPLE_ARROW_SVG = `<svg class="apple-arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
  const APPLE_CHECK_SVG = `<svg class="apple-arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

  function updateLaunchSplashMeta() {
    const greetEl = $("launchGreetingWord");
    const themeEl = $("launchThemeLine");
    const kickerEl = $("launchPodKicker");
    const metaEl = $("launchSplashMeta");
    const fillEl = $("launchPodFill");
    const sigEl = $("launchDeviceSig");
    try {
      const hr = new Date().getHours();
      if (greetEl) {
        greetEl.textContent = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
      }
      const prog = getSprintProgress();
      const day = prog.activeDay || S().days[0];
      const tasks = (day && Array.isArray(day.tasks)) ? day.tasks : [];
      const done = tasks.filter((t) => t.done).length;
      const total = tasks.length || 4;
      const pct = Math.round((done / total) * 100);
      const examDate = S().examDate || "2027-01-23";
      const daysLeft = Math.max(0, Math.ceil((new Date(examDate + "T00:00:00") - new Date(today() + "T00:00:00")) / 86400000));
      const dayTopic = (day && day.label && day.label.includes("·")) ? day.label.split("·").slice(1).join("·").trim() : "雅思机考闭关";

      if (themeEl) themeEl.textContent = `Day ${prog.activeSeq || 1} · ${dayTopic} · 距机考 ${daysLeft} 天`;
      if (kickerEl) kickerEl.textContent = `DAY ${prog.activeSeq || 1} · 8H SPRINT · ${pct}%`;
      if (metaEl) {
        metaEl.textContent = done >= total
          ? `今日 ${total} 项任务已全部完成 · 可复盘或刷闪卡`
          : `今日已完成 ${done} / ${total} 项 · 准备就绪，随时开始`;
      }
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (sigEl) {
        const label = detectBaseDeviceLabel();
        const net = getDeviceNetworkSync();
        const tz = getLocalTimezoneInfo();
        const loc = net.proxyMismatch ? (tz.label || net.label) : (net.label !== "未知地区" ? net.label : tz.label);
        const role = isCurrentDeviceDesktop() ? "主控端" : "";
        sigEl.textContent = [label, loc, role].filter(Boolean).join(" · ");
      }
    } catch (e) {
      if (metaEl) metaEl.textContent = "准备就绪，随时开始";
    }
  }

  function dismissLaunchSplash(instant = false) {
    const splash = $("launchSplash");
    if (!splash) {
      document.documentElement.classList.remove("has-saved-session", "pre-dark");
      return;
    }
    if (instant) {
      splash.classList.add("hidden");
      document.documentElement.classList.remove("has-saved-session", "pre-dark");
      return;
    }
    if (splash.classList.contains("is-leaving") || splash.classList.contains("hidden")) return;
    requestAnimationFrame(() => {
      splash.classList.add("is-leaving");
    });
    setTimeout(() => {
      splash.classList.add("hidden");
      splash.classList.remove("is-leaving");
      document.documentElement.classList.remove("has-saved-session", "pre-dark");
    }, 300);
  }

  function lockGate() {
    const gate = $("authGate");
    if (!gate) return;
    dismissLaunchSplash(true);
    clearCloudSession();
    cloudState.pendingAuth = null;
    if ($("authPass")) $("authPass").value = "";
    if ($("authError")) $("authError").classList.add("hidden");
    if ($("authMaxDevicesBox")) $("authMaxDevicesBox").classList.add("hidden");
    const submitBtn = gate.querySelector(".auth-submit");
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove("is-verifying", "is-success");
      submitBtn.innerHTML = APPLE_ARROW_SVG;
    }
    const card = gate.querySelector(".auth-card");
    if (card) card.classList.remove("is-verified", "is-verifying", "shake");
    gate.classList.remove("hidden", "unlocking");
    gate.classList.add("locking");
    document.body.classList.add("auth-locked");
    if (authParticles) {
      authParticles.setMode("idle");
      authParticles.start();
    }
    setTimeout(() => gate.classList.remove("locking"), 460);
    setTimeout(() => { if ($("authUser")) $("authUser").focus(); }, 120);
  }

  function showMaxDevicesBox(devices) {
    const box = $("authMaxDevicesBox");
    const list = $("authMaxDevicesList");
    if (!box || !list) return;
    const arr = Array.isArray(devices) ? devices : [];
    list.innerHTML = arr
      .map(
        (d) => `
        <div class="auth-max-item">
          <span class="auth-max-name">${esc(d.device_name || "未知设备")}</span>
          <span class="auth-max-time">${esc(fmtRelativeTime(d.last_seen))}</span>
        </div>`
      )
      .join("");
    box.classList.remove("hidden");
  }

  function initAuthGate() {
    const gate = $("authGate");
    const form = $("authForm");
    if (!gate || !form) return;

    // Clear legacy local-only token so every device registers with cloud sync cleanly
    try {
      localStorage.removeItem(LEGACY_AUTH_KEY);
      sessionStorage.removeItem(LEGACY_AUTH_KEY);
    } catch (e) { /* ignore */ }

    const splash = $("launchSplash");
    if (splash) {
      const amb = $("launchAmbient");
      if (amb && window.matchMedia && window.matchMedia("(hover: hover)").matches) {
        let ambRaf = 0;
        let ambX = 0;
        let ambY = 0;
        splash.addEventListener("pointermove", (e) => {
          if (splash.classList.contains("hidden") || splash.classList.contains("is-leaving")) return;
          ambX = e.clientX;
          ambY = e.clientY;
          if (ambRaf) return;
          ambRaf = requestAnimationFrame(() => {
            ambRaf = 0;
            amb.style.setProperty("--lx", `${ambX}px`);
            amb.style.setProperty("--ly", `${ambY}px`);
          });
        }, { passive: true });
      }

      splash.addEventListener("click", async (e) => {
        if (e.target.closest("#btnLaunchLock")) {
          e.stopPropagation();
          await cloudLogout();
          lockGate();
          return;
        }
        const quickBtn = e.target.closest("[data-launch-go]");
        if (quickBtn) {
          e.stopPropagation();
          const dest = quickBtn.dataset.launchGo;
          dismissLaunchSplash(false);
          setTimeout(() => {
            if (dest === "passage") {
              App.goTab("daily");
              setTimeout(() => {
                const p = document.querySelector("#tab-daily .pane-left");
                if (p && App && typeof App.scrollToEl === "function") App.scrollToEl(p, 14);
              }, 80);
            } else if (dest === "flashcards" && openFlashcardsFn) {
              openFlashcardsFn("today");
            } else if (dest === "analyzer") {
              openPassageAnalyzer("", "");
            } else if (dest === "checklist" && $("btnOpenChecklist")) {
              $("btnOpenChecklist").click();
            }
          }, 260);
          return;
        }
        // Clicking enter button or empty backdrop enters workspace
        if (e.target.closest("#btnLaunchEnter") || !e.target.closest("#launchPod")) {
          dismissLaunchSplash(false);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (splash.classList.contains("hidden") || !document.documentElement.classList.contains("has-saved-session")) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          dismissLaunchSplash(false);
        }
      });
    }

    if (isUnlocked()) {
      unlockGate(true);
      updateLaunchSplashMeta();
      Promise.all([detectDeviceSpecsAsync(), detectDeviceRegionAsync()]).then(() => {
        syncMyDeviceProfile();
        renderOnlineDevices();
        updateLaunchSplashMeta();
      });
      cloudPull({ silent: true }).then(() => {
        if (isUnlocked()) {
          syncMyDeviceProfile();
          updateLaunchSplashMeta();
        }
      }).catch(() => {});
    } else {
      dismissLaunchSplash(true);
      detectDeviceSpecsAsync();
      detectDeviceRegionAsync();
      document.body.classList.add("auth-locked");
      setTimeout(() => { if ($("authUser")) $("authUser").focus(); }, 50);
    }

    async function performCloudLogin({ hash, remember, kickOldest = false }) {
      const submitBtn = form.querySelector(".auth-submit");
      const kickBtn = $("btnKickOldestLogin");
      const card = gate.querySelector(".auth-card");
      const errEl = $("authError");
      const maxBox = $("authMaxDevicesBox");

      errEl.classList.add("hidden");
      if (!kickOldest && maxBox) maxBox.classList.add("hidden");
      if (card) {
        card.classList.remove("shake", "is-verified");
        card.classList.add("is-verifying");
      }
      if (authParticles) authParticles.setMode("verifying");

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add("is-verifying");
        submitBtn.innerHTML = `<span class="auth-spinner"></span>`;
      }
      if (kickBtn) kickBtn.disabled = true;

      await Promise.race([detectDeviceSpecsAsync(), new Promise((r) => setTimeout(r, 250))]);
      const deviceId = getDeviceId();
      const deviceName = detectDeviceName();

      try {
        const [res] = await Promise.all([
          sbRpc("bandup_login", {
            p_pass_hash: hash,
            p_device_id: deviceId,
            p_device_name: deviceName,
            p_kick_oldest: kickOldest
          }),
          new Promise((r) => setTimeout(r, 160))
        ]);

        if (res && res.ok && res.token) {
          cloudState.pendingAuth = null;
          if (maxBox) maxBox.classList.add("hidden");
          saveCloudSession(res.token, deviceId, remember);
          cloudState.devices = Array.isArray(res.devices) ? res.devices : [];
          renderOnlineDevices();

          if (card) {
            card.classList.remove("is-verifying");
            card.classList.add("is-verified");
          }
          if (authParticles) {
            authParticles.setMode("idle");
            authParticles.emitSuccessBurst();
          }
          if (submitBtn) {
            submitBtn.classList.remove("is-verifying");
            submitBtn.classList.add("is-success");
            submitBtn.innerHTML = APPLE_CHECK_SVG;
          }

          // Let the success tick paint first, then merge cloud data behind the gate
          requestAnimationFrame(() => setTimeout(() => {
            if (isMeaningfulCloudState(res.state)) {
              cloudState.applyingCloud = true;
              try {
                App.applyCloudState(res.state);
                renderAll(true);
              } finally {
                cloudState.applyingCloud = false;
              }
              cloudState.lastCloudUpdatedAt = res.updated_at || null;
              setCloudUiStatus("synced", `已从云端同步 · ${fmtClockNow()}`);
            } else {
              cloudPush(true);
            }
          }, 0));

          setTimeout(() => {
            unlockGate(false);
            syncMyDeviceProfile();
            cleanupSameDeviceDuplicates({ force: true, silent: true }).then((merged) => {
              const tail = merged > 0 ? ` · 已自动合并 ${merged} 条旧记录` : "";
              App.toast(
                kickOldest
                  ? `Welcome back, Kai · 已替换最早设备 (${cloudState.devices.length}/${MAX_ONLINE_DEVICES})${tail}`
                  : `Welcome back, Kai · 云端已同步 (${cloudState.devices.length}/${MAX_ONLINE_DEVICES})${tail}`
              );
            });
          }, 280);
          return;
        }

        if (card) card.classList.remove("is-verifying");
        if (authParticles) {
          authParticles.setMode("idle");
          authParticles.emitErrorBurst();
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove("is-verifying");
          submitBtn.innerHTML = APPLE_ARROW_SVG;
        }
        if (kickBtn) kickBtn.disabled = false;

        if (res && res.error === "MAX_DEVICES") {
          cloudState.pendingAuth = { hash, remember };
          showMaxDevicesBox(res.devices);
          if (card) {
            void card.offsetWidth;
            card.classList.add("shake");
          }
          return;
        }

        errEl.textContent = "Incorrect account ID or password.";
        errEl.classList.remove("hidden");
        if (card) {
          void card.offsetWidth;
          card.classList.add("shake");
        }
        $("authPass").value = "";
        $("authPass").focus();
      } catch (err) {
        if (card) card.classList.remove("is-verifying");
        if (authParticles) {
          authParticles.setMode("idle");
          authParticles.emitErrorBurst();
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove("is-verifying");
          submitBtn.innerHTML = APPLE_ARROW_SVG;
        }
        if (kickBtn) kickBtn.disabled = false;
        errEl.textContent = "无法连接云端服务器，请检查网络后重试。";
        errEl.classList.remove("hidden");
      }
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector(".auth-submit");
      if (submitBtn && submitBtn.disabled) return;

      const user = ($("authUser").value || "").trim();
      const pass = ($("authPass").value || "").trim();
      const remember = $("authRemember").checked;
      const hash = await sha256Hex(`ielts_sprint_v1:${user}:${pass}`);
      performCloudLogin({ hash, remember, kickOldest: false });
    });

    const btnKickOldest = $("btnKickOldestLogin");
    if (btnKickOldest) {
      btnKickOldest.addEventListener("click", () => {
        if (!cloudState.pendingAuth) return;
        performCloudLogin({
          hash: cloudState.pendingAuth.hash,
          remember: cloudState.pendingAuth.remember,
          kickOldest: true
        });
      });
    }

    const btnLock = $("btnLockApp");
    if (btnLock) {
      btnLock.addEventListener("click", async () => {
        await cloudLogout();
        lockGate();
        App.toast("BandUp 已锁定并释放设备名额");
      });
    }

    // Bind Cloud Modal Controls
    const btnBackup = $("btnBackup");
    if (btnBackup) {
      btnBackup.addEventListener("click", () => {
        renderOnlineDevices();
        setCloudUiStatus(cloudState.status);
        Promise.all([detectDeviceSpecsAsync(), detectDeviceRegionAsync(false)]).then(() => {
          syncMyDeviceProfile();
          renderOnlineDevices();
        });
        cloudPull({ silent: true });
      });
    }
    const btnPull = $("btnCloudPull");
    if (btnPull) {
      btnPull.addEventListener("click", () => cloudPull({ silent: false, forceApply: true }));
    }
    const btnPush = $("btnCloudPush");
    if (btnPush) {
      btnPush.addEventListener("click", () => cloudPush(true, { notify: true }));
    }
    const btnRefresh = $("btnRefreshDevices");
    if (btnRefresh) {
      btnRefresh.addEventListener("click", () => {
        Promise.all([detectDeviceSpecsAsync(), detectDeviceRegionAsync(true)]).then(() => {
          syncMyDeviceProfile();
          renderOnlineDevices();
        });
        cloudPull({ silent: false });
      });
    }
    const btnKickAll = $("btnKickAllOthers");
    if (btnKickAll) {
      btnKickAll.addEventListener("click", async () => {
        if (!isCurrentDeviceDesktop()) return App.toast("仅电脑主控端可强制下线其他设备");
        const myId = getActiveDeviceId();
        const others = (cloudState.devices || []).filter((d) => d.device_id !== myId);
        if (!others.length) return App.toast("目前没有其他在线设备");
        if (!confirm(`确定强制下线其余 ${others.length} 台设备吗？下线后它们需要重新输入密码登录。`)) return;
        for (const d of others) {
          await cloudKick(d.device_id);
        }
        App.toast(`已强制下线其余 ${others.length} 台设备`);
      });
    }

    const devList = $("cloudDeviceList");
    if (devList) {
      devList.addEventListener("click", (e) => {
        const ren = e.target.closest("[data-rename-self]");
        if (ren) {
          const cur = detectBaseDeviceLabel();
          const next = prompt("给这台设备起个名字（如：Kai 的 MacBook / 随身 iPhone）：", cur);
          if (next === null) return;
          const clean = next.trim();
          try {
            if (clean) localStorage.setItem(DEVICE_LABEL_KEY, clean);
            else localStorage.removeItem(DEVICE_LABEL_KEY);
          } catch (err) { /* ignore */ }
          syncMyDeviceProfile(true);
          App.toast("设备名称已更新并同步至云端");
          return;
        }
        const btn = e.target.closest("[data-kick-device]");
        if (!btn) return;
        const targetIsMaster = btn.dataset.kickMaster === "1";
        if (!isCurrentDeviceDesktop() && targetIsMaster) return App.toast("电脑主控端需在电脑端管理");
        if (!confirm("确定强制这台设备立即下线？下线后该设备需要重新输入账号密码登录。")) return;
        cloudKick(btn.dataset.kickDevice);
      });
    }

    // Auto-pull when returning to the tab & periodic background sync (45s)
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && isUnlocked()) {
        cloudPull({ silent: true });
      }
    });
    setInterval(() => {
      if (document.visibilityState === "visible" && isUnlocked()) {
        cloudPull({ silent: true });
      }
    }, 45000);

    // Precision Micro-Particle Field & Tactile Feedback Engine on Lock Screen
    const particleCanvas = $("authParticleCanvas");
    const authCardEl = $("authCard");
    const authSquircleEl = gate.querySelector(".auth-squircle");
    const authPodEl = $("appleInputPod");

    function createAuthParticleEngine(canvas) {
      if (!canvas) {
        return { start() {}, stop() {}, setMode() {}, emitClickBurst() {}, emitKeyPulse() {}, emitSuccessBurst() {}, emitErrorBurst() {} };
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { start() {}, stop() {}, setMode() {}, emitClickBurst() {}, emitKeyPulse() {}, emitSuccessBurst() {}, emitErrorBurst() {} };
      }

      const reducedMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      const isCoarse = Boolean(window.matchMedia && window.matchMedia("(hover: none)").matches);
      let width = 0;
      let height = 0;
      let dpr = 1;
      let rafId = 0;
      let running = false;
      let lastTs = 0;
      let mode = "idle"; // "idle" | "verifying"

      const pointer = { x: -9999, y: -9999, prevX: -9999, prevY: -9999, vx: 0, vy: 0, active: false };
      let lastMoveSpawnTs = 0;
      const field = [];
      const sparks = [];
      const MAX_SPARKS = 150;

      const PALETTE = [
        [245, 246, 250], // crisp alabaster
        [245, 246, 250],
        [245, 246, 250],
        [196, 212, 236], // muted titanium-ice
        [236, 228, 214]  // editorial warm ivory
      ];

      function makeAmbientParticle(randomPos = true) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.08 + Math.random() * 0.16;
        const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        return {
          x: randomPos ? Math.random() * width : (Math.random() < 0.5 ? 0 : width),
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          baseVx: Math.cos(angle) * speed,
          baseVy: Math.sin(angle) * speed,
          r: 0.7 + Math.random() * 1.05,
          alpha: 0.16 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          twinkle: 0.012 + Math.random() * 0.018,
          c: color
        };
      }

      function resize() {
        width = gate.clientWidth || window.innerWidth;
        height = gate.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const targetCount = isCoarse
          ? Math.min(34, Math.max(22, Math.floor((width * height) / 14000)))
          : Math.min(72, Math.max(42, Math.floor((width * height) / 18500)));
        if (field.length === 0) {
          for (let i = 0; i < targetCount; i++) field.push(makeAmbientParticle(true));
        } else {
          field.forEach((p) => {
            if (p.x > width) p.x = Math.random() * width;
            if (p.y > height) p.y = Math.random() * height;
          });
          while (field.length < targetCount) field.push(makeAmbientParticle(true));
          if (field.length > targetCount) field.length = targetCount;
        }
      }

      function pushSpark(s) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        sparks.push(s);
      }

      function getAnchorCenter(el, fallbackRatioY = 0.42) {
        if (el) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, rect: r };
          }
        }
        return { x: width * 0.5, y: height * fallbackRatioY, rect: null };
      }

      function emitPointerSpecks(x, y, vx, vy) {
        if (reducedMotion || !running) return;
        const speed = Math.hypot(vx, vy);
        if (speed < 2.2) return;
        const now = performance.now();
        if (now - lastMoveSpawnTs < 24) return;
        lastMoveSpawnTs = now;

        const count = speed > 18 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const spread = (Math.random() - 0.5) * 1.4;
          const jitterAngle = Math.atan2(vy, vx) + Math.PI + spread;
          const mag = 0.25 + Math.random() * 0.75;
          const c = Math.random() < 0.75 ? [245, 246, 250] : [196, 212, 236];
          pushSpark({
            x: x + (Math.random() - 0.5) * 6,
            y: y + (Math.random() - 0.5) * 6,
            vx: Math.cos(jitterAngle) * mag,
            vy: Math.sin(jitterAngle) * mag - 0.08,
            r: 0.75 + Math.random() * 0.85,
            life: 1,
            decay: 0.024 + Math.random() * 0.016,
            drag: 0.94,
            alpha: 0.46 + Math.random() * 0.26,
            c
          });
        }
      }

      function emitClickBurst(x, y) {
        if (reducedMotion || !running) return;
        const n = 12;
        for (let i = 0; i < n; i++) {
          const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.35;
          const spd = 1.0 + Math.random() * 1.75;
          pushSpark({
            x,
            y,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            r: 0.85 + Math.random() * 0.95,
            life: 1,
            decay: 0.02 + Math.random() * 0.012,
            drag: 0.935,
            alpha: 0.65,
            c: i % 3 === 0 ? [196, 212, 236] : [245, 246, 250]
          });
        }
      }

      function emitKeyPulse() {
        if (reducedMotion || !running) return;
        const anchor = getAnchorCenter(authPodEl, 0.52);
        const rect = anchor.rect;
        const n = 4;
        for (let i = 0; i < n; i++) {
          let sx = anchor.x;
          let sy = anchor.y;
          let angle = Math.random() * Math.PI * 2;
          if (rect) {
            const onHorizontal = Math.random() < 0.7;
            if (onHorizontal) {
              const topEdge = Math.random() < 0.5;
              sx = rect.left + 16 + Math.random() * Math.max(10, rect.width - 32);
              sy = topEdge ? rect.top : rect.bottom;
              angle = (topEdge ? -Math.PI / 2 : Math.PI / 2) + (Math.random() - 0.5) * 0.9;
            } else {
              const leftEdge = Math.random() < 0.5;
              sx = leftEdge ? rect.left : rect.right;
              sy = rect.top + 10 + Math.random() * Math.max(10, rect.height - 20);
              angle = (leftEdge ? Math.PI : 0) + (Math.random() - 0.5) * 0.8;
            }
          }
          const spd = 0.45 + Math.random() * 0.85;
          pushSpark({
            x: sx,
            y: sy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            r: 0.7 + Math.random() * 0.7,
            life: 1,
            decay: 0.028 + Math.random() * 0.016,
            drag: 0.95,
            alpha: 0.48,
            c: [245, 246, 250]
          });
        }
      }

      function emitSuccessBurst() {
        if (reducedMotion || !running) return;
        const { x, y } = getAnchorCenter(authSquircleEl, 0.38);
        const total = 44;
        for (let i = 0; i < total; i++) {
          const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.2;
          const fastRing = i % 2 === 0;
          const spd = fastRing ? (2.4 + Math.random() * 2.6) : (1.1 + Math.random() * 1.4);
          const isEmerald = i % 3 === 0;
          pushSpark({
            x: x + Math.cos(angle) * 18,
            y: y + Math.sin(angle) * 18,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            r: fastRing ? (1.0 + Math.random() * 1.1) : (0.8 + Math.random() * 0.8),
            life: 1,
            decay: fastRing ? (0.014 + Math.random() * 0.008) : (0.018 + Math.random() * 0.01),
            drag: 0.955,
            alpha: isEmerald ? 0.92 : 0.78,
            c: isEmerald ? [74, 222, 128] : [248, 250, 252]
          });
        }
      }

      function emitErrorBurst() {
        if (reducedMotion || !running) return;
        const { x, y, rect } = getAnchorCenter(authPodEl, 0.52);
        const halfW = rect ? rect.width * 0.48 : 130;
        for (let i = 0; i < 22; i++) {
          const goRight = i % 2 === 0;
          const angle = (goRight ? 0 : Math.PI) + (Math.random() - 0.5) * 0.75;
          const spd = 1.2 + Math.random() * 2.1;
          pushSpark({
            x: x + (goRight ? halfW : -halfW) * (0.4 + Math.random() * 0.6),
            y: y + (Math.random() - 0.5) * 38,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd * 0.65,
            r: 0.85 + Math.random() * 0.9,
            life: 1,
            decay: 0.02 + Math.random() * 0.014,
            drag: 0.94,
            alpha: 0.76,
            c: i % 3 === 0 ? [245, 246, 250] : [248, 113, 113]
          });
        }
      }

      function renderFrame(ts) {
        rafId = 0;
        if (!running || gate.classList.contains("hidden")) return;

        const dt = lastTs ? Math.min(32, Math.max(4, ts - lastTs)) / 16.667 : 1;
        lastTs = ts;

        ctx.clearRect(0, 0, width, height);

        const emblem = mode === "verifying" ? getAnchorCenter(authSquircleEl, 0.38) : null;
        const nearCursor = [];
        const ptrRadius = 132;
        const linkRadius = 112;

        for (let i = 0; i < field.length; i++) {
          const p = field[i];
          p.phase += p.twinkle * dt;

          if (mode === "verifying" && emblem) {
            const dx = emblem.x - p.x;
            const dy = emblem.y - p.y;
            const dist = Math.hypot(dx, dy) || 1;
            if (dist > 44 && dist < 360) {
              const pull = 0.035 * dt;
              p.vx += (dx / dist) * pull - (dy / dist) * (pull * 0.45);
              p.vy += (dy / dist) * pull + (dx / dist) * (pull * 0.45);
            }
          }

          if (pointer.active && !isCoarse) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < ptrRadius && dist > 0.5) {
              const norm = 1 - dist / ptrRadius;
              const force = norm * norm * 0.24 * dt;
              p.vx += (dx / dist) * force + pointer.vx * norm * 0.012;
              p.vy += (dy / dist) * force + pointer.vy * norm * 0.012;
            }
            if (dist < linkRadius) {
              nearCursor.push({ p, dist });
            }
          }

          // Smoothly relax velocity back toward gentle organic drift
          p.vx += (p.baseVx - p.vx) * 0.038 * dt;
          p.vy += (p.baseVy - p.vy) * 0.038 * dt;

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.x < -12) p.x = width + 12;
          else if (p.x > width + 12) p.x = -12;
          if (p.y < -12) p.y = height + 12;
          else if (p.y > height + 12) p.y = -12;

          const a = p.alpha * (0.64 + 0.36 * Math.sin(p.phase));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a.toFixed(3)})`;
          ctx.fill();
        }

        // Whisper-quiet hairline optical filaments only right around the active pointer
        if (nearCursor.length > 1) {
          ctx.lineWidth = 0.55;
          const cap = Math.min(nearCursor.length, 14);
          for (let i = 0; i < cap; i++) {
            const a = nearCursor[i];
            for (let j = i + 1; j < cap; j++) {
              const b = nearCursor[j];
              const d = Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y);
              if (d < 78) {
                const lineFade = (1 - d / 78) * (1 - Math.max(a.dist, b.dist) / linkRadius);
                const alpha = lineFade * 0.14;
                if (alpha > 0.01) {
                  ctx.strokeStyle = `rgba(235,240,250,${alpha.toFixed(3)})`;
                  ctx.beginPath();
                  ctx.moveTo(a.p.x, a.p.y);
                  ctx.lineTo(b.p.x, b.p.y);
                  ctx.stroke();
                }
              }
            }
          }
        }

        // Render & advance interactive feedback sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          const dragPow = Math.pow(s.drag, dt);
          s.vx *= dragPow;
          s.vy *= dragPow;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= s.decay * dt;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          const eased = s.life * Math.sqrt(s.life);
          const alpha = s.alpha * eased;
          const radius = Math.max(0.35, s.r * (0.55 + 0.45 * s.life));
          ctx.beginPath();
          ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.c[0]},${s.c[1]},${s.c[2]},${alpha.toFixed(3)})`;
          ctx.fill();
        }

        pointer.vx *= 0.82;
        pointer.vy *= 0.82;

        if (!reducedMotion) {
          rafId = requestAnimationFrame(renderFrame);
        }
      }

      function drawStaticFrame() {
        resize();
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < field.length; i++) {
          const p = field[i];
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${(p.alpha * 0.85).toFixed(3)})`;
          ctx.fill();
        }
      }

      function start() {
        if (running) return;
        resize();
        if (reducedMotion) {
          drawStaticFrame();
          return;
        }
        running = true;
        lastTs = 0;
        rafId = requestAnimationFrame(renderFrame);
      }

      function stop() {
        running = false;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        sparks.length = 0;
        pointer.active = false;
      }

      window.addEventListener("resize", () => {
        if (running && !gate.classList.contains("hidden")) resize();
      }, { passive: true });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        } else if (running && !gate.classList.contains("hidden") && !rafId) {
          lastTs = 0;
          rafId = requestAnimationFrame(renderFrame);
        }
      });

      let cardRect = null;
      gate.addEventListener("pointermove", (e) => {
        if (gate.classList.contains("hidden")) return;
        const x = e.clientX;
        const y = e.clientY;
        if (pointer.active) {
          pointer.vx = Math.max(-28, Math.min(28, x - pointer.prevX));
          pointer.vy = Math.max(-28, Math.min(28, y - pointer.prevY));
          emitPointerSpecks(x, y, pointer.vx, pointer.vy);
        }
        pointer.prevX = x;
        pointer.prevY = y;
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;

        if (authCardEl) {
          if (!cardRect) cardRect = authCardEl.getBoundingClientRect();
          authCardEl.style.setProperty("--cx", `${Math.round(x - cardRect.left)}px`);
          authCardEl.style.setProperty("--cy", `${Math.round(y - cardRect.top)}px`);
        }
      }, { passive: true });

      gate.addEventListener("pointerleave", () => {
        pointer.active = false;
        cardRect = null;
      }, { passive: true });

      gate.addEventListener("pointerdown", (e) => {
        if (gate.classList.contains("hidden")) return;
        emitClickBurst(e.clientX, e.clientY);
      }, { passive: true });

      window.addEventListener("resize", () => { cardRect = null; }, { passive: true });

      ["authUser", "authPass"].forEach((id) => {
        const inputEl = $(id);
        if (inputEl) {
          inputEl.addEventListener("input", () => emitKeyPulse(), { passive: true });
        }
      });

      return {
        start,
        stop,
        setMode(next) { mode = next || "idle"; },
        emitClickBurst,
        emitKeyPulse,
        emitSuccessBurst,
        emitErrorBurst
      };
    }

    authParticles = createAuthParticleEngine(particleCanvas);
    if (!gate.classList.contains("hidden")) {
      authParticles.start();
    }

    // Global Card Cursor Spotlight inside Workbench (Linear / Vercel style hover feedback)
    let spotRaf = 0;
    let spotEvt = null;
    document.addEventListener("mousemove", (e) => {
      spotEvt = e;
      if (spotRaf) return;
      spotRaf = requestAnimationFrame(() => {
        spotRaf = 0;
        const ev = spotEvt;
        const card = ev && ev.target && ev.target.closest ? ev.target.closest(".skill-card, .record-card") : null;
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--cx", `${Math.round(ev.clientX - r.left)}px`);
        card.style.setProperty("--cy", `${Math.round(ev.clientY - r.top)}px`);
      });
    }, { passive: true });
  }

  // ==================== 5) 剑桥真题原文 · 熟词/生词智能雷达 ====================
  const BASIC_STOPWORDS = new Set(
    ("a,about,above,across,after,again,against,ago,all,almost,alone,along,already,also,although,always,am,among,an,and,another,any,anyone,anything,appear,area,around,as,ask,at,away,back,bad,be,became,because,become,bed,been,before,began,begin,behind,being,believe,below,best,better,between,big,bird,black,blue,boat,body,book,both,box,boy,bring,brought,build,built,bus,but,buy,by,call,called,came,can,cannot,car,care,carry,case,cat,change,check,child,children,city,class,clear,close,cold,color,come,coming,common,company,complete,could,country,course,cover,cut,dark,data,day,days,decide,deep,did,different,do,does,dog,doing,done,door,down,draw,drive,dry,during,each,early,earth,east,easy,eat,eight,either,else,end,enough,even,ever,every,everyone,everything,example,eye,eyes,face,fact,fall,family,far,farm,fast,father,feel,feet,few,field,find,fine,fire,first,fish,five,floor,follow,food,foot,for,form,found,four,free,friend,friends,from,front,full,fun,game,gave,get,getting,girl,give,given,glass,go,going,gold,gone,good,got,government,great,green,ground,group,grow,had,hair,half,hand,hands,happen,happened,happy,hard,has,have,having,he,head,hear,heard,heart,heavy,help,her,here,high,him,himself,his,hold,home,horse,hot,hour,hours,house,how,however,hundred,idea,if,important,in,information,inside,instead,into,is,island,it,its,itself,job,just,keep,kept,kind,king,knew,know,known,land,language,large,last,late,later,laugh,law,lay,lead,learn,least,leave,left,less,let,letter,level,life,light,like,likely,line,list,listen,little,live,lived,living,local,long,longer,look,looked,looking,lost,lot,love,low,machine,made,main,make,making,man,many,map,mark,matter,may,maybe,me,mean,means,men,might,mile,miles,million,mind,minute,minutes,miss,Modern,money,month,months,moon,more,morning,most,mother,mountain,move,moved,much,music,must,my,myself,name,national,natural,near,nearly,need,needed,needs,never,new,news,next,nice,night,nine,no,none,nor,north,not,note,nothing,notice,now,number,numbers,of,off,often,oh,oil,ok,old,on,once,one,ones,only,open,opened,or,order,other,others,our,out,outside,over,own,page,paper,part,parts,pass,passed,past,pay,people,per,perhaps,period,person,picture,piece,place,places,plan,plane,plant,plants,play,played,please,point,points,poor,possible,power,present,president,press,pretty,price,probably,problem,problems,program,public,pull,put,question,questions,quickly,quite,rain,ran,reach,read,reading,ready,real,really,reason,red,remember,rest,result,results,return,rich,ride,right,Direct,river,road,rock,room,round,rule,run,running,said,same,sat,saw,say,saying,says,school,science,sea,second,section,see,seem,seemed,seems,seen,self,send,sense,sent,service,set,seven,several,shall,shape,she,ship,short,should,show,showed,shown,shows,side,simple,since,sing,single,sister,sit,six,size,sleep,slow,small,snow,so,social,some,someone,something,sometimes,son,song,soon,sound,south,space,speak,special,stand,star,start,started,state,states,stay,step,steps,still,stood,stop,story,street,strong,student,students,study,such,suddenly,summer,sun,sure,surface,system,table,take,taken,taking,talk,tall,teach,team,tell,ten,test,than,that,the,their,them,themselves,then,there,therefore,these,they,thing,things,think,thinking,third,this,those,though,thought,thousand,three,through,thus,time,times,to,today,together,told,too,took,top,total,toward,towards,town,trade,train,tree,trees,tried,true,try,trying,turn,turned,two,type,under,understand,unit,until,up,upon,us,use,used,using,usually,value,various,very,view,voice,wait,walk,walked,wall,want,wanted,wants,war,warm,was,watch,water,way,ways,we,week,weeks,weight,well,went,were,west,what,whatever,when,where,whether,which,while,white,who,whole,whom,whose,why,wide,wife,will,wind,window,winter,wish,with,within,without,woman,women,wonder,wood,word,words,work,worked,working,works,world,would,write,written,wrong,wrote,year,years,yes,yet,you,young,your").toLowerCase().split(",")
  );

  let azCurrentListTab = "new";
  let azLastResult = { coreList: [], vocabList: [], newList: [] };
  let azSelectedToken = "";
  let azParagraphs = [];
  let azTranslations = null;
  let azSentencePairs = [];
  let azQuestionParas = [];
  let azQuestionTrans = null;
  let azQuestionPairs = [];
  let azViewMode = "passage";
  const sharedTransCache = new Map();

  // ==================== 5A) 雅思哥/剑桥原文智能整理 + 题目去乱码 + 中英自动分离 ====================
  function sanitizeGarbledText(str) {
    let fixedGarbled = 0;
    let out = String(str || "").replace(/\r\n?/g, "\n");
    const ligMap = { "\uFB00": "ff", "\uFB01": "fi", "\uFB02": "fl", "\uFB03": "ffi", "\uFB04": "ffl", "\uFB05": "st", "\uFB06": "st" };
    out = out.replace(/[\uFB00-\uFB06]/g, (ch) => { fixedGarbled += 1; return ligMap[ch] || ""; });
    // Common Wingdings / Symbol bullet PUA chars copied from PDFs/IELTS Bro -> clean bullet
    out = out.replace(/[\uF0B7\uF0A7\uF0D8\uF0FC\uF076\uF0A8]/g, () => { fixedGarbled += 1; return "- "; });
    // Strip replacement chars, Private Use Area icon-font glyphs, control chars, bidi/zero-width & soft hyphens
    out = out.replace(/[\uFFFD\uE000-\uF8FF\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, () => {
      fixedGarbled += 1;
      return "";
    });
    // Normalize exotic spaces
    out = out.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, " ");
    return { text: out, fixedGarbled };
  }

  function toHalfWidthAscii(str) {
    return String(str || "").replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
  }

  function isZhDominantLine(line) {
    const zh = (line.match(/[\u4e00-\u9fff]/g) || []).length;
    const en = (line.match(/[A-Za-z]/g) || []).length;
    return zh >= 2 && zh >= en * 0.22;
  }

  function splitEnglishSentences(text) {
    const clean = String(text || "").trim();
    if (!clean) return [];
    // Split on sentence-ending punctuation followed by whitespace and a capital/quote/number (avoiding Mr./Dr./U.S.)
    const parts = clean
      .replace(/([.!?]["'”’)]?)\s+(?=[A-Z"'“‘(\d])/g, "$1\u0001")
      .split("\u0001")
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length ? parts : [clean];
  }

  function splitChineseSentences(text) {
    const clean = String(text || "").trim();
    if (!clean) return [];
    const parts = clean
      .replace(/([。！？]["'”’」』）)]?)(?=\S)/g, "$1\u0001")
      .split("\u0001")
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length ? parts : [clean];
  }

  function parseBilingualIeltsText(rawText) {
    const original = String(rawText || "");
    if (!original.trim()) {
      return {
        text: "",
        paragraphs: [],
        translations: null,
        sentencePairs: [],
        hasBilingual: false,
        changed: false,
        removedMarkers: 0,
        fixedSpaces: 0,
        mergedParas: 0,
        mode: "empty"
      };
    }

    const san = sanitizeGarbledText(original);
    let text = san.text;

    const rawLines = text.split("\n");
    const entries = [];
    let removedMarkers = 0;
    let fixedSpaces = 0;

    const standaloneNoiseRe = /^(?:(?:「|『|【|\[|\(|（)\s*\d{1,3}\s*(?:」|』|】|\]|\)|）)|\d{1,3}[.、)）]?|\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?|(?:音频原文|听力原文|精听原文|阅读原文|收起原文|展开原文|显示译文|隐藏译文|单句循环|全文泛听|选词|填空|精听听写|跟读|Audio\s*Script|Transcript)\s*[:：]?)$/i;
    const leadingMarkerRe = /^(?:(?:「|『|【|\[|\(|（)\s*\d{1,3}\s*(?:」|』|】|\]|\)|）)\s*|\d{1,3}[.、)）]\s+|\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?\s+)/;
    const inlineBracketNumRe = /\s*(?:「|『|【)\s*\d{1,3}\s*(?:」|』|】)\s*/g;
    const sectionHeaderRe = /^(?:[A-H]|(?:Paragraph|Section)\s+[A-H])(?:\s*[:.\-])?$/i;
    const speakerLineRe = /^[A-Z][A-Za-z0-9\s.'-]{0,20}:\s*/;
    const questionTagRe = /^(?:Q\d{1,2}|Question\s+\d{1,2})\b/i;

    let sawMarkerBefore = false;
    let sawBlankBefore = false;

    for (const rLine of rawLines) {
      let line = rLine.trim();
      if (!line) {
        sawBlankBefore = true;
        continue;
      }

      if (standaloneNoiseRe.test(line)) {
        removedMarkers += 1;
        sawMarkerBefore = true;
        continue;
      }

      let hadLeadingMarker = false;
      if (leadingMarkerRe.test(line)) {
        line = line.replace(leadingMarkerRe, "").trim();
        removedMarkers += 1;
        hadLeadingMarker = true;
      }

      line = line.replace(inlineBracketNumRe, () => {
        removedMarkers += 1;
        return " ";
      }).trim();

      if (!line) {
        sawMarkerBefore = true;
        continue;
      }

      const zhLine = isZhDominantLine(line);
      if (!zhLine) {
        const beforeSpace = line;
        line = line
          .replace(/[ \t]{2,}/g, " ")
          .replace(/\s+([,.;!?])/g, "$1")
          .replace(/([.!?])([A-Z][a-z])/g, "$1 $2")
          .replace(/([,;])([A-Za-z])/g, "$1 $2");
        if (line !== beforeSpace) fixedSpaces += 1;
      } else {
        line = line.replace(/[ \t]{2,}/g, " ");
      }

      entries.push({
        text: line,
        lang: zhLine ? "zh" : "en",
        boundary: hadLeadingMarker || sawMarkerBefore,
        afterBlank: sawBlankBefore
      });
      sawMarkerBefore = false;
      sawBlankBefore = false;
    }

    if (!entries.length) {
      return {
        text: "",
        paragraphs: [],
        translations: null,
        sentencePairs: [],
        hasBilingual: false,
        changed: original.trim() !== "",
        removedMarkers,
        fixedSpaces,
        mergedParas: 0,
        mode: "empty"
      };
    }

    const enEntriesCount = entries.filter((e) => e.lang === "en").length;
    const zhEntriesCount = entries.filter((e) => e.lang === "zh").length;
    const hasBilingual = enEntriesCount > 0 && zhEntriesCount > 0;

    const isStructuralLine = (l) => sectionHeaderRe.test(l) || speakerLineRe.test(l) || questionTagRe.test(l);
    const keepHyphenPrefixRe = /\b(?:long|short|well|self|high|low|full|part|mid|multi|non|pre|post|co|anti|over|under|open|weight|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|fifty)-$/i;
    const joinEnWrap = (prev, cur) => {
      if (prev.endsWith("-") && /^[a-z]/.test(cur)) {
        return keepHyphenPrefixRe.test(prev) ? prev + cur : prev.slice(0, -1) + cur;
      }
      return prev + " " + cur;
    };

    // Build initial aligned { en, zh } items
    let items = [];
    if (hasBilingual) {
      // Check if block-separated (all EN first, then all ZH) vs interleaved
      let transitions = 0;
      for (let i = 1; i < entries.length; i++) {
        if (entries[i].lang !== entries[i - 1].lang) transitions += 1;
      }
      if (transitions === 1 && entries[0].lang === "en") {
        const enList = entries.filter((e) => e.lang === "en").map((e) => e.text);
        const zhList = entries.filter((e) => e.lang === "zh").map((e) => e.text);
        if (enList.length === zhList.length) {
          items = enList.map((en, i) => ({ en, zh: zhList[i] }));
        } else {
          items = enList.map((en, i) => ({ en, zh: zhList[i] || "" }));
        }
      } else {
        // Interleaved EN -> ZH pairs (e.g., 雅思哥 1. EN \n ZH \n 2. EN \n ZH)
        let cur = null;
        for (const e of entries) {
          if (e.lang === "en") {
            const curHasZh = cur && cur.zh;
            const prevEnds = cur && /[.!?:"'”’…)]$/.test(cur.en);
            const curStruct = cur && isStructuralLine(cur.en);
            const nextStruct = isStructuralLine(e.text);
            if (!cur || curHasZh || e.boundary || curStruct || nextStruct || (prevEnds && e.afterBlank)) {
              if (cur) items.push(cur);
              cur = { en: e.text, zh: "" };
            } else {
              cur.en = joinEnWrap(cur.en, e.text);
            }
          } else {
            if (!cur) {
              // Leading Chinese line before any English — skip or attach when English appears
              continue;
            }
            cur.zh = cur.zh ? cur.zh + e.text : e.text;
          }
        }
        if (cur) items.push(cur);
      }
    } else {
      // Pure English: repair mid-sentence hard wraps
      const keptLines = entries.map((e) => e.text);
      const unwrapped = [];
      for (let i = 0; i < keptLines.length; i++) {
        const cur = keptLines[i];
        if (!unwrapped.length) {
          unwrapped.push(cur);
          continue;
        }
        const prev = unwrapped[unwrapped.length - 1];
        const prevEndsSentence = /[.!?:"'”’…)]$/.test(prev);
        const prevIsStruct = isStructuralLine(prev);
        const curIsStruct = isStructuralLine(cur);
        if (!prevIsStruct && !curIsStruct && !prevEndsSentence) {
          unwrapped[unwrapped.length - 1] = joinEnWrap(prev, cur);
        } else {
          unwrapped.push(cur);
        }
      }
      items = unwrapped.map((en) => ({ en, zh: "" }));
    }

    // Phase 2: Detect dialogue vs sentence-split monologue/article
    const sectionHeaderCount = items.filter((it) => sectionHeaderRe.test(it.en)).length;
    const contentItems = items.filter((it) => !sectionHeaderRe.test(it.en));
    const speakerCount = contentItems.filter((it) => speakerLineRe.test(it.en)).length;
    const shortOrQCount = contentItems.filter((it) => it.en.length < 62 || /\?["'”’]?$/.test(it.en)).length;
    const isDialogue = sectionHeaderCount < 2 && (speakerCount >= 2 || (contentItems.length >= 4 && shortOrQCount / contentItems.length >= 0.34));
    const avgLen = contentItems.length
      ? contentItems.reduce((sum, it) => sum + it.en.length, 0) / contentItems.length
      : 0;
    const alreadyLongParas = contentItems.length > 0 && contentItems.filter((it) => it.en.length >= 260).length / contentItems.length >= 0.5;

    let groupedParas = [];
    const sentencePairs = [];
    const mode = isDialogue ? "dialogue" : "passage";

    const shouldGroup = !isDialogue && !alreadyLongParas && contentItems.length >= 4 && (removedMarkers > 0 || hasBilingual || avgLen < 185);
    if (shouldGroup) {
      let buf = [];
      let bufLen = 0;
      const flushBuf = () => {
        if (!buf.length) return;
        const pIdx = groupedParas.length;
        groupedParas.push({
          en: buf.map((x) => x.en).join(" "),
          zh: buf.map((x) => x.zh).filter(Boolean).join("")
        });
        buf.forEach((x) => sentencePairs.push({ paraIdx: pIdx, en: x.en, zh: x.zh }));
        buf = [];
        bufLen = 0;
      };
      for (const it of items) {
        if (sectionHeaderRe.test(it.en) || speakerLineRe.test(it.en) || questionTagRe.test(it.en)) {
          flushBuf();
          const pIdx = groupedParas.length;
          groupedParas.push({ en: it.en, zh: it.zh });
          sentencePairs.push({ paraIdx: pIdx, en: it.en, zh: it.zh });
          continue;
        }
        if (buf.length > 0 && (buf.length >= 3 || (bufLen >= 260 && bufLen + it.en.length > 420))) {
          flushBuf();
        }
        buf.push(it);
        bufLen += it.en.length + 1;
      }
      flushBuf();
    } else {
      groupedParas = items.map((it, pIdx) => {
        // Also populate sentence-level pairs for single-item paragraphs
        const enSents = splitEnglishSentences(it.en);
        const zhSents = it.zh ? splitChineseSentences(it.zh) : [];
        if (enSents.length > 1 && enSents.length === zhSents.length) {
          enSents.forEach((sEn, k) => sentencePairs.push({ paraIdx: pIdx, en: sEn, zh: zhSents[k] }));
        } else {
          sentencePairs.push({ paraIdx: pIdx, en: it.en, zh: it.zh });
        }
        return { en: it.en, zh: it.zh };
      });
    }

    const paragraphs = groupedParas.map((p) => p.en);
    const hasAnyZh = hasBilingual && groupedParas.some((p) => p.zh);
    const translations = hasAnyZh ? groupedParas.map((p) => p.zh || "") : null;
    const sep = isDialogue ? "\n" : "\n\n";
    const cleaned = paragraphs.join(sep).trim();
    const mergedParas = Math.max(0, items.length - paragraphs.length);
    const changed = cleaned !== original.trim() || hasAnyZh;

    return {
      text: cleaned,
      paragraphs,
      translations,
      sentencePairs,
      hasBilingual: hasAnyZh,
      changed,
      removedMarkers,
      fixedSpaces,
      fixedGarbled: san.fixedGarbled,
      mergedParas,
      mode
    };
  }

  function parseQuestionsBilingualText(rawText) {
    const original = String(rawText || "");
    if (!original.trim()) {
      return { text: "", paragraphs: [], translations: null, sentencePairs: [], hasBilingual: false, changed: false, removedMarkers: 0, fixedSpaces: 0, fixedGarbled: 0 };
    }
    const san = sanitizeGarbledText(original);
    const rawLines = san.text.split("\n");
    const noiseLineRe = /^(?:(?:「|『|【)\s*\d{1,3}\s*(?:」|』|】)|\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?|\d{1,2}\s*\/\s*\d{1,2}|[0-9.]+x|(?:音频原文|听力原文|精听原文|阅读原文|题目|问题|显示译文|隐藏译文|单句循环|单选|多选|填空|匹配|拖拽|收藏|笔记|解析|查看答案|提交|上一题|下一题|标记|高亮|清除|点击播放|原速|请输入答案|输入答案|Audio\s*Script|Transcript)\s*[:：]?)$/i;
    const inlineBracketRe = /\s*(?:「|『|【)\s*\d{1,3}\s*(?:」|』|】)\s*/g;
    const leadingBulletRe = /^[•▪●○□■◆◇➢➔➤·‧∙►▸]+\s*/;
    const standaloneQNumRe = /^(?:Q\s*)?(\d{1,2})[.、)）:：]?$/i;
    const standaloneOptRe = /^(?:\(|\[)?([A-H])(?:\)|\])?[.、)）:：]?$/;
    const qStartRe = /^(?:Q\s*\d{1,2}\b|\d{1,2}[.、)）]\s+)/i;
    const optStartRe = /^[A-H][.)]\s+/;
    const headerStartRe = /^(?:Questions?\s+\d|Part\s+[1-4]\b|Section\s+[1-4]\b|Passage\s+[1-3]\b|Choose\b|Write\s+(?:NO\s+MORE|ONE|TWO|THREE)|Complete\b|Label\b|Match\b)/i;

    let removedMarkers = 0;
    let fixedSpaces = 0;
    let fixedGarbled = san.fixedGarbled;
    const cleanedRaw = [];

    for (const rLine of rawLines) {
      let line = rLine.trim();
      if (!line) continue;
      if (noiseLineRe.test(line)) {
        removedMarkers += 1;
        continue;
      }
      line = line.replace(inlineBracketRe, () => {
        removedMarkers += 1;
        return " ";
      }).trim();
      if (!line) continue;

      if (leadingBulletRe.test(line)) {
        line = line.replace(leadingBulletRe, "- ");
        fixedGarbled += 1;
      }

      const zhLine = isZhDominantLine(line);
      if (!zhLine) {
        const before = line;
        line = toHalfWidthAscii(line)
          .replace(/[‘’`]/g, "'")
          .replace(/[“”]/g, "\"")
          .replace(/_{3,}|\.{4,}|…{2,}/g, "_____")
          .replace(/[ \t]{2,}/g, " ")
          .replace(/\s+([,.;!?])/g, "$1")
          .replace(/([.!?])([A-Z][a-z])/g, "$1 $2")
          .replace(/^(\d{1,2})[.、)）]\s*(?=\S)/, "$1. ")
          .replace(/^([A-H])[.、)）]\s+(?=\S)/, "$1. ");
        if (line !== before) fixedSpaces += 1;
      } else {
        line = line.replace(/[ \t]{2,}/g, " ");
      }
      cleanedRaw.push({ text: line, lang: zhLine ? "zh" : "en" });
    }

    // Phase 1: Rejoin split question numbers ("11" + "What is..."), split options ("A" + "25 people"), and split inline fill-in-the-blanks ("The pool is" + "11" + "metres long.")
    const mergedEntries = [];
    for (let i = 0; i < cleanedRaw.length; i++) {
      const cur = cleanedRaw[i];
      if (cur.lang === "en") {
        const qNumMatch = cur.text.match(standaloneQNumRe);
        if (qNumMatch) {
          const num = qNumMatch[1];
          const prev = mergedEntries.length ? mergedEntries[mergedEntries.length - 1] : null;
          const next = i + 1 < cleanedRaw.length ? cleanedRaw[i + 1] : null;
          const prevIncomplete = prev && prev.lang === "en" && !/[.!?:"')]$/.test(prev.text) && !headerStartRe.test(prev.text);
          // Sandwiched fill-in-the-blank inside a broken sentence
          if (prevIncomplete && next && next.lang === "en" && !qStartRe.test(next.text) && !optStartRe.test(next.text) && !headerStartRe.test(next.text) && !standaloneQNumRe.test(next.text) && !standaloneOptRe.test(next.text)) {
            prev.text = `${prev.text} [${num}] _____ ${next.text}`.replace(/\s{2,}/g, " ");
            fixedSpaces += 1;
            i += 1;
            continue;
          }
          // Trailing blank at end of sentence ("The maximum age is" + "11")
          if (prevIncomplete) {
            prev.text = `${prev.text} [${num}] _____`;
            fixedSpaces += 1;
            continue;
          }
          // Question number split onto its own line before question stem ("11" + "What is...")
          if (next && next.lang === "en" && !qStartRe.test(next.text) && !optStartRe.test(next.text) && !standaloneQNumRe.test(next.text) && !standaloneOptRe.test(next.text)) {
            mergedEntries.push({ text: `${num}. ${next.text}`, lang: "en" });
            fixedSpaces += 1;
            i += 1;
            continue;
          }
        }

        const optMatch = cur.text.match(standaloneOptRe);
        if (optMatch && i + 1 < cleanedRaw.length) {
          const next = cleanedRaw[i + 1];
          if (next.lang === "en" && !qStartRe.test(next.text) && !optStartRe.test(next.text) && !standaloneOptRe.test(next.text) && !standaloneQNumRe.test(next.text)) {
            mergedEntries.push({ text: `${optMatch[1]}. ${next.text}`, lang: "en" });
            fixedSpaces += 1;
            i += 1;
            continue;
          }
        }
      }
      mergedEntries.push({ ...cur });
    }

    // Phase 2: Repair accidental mid-sentence wraps inside an English question/option line
    const entries = [];
    const keepHyphenRe = /\b(?:long|short|well|self|high|low|full|part|mid|multi|non|pre|post|co|anti|over|under|open|weight|one|two|three|four|five)-$/i;
    for (let i = 0; i < mergedEntries.length; i++) {
      const cur = mergedEntries[i];
      const prev = entries.length ? entries[entries.length - 1] : null;
      const isContinuation =
        prev &&
        prev.lang === "en" &&
        cur.lang === "en" &&
        !/[.!?:"')]$/.test(prev.text) &&
        !headerStartRe.test(prev.text) &&
        !qStartRe.test(cur.text) &&
        !optStartRe.test(cur.text) &&
        !headerStartRe.test(cur.text) &&
        !cur.text.startsWith("- ") &&
        /^[a-z0-9(\[]/.test(cur.text);
      if (isContinuation) {
        prev.text = prev.text.endsWith("-") && /^[a-z]/.test(cur.text)
          ? (keepHyphenRe.test(prev.text) ? prev.text + cur.text : prev.text.slice(0, -1) + cur.text)
          : `${prev.text} ${cur.text}`;
        fixedSpaces += 1;
      } else {
        entries.push(cur);
      }
    }

    const enCount = entries.filter((e) => e.lang === "en").length;
    const zhCount = entries.filter((e) => e.lang === "zh").length;
    const hasBilingual = enCount > 0 && zhCount > 0;
    const items = [];

    if (hasBilingual) {
      let cur = null;
      for (const e of entries) {
        if (e.lang === "en") {
          if (cur) items.push(cur);
          cur = { en: e.text, zh: "" };
        } else if (cur) {
          cur.zh = cur.zh ? cur.zh + e.text : e.text;
        }
      }
      if (cur) items.push(cur);
    } else {
      entries.forEach((e) => items.push({ en: e.text, zh: "" }));
    }

    const paragraphs = items.map((it) => it.en);
    const hasAnyZh = hasBilingual && items.some((it) => it.zh);
    const translations = hasAnyZh ? items.map((it) => it.zh || "") : null;
    const sentencePairs = items.map((it, idx) => ({ paraIdx: idx, en: it.en, zh: it.zh || "" }));

    // Format with clean breathing room before each new numbered question or section header
    const formattedLines = [];
    paragraphs.forEach((p, idx) => {
      if (idx > 0 && (qStartRe.test(p) || headerStartRe.test(p))) {
        formattedLines.push("");
      }
      formattedLines.push(p);
    });
    const cleaned = formattedLines.join("\n").trim();
    const changed = cleaned !== original.trim() || hasAnyZh;

    return { text: cleaned, paragraphs, translations, sentencePairs, hasBilingual: hasAnyZh, changed, removedMarkers, fixedSpaces, fixedGarbled };
  }

  function cleanIeltsPassageText(rawText) {
    return parseBilingualIeltsText(rawText);
  }

  function formatTidyToast(res, scopeLabel = "文段") {
    if (!res.changed) return `当前${scopeLabel}已很整洁，无需重复整理`;
    const parts = [];
    if (res.hasBilingual) parts.push(`分离 ${res.sentencePairs.length} 句中英对照`);
    if (res.fixedGarbled > 0) parts.push(`清理 ${res.fixedGarbled} 处乱码符号`);
    if (res.removedMarkers > 0) parts.push(`去除 ${res.removedMarkers} 处冗余序号`);
    if (res.mergedParas > 0) parts.push(`合并 ${res.mergedParas} 处零散换行`);
    if (res.fixedSpaces > 0) parts.push(`修复 ${res.fixedSpaces} 处排版断行`);
    return parts.length ? `已整理${scopeLabel}：${parts.join("，")}` : `已整理${scopeLabel}格式`;
  }

  // ==================== 5A-2) 共享翻译与文中语境意译引擎 ====================
  async function fetchGoogleTranslateText(text) {
    const clean = String(text || "").trim();
    if (!clean) return "";
    if (sharedTransCache.has(clean)) return sharedTransCache.get(clean);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return "";
      const data = await res.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
      const out = data[0].map((seg) => (Array.isArray(seg) ? seg[0] : "")).join("").trim();
      if (out) sharedTransCache.set(clean, out);
      return out;
    } catch (e) {
      return "";
    } finally {
      clearTimeout(t);
    }
  }

  function extractContextCollocation(sentenceEn, clickedWord) {
    const sent = String(sentenceEn || "").trim();
    const target = String(clickedWord || "").trim().toLowerCase();
    if (!sent || !target) return "";
    // Narrow to the clause containing the target word
    const clauses = sent.split(/[,;:.!?()—–]+/).map((c) => c.trim()).filter(Boolean);
    let bestClause = sent;
    for (const cl of clauses) {
      const re = new RegExp(`\\b${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z'-]*\\b`, "i");
      if (re.test(cl)) {
        bestClause = cl;
        break;
      }
    }
    const words = bestClause.split(/\s+/).filter(Boolean);
    let idx = words.findIndex((w) => w.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi, "").startsWith(target.slice(0, Math.max(3, target.length - 1))));
    if (idx < 0) idx = words.findIndex((w) => w.toLowerCase().includes(target));
    if (idx < 0) return "";
    const start = Math.max(0, idx - 1);
    const end = Math.min(words.length, idx + 3);
    const slice = words.slice(start, end);
    // Aggressively strip dangling leading/trailing articles, prepositions, pronouns & auxiliaries
    // so we never produce broken fragments like "hairdryers in the -> 吹风机在"
    const edgeStop = new Set([
      "a", "an", "the", "in", "on", "at", "to", "for", "of", "by", "with", "from",
      "into", "onto", "about", "as", "and", "or", "but", "nor", "so", "yet", "if",
      "that", "which", "who", "whom", "whose", "where", "when", "while", "than",
      "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
      "do", "does", "did", "will", "would", "can", "could", "should", "may", "might", "must",
      "it", "its", "this", "these", "those", "there", "here",
      "my", "your", "our", "their", "his", "her", "we", "you", "they", "he", "she",
      "some", "any", "each", "all", "both", "very", "just", "also", "then", "not"
    ]);
    const normEdge = (w) => w.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi, "");
    while (slice.length > 1 && edgeStop.has(normEdge(slice[0]))) slice.shift();
    while (slice.length > 1 && edgeStop.has(normEdge(slice[slice.length - 1]))) slice.pop();
    if (slice.length < 2) return "";
    const joined = slice.join(" ").trim();
    if (joined.toLowerCase() === target) return "";
    return joined;
  }

  function highlightWordInSentenceHtml(sentenceEn, surfaceWord, baseWord) {
    const sent = String(sentenceEn || "").trim();
    if (!sent) return "";
    const candidates = [surfaceWord, baseWord].filter(Boolean).map((w) => w.toLowerCase());
    const tokens = sent.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g);
    let highlightedOnce = false;
    return tokens
      .map((tok) => {
        if (!/^[A-Za-z]/.test(tok)) return esc(tok);
        const low = tok.toLowerCase();
        const isHit = candidates.some((c) => low === c || (c.length >= 4 && low.startsWith(c)));
        if (isHit && !highlightedOnce) {
          highlightedOnce = true;
          return `<mark class="az-ctx-hl">${esc(tok)}</mark>`;
        }
        return esc(tok);
      })
      .join("");
  }

  function extractCandidateGlosses(dictRes, existingMeaning) {
    const rawPool = [];
    if (existingMeaning && existingMeaning !== "（待补充翻译）") rawPool.push(existingMeaning);
    if (dictRes) {
      if (dictRes.cn) rawPool.push(dictRes.cn);
      if (Array.isArray(dictRes.senses)) rawPool.push(...dictRes.senses);
    }
    const seen = new Set();
    const out = [];
    rawPool.forEach((str) => {
      String(str || "")
        .replace(/\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|int|art)\.\s*/gi, "")
        .replace(/\[[^\]]*\]/g, "")
        .split(/[,，;；/、\n]+/)
        .forEach((g) => {
          const clean = g.trim().replace(/^[（(].*?[)）]\s*/, "").trim();
          if (clean.length >= 1 && /[\u4e00-\u9fff]/.test(clean) && !seen.has(clean)) {
            seen.add(clean);
            out.push(clean);
          }
        });
    });
    return out;
  }

  function pickBestContextualGloss(glosses, sentenceZh, phraseZh) {
    const sZh = String(sentenceZh || "");
    const pZh = String(phraseZh || "");
    const hitsInSent = [];
    const hitsInPhrase = [];
    glosses.forEach((g) => {
      const core = g.replace(/[的地得了着]/g, "");
      if (g.length >= 2 && sZh.includes(g)) hitsInSent.push(g);
      else if (core.length >= 2 && sZh.includes(core)) hitsInSent.push(g);
      if (g.length >= 2 && pZh.includes(g)) hitsInPhrase.push(g);
      else if (core.length >= 2 && pZh.includes(core)) hitsInPhrase.push(g);
    });
    // Prefer longer, more specific gloss matches
    hitsInSent.sort((a, b) => b.length - a.length);
    hitsInPhrase.sort((a, b) => b.length - a.length);
    if (hitsInSent.length) return { gloss: hitsInSent[0], source: "sentence" };
    if (hitsInPhrase.length) return { gloss: hitsInPhrase[0], source: "phrase" };
    // Try single-character hits only inside phraseZh if phrase is short
    if (pZh && pZh.length <= 12) {
      return { gloss: pZh.replace(/[。.!！,，]+$/, ""), source: "phrase-full" };
    }
    return { gloss: "", source: "none" };
  }

  function renderContextBoxHtml(ctxState) {
    if (!ctxState || !ctxState.sentenceEn) return "";
    const enHtml = highlightWordInSentenceHtml(ctxState.sentenceEn, ctxState.surfaceWord, ctxState.baseWord);
    const zhLine = ctxState.sentenceZh
      ? `<div class="az-ctx-zh">${esc(ctxState.sentenceZh)}</div>`
      : ctxState.loading
        ? `<div class="az-ctx-zh muted">正在结合原句解析语境释义…</div>`
        : "";
    const glossText = ctxState.gloss || "";
    const phraseLine = ctxState.phraseEn && ctxState.phraseZh && ctxState.phraseZh !== glossText
      ? `<div class="az-ctx-phrase"><span>${esc(ctxState.phraseEn)}</span><em>→ ${esc(ctxState.phraseZh)}</em></div>`
      : "";
    const fillVal = glossText
      ? (ctxState.phraseZh && ctxState.phraseZh !== glossText && ctxState.phraseZh.length <= 10 ? `${glossText}（${ctxState.phraseZh}）` : glossText)
      : (ctxState.phraseZh || "");
    const headMeaning = glossText
      ? `<strong class="az-ctx-meaning">${esc(glossText)}</strong>`
      : ctxState.loading
        ? `<span class="muted" style="font-size:12px;">解析文中意译中…</span>`
        : `<span class="muted" style="font-size:12px;">结合下方原句理解语境</span>`;

    return `
      <div class="az-ctx-head">
        <span class="az-ctx-tag">文中意译</span>
        ${headMeaning}
        ${fillVal ? `<button type="button" class="az-ctx-fill-btn" data-fill-ctx="${esc(fillVal)}" title="保留原释义，把此文中意译追加到下方释义框末尾">+ 追加到释义</button>` : ""}
      </div>
      ${phraseLine}
      <div class="az-ctx-sent">
        <div class="az-ctx-en">${enHtml}</div>
        ${zhLine}
      </div>
    `;
  }

  function appendContextualMeaningToInput(inputEl, ctxVal) {
    if (!inputEl) return;
    const val = String(ctxVal || "").trim();
    if (!val) return;
    const cur = inputEl.value.trim();
    if (!cur) {
      inputEl.value = val;
      App.toast("已填入文中意译");
    } else if (cur.includes(val)) {
      App.toast("释义框中已包含这条文中意译");
    } else {
      inputEl.value = `${cur}；文中：${val}`;
      App.toast("已追加到原有释义末尾（原释义已保留）");
    }
    inputEl.focus();
    try { inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length); } catch (e) { /* ignore */ }
  }

  function buildWordIndex() {
    const s = S();
    const coreMap = new Map();
    const vocabMap = new Map();

    const addVariants = (map, wordStr, obj) => {
      const w = wordStr.trim().toLowerCase();
      if (!w) return;
      map.set(w, obj);
      // Common inflection variants
      map.set(w + "s", obj);
      map.set(w + "es", obj);
      map.set(w + "d", obj);
      map.set(w + "ed", obj);
      map.set(w + "ing", obj);
      map.set(w + "ly", obj);
      if (w.endsWith("e")) {
        map.set(w.slice(0, -1) + "ing", obj);
        map.set(w.slice(0, -1) + "ed", obj);
      }
      if (w.endsWith("y") && w.length > 2) {
        map.set(w.slice(0, -1) + "ies", obj);
        map.set(w.slice(0, -1) + "ied", obj);
      }
      if (/^[a-z]*[aeiou][bcdfghjklmnpqrstvwxz]$/.test(w) && w.length >= 3) {
        const last = w.slice(-1);
        map.set(w + last + "ed", obj);
        map.set(w + last + "ing", obj);
        map.set(w + last + "er", obj);
      }
    };

    (s.days || []).forEach((d) => {
      (d.words || []).forEach((wObj) => {
        const item = { ...wObj, dayId: d.id, dayLabel: (d.label || "").split(" · ")[0] || d.id };
        addVariants(coreMap, wObj.word, item);
        (wObj.forms || []).forEach((f) => addVariants(coreMap, f, item));
      });
    });

    (s.vocabBook || []).forEach((vObj) => {
      addVariants(vocabMap, vObj.word, vObj);
    });

    return { coreMap, vocabMap };
  }

  function guessBaseWord(rawLower, coreMap, vocabMap) {
    if (vocabMap.has(rawLower)) return { type: "vocab", data: vocabMap.get(rawLower) };
    if (coreMap.has(rawLower)) return { type: "core", data: coreMap.get(rawLower) };
    return null;
  }

  function switchSidePane(prefix, pane) {
    const isList = pane === "list";
    const sw = $(prefix + "SidePaneSwitch");
    const detail = $(prefix === "az" ? "azInspector" : "prDetailPane");
    const list = $(prefix + "ListPane");
    if (sw) {
      sw.querySelectorAll(".az-pane-btn").forEach((b) => {
        const val = prefix === "az" ? b.dataset.azPane : b.dataset.prPane;
        b.classList.toggle("active", val === (isList ? "list" : "detail"));
      });
    }
    if (detail) detail.classList.toggle("hidden", isList);
    if (list) list.classList.toggle("hidden", !isList);
  }

  function tokenizeSentenceHtml(sentence, opts) {
    const { coreMap, vocabMap, matchedCore, matchedVocab, newWords, selectedLower, wordAttr } = opts;
    const tokens = sentence.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g);
    return tokens
      .map((tok) => {
        if (!/^[A-Za-z]/.test(tok)) return esc(tok);
        const low = tok.toLowerCase();
        const match = guessBaseWord(low, coreMap, vocabMap);
        if (match && match.type === "vocab") {
          const v = match.data;
          matchedVocab.set(v.word.toLowerCase(), v);
          return `<span class="az-tok az-tok-vocab${selectedLower === v.word.toLowerCase() ? " active" : ""}" ${wordAttr}="${esc(v.word)}" data-surface="${esc(tok)}" title="生词本：${esc(v.meaning)}">${esc(tok)}</span>`;
        }
        if (match && match.type === "core") {
          const c = match.data;
          matchedCore.set(c.word.toLowerCase(), c);
          return `<span class="az-tok az-tok-core${selectedLower === c.word.toLowerCase() ? " active" : ""}" ${wordAttr}="${esc(c.word)}" data-surface="${esc(tok)}" title="${esc(c.dayLabel)} 高频词：${esc(c.cn)}">${esc(tok)}</span>`;
        }
        const cleanWord = low.replace(/['’-].*$/, "");
        if (cleanWord.length >= 4 && !BASIC_STOPWORDS.has(low) && !BASIC_STOPWORDS.has(cleanWord)) {
          newWords.set(low, (newWords.get(low) || 0) + 1);
          return `<span class="az-tok az-tok-new${selectedLower === low ? " active" : ""}" ${wordAttr}="${esc(low)}" data-surface="${esc(tok)}">${esc(tok)}</span>`;
        }
        return `<span class="az-tok${selectedLower === low ? " active" : ""}" ${wordAttr}="${esc(low)}" data-surface="${esc(tok)}">${esc(tok)}</span>`;
      })
      .join("");
  }

  function buildSentenceSegmentsForParagraph(paraText, paraIdx, sentencePairs, paraTranslation) {
    const exact = Array.isArray(sentencePairs)
      ? sentencePairs.filter((sp) => sp.paraIdx === paraIdx)
      : [];
    if (exact.length) {
      return exact.map((sp) => ({ en: sp.en, zh: sp.zh || "" }));
    }
    const enSents = splitEnglishSentences(paraText);
    const zhSents = paraTranslation ? splitChineseSentences(paraTranslation) : [];
    return enSents.map((en, k) => ({
      en,
      zh: zhSents.length === enSents.length ? zhSents[k] : (enSents.length === 1 && paraTranslation ? paraTranslation : "")
    }));
  }

  function buildPaneSubheadHtml(label, paneKey, foldable = false) {
    if (!foldable) {
      return `<div class="pr-pane-subhead"><span>${esc(label)}</span></div>`;
    }
    return `<div class="pr-pane-subhead is-foldable" data-pane-subhead="${esc(paneKey)}"><span>${esc(label)}</span><button type="button" class="pr-pane-fold-btn" data-fold-pane="${esc(paneKey)}" title="折叠或展开${esc(label)}">收起</button></div>`;
  }

  function setSideCollapsed(prefix, collapsed) {
    const split = $(prefix + "ReaderSplit");
    const btn = $(prefix === "az" ? "btnAzToggleSide" : "btnPrToggleSide");
    const lbl = $(prefix === "az" ? "btnAzToggleSideLbl" : "btnPrToggleSideLbl");
    const isCollapsed = Boolean(collapsed);
    if (split) split.classList.toggle("is-side-collapsed", isCollapsed);
    if (btn) {
      btn.classList.toggle("is-active", isCollapsed);
      btn.setAttribute("aria-pressed", isCollapsed ? "true" : "false");
    }
    if (lbl) lbl.textContent = isCollapsed ? "展开侧栏" : "收起侧栏";
    return isCollapsed;
  }

  function togglePaneFold(prefix, paneKey) {
    const pView = $(prefix + "ArticleView");
    const qView = $(prefix + "QuestionsView");
    const target = paneKey === "questions" ? qView : pView;
    const other = paneKey === "questions" ? pView : qView;
    if (!target || !other || other.classList.contains("hidden")) return;
    const willFold = !target.classList.contains("is-pane-folded");
    target.classList.toggle("is-pane-folded", willFold);
    if (willFold) other.classList.remove("is-pane-folded");
    [pView, qView].forEach((pane) => {
      if (!pane) return;
      const btn = pane.querySelector(".pr-pane-fold-btn");
      if (btn) btn.textContent = pane.classList.contains("is-pane-folded") ? "展开" : "收起";
    });
  }

  function setDualViewMode(prefix, mode, hasPassage, hasQuestions) {
    let resolved = mode;
    if (!hasQuestions) resolved = "passage";
    else if (!hasPassage) resolved = "questions";
    else if (resolved !== "passage" && resolved !== "questions" && resolved !== "both") resolved = "both";

    const sw = $(prefix + "ViewSwitch");
    const wrap = $(prefix + "ArticleWrap");
    const pView = $(prefix + "ArticleView");
    const qView = $(prefix + "QuestionsView");

    if (sw) {
      sw.classList.toggle("hidden", !(hasPassage && hasQuestions));
      sw.querySelectorAll(".pr-view-btn").forEach((b) => {
        const v = prefix === "az" ? b.dataset.azView : b.dataset.prView;
        b.classList.toggle("active", v === resolved);
      });
    }
    if (wrap) wrap.dataset.view = resolved;
    if (pView) {
      pView.classList.toggle("hidden", resolved === "questions");
      pView.classList.remove("is-pane-folded");
      const b = pView.querySelector(".pr-pane-fold-btn");
      if (b) b.textContent = "收起";
    }
    if (qView) {
      qView.classList.toggle("hidden", resolved === "passage" || !hasQuestions);
      qView.classList.remove("is-pane-folded");
      const b = qView.querySelector(".pr-pane-fold-btn");
      if (b) b.textContent = "收起";
    }
    return resolved;
  }

  function renderTokenizedBlocksHtml(paragraphs, sentencePairs, translations, showTrans, opts, blockPrefixHtml = "") {
    if (!paragraphs || !paragraphs.length) return "";
    const blocks = paragraphs.map((para, pIdx) => {
      const segs = buildSentenceSegmentsForParagraph(para, pIdx, sentencePairs, translations && translations[pIdx]);
      const sentHtml = segs
        .map((seg, sIdx) => {
          const inner = tokenizeSentenceHtml(seg.en, opts);
          return `<span class="pr-sent" data-para-idx="${pIdx}" data-sent-idx="${sIdx}" data-sent-en="${esc(seg.en)}" data-sent-zh="${esc(seg.zh)}">${inner}</span>`;
        })
        .join(" ");
      const zhBlock = showTrans && translations && translations[pIdx]
        ? `<p class="pr-para-cn">${esc(translations[pIdx])}</p>`
        : "";
      return `<div class="pr-para-block"><p class="pr-para-en">${sentHtml}</p>${zhBlock}</div>`;
    });
    return blockPrefixHtml + blocks.join("");
  }

  function runPassageAnalyzer(autoSplitBilingual = true) {
    let raw = ($("azRawText") && $("azRawText").value || "").trim();
    let rawQ = ($("azQuestionsText") && $("azQuestionsText").value || "").trim();
    if (!raw && !rawQ) {
      App.toast("请先粘贴原文或题目");
      return;
    }

    const { coreMap, vocabMap } = buildWordIndex();
    const matchedCore = new Map();
    const matchedVocab = new Map();
    const newWords = new Map();

    let splitToastCount = 0;
    if (raw) {
      const parsed = parseBilingualIeltsText(raw);
      if (autoSplitBilingual && parsed.hasBilingual) {
        raw = parsed.text;
        if ($("azRawText")) $("azRawText").value = parsed.text;
        azParagraphs = parsed.paragraphs;
        azTranslations = parsed.translations;
        azSentencePairs = parsed.sentencePairs;
        splitToastCount += parsed.sentencePairs.length;
      } else {
        azParagraphs = raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
        if (!azTranslations || azTranslations.length !== azParagraphs.length) {
          azTranslations = null;
          azSentencePairs = [];
        }
      }
    } else {
      azParagraphs = [];
      azTranslations = null;
      azSentencePairs = [];
    }

    if (rawQ) {
      const parsedQ = parseQuestionsBilingualText(rawQ);
      if (autoSplitBilingual && parsedQ.hasBilingual) {
        rawQ = parsedQ.text;
        if ($("azQuestionsText")) $("azQuestionsText").value = parsedQ.text;
        azQuestionParas = parsedQ.paragraphs;
        azQuestionTrans = parsedQ.translations;
        azQuestionPairs = parsedQ.sentencePairs;
        splitToastCount += parsedQ.sentencePairs.length;
      } else {
        azQuestionParas = rawQ.split(/\n+/).map((p) => p.trim()).filter(Boolean);
        if (!azQuestionTrans || azQuestionTrans.length !== azQuestionParas.length) {
          azQuestionTrans = null;
          azQuestionPairs = [];
        }
      }
    } else {
      azQuestionParas = [];
      azQuestionTrans = null;
      azQuestionPairs = [];
    }

    if (splitToastCount > 0) {
      App.toast(`已自动分离中英对照（${splitToastCount} 句），点击单词可查看文中意译`);
    }

    const tokOpts = {
      coreMap,
      vocabMap,
      matchedCore,
      matchedVocab,
      newWords,
      selectedLower: azSelectedToken.toLowerCase(),
      wordAttr: "data-az-word"
    };

    const hasP = azParagraphs.length > 0;
    const hasQ = azQuestionParas.length > 0;
    const pHeader = hasP && hasQ ? buildPaneSubheadHtml("原文", "passage", true) : "";
    const qHeader = hasQ ? buildPaneSubheadHtml("题目 / 问题", "questions", hasP && hasQ) : "";

    $("azArticleView").innerHTML = hasP
      ? renderTokenizedBlocksHtml(azParagraphs, azSentencePairs, azTranslations, Boolean(azTranslations), tokOpts, pHeader)
      : `<div class="empty-state">尚未粘贴原文。</div>`;
    if ($("azQuestionsView")) {
      $("azQuestionsView").innerHTML = hasQ
        ? renderTokenizedBlocksHtml(azQuestionParas, azQuestionPairs, azQuestionTrans, Boolean(azQuestionTrans), tokOpts, qHeader)
        : "";
    }

    azViewMode = setDualViewMode("az", hasP && hasQ ? (azViewMode === "passage" || azViewMode === "questions" || azViewMode === "both" ? azViewMode : "both") : (hasQ ? "questions" : "passage"), hasP, hasQ);

    azLastResult = {
      coreList: Array.from(matchedCore.values()),
      vocabList: Array.from(matchedVocab.values()),
      newList: Array.from(newWords.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([w, count]) => ({ word: w, count }))
    };

    $("azCountCore").textContent = azLastResult.coreList.length;
    $("azCountVocab").textContent = azLastResult.vocabList.length;
    $("azCountNew").textContent = azLastResult.newList.length;
    $("azTabNewCnt").textContent = azLastResult.newList.length;
    $("azTabMatchCnt").textContent = azLastResult.coreList.length + azLastResult.vocabList.length;
    if ($("azPaneListCnt")) $("azPaneListCnt").textContent = azLastResult.newList.length;

    renderAzSideList();
    if (!azSelectedToken) switchSidePane("az", "list");
  }

  function renderAzSideList() {
    const box = $("azWordList");
    if (!box) return;
    if (azCurrentListTab === "new") {
      if (!azLastResult.newList.length) {
        box.innerHTML = `<div class="sr-empty">文中没有筛出未记录的新词，或请先点击上方「开始扫描匹配」。</div>`;
        return;
      }
      box.innerHTML = azLastResult.newList
        .map(
          (item) => `
          <button type="button" class="az-chip az-chip-new${azSelectedToken.toLowerCase() === item.word.toLowerCase() ? " is-active" : ""}" data-az-pick="${esc(item.word)}">
            <span>${esc(item.word)}</span>
            ${item.count > 1 ? `<small>×${item.count}</small>` : ""}
          </button>`
        )
        .join("");
    } else {
      const allMatched = [
        ...azLastResult.vocabList.map((v) => ({ kind: "vocab", word: v.word, cn: v.meaning, tag: "生词本" })),
        ...azLastResult.coreList.map((c) => ({ kind: "core", word: c.word, cn: c.cn, tag: c.dayLabel }))
      ];
      if (!allMatched.length) {
        box.innerHTML = `<div class="sr-empty">本篇暂未匹配到之前背过的串文词或生词本词汇。</div>`;
        return;
      }
      box.innerHTML = allMatched
        .map(
          (m) => `
          <div class="az-match-row ${m.kind === "vocab" ? "is-vocab" : "is-core"}${azSelectedToken.toLowerCase() === m.word.toLowerCase() ? " is-active" : ""}" data-az-pick="${esc(m.word)}">
            <div class="az-match-left"><b>${esc(m.word)}</b> <span class="cat-chip">${esc(m.tag)}</span></div>
            <div class="az-match-cn muted" title="${esc(m.cn)}">${esc(m.cn)}</div>
          </div>`
        )
        .join("");
    }
  }

  let azLiveLookup = null;
  let azLookupSeq = 0;
  let azSelectedContext = null;

  function findTokenContextInContainer(container, wordAttr, targetWord) {
    if (!container || !targetWord) return { sentenceEn: "", sentenceZh: "", surfaceWord: targetWord };
    const low = targetWord.toLowerCase();
    const toks = container.querySelectorAll(`[${wordAttr}]`);
    for (const el of toks) {
      if ((el.getAttribute(wordAttr) || "").toLowerCase() === low) {
        container.querySelectorAll(".az-tok.active").forEach((x) => x.classList.remove("active"));
        el.classList.add("active");
        try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ }
        const sentEl = el.closest(".pr-sent");
        return {
          sentenceEn: sentEl ? (sentEl.dataset.sentEn || sentEl.textContent || "") : "",
          sentenceZh: sentEl ? (sentEl.dataset.sentZh || "") : "",
          surfaceWord: el.dataset.surface || el.textContent || targetWord
        };
      }
    }
    return { sentenceEn: "", sentenceZh: "", surfaceWord: targetWord };
  }

  function formatSensesBlockHtml(res) {
    if (!res) return "";
    const parts = [];
    if (Array.isArray(res.senses) && res.senses.length) {
      parts.push(`<div class="az-senses-list">${res.senses.map((s) => `<div class="az-sense-line">${esc(s)}</div>`).join("")}</div>`);
    } else if (res.cn) {
      parts.push(`<div class="az-meaning-main"><b>${esc(res.pos || "")} ${esc(res.cn)}</b></div>`);
    }
    if (res.enDef && res.enDef !== res.cn) {
      parts.push(`<div class="az-meaning-sub">${esc(res.enDef)}</div>`);
    }
    if (res.synonyms && res.synonyms.length) {
      parts.push(`<div class="az-meaning-sub"><b>同义替换：</b>${esc(res.synonyms.join(" / "))}</div>`);
    }
    if (res.example) {
      parts.push(`<div class="az-meaning-sub">例句：${esc(res.example)}</div>`);
    }
    return parts.join("");
  }

  function runContextualWordEnrichment(opts) {
    const { clean, baseWord, surfaceWord, existingMeaning, context, ctxBox, liveBox, extraSensesSlot, onDictReady, isStale } = opts;
    const sentenceEn = (context && context.sentenceEn) || "";
    let sentenceZh = (context && context.sentenceZh) || "";
    const phraseEn = sentenceEn ? extractContextCollocation(sentenceEn, surfaceWord || clean) : "";

    if (ctxBox) {
      if (sentenceEn) {
        ctxBox.classList.remove("hidden");
        ctxBox.innerHTML = renderContextBoxHtml({
          sentenceEn,
          sentenceZh,
          surfaceWord: surfaceWord || clean,
          baseWord: baseWord || clean,
          phraseEn,
          phraseZh: "",
          gloss: "",
          loading: true
        });
      } else {
        ctxBox.classList.add("hidden");
        ctxBox.innerHTML = "";
      }
    }

    const dictPromise = App && typeof App.lookupWordOnline === "function"
      ? App.lookupWordOnline(baseWord || clean).catch(() => null)
      : Promise.resolve(null);
    const phrasePromise = phraseEn ? fetchGoogleTranslateText(phraseEn) : Promise.resolve("");
    const sentPromise = sentenceEn && !sentenceZh ? fetchGoogleTranslateText(sentenceEn) : Promise.resolve(sentenceZh);

    Promise.all([dictPromise, phrasePromise, sentPromise]).then(([dictRes, phraseZh, resolvedSentZh]) => {
      if (isStale()) return;
      sentenceZh = resolvedSentZh || sentenceZh;
      if (typeof onDictReady === "function") onDictReady(dictRes);

      if (extraSensesSlot && dictRes && Array.isArray(dictRes.senses) && dictRes.senses.length) {
        const extraHtml = dictRes.senses.map((s) => `<div class="az-sense-line">${esc(s)}</div>`).join("");
        extraSensesSlot.innerHTML = `<div class="az-meaning-sub"><b>完整词典释义：</b><div class="az-senses-list">${extraHtml}</div></div>`;
      }

      if (liveBox && dictRes) {
        liveBox.innerHTML = formatSensesBlockHtml(dictRes);
      }

      if (ctxBox && sentenceEn) {
        const glosses = extractCandidateGlosses(dictRes, existingMeaning);
        const picked = pickBestContextualGloss(glosses, sentenceZh, phraseZh);
        ctxBox.classList.remove("hidden");
        ctxBox.innerHTML = renderContextBoxHtml({
          sentenceEn,
          sentenceZh,
          surfaceWord: surfaceWord || clean,
          baseWord: baseWord || clean,
          phraseEn,
          phraseZh,
          gloss: picked.gloss,
          loading: false
        });
      }
    });
  }

  function inspectAzWord(rawWord, context = null) {
    const clean = (rawWord || "").trim();
    if (!clean) return;
    azSelectedToken = clean;
    azLiveLookup = null;
    if ($("azReaderSplit") && $("azReaderSplit").classList.contains("is-side-collapsed")) {
      setSideCollapsed("az", false);
    }
    switchSidePane("az", "detail");
    const azScroll = $("azInspector") && $("azInspector").querySelector(".az-insp-scroll");
    if (azScroll) azScroll.scrollTop = 0;
    const low = clean.toLowerCase();
    const { coreMap, vocabMap } = buildWordIndex();
    const match = guessBaseWord(low, coreMap, vocabMap);
    const baseWord = match ? match.data.word : clean;
    let ctx = context;
    if (!ctx) {
      const azWrap = $("azArticleWrap") || $("azArticleView");
      ctx = findTokenContextInContainer(azWrap, "data-az-word", baseWord);
      const activeTok = azWrap && azWrap.querySelector(".az-tok.active");
      const azQView = $("azQuestionsView");
      const azPView = $("azArticleView");
      if (activeTok && azQView && azQView.contains(activeTok) && azViewMode === "passage") {
        azViewMode = setDualViewMode("az", "both", azParagraphs.length > 0, azQuestionParas.length > 0);
        try { activeTok.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ }
      } else if (activeTok && azPView && azPView.contains(activeTok) && azViewMode === "questions") {
        azViewMode = setDualViewMode("az", "both", azParagraphs.length > 0, azQuestionParas.length > 0);
        try { activeTok.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ }
      }
    }
    azSelectedContext = ctx;

    $("azInspWord").textContent = baseWord;
    $("btnAzSpeak").disabled = false;
    $("btnAzAddVocab").disabled = false;
    if (App && typeof App.preloadAudio === "function") {
      App.preloadAudio(baseWord);
      if (clean.toLowerCase() !== baseWord.toLowerCase()) App.preloadAudio(clean);
    }

    const dictLinks = `
      <div class="az-dict-links">
        <span>外部词典：</span>
        <a href="https://dictionary.cambridge.org/zhs/词典/英语-汉语-简体/${encodeURIComponent(baseWord)}" target="_blank" rel="noopener">剑桥 ↗</a>
        <a href="https://www.youdao.com/result?word=${encodeURIComponent(baseWord)}&lang=en" target="_blank" rel="noopener">有道 ↗</a>
      </div>`;
    const occHtml = renderOccPillsHtml(baseWord, match && match.data.forms ? match.data.forms : []);
    const mySeq = ++azLookupSeq;
    let existingMeaning = "";

    if (match && match.type === "vocab") {
      const v = match.data;
      existingMeaning = v.meaning || "";
      $("azInspPhonetic").textContent = v.phonetic || "";
      $("azInspStatus").innerHTML = `<span class="az-badge az-b-vocab"><i class="az-dot is-vocab"></i> 已在生词本 (${esc(v.category)})</span>`;
      $("azInspDict").innerHTML = `<div class="az-meaning-box"><div class="az-meaning-main"><b>词典 / 已存释义：</b>${esc(v.meaning)}</div>${v.note ? `<div class="az-meaning-sub">${esc(v.note)}</div>` : ""}<div id="azExtraSenses"></div></div>${occHtml}${dictLinks}`;
      $("azAddMeaning").value = v.meaning === "（待补充翻译）" ? "" : v.meaning;
      if ($("azAddCat") && v.category && Array.from($("azAddCat").options).some((o) => o.value === v.category)) {
        $("azAddCat").value = v.category;
      }
      $("btnAzAddVocab").textContent = "更新释义";
    } else if (match && match.type === "core") {
      const c = match.data;
      existingMeaning = `${c.pos ? c.pos + " " : ""}${c.cn}`;
      $("azInspPhonetic").textContent = c.phonetic || "";
      $("azInspStatus").innerHTML = `<span class="az-badge az-b-core"><i class="az-dot is-core"></i> 已背串文词 (${esc(c.dayLabel)} · ${esc(c.category)})</span>`;
      const synStr = formatSynonymsInline(c);
      $("azInspDict").innerHTML = `<div class="az-meaning-box"><div class="az-meaning-main"><b>词典原义：</b>${esc(c.pos || "")} ${esc(c.cn)}</div>${synStr ? `<div class="az-meaning-sub"><b>同义替换：</b>${esc(synStr)}</div>` : ""}${c.tip ? `<div class="az-meaning-sub">${esc(c.tip)}</div>` : ""}<div id="azExtraSenses"></div></div>${occHtml}${dictLinks}`;
      $("azAddMeaning").value = existingMeaning;
      $("btnAzAddVocab").textContent = "存入生词本";
    } else {
      $("azInspPhonetic").textContent = "";
      $("azInspStatus").innerHTML = `<span class="az-badge az-b-new"><i class="az-dot is-new"></i> 未记录新词（自动查词中…）</span>`;
      $("azInspDict").innerHTML = `<div class="az-live-box" id="azLiveBox"><span class="muted">正在拉取音标、原词典释义与同义词…</span></div>${occHtml}${dictLinks}`;
      $("azAddMeaning").value = "";
      if ($("azAddCat")) {
        $("azAddCat").value = ($("azTypeSelect") && $("azTypeSelect").value === "listening") ? "听力拼写" : "阅读同义";
      }
      $("btnAzAddVocab").textContent = "加入生词本";
    }

    runContextualWordEnrichment({
      clean,
      baseWord,
      surfaceWord: ctx.surfaceWord || clean,
      existingMeaning,
      context: ctx,
      ctxBox: $("azInspCtx"),
      liveBox: !match ? $("azLiveBox") : null,
      extraSensesSlot: match ? $("azExtraSenses") : null,
      isStale: () => mySeq !== azLookupSeq || azSelectedToken !== clean,
      onDictReady: (res) => {
        if (!res) {
          if (!match) {
            $("azInspStatus").innerHTML = `<span class="az-badge az-b-new"><i class="az-dot is-new"></i> 未记录新词（可手动输入释义）</span>`;
            if ($("azLiveBox")) $("azLiveBox").innerHTML = `<span class="muted">暂未查到该词条，可直接点下方剑桥/有道速查。</span>`;
          }
          return;
        }
        azLiveLookup = res;
        if (!$("azInspPhonetic").textContent && res.phonetic) $("azInspPhonetic").textContent = res.phonetic;
        if (!match) {
          $("azInspStatus").innerHTML = `<span class="az-badge az-b-new"><i class="az-dot is-new"></i> 未记录新词（已补全，一键入库）</span>`;
          if (!$("azAddMeaning").value.trim()) {
            $("azAddMeaning").value = `${res.pos ? res.pos + " " : ""}${res.cn || ""}`.trim();
          }
        }
      }
    });

    renderAzSideList();
  }

  let azSourceRecordId = null;
  let azUserPickedType = false;

  function inferAnalyzerPracticeType(title = "", fallbackType = "") {
    const t = String(title || "");
    if (/\bpart\s*[1-4]\b|\bsection\s*[1-4]\b|听力|精听|audio\s*script|listening/i.test(t)) return "listening";
    if (/\bpassage\s*[1-3]\b|阅读|精读|reading/i.test(t)) return "reading";
    if (fallbackType === "listening" || fallbackType === "reading") return fallbackType;
    const activePr = $("prType") && $("prType").value;
    if (activePr === "listening" || activePr === "reading") return activePr;
    return "reading";
  }

  function syncAzTypeUi(type) {
    const t = type === "listening" ? "listening" : "reading";
    if ($("azTypeSelect")) $("azTypeSelect").value = t;
    if ($("btnSaveAzToPractice")) {
      $("btnSaveAzToPractice").textContent = t === "listening" ? "存入精听" : "存入精读";
    }
  }

  function openPassageAnalyzer(title = "", text = "", explicitType = "", recordId = null, questionsText = "") {
    App.openModal("modalAnalyzer");
    azSourceRecordId = recordId || null;
    azUserPickedType = Boolean(explicitType === "listening" || explicitType === "reading");
    if (title) $("azTitleInput").value = title;
    const resolvedType = inferAnalyzerPracticeType(
      title || ($("azTitleInput") && $("azTitleInput").value) || "",
      explicitType
    );
    syncAzTypeUi(resolvedType);
    if (text || questionsText) {
      azSelectedToken = "";
      azSelectedContext = null;
      azTranslations = null;
      azSentencePairs = [];
      azQuestionTrans = null;
      azQuestionPairs = [];
      if ($("azInspCtx")) {
        $("azInspCtx").classList.add("hidden");
        $("azInspCtx").innerHTML = "";
      }
      if ($("azRawText")) $("azRawText").value = text || "";
      if ($("azQuestionsText")) $("azQuestionsText").value = questionsText || "";
      azViewMode = text && questionsText ? "both" : (questionsText ? "questions" : "passage");
      runPassageAnalyzer(true);
    }
  }

  function bindAnalyzer() {
    const btnOpen = $("btnOpenAnalyzer");
    if (btnOpen) {
      btnOpen.addEventListener("click", () => {
        const src = ($("prSource") && $("prSource").value.trim()) || "";
        const exc = ($("prExcerpt") && $("prExcerpt").value.trim()) || "";
        const qTxt = ($("prQuestions") && $("prQuestions").value.trim()) || "";
        const curType = ($("prType") && $("prType").value) || "";
        openPassageAnalyzer(src, exc, curType, null, qTxt);
      });
    }
    const btnTop = $("btnTopAnalyzer");
    if (btnTop) {
      btnTop.addEventListener("click", () => openPassageAnalyzer("", "", "", null, ""));
    }

    if ($("azTypeSelect")) {
      $("azTypeSelect").addEventListener("change", () => {
        azUserPickedType = true;
        syncAzTypeUi($("azTypeSelect").value);
      });
    }
    if ($("azTitleInput")) {
      $("azTitleInput").addEventListener("input", () => {
        if (azUserPickedType) return;
        const guessed = inferAnalyzerPracticeType($("azTitleInput").value, "");
        syncAzTypeUi(guessed);
      });
    }

    if ($("btnAzTidyPassageOnly")) {
      $("btnAzTidyPassageOnly").addEventListener("click", () => {
        const raw = ($("azRawText") && $("azRawText").value) || "";
        if (!raw.trim()) return App.toast("请先粘贴原文");
        const res = parseBilingualIeltsText(raw);
        if (res.changed && $("azRawText")) {
          $("azRawText").value = res.text;
          if (res.hasBilingual) {
            azParagraphs = res.paragraphs;
            azTranslations = res.translations;
            azSentencePairs = res.sentencePairs;
          }
          if ($("azArticleView") && !$("azArticleView").querySelector(".empty-state")) runPassageAnalyzer(false);
        }
        App.toast(formatTidyToast(res, "原文"));
      });
    }

    if ($("btnAzTidyQuestionsOnly")) {
      $("btnAzTidyQuestionsOnly").addEventListener("click", () => {
        const rawQ = ($("azQuestionsText") && $("azQuestionsText").value) || "";
        if (!rawQ.trim()) return App.toast("请先粘贴题目");
        const resQ = parseQuestionsBilingualText(rawQ);
        if (resQ.changed && $("azQuestionsText")) {
          $("azQuestionsText").value = resQ.text;
          if (resQ.hasBilingual) {
            azQuestionParas = resQ.paragraphs;
            azQuestionTrans = resQ.translations;
            azQuestionPairs = resQ.sentencePairs;
          }
          if ($("azArticleView") && !$("azArticleView").querySelector(".empty-state")) runPassageAnalyzer(false);
        }
        App.toast(formatTidyToast(resQ, "题目"));
      });
    }

    if ($("btnAzTidyText")) {
      $("btnAzTidyText").addEventListener("click", () => {
        const raw = ($("azRawText") && $("azRawText").value) || "";
        const rawQ = ($("azQuestionsText") && $("azQuestionsText").value) || "";
        if (!raw.trim() && !rawQ.trim()) return App.toast("请先粘贴原文或题目");
        const res = raw.trim() ? parseBilingualIeltsText(raw) : { changed: false, removedMarkers: 0, mergedParas: 0, fixedSpaces: 0, hasBilingual: false, sentencePairs: [] };
        const resQ = rawQ.trim() ? parseQuestionsBilingualText(rawQ) : { changed: false, removedMarkers: 0, fixedSpaces: 0, hasBilingual: false, sentencePairs: [] };
        if (res.changed && $("azRawText")) {
          $("azRawText").value = res.text;
          if (res.hasBilingual) {
            azParagraphs = res.paragraphs;
            azTranslations = res.translations;
            azSentencePairs = res.sentencePairs;
          }
        }
        if (resQ.changed && $("azQuestionsText")) {
          $("azQuestionsText").value = resQ.text;
          if (resQ.hasBilingual) {
            azQuestionParas = resQ.paragraphs;
            azQuestionTrans = resQ.translations;
            azQuestionPairs = resQ.sentencePairs;
          }
        }
        if ((res.changed || resQ.changed) && $("azArticleView") && !$("azArticleView").querySelector(".empty-state")) {
          runPassageAnalyzer(false);
        }
        App.toast(formatTidyToast({
          changed: res.changed || resQ.changed,
          hasBilingual: res.hasBilingual || resQ.hasBilingual,
          sentencePairs: [...(res.sentencePairs || []), ...(resQ.sentencePairs || [])],
          removedMarkers: (res.removedMarkers || 0) + (resQ.removedMarkers || 0),
          mergedParas: res.mergedParas || 0,
          fixedSpaces: (res.fixedSpaces || 0) + (resQ.fixedSpaces || 0),
          fixedGarbled: (res.fixedGarbled || 0) + (resQ.fixedGarbled || 0)
        }));
      });
    }

    if ($("azViewSwitch")) {
      $("azViewSwitch").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-az-view]");
        if (!btn) return;
        azViewMode = setDualViewMode("az", btn.dataset.azView, azParagraphs.length > 0, azQuestionParas.length > 0);
      });
    }

    if ($("azSidePaneSwitch")) {
      $("azSidePaneSwitch").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-az-pane]");
        if (!btn) return;
        switchSidePane("az", btn.dataset.azPane);
      });
    }

    if ($("btnAzToggleSide")) {
      $("btnAzToggleSide").addEventListener("click", () => {
        const split = $("azReaderSplit");
        const next = !(split && split.classList.contains("is-side-collapsed"));
        setSideCollapsed("az", next);
      });
    }
    if ($("btnAzCollapseSideIcon")) {
      $("btnAzCollapseSideIcon").addEventListener("click", () => setSideCollapsed("az", true));
    }

    if ($("azInspCtx")) {
      $("azInspCtx").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-fill-ctx]");
        if (!btn) return;
        appendContextualMeaningToInput($("azAddMeaning"), btn.dataset.fillCtx);
      });
    }

    $("btnRunAnalyzer").addEventListener("click", () => runPassageAnalyzer(true));

    $("btnSaveAzToPractice").addEventListener("click", () => {
      let raw = ($("azRawText").value || "").trim();
      let rawQ = ($("azQuestionsText") && $("azQuestionsText").value || "").trim();
      if (!raw && !rawQ) return App.toast("请先粘贴原文或题目");
      let savedAzTrans = Array.isArray(azTranslations) && azTranslations.length ? [...azTranslations] : null;
      let savedAzQTrans = Array.isArray(azQuestionTrans) && azQuestionTrans.length ? [...azQuestionTrans] : null;
      if (!savedAzTrans && raw) {
        const pAuto = parseBilingualIeltsText(raw);
        if (pAuto.hasBilingual) {
          raw = pAuto.text;
          savedAzTrans = pAuto.translations;
          if ($("azRawText")) $("azRawText").value = raw;
        }
      }
      if (!savedAzQTrans && rawQ) {
        const qAuto = parseQuestionsBilingualText(rawQ);
        if (qAuto.hasBilingual) {
          rawQ = qAuto.text;
          savedAzQTrans = qAuto.translations;
          if ($("azQuestionsText")) $("azQuestionsText").value = rawQ;
        }
      }
      const rawTitle = ($("azTitleInput").value || "").trim();
      const selectedType = ($("azTypeSelect") && $("azTypeSelect").value) || "";
      const type = azUserPickedType && (selectedType === "listening" || selectedType === "reading")
        ? selectedType
        : inferAnalyzerPracticeType(rawTitle, selectedType);
      syncAzTypeUi(type);

      const isListen = type === "listening";
      const title = rawTitle || (isListen ? `剑雅听力精听 (${today()})` : `剑雅阅读精读 (${today()})`);
      const radarNote = `词频雷达扫描：匹配已背高频词 ${azLastResult.coreList.length} 个，生词本词汇 ${azLastResult.vocabList.length} 个，筛出未记录新词 ${azLastResult.newList.length} 个。`;

      const normStr = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
      const titleKey = normStr(title);
      const rawKey = normStr(raw).slice(0, 260);
      const s = S();

      let existing = azSourceRecordId
        ? s.practiceRecords.find((r) => r.id === azSourceRecordId)
        : null;
      if (!existing && rawKey.length >= 40) {
        existing = s.practiceRecords.find((r) => normStr(r.excerpt).slice(0, 260) === rawKey);
      }
      if (!existing) {
        existing = s.practiceRecords.find(
          (r) => normStr(r.source) === titleKey && (r.type === type || r.date === today())
        );
      }

      const mergeRadarNote = (prevNotes = "") => {
        const cleaned = String(prevNotes || "")
          .split("\n")
          .filter((line) => !/^词频雷达扫描：/.test(line.trim()))
          .join("\n")
          .trim();
        return cleaned ? `${cleaned}\n${radarNote}` : radarNote;
      };

      const defaultTotal = isListen
        ? (/part\s*1\s*[-–—到至&]\s*4|整套/i.test(title) ? 40 : (/part\s*\d\s*[&+和与]\s*part\s*\d/i.test(title) ? 20 : 10))
        : 13;
      let updatedExisting = false;

      if (existing) {
        existing.type = type;
        existing.source = title;
        if (existing.excerpt !== raw) {
          existing.excerpt = raw;
          delete existing.excerptHtml;
        }
        if (rawQ) existing.questions = rawQ;
        if (savedAzTrans) existing.translations = savedAzTrans;
        if (savedAzQTrans) existing.questionTranslations = savedAzQTrans;
        if (existing.correct === "" || existing.correct === null || existing.correct === undefined) {
          existing.total = defaultTotal;
        }
        existing.notes = mergeRadarNote(existing.notes);
        azSourceRecordId = existing.id;
        updatedExisting = true;
      } else {
        const created = {
          id: "pr-" + Date.now(),
          type,
          date: today(),
          source: title,
          correct: "",
          total: defaultTotal,
          minutes: "",
          synonyms: "",
          notes: radarNote,
          excerpt: raw,
          questions: rawQ,
          ...(savedAzTrans ? { translations: savedAzTrans } : {}),
          ...(savedAzQTrans ? { questionTranslations: savedAzQTrans } : {})
        };
        s.practiceRecords.unshift(created);
        azSourceRecordId = created.id;
      }

      App.save();
      const stepNo = isListen ? "3" : "4";
      const destLabel = isListen ? "听力工作台" : "阅读工作台";
      const resCheck = App.reconcileStepByProgress ? App.reconcileStepByProgress(stepNo, { notifyOnComplete: true }) : null;
      App.refresh();
      if (!(resCheck && resCheck.justCompleted)) {
        const progHint = resCheck && resCheck.progress && !resCheck.progress.complete
          ? `（请回${destLabel}填首做成绩并完成全部 ${resCheck.progress.total} 篇后才打勾）`
          : "";
        App.toast(updatedExisting ? `已更新「${destLabel}」现有记录${progHint}` : `已存入「${destLabel}」${progHint}`);
      }
    });

    const azArticleWrap = $("azArticleWrap") || $("azArticleView");
    azArticleWrap.addEventListener("click", (e) => {
      const foldBtn = e.target.closest("[data-fold-pane]");
      if (foldBtn) {
        togglePaneFold("az", foldBtn.dataset.foldPane);
        return;
      }
      const foldedHead = e.target.closest(".is-pane-folded .pr-pane-subhead[data-pane-subhead]");
      if (foldedHead) {
        togglePaneFold("az", foldedHead.dataset.paneSubhead);
        return;
      }
      const tok = e.target.closest("[data-az-word]");
      if (!tok) return;
      azArticleWrap.querySelectorAll(".az-tok.active").forEach((el) => el.classList.remove("active"));
      tok.classList.add("active");
      const sentEl = tok.closest(".pr-sent");
      inspectAzWord(tok.dataset.azWord, {
        sentenceEn: sentEl ? (sentEl.dataset.sentEn || sentEl.textContent || "") : "",
        sentenceZh: sentEl ? (sentEl.dataset.sentZh || "") : "",
        surfaceWord: tok.dataset.surface || tok.textContent || tok.dataset.azWord
      });
    });

    $("azListTabs").addEventListener("click", (e) => {
      const p = e.target.closest("[data-az-tab]");
      if (!p) return;
      $("azListTabs").querySelectorAll(".pill").forEach((x) => x.classList.remove("active"));
      p.classList.add("active");
      azCurrentListTab = p.dataset.azTab;
      renderAzSideList();
    });

    $("azWordList").addEventListener("click", (e) => {
      const item = e.target.closest("[data-az-pick]");
      if (!item) return;
      inspectAzWord(item.dataset.azPick, null);
    });

    $("btnAzSpeak").addEventListener("click", () => {
      if (azSelectedToken) App.speak(azSelectedToken);
    });

    $("btnAzAddVocab").addEventListener("click", () => {
      if (!azSelectedToken) return;
      const meaning = ($("azAddMeaning").value || "").trim();
      const cat = $("azAddCat").value;
      const src = ($("azTitleInput").value || "").trim();
      const live = azLiveLookup && azLiveLookup.word && azLiveLookup.word.toLowerCase() === azSelectedToken.toLowerCase() ? azLiveLookup : null;
      const noteParts = [];
      if (live && live.synonyms && live.synonyms.length) noteParts.push(`同义替换：${live.synonyms.join(" / ")}`);
      if (src) noteParts.push(`来自真题：${src}`);
      App.addWord({
        word: azSelectedToken,
        phonetic: live ? live.phonetic : "",
        meaning,
        category: cat,
        synonyms: live ? live.synonyms : [],
        enDef: live ? live.enDef : "",
        example: live ? live.example : "",
        note: noteParts.join(" · "),
        autoEnrich: !meaning
      });
      runPassageAnalyzer(false);
      inspectAzWord(azSelectedToken, azSelectedContext);
    });

    // Listen to "词频雷达" button inside existing practice records list
    const prList = $("practiceRecordsList");
    if (prList) {
      prList.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pr-analyze]");
        if (!btn) return;
        const rec = S().practiceRecords.find((r) => r.id === btn.dataset.prAnalyze);
        if (rec) openPassageAnalyzer(rec.source, rec.excerpt, rec.type, rec.id, rec.questions || "");
      });
    }

    initInlinePracticeReader();
  }

  // ==================== 5B) 工作台原地精听/精读扫词 + 双语对照翻译 + 文中意译 ====================
  function initInlinePracticeReader() {
    const pasteStage = $("prPasteStage");
    const readerStage = $("prReaderStage");
    const articleWrap = $("prArticleWrap");
    const articleView = $("prArticleView");
    const questionsView = $("prQuestionsView");
    if (!pasteStage || !readerStage || !articleView) return;

    let prParagraphs = [];
    let prTranslations = null;
    let prSentencePairs = [];
    let prQuestionParas = [];
    let prQuestionTrans = null;
    let prQuestionPairs = [];
    let lastScannedPassageRaw = "";
    let lastScannedQuestionRaw = "";
    let stashedPassage = null;
    let stashedQuestion = null;
    let prViewMode = "passage";
    let prShowTrans = false;
    let prListTab = "new";
    let prLastResult = { coreList: [], vocabList: [], newList: [] };
    let prSelectedToken = "";
    let prSelectedContext = null;
    let prLiveLookup = null;
    let prLookupSeq = 0;

    async function translateParagraphsBatch(paragraphs) {
      const out = new Array(paragraphs.length).fill("");
      const missingIndices = [];
      paragraphs.forEach((p, idx) => {
        const key = p.trim();
        if (sharedTransCache.has(key)) out[idx] = sharedTransCache.get(key);
        else missingIndices.push(idx);
      });
      if (!missingIndices.length) return out;

      // Group missing paragraphs into compact ~950-char chunks (usually 1-2 requests total)
      const chunks = [];
      let cur = [];
      let curLen = 0;
      missingIndices.forEach((idx) => {
        const len = paragraphs[idx].length + 2;
        if (cur.length >= 10 || (cur.length && curLen + len > 950)) {
          chunks.push(cur);
          cur = [];
          curLen = 0;
        }
        cur.push(idx);
        curLen += len;
      });
      if (cur.length) chunks.push(cur);

      for (const idxs of chunks) {
        const joined = idxs.map((i) => paragraphs[i].replace(/\n+/g, " ").trim()).join("\n");
        const translated = await fetchGoogleTranslateText(joined);
        const lines = translated ? translated.split(/\n+/).map((s) => s.trim()).filter(Boolean) : [];
        if (lines.length === idxs.length) {
          idxs.forEach((pIdx, k) => {
            out[pIdx] = lines[k];
            sharedTransCache.set(paragraphs[pIdx].trim(), lines[k]);
          });
        } else {
          for (let i = 0; i < idxs.length; i += 4) {
            const slice = idxs.slice(i, i + 4);
            const results = await Promise.all(slice.map((pIdx) => fetchGoogleTranslateText(paragraphs[pIdx])));
            slice.forEach((pIdx, k) => {
              const zh = results[k] || "";
              out[pIdx] = zh;
              if (zh) sharedTransCache.set(paragraphs[pIdx].trim(), zh);
            });
          }
        }
      }
      return out;
    }

    function renderArticleHtml() {
      const { coreMap, vocabMap } = buildWordIndex();
      const matchedCore = new Map();
      const matchedVocab = new Map();
      const newWords = new Map();

      const tokOpts = {
        coreMap,
        vocabMap,
        matchedCore,
        matchedVocab,
        newWords,
        selectedLower: prSelectedToken.toLowerCase(),
        wordAttr: "data-pr-word"
      };

      const hasP = prParagraphs.length > 0;
      const hasQ = prQuestionParas.length > 0;
      const pHead = hasP && hasQ ? buildPaneSubheadHtml("原文", "passage", true) : "";
      const qHead = hasQ ? buildPaneSubheadHtml("题目 / 问题", "questions", hasP && hasQ) : "";

      articleView.innerHTML = hasP
        ? renderTokenizedBlocksHtml(prParagraphs, prSentencePairs, prTranslations, prShowTrans, tokOpts, pHead)
        : "";
      if (questionsView) {
        questionsView.innerHTML = hasQ
          ? renderTokenizedBlocksHtml(prQuestionParas, prQuestionPairs, prQuestionTrans, prShowTrans, tokOpts, qHead)
          : "";
      }

      prViewMode = setDualViewMode("pr", prViewMode, hasP, hasQ);

      prLastResult = {
        coreList: Array.from(matchedCore.values()),
        vocabList: Array.from(matchedVocab.values()),
        newList: Array.from(newWords.entries())
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([w, count]) => ({ word: w, count }))
      };

      if ($("prCntCore")) $("prCntCore").textContent = prLastResult.coreList.length;
      if ($("prCntVocab")) $("prCntVocab").textContent = prLastResult.vocabList.length;
      if ($("prCntNew")) $("prCntNew").textContent = prLastResult.newList.length;
      if ($("prTabNewCnt")) $("prTabNewCnt").textContent = prLastResult.newList.length;
      if ($("prTabMatchCnt")) $("prTabMatchCnt").textContent = prLastResult.coreList.length + prLastResult.vocabList.length;
      if ($("prPaneListCnt")) $("prPaneListCnt").textContent = prLastResult.newList.length;

      renderSideWordList();
    }

    function renderSideWordList() {
      const box = $("prWordList");
      if (!box) return;
      if (prListTab === "new") {
        if (!prLastResult.newList.length) {
          box.innerHTML = `<div class="sr-empty">文中未记录的新词已全部消化。</div>`;
          return;
        }
        box.innerHTML = prLastResult.newList
          .map(
            (item) => `
            <button type="button" class="az-chip az-chip-new${prSelectedToken.toLowerCase() === item.word.toLowerCase() ? " is-active" : ""}" data-pr-pick="${esc(item.word)}">
              <span>${esc(item.word)}</span>
              ${item.count > 1 ? `<small>×${item.count}</small>` : ""}
            </button>`
          )
          .join("");
      } else {
        const allMatched = [
          ...prLastResult.vocabList.map((v) => ({ kind: "vocab", word: v.word, cn: v.meaning, tag: "生词本" })),
          ...prLastResult.coreList.map((c) => ({ kind: "core", word: c.word, cn: c.cn, tag: c.dayLabel }))
        ];
        if (!allMatched.length) {
          box.innerHTML = `<div class="sr-empty">本篇暂未匹配到已背串文词或生词本词汇。</div>`;
          return;
        }
        box.innerHTML = allMatched
          .map(
            (m) => `
            <div class="az-match-row ${m.kind === "vocab" ? "is-vocab" : "is-core"}${prSelectedToken.toLowerCase() === m.word.toLowerCase() ? " is-active" : ""}" data-pr-pick="${esc(m.word)}">
              <div class="az-match-left"><b>${esc(m.word)}</b> <span class="cat-chip">${esc(m.tag)}</span></div>
              <div class="az-match-cn muted" title="${esc(m.cn)}">${esc(m.cn)}</div>
            </div>`
          )
          .join("");
      }
    }

    function setPracticeFocus(active) {
      const isFocus = Boolean(active);
      if (readerStage) readerStage.classList.toggle("is-focus", isFocus);
      document.body.classList.toggle("pr-focus-open", isFocus);
      const btn = $("btnPrToggleFocus");
      const lbl = $("btnPrToggleFocusLbl");
      const titleEl = $("prFocusTitle");
      if (btn) {
        btn.classList.toggle("is-active", isFocus);
        btn.setAttribute("aria-pressed", isFocus ? "true" : "false");
        const exp = btn.querySelector(".pr-ic-expand");
        const cmp = btn.querySelector(".pr-ic-compress");
        if (exp) exp.classList.toggle("hidden", isFocus);
        if (cmp) cmp.classList.toggle("hidden", !isFocus);
      }
      if (lbl) lbl.textContent = isFocus ? "退出全屏" : "全屏";
      if (titleEl) {
        const src = ($("prSource") && $("prSource").value || "").trim();
        titleEl.textContent = src || "精听精读工作台";
        titleEl.classList.toggle("hidden", !isFocus);
      }
      return isFocus;
    }

    function ensureReaderInView(force = false) {
      if (!readerStage || readerStage.classList.contains("hidden") || readerStage.classList.contains("is-focus") || window.innerWidth <= 960) return;
      const topbar = document.querySelector(".topbar");
      const stickyBottom = topbar ? topbar.getBoundingClientRect().height : 56;
      const rect = readerStage.getBoundingClientRect();
      if (force || rect.top < stickyBottom + 4 || rect.bottom > window.innerHeight + 60) {
        if (App && typeof App.scrollToEl === "function") {
          App.scrollToEl(readerStage, 10);
        }
      }
    }

    function inspectInlineWord(rawWord, context = null) {
      const clean = (rawWord || "").trim();
      if (!clean) return;
      prSelectedToken = clean;
      prLiveLookup = null;
      if ($("prReaderSplit") && $("prReaderSplit").classList.contains("is-side-collapsed")) {
        setSideCollapsed("pr", false);
      }
      switchSidePane("pr", "detail");
      const scrollArea = $("prDetailPane") && $("prDetailPane").querySelector(".az-insp-scroll");
      if (scrollArea) scrollArea.scrollTop = 0;
      ensureReaderInView(false);
      const low = clean.toLowerCase();
      const { coreMap, vocabMap } = buildWordIndex();
      const match = guessBaseWord(low, coreMap, vocabMap);
      const baseWord = match ? match.data.word : clean;
      let ctx = context;
      if (!ctx) {
        ctx = findTokenContextInContainer(articleWrap || articleView, "data-pr-word", baseWord);
        // If clicked token from Word List lives in a hidden pane (passage vs questions), reveal it automatically
        const activeTok = (articleWrap || articleView).querySelector(".az-tok.active");
        if (activeTok && questionsView && questionsView.contains(activeTok) && prViewMode === "passage") {
          prViewMode = setDualViewMode("pr", "both", prParagraphs.length > 0, prQuestionParas.length > 0);
          try { activeTok.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ }
        } else if (activeTok && articleView.contains(activeTok) && prViewMode === "questions") {
          prViewMode = setDualViewMode("pr", "both", prParagraphs.length > 0, prQuestionParas.length > 0);
          try { activeTok.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ }
        }
      }
      prSelectedContext = ctx;

      if ($("prInspWord")) $("prInspWord").textContent = baseWord;
      if ($("btnPrInspSpeak")) $("btnPrInspSpeak").disabled = false;
      if ($("btnPrAddVocab")) $("btnPrAddVocab").disabled = false;
      if (App && typeof App.preloadAudio === "function") {
        App.preloadAudio(baseWord);
        if (clean.toLowerCase() !== baseWord.toLowerCase()) App.preloadAudio(clean);
      }

      const dictLinks = `
        <div class="az-dict-links">
          <span>外部词典：</span>
          <a href="https://dictionary.cambridge.org/zhs/词典/英语-汉语-简体/${encodeURIComponent(baseWord)}" target="_blank" rel="noopener">剑桥 ↗</a>
          <a href="https://www.youdao.com/result?word=${encodeURIComponent(baseWord)}&lang=en" target="_blank" rel="noopener">有道 ↗</a>
        </div>`;

      const mySeq = ++prLookupSeq;
      let existingMeaning = "";

      if (match && match.type === "vocab") {
        const v = match.data;
        existingMeaning = v.meaning || "";
        if ($("prInspPhonetic")) $("prInspPhonetic").textContent = v.phonetic || "";
        if ($("prInspStatus")) $("prInspStatus").innerHTML = `<span class="az-badge az-b-vocab"><i class="az-dot is-vocab"></i> 已在生词本 (${esc(v.category)})</span>`;
        if ($("prInspDict")) $("prInspDict").innerHTML = `<div class="az-meaning-box"><div class="az-meaning-main"><b>词典 / 已存释义：</b>${esc(v.meaning)}</div>${v.note ? `<div class="az-meaning-sub">${esc(v.note)}</div>` : ""}<div id="prExtraSenses"></div></div>${dictLinks}`;
        if ($("prAddMeaning")) $("prAddMeaning").value = v.meaning === "（待补充翻译）" ? "" : v.meaning;
        if ($("prAddCat") && v.category && Array.from($("prAddCat").options).some((o) => o.value === v.category)) {
          $("prAddCat").value = v.category;
        }
        if ($("btnPrAddVocab")) $("btnPrAddVocab").textContent = "更新释义";
      } else if (match && match.type === "core") {
        const c = match.data;
        const synStr = formatSynonymsInline(c);
        existingMeaning = `${c.pos ? c.pos + " " : ""}${c.cn}`;
        if ($("prInspPhonetic")) $("prInspPhonetic").textContent = c.phonetic || "";
        if ($("prInspStatus")) $("prInspStatus").innerHTML = `<span class="az-badge az-b-core"><i class="az-dot is-core"></i> 已背串文词 (${esc(c.dayLabel)})</span>`;
        if ($("prInspDict")) $("prInspDict").innerHTML = `<div class="az-meaning-box"><div class="az-meaning-main"><b>词典原义：</b>${esc(c.pos || "")} ${esc(c.cn)}</div>${synStr ? `<div class="az-meaning-sub"><b>同义替换：</b>${esc(synStr)}</div>` : ""}<div id="prExtraSenses"></div></div>${dictLinks}`;
        if ($("prAddMeaning")) $("prAddMeaning").value = existingMeaning;
        if ($("btnPrAddVocab")) $("btnPrAddVocab").textContent = "存入生词本";
      } else {
        if ($("prInspPhonetic")) $("prInspPhonetic").textContent = "";
        if ($("prInspStatus")) $("prInspStatus").innerHTML = `<span class="az-badge az-b-new"><i class="az-dot is-new"></i> 未记录新词（自动查词中…）</span>`;
        if ($("prInspDict")) $("prInspDict").innerHTML = `<div class="az-live-box" id="prLiveBox"><span class="muted">正在拉取音标、原词典释义与同义词…</span></div>${dictLinks}`;
        if ($("prAddMeaning")) $("prAddMeaning").value = "";
        if ($("prAddCat")) {
          $("prAddCat").value = ($("prType") && $("prType").value === "reading") ? "阅读同义" : "听力拼写";
        }
        if ($("btnPrAddVocab")) $("btnPrAddVocab").textContent = "加入生词本";
      }

      runContextualWordEnrichment({
        clean,
        baseWord,
        surfaceWord: ctx.surfaceWord || clean,
        existingMeaning,
        context: ctx,
        ctxBox: $("prInspCtx"),
        liveBox: !match ? $("prLiveBox") : null,
        extraSensesSlot: match ? $("prExtraSenses") : null,
        isStale: () => mySeq !== prLookupSeq || prSelectedToken !== clean,
        onDictReady: (res) => {
          if (!res) {
            if (!match) {
              if ($("prInspStatus")) $("prInspStatus").innerHTML = `<span class="az-badge az-b-new"><i class="az-dot is-new"></i> 未记录新词（可手动填写释义）</span>`;
              if ($("prLiveBox")) $("prLiveBox").innerHTML = `<span class="muted">暂未查到该词条，可点下方外部词典查看。</span>`;
            }
            return;
          }
          prLiveLookup = res;
          if ($("prInspPhonetic") && !$("prInspPhonetic").textContent && res.phonetic) {
            $("prInspPhonetic").textContent = res.phonetic;
          }
          if (!match) {
            if ($("prInspStatus")) $("prInspStatus").innerHTML = `<span class="az-badge az-b-new"><i class="az-dot is-new"></i> 未记录新词（已补全，一键入库）</span>`;
            if ($("prAddMeaning") && !$("prAddMeaning").value.trim()) {
              $("prAddMeaning").value = `${res.pos ? res.pos + " " : ""}${res.cn || ""}`.trim();
            }
          }
        }
      });

      renderSideWordList();
    }

    function updateTransBtn() {
      const btn = $("btnPrTranslate");
      const lbl = $("btnPrTranslateLbl");
      if (btn) btn.classList.toggle("is-active", prShowTrans);
      if (lbl) lbl.textContent = prShowTrans ? "隐藏译文" : "译文";
    }

    function scanRawText(rawText, savedTranslations = null, preParsed = null, rawQuestions = null, savedQTrans = null, preParsedQ = null) {
      const raw = String(rawText || "").trim();
      const rawQ = rawQuestions !== null && rawQuestions !== undefined
        ? String(rawQuestions).trim()
        : (($("prQuestions") && $("prQuestions").value) || "").trim();
      if (!raw && !rawQ) {
        App.toast("请先粘贴原文或题目");
        return false;
      }

      let bilingualCount = 0;
      if (raw) {
        const useStashedP = !preParsed && !savedTranslations && stashedPassage && stashedPassage.text === raw;
        const preservePrevP = !preParsed && !savedTranslations && !useStashedP && raw === lastScannedPassageRaw && Array.isArray(prTranslations) && prTranslations.length;
        const parsed = useStashedP ? stashedPassage : (preParsed || parseBilingualIeltsText(raw));
        if (useStashedP || (!savedTranslations && !preservePrevP && parsed.hasBilingual)) {
          prParagraphs = parsed.paragraphs;
          prTranslations = parsed.translations;
          prSentencePairs = parsed.sentencePairs;
          if (!useStashedP) bilingualCount += parsed.sentencePairs.length;
          if ($("prExcerpt")) $("prExcerpt").value = parsed.text;
          lastScannedPassageRaw = parsed.text;
          stashedPassage = null;
        } else if (preParsed) {
          prParagraphs = preParsed.paragraphs;
          prTranslations = preParsed.translations || (Array.isArray(savedTranslations) && savedTranslations.length === preParsed.paragraphs.length ? [...savedTranslations] : null);
          prSentencePairs = preParsed.sentencePairs || [];
          lastScannedPassageRaw = raw;
        } else if (preservePrevP) {
          // Keep existing paragraphs, translations, and sentencePairs intact when only the other box changed
          lastScannedPassageRaw = raw;
        } else {
          prParagraphs = raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
          prTranslations = Array.isArray(savedTranslations) && savedTranslations.length === prParagraphs.length
            ? [...savedTranslations]
            : null;
          prSentencePairs = [];
          lastScannedPassageRaw = raw;
        }
      } else {
        prParagraphs = [];
        prTranslations = null;
        prSentencePairs = [];
        lastScannedPassageRaw = "";
        stashedPassage = null;
      }

      if (rawQ) {
        const useStashedQ = !preParsedQ && !savedQTrans && stashedQuestion && stashedQuestion.text === rawQ;
        const preservePrevQ = !preParsedQ && !savedQTrans && !useStashedQ && rawQ === lastScannedQuestionRaw && Array.isArray(prQuestionTrans) && prQuestionTrans.length;
        const parsedQ = useStashedQ ? stashedQuestion : (preParsedQ || parseQuestionsBilingualText(rawQ));
        if (useStashedQ || (!savedQTrans && !preservePrevQ && parsedQ.hasBilingual)) {
          prQuestionParas = parsedQ.paragraphs;
          prQuestionTrans = parsedQ.translations;
          prQuestionPairs = parsedQ.sentencePairs;
          if (!useStashedQ) bilingualCount += parsedQ.sentencePairs.length;
          if ($("prQuestions")) $("prQuestions").value = parsedQ.text;
          lastScannedQuestionRaw = parsedQ.text;
          stashedQuestion = null;
        } else if (preParsedQ) {
          prQuestionParas = preParsedQ.paragraphs;
          prQuestionTrans = preParsedQ.translations || (Array.isArray(savedQTrans) && savedQTrans.length === preParsedQ.paragraphs.length ? [...savedQTrans] : null);
          prQuestionPairs = preParsedQ.sentencePairs || [];
          lastScannedQuestionRaw = rawQ;
        } else if (preservePrevQ) {
          lastScannedQuestionRaw = rawQ;
        } else {
          prQuestionParas = rawQ.split(/\n+/).map((p) => p.trim()).filter(Boolean);
          prQuestionTrans = Array.isArray(savedQTrans) && savedQTrans.length === prQuestionParas.length
            ? [...savedQTrans]
            : null;
          prQuestionPairs = [];
          lastScannedQuestionRaw = rawQ;
        }
      } else {
        prQuestionParas = [];
        prQuestionTrans = null;
        prQuestionPairs = [];
        lastScannedQuestionRaw = "";
        stashedQuestion = null;
      }

      if (bilingualCount > 0 && !preParsed && !preParsedQ) {
        App.toast(`已自动分离中英对照（${bilingualCount} 句），去除了序号`);
      }

      prShowTrans = Boolean((prTranslations && prTranslations.length) || (prQuestionTrans && prQuestionTrans.length));
      prViewMode = prParagraphs.length && prQuestionParas.length
        ? "both"
        : (prQuestionParas.length ? "questions" : "passage");
      prSelectedToken = "";
      prSelectedContext = null;
      pasteStage.classList.add("hidden");
      readerStage.classList.remove("hidden");
      if ($("prInspCtx")) {
        $("prInspCtx").classList.add("hidden");
        $("prInspCtx").innerHTML = "";
      }
      updateTransBtn();
      renderArticleHtml();
      switchSidePane("pr", "list");
      requestAnimationFrame(() => ensureReaderInView(true));
      return true;
    }

    function resetInlineReader() {
      setPracticeFocus(false);
      prParagraphs = [];
      prTranslations = null;
      prSentencePairs = [];
      prQuestionParas = [];
      prQuestionTrans = null;
      prQuestionPairs = [];
      lastScannedPassageRaw = "";
      lastScannedQuestionRaw = "";
      stashedPassage = null;
      stashedQuestion = null;
      prViewMode = "passage";
      prShowTrans = false;
      prSelectedToken = "";
      prSelectedContext = null;
      prLastResult = { coreList: [], vocabList: [], newList: [] };
      readerStage.classList.add("hidden");
      pasteStage.classList.remove("hidden");
      articleView.innerHTML = "";
      if (questionsView) questionsView.innerHTML = "";
      if ($("prViewSwitch")) $("prViewSwitch").classList.add("hidden");
      if ($("prInspWord")) $("prInspWord").textContent = "点击左侧任意单词";
      if ($("prInspPhonetic")) $("prInspPhonetic").textContent = "";
      if ($("prInspStatus")) $("prInspStatus").textContent = "点文中任意单词，自动结合所在句给出文中意译、原词典释义与同义替换";
      if ($("prInspCtx")) {
        $("prInspCtx").classList.add("hidden");
        $("prInspCtx").innerHTML = "";
      }
      if ($("prInspDict")) $("prInspDict").innerHTML = "";
      if ($("prAddMeaning")) $("prAddMeaning").value = "";
      if ($("btnPrInspSpeak")) $("btnPrInspSpeak").disabled = true;
      if ($("btnPrAddVocab")) $("btnPrAddVocab").disabled = true;
      updateTransBtn();
    }

    if ($("btnPrInlineScan")) {
      $("btnPrInlineScan").addEventListener("click", () => {
        const raw = ($("prExcerpt") && $("prExcerpt").value) || "";
        const rawQ = ($("prQuestions") && $("prQuestions").value) || "";
        scanRawText(raw, null, null, rawQ, null, null);
      });
    }

    function applyTidyToPractice(rescanInReader) {
      const box = $("prExcerpt");
      const qBox = $("prQuestions");
      const raw = (box && box.value) || prParagraphs.join("\n\n");
      const rawQ = (qBox && qBox.value) || prQuestionParas.join("\n");
      if (!raw.trim() && !rawQ.trim()) {
        App.toast("请先粘贴原文或题目");
        return;
      }
      const res = raw.trim() ? parseBilingualIeltsText(raw) : { changed: false, removedMarkers: 0, mergedParas: 0, fixedSpaces: 0, hasBilingual: false, sentencePairs: [], text: "", paragraphs: [], translations: null };
      const resQ = rawQ.trim() ? parseQuestionsBilingualText(rawQ) : { changed: false, removedMarkers: 0, fixedSpaces: 0, hasBilingual: false, sentencePairs: [], text: "", paragraphs: [], translations: null };
      const anyChanged = res.changed || resQ.changed;
      const anyBilingual = res.hasBilingual || resQ.hasBilingual;
      if (anyChanged) {
        if (res.changed && box) box.value = res.text;
        if (resQ.changed && qBox) qBox.value = resQ.text;
        if (res.hasBilingual) stashedPassage = res;
        if (resQ.hasBilingual) stashedQuestion = resQ;
        if (rescanInReader) {
          scanRawText(
            res.text || raw,
            res.translations,
            res.paragraphs.length ? res : null,
            resQ.text || rawQ,
            resQ.translations,
            resQ.paragraphs.length ? resQ : null
          );
        }
      }
      const extraHint = !rescanInReader && anyBilingual ? "（译文已暂存，点下方扫描即可对照查看）" : "";
      App.toast(formatTidyToast({
        changed: anyChanged,
        hasBilingual: anyBilingual,
        sentencePairs: [...(res.sentencePairs || []), ...(resQ.sentencePairs || [])],
        removedMarkers: (res.removedMarkers || 0) + (resQ.removedMarkers || 0),
        mergedParas: res.mergedParas || 0,
        fixedSpaces: (res.fixedSpaces || 0) + (resQ.fixedSpaces || 0),
        fixedGarbled: (res.fixedGarbled || 0) + (resQ.fixedGarbled || 0)
      }) + extraHint);
    }

    if ($("btnPrTidyPassageOnly")) {
      $("btnPrTidyPassageOnly").addEventListener("click", () => {
        const box = $("prExcerpt");
        const raw = (box && box.value) || "";
        if (!raw.trim()) return App.toast("请先粘贴原文");
        const res = parseBilingualIeltsText(raw);
        if (res.changed) {
          if (box) box.value = res.text;
          if (res.hasBilingual) stashedPassage = res;
        }
        App.toast(formatTidyToast(res, "原文") + (res.hasBilingual ? "（译文已暂存，点下方扫描查看）" : ""));
      });
    }

    if ($("btnPrTidyQuestionsOnly")) {
      $("btnPrTidyQuestionsOnly").addEventListener("click", () => {
        const qBox = $("prQuestions");
        const rawQ = (qBox && qBox.value) || "";
        if (!rawQ.trim()) return App.toast("请先粘贴题目");
        const resQ = parseQuestionsBilingualText(rawQ);
        if (resQ.changed) {
          if (qBox) qBox.value = resQ.text;
          if (resQ.hasBilingual) stashedQuestion = resQ;
        }
        App.toast(formatTidyToast(resQ, "题目") + (resQ.hasBilingual ? "（译文已暂存，点下方扫描查看）" : ""));
      });
    }

    if ($("btnPrTidyRaw")) {
      $("btnPrTidyRaw").addEventListener("click", () => applyTidyToPractice(false));
    }

    if ($("btnPrTidyReader")) {
      $("btnPrTidyReader").addEventListener("click", () => applyTidyToPractice(true));
    }

    if ($("prViewSwitch")) {
      $("prViewSwitch").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pr-view]");
        if (!btn) return;
        prViewMode = setDualViewMode("pr", btn.dataset.prView, prParagraphs.length > 0, prQuestionParas.length > 0);
      });
    }

    if ($("prSidePaneSwitch")) {
      $("prSidePaneSwitch").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pr-pane]");
        if (!btn) return;
        switchSidePane("pr", btn.dataset.prPane);
      });
    }

    if ($("btnPrToggleSide")) {
      $("btnPrToggleSide").addEventListener("click", () => {
        const split = $("prReaderSplit");
        const next = !(split && split.classList.contains("is-side-collapsed"));
        setSideCollapsed("pr", next);
      });
    }
    if ($("btnPrCollapseSideIcon")) {
      $("btnPrCollapseSideIcon").addEventListener("click", () => setSideCollapsed("pr", true));
    }

    if ($("btnPrToggleFocus")) {
      $("btnPrToggleFocus").addEventListener("click", () => {
        const next = !(readerStage && readerStage.classList.contains("is-focus"));
        setPracticeFocus(next);
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!readerStage || !readerStage.classList.contains("is-focus")) return;
      if (document.querySelector(".modal-backdrop:not(.hidden)")) return;
      setPracticeFocus(false);
    });

    document.querySelectorAll(".nav-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        if (readerStage && readerStage.classList.contains("is-focus")) {
          setPracticeFocus(false);
        }
      });
    });

    if ($("prInspCtx")) {
      $("prInspCtx").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-fill-ctx]");
        if (!btn) return;
        appendContextualMeaningToInput($("prAddMeaning"), btn.dataset.fillCtx);
      });
    }

    if ($("btnPrEditRaw")) {
      $("btnPrEditRaw").addEventListener("click", () => {
        setPracticeFocus(false);
        readerStage.classList.add("hidden");
        pasteStage.classList.remove("hidden");
        if ($("prExcerpt")) $("prExcerpt").focus();
      });
    }

    if ($("btnPrTranslate")) {
      $("btnPrTranslate").addEventListener("click", async () => {
        if (!prParagraphs.length && !prQuestionParas.length) return;
        if (prShowTrans) {
          prShowTrans = false;
          updateTransBtn();
          renderArticleHtml();
          return;
        }
        const needP = prParagraphs.length > 0 && !(prTranslations && prTranslations.length === prParagraphs.length);
        const needQ = prQuestionParas.length > 0 && !(prQuestionTrans && prQuestionTrans.length === prQuestionParas.length);
        if (!needP && !needQ) {
          prShowTrans = true;
          updateTransBtn();
          renderArticleHtml();
          return;
        }
        const btn = $("btnPrTranslate");
        const lbl = $("btnPrTranslateLbl");
        if (btn) btn.disabled = true;
        if (lbl) lbl.textContent = "翻译中…";
        try {
          const [resP, resQ] = await Promise.all([
            needP ? translateParagraphsBatch(prParagraphs) : Promise.resolve(prTranslations),
            needQ ? translateParagraphsBatch(prQuestionParas) : Promise.resolve(prQuestionTrans)
          ]);
          const hasAny = (Array.isArray(resP) && resP.some(Boolean)) || (Array.isArray(resQ) && resQ.some(Boolean));
          if (!hasAny) {
            App.toast("暂时无法连接翻译服务，请检查网络后重试");
            return;
          }
          if (needP) prTranslations = resP;
          if (needQ) prQuestionTrans = resQ;
          prShowTrans = true;
          updateTransBtn();
          renderArticleHtml();
        } finally {
          if (btn) btn.disabled = false;
          updateTransBtn();
        }
      });
    }

    (articleWrap || articleView).addEventListener("click", (e) => {
      const foldBtn = e.target.closest("[data-fold-pane]");
      if (foldBtn) {
        togglePaneFold("pr", foldBtn.dataset.foldPane);
        return;
      }
      const foldedHead = e.target.closest(".is-pane-folded .pr-pane-subhead[data-pane-subhead]");
      if (foldedHead) {
        togglePaneFold("pr", foldedHead.dataset.paneSubhead);
        return;
      }
      const tok = e.target.closest("[data-pr-word]");
      if (!tok) return;
      (articleWrap || articleView).querySelectorAll(".az-tok.active").forEach((el) => el.classList.remove("active"));
      tok.classList.add("active");
      const sentEl = tok.closest(".pr-sent");
      inspectInlineWord(tok.dataset.prWord, {
        sentenceEn: sentEl ? (sentEl.dataset.sentEn || sentEl.textContent || "") : "",
        sentenceZh: sentEl ? (sentEl.dataset.sentZh || "") : "",
        surfaceWord: tok.dataset.surface || tok.textContent || tok.dataset.prWord
      });
    });

    if ($("prListTabs")) {
      $("prListTabs").addEventListener("click", (e) => {
        const p = e.target.closest("[data-pr-ltab]");
        if (!p) return;
        $("prListTabs").querySelectorAll(".pill").forEach((x) => x.classList.remove("active"));
        p.classList.add("active");
        prListTab = p.dataset.prLtab;
        renderSideWordList();
      });
    }

    if ($("prWordList")) {
      $("prWordList").addEventListener("click", (e) => {
        const pick = e.target.closest("[data-pr-pick]");
        if (!pick) return;
        inspectInlineWord(pick.dataset.prPick, null);
      });
    }

    if ($("btnPrInspSpeak")) {
      $("btnPrInspSpeak").addEventListener("click", () => {
        if (prSelectedToken) App.speak(prSelectedToken);
      });
    }

    if ($("btnPrAddVocab")) {
      $("btnPrAddVocab").addEventListener("click", () => {
        if (!prSelectedToken) return;
        const meaning = ($("prAddMeaning") && $("prAddMeaning").value.trim()) || "";
        const cat = ($("prAddCat") && $("prAddCat").value) || "听力拼写";
        const src = ($("prSource") && $("prSource").value.trim()) || "剑雅真题";
        const live = prLiveLookup && prLiveLookup.word && prLiveLookup.word.toLowerCase() === prSelectedToken.toLowerCase() ? prLiveLookup : null;
        const noteParts = [];
        if (live && live.synonyms && live.synonyms.length) noteParts.push(`同义替换：${live.synonyms.join(" / ")}`);
        if (src) noteParts.push(`来自真题：${src}`);
        App.addWord({
          word: prSelectedToken,
          phonetic: live ? live.phonetic : "",
          meaning,
          category: cat,
          synonyms: live ? live.synonyms : [],
          enDef: live ? live.enDef : "",
          example: live ? live.example : "",
          note: noteParts.join(" · "),
          autoEnrich: !meaning
        });
        renderArticleHtml();
        inspectInlineWord(prSelectedToken, prSelectedContext);
      });
    }

    window.IELTSPracticeReader = {
      scan: scanRawText,
      reset: resetInlineReader,
      cleanText: parseBilingualIeltsText,
      cleanQuestions: parseQuestionsBilingualText,
      getTranslations: () => (Array.isArray(prTranslations) && prTranslations.length ? prTranslations : (stashedPassage && stashedPassage.translations ? stashedPassage.translations : null)),
      getQuestionTranslations: () => (Array.isArray(prQuestionTrans) && prQuestionTrans.length ? prQuestionTrans : (stashedQuestion && stashedQuestion.translations ? stashedQuestion.translations : null)),
      refreshWordIndex: () => { if (prParagraphs.length || prQuestionParas.length) renderArticleHtml(); }
    };
  }

  // ==================== TODAY'S ROUTE（8 步路线卡：现在做哪一步 · 怎么做 · 做完自动打勾） ====================
  const ROUTE_STEPS = [
    { n: "1", dur: 40, title: "精读今日串文", go: "开始阅读", act: "read-passage",
      how: ["通读全文，点粗体词查看释义与同义替换", "不熟的词点「标为不熟」，明天会再次出现", "打开「英音朗读」，跟读两遍"],
      rule: "查看 10 个粗体词后自动完成" },
    { n: "2", dur: 20, title: "听力词拼写", go: "开始拼写", act: "cloze",
      how: ["点「拼写挖空」，听力词会变成空格", "结合右侧听音辅助卡盲听默写，写完点「核对拼写」", "拼错的词点「只重做错词」巩固一遍"],
      rule: "独立拼对 80% 自动完成，并勾选「词汇」" },
    { n: "3", dur: 120, title: "听力真题与错题复盘", go: "打开听力工作台", jump: "practice", mode: "listening", tag: "听力",
      how: ["在雅思哥 Pro 限时做完一篇，记下真实首做对题数", "贴入原文原地扫生词、看双语译文并复盘错题", "今日指定听力篇目全部存档后自动完成"],
      rule: "今日指定听力篇目全部填分存档后自动完成，并勾选「听力」" },
    { n: "4", dur: 120, title: "阅读真题与同义替换", go: "打开阅读工作台", jump: "practice", mode: "reading", tag: "阅读",
      how: ["计时 20 分钟做完一篇，填真实首做对题数", "贴入文章与题目，优先收录题干生词与错题同义替换", "今日指定阅读篇目全部存档后自动完成"],
      rule: "今日指定阅读篇目全部填分存档后自动完成，并勾选「阅读」" },
    { n: "5", dur: 45, title: "机考写作", go: "开始写作", jump: "writing",
      how: ["__WRITING_PLAN__", "开启倒计时直接打字，用上今天的 3–5 个同义替换", "写完保存（不少于 40 词），汇报会附上全文"],
      rule: "保存一篇完整作文后自动完成" },
    { n: "6", dur: 80, title: "口语开口练习", go: "开始口语", jump: "speaking", tag: "口语",
      how: ["开计时器不看稿先开口说两遍", "把今日必练每一题的回答都打进作答框并保存", "大声朗读前一天升级后的 6.5 版本"],
      rule: "今日指定口语题全部保存草稿后自动完成，并勾选「口语」" },
    { n: "7", dur: 45, title: "闪卡回顾", go: "开始闪卡", act: "flashcards",
      how: ["第一轮看词选义，第二轮听音选义", "选错先看例句提示再选，蒙对的点底部「记错了」", "不熟的词会自动同步生词本并在后续复现"],
      rule: "完成看词选义 + 听音选义两轮后自动完成" },
    { n: "8", dur: 10, title: "提交今日汇报", go: "生成汇报", act: "report",
      how: ["生成汇报，确认今天的完成情况", "点「复制汇报」，发给 AI 教练", "收到批改后，次日内容会自动上线"],
      rule: "复制汇报后自动完成" }
  ];
  let routeDetailOpen = false;
  let routePick = null;
  let runRouteStep = null;
  const SF_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  const SF_CIRCLE_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polyline points="8.5 12.2 11 14.6 15.6 9.6"></polyline></svg>`;

  function writingPlanToday() {
    const wd = parseDate(today()).getDay();
    if (wd === 1 || wd === 4) return "今天写大作文 Task 2（40 分钟）";
    if (wd === 2 || wd === 5) return "今天写小作文 Task 1（20 分钟），剩余时间审 1 道大作文题";
    return "今天审 2 道大作文题，各写一个主体段骨架";
  }

  function fmtStepTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    return fmt(d) === today() ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
  }

  function routeTarget(meta, day) {
    if (!day) return "";
    const tasks = day.tasks || [];
    const find = (tag) => tasks.find((t) => t.tag === tag);
    if (meta.n === "1" || meta.n === "2") {
      const cnt = (day.words || []).length;
      const listenCnt = (day.words || []).filter((w) => w.category === "听力拼写").length;
      return meta.n === "1" ? `${day.title || day.label}（${cnt} 个高频词）` : `今日听力拼写词 ${listenCnt || cnt} 个`;
    }
    if (meta.n === "5") return "";
    const t = meta.tag ? find(meta.tag) : null;
    return t ? t.text : "";
  }

  function routeProgressNote(n, status) {
    if (n === "1" && !status.steps[0].done) return `${Math.min(status.seen, status.seenTarget)}/${status.seenTarget}`;
    if (n === "2" && status.cloze) return `最佳 ${status.cloze}`;
    const p = status.progress && status.progress[n];
    if (p) return p.label;
    return "";
  }

  function renderRoute() {
    const status = App.getStepStatus();
    const day = status.day;
    if (!day) return;
    const seq = getSprintProgress().activeSeq;
    const pick = routePick && ROUTE_STEPS.some((m) => m.n === routePick) ? routePick : (status.next ? status.next.num : "8");
    const meta = ROUTE_STEPS.find((m) => m.n === pick);
    const st = status.steps.find((x) => x.num === pick);
    const remain = ROUTE_STEPS.filter((m) => !status.steps.find((x) => x.num === m.n).done).reduce((a, m) => a + m.dur, 0);
    const allDone = status.doneCount === 8;
    const isCurrent = status.next && status.next.num === pick;
    const how = meta.how.map((h) => (h === "__WRITING_PLAN__" ? writingPlanToday() : h));
    const target = routeTarget(meta, day);
    const note = routeProgressNote(pick, status);
    const stateLbl = st.done
      ? `已完成${st.at ? " · " + fmtStepTime(st.at) : ""}`
      : isCurrent ? "进行中" : "未开始";

    const nodes = ROUTE_STEPS.map((m) => {
      const x = status.steps.find((y) => y.num === m.n);
      const cur = status.next && status.next.num === m.n;
      return `<button type="button" class="route-node ${x.done ? "is-done" : ""} ${cur ? "is-current" : ""} ${m.n === pick ? "is-picked" : ""}" data-route-pick="${m.n}" title="第 ${m.n} 步 · ${esc(App.stepShort[m.n])}">
        <span class="rn-dot">${x.done ? SF_CHECK : m.n}</span>
        <span class="rn-label">${esc(App.stepShort[m.n])}</span>
        <span class="rn-sub">${x.done ? (x.at ? fmtStepTime(x.at) : "已完成") : `${m.dur} 分钟`}</span>
      </button>`;
    }).join("");

    const focus = `
      <div class="route-focus ${st.done ? "is-done" : ""}">
        <div class="rf-head">
          <span class="rf-step">第 ${pick} 步</span>
          <h4 class="rf-title">${esc(meta.title)}</h4>
          <span class="rf-dur">${meta.dur} 分钟</span>
          <span class="rf-state ${st.done ? "is-done" : isCurrent ? "is-now" : ""}">${st.done ? SF_CHECK : ""}${esc(stateLbl)}</span>
        </div>
        ${target ? `<div class="rf-target">${esc(target)}</div>` : ""}
        <ol class="rf-how">${how.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
        <div class="rf-rule">${SF_CIRCLE_CHECK}<span>${esc(meta.rule)}${note ? `<em>${esc(note)}</em>` : ""}</span></div>
        <div class="rf-actions">
          <button type="button" class="btn btn-primary rf-go" data-route-go="${pick}">${esc(meta.go)}</button>
          <button type="button" class="btn btn-ghost" data-route-toggle="${pick}">${st.done ? "撤销完成" : "标记完成"}</button>
        </div>
      </div>`;

    const dash = $("routeCardMount");
    if (dash) {
      dash.innerHTML = `
        <div class="card route-card">
          <div class="route-head">
            <div>
              <span class="route-eyebrow">Day ${seq} · 今日</span>
              <h3 class="route-title">学习路线</h3>
            </div>
            <div class="route-meta">
              <span class="route-count"><b>${status.doneCount}</b> / 8 步</span>
              <span class="route-remain">${allDone ? "今日 8 步全部完成" : `剩余约 ${remain >= 60 ? `${Math.floor(remain / 60)} 小时` : ""}${remain % 60 ? ` ${remain % 60} 分钟` : ""}`.replace("约 ", "约")}</span>
            </div>
          </div>
          <div class="route-track">${nodes}</div>
          ${allDone && !routePick ? `<div class="route-all-done">${SF_CIRCLE_CHECK}<div><b>Day ${seq} 已全部完成</b><span>汇报发出后，Day ${seq + 1} 会在这里出现。</span></div></div>` : focus}
        </div>`;
    }

    const strip = $("dailyRouteStrip");
    const detail = $("dailyRouteDetail");
    if (strip) {
      const viewingId = App.getCurrentDayId();
      if (viewingId && viewingId !== day.id) {
        strip.innerHTML = `<div class="rs-bar is-review">
          <span class="rs-review-txt">回看模式 · 当前进度在 Day ${seq}</span>
          <button type="button" class="btn btn-outline btn-sm" data-route-back="${esc(day.id)}">回到 Day ${seq}</button>
        </div>`;
        if (detail) detail.hidden = true;
      } else {
        const sNow = status.next ? ROUTE_STEPS.find((m) => m.n === status.next.num) : null;
        const showMeta = routePick ? meta : sNow;
        const showSt = showMeta ? status.steps.find((x) => x.num === showMeta.n) : null;
        const sNote = showMeta ? routeProgressNote(showMeta.n, status) : "";
        const dots = ROUTE_STEPS.map((m) => {
          const x = status.steps.find((y) => y.num === m.n);
          const cur = status.next && status.next.num === m.n;
          return `<button type="button" class="rs-dot ${x.done ? "is-done" : ""} ${cur ? "is-current" : ""} ${showMeta && showMeta.n === m.n && routePick ? "is-picked" : ""}" data-route-pick="${m.n}" title="${m.n}. ${esc(App.stepShort[m.n])}${x.done ? " · 已完成" : ""}" aria-label="第 ${m.n} 步 ${esc(App.stepShort[m.n])}">${x.done ? SF_CHECK : m.n}</button>`;
        }).join("");
        strip.innerHTML = `<div class="rs-bar">
          <div class="rs-dots" role="group" aria-label="今日 8 步">${dots}</div>
          ${showMeta
            ? `<button type="button" class="rs-cur" data-route-detail aria-expanded="${routeDetailOpen}">
                <span class="rs-cur-title">${esc(showMeta.title)}</span>
                ${showSt && showSt.done ? `<span class="rs-cur-done">${SF_CHECK}已完成</span>` : sNote ? `<span class="rs-cur-note">${esc(sNote)}</span>` : ""}
                <svg class="rs-cur-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>
              <button type="button" class="btn btn-primary btn-sm rs-go" data-route-go="${showMeta.n}">${esc(showMeta.go)}</button>`
            : `<span class="rs-cur is-static"><span class="rs-cur-title">今日 8 步已完成</span></span>`}
        </div>`;
        if (detail) {
          if (showMeta && routeDetailOpen) {
            const howList = showMeta.how.map((h) => (h === "__WRITING_PLAN__" ? writingPlanToday() : h));
            const tgt = routeTarget(showMeta, day);
            detail.innerHTML = `
              <div class="rd-inner">
                <div class="rd-head">
                  <span class="rd-step">第 ${showMeta.n} 步 · ${showMeta.dur} 分钟</span>
                  ${tgt ? `<span class="rd-target">${esc(tgt)}</span>` : ""}
                </div>
                <ol class="rd-how">${howList.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
                <div class="rd-foot">
                  <span class="rd-rule">${SF_CIRCLE_CHECK}${esc(showMeta.rule)}${sNote ? `<em>${esc(sNote)}</em>` : ""}</span>
                  <button type="button" class="btn btn-ghost btn-sm" data-route-toggle="${showMeta.n}">${showSt && showSt.done ? "撤销完成" : "标记完成"}</button>
                </div>
              </div>`;
            detail.hidden = false;
          } else {
            detail.hidden = true;
          }
        }
      }
    }
  }

  function bindRoute() {
    document.addEventListener("click", (e) => {
      const pickBtn = e.target.closest("[data-route-pick]");
      if (pickBtn) {
        e.preventDefault();
        e.stopPropagation();
        const n = pickBtn.dataset.routePick;
        const status = App.getStepStatus();
        const isNext = status.next && status.next.num === n;
        if (pickBtn.classList.contains("rs-dot")) {
          const showing = routePick || (status.next && status.next.num);
          if (showing === n && routeDetailOpen) {
            routeDetailOpen = false;
            routePick = null;
          } else {
            routeDetailOpen = true;
            routePick = isNext ? null : n;
          }
        } else {
          routePick = isNext && routePick === null ? null : (routePick === n ? null : n);
        }
        renderRoute();
        return;
      }
      const detBtn = e.target.closest("[data-route-detail]");
      if (detBtn) {
        routeDetailOpen = !routeDetailOpen;
        if (!routeDetailOpen) routePick = null;
        renderRoute();
        return;
      }
      const goBtn = e.target.closest("[data-route-go]");
      if (goBtn && runRouteStep) {
        e.preventDefault();
        e.stopPropagation();
        const meta = ROUTE_STEPS.find((m) => m.n === goBtn.dataset.routeGo);
        if (meta) runRouteStep(meta);
        return;
      }
      const togBtn = e.target.closest("[data-route-toggle]");
      if (togBtn) {
        const n = togBtn.dataset.routeToggle;
        const status = App.getStepStatus();
        const st = status.steps.find((x) => x.num === n);
        App.setStepDone(n, !(st && st.done), "manual");
        return;
      }
      const backBtn = e.target.closest("[data-route-back]");
      if (backBtn) {
        App.selectDay(backBtn.dataset.routeBack);
        renderRoute();
      }
    });
    document.addEventListener("bandup:step-done", () => {
      routePick = null;
      document.querySelectorAll(".route-card, .route-strip").forEach((el) => {
        el.classList.remove("route-flash");
        void el.offsetWidth;
        el.classList.add("route-flash");
      });
    });
    const sel = $("daySelect");
    if (sel) sel.addEventListener("change", () => setTimeout(renderRoute, 0));
  }

  // ==================== VISUAL PLAYBOOK GUIDE + LIVE DAILY CHECKLIST ====================
  let openFlashcardsFn = null;

  function syncGuideDynamicTargets(prog, day, tasks) {
    if (!day) return;
    const findTask = (tag) => tasks.find((t) => t.tag === tag) || tasks.find((t) => !t.tag && String(t.text || "").includes(tag));
    const vTask = findTask("词汇");
    const lTask = findTask("听力");
    const rTask = findTask("阅读");
    const sTask = findTask("口语");

    const wordCnt = Array.isArray(day.words) ? day.words.length : 50;
    if ($("gtTargetVocab")) {
      $("gtTargetVocab").textContent = `今日文章：${day.label || `Day ${prog.activeSeq}`}（共 ${wordCnt} 个高频词）`;
    }
    if ($("gtTargetListening") && lTask) {
      $("gtTargetListening").textContent = `今日真题：${lTask.text}`;
    }
    if ($("gtTargetReading") && rTask) {
      $("gtTargetReading").textContent = `今日真题：${rTask.text}`;
    }
    if ($("gtTargetSpeaking") && sTask) {
      $("gtTargetSpeaking").textContent = `今日必练：${sTask.text}`;
    }

    const status = App.getStepStatus(day);
    const isStepDone = (stepNum) => {
      const st = status.steps.find((x) => x.num === stepNum);
      return !!(st && st.done);
    };

    document.querySelectorAll("[data-step-done]").forEach((el) => {
      el.classList.add("hidden");
    });

    // Highlight the exact first incomplete step and allow 1-click completion toggle per step
    let markedNext = false;
    document.querySelectorAll("#guideFlowTimeline .lf-row").forEach((row) => {
      const stepNum = String(row.dataset.lfStep || "");
      const done = isStepDone(stepNum);
      row.classList.toggle("is-step-done", done);

      const badgeCircle = row.querySelector(".lf-badge");
      if (badgeCircle) {
        badgeCircle.dataset.toggleStep = stepNum;
        badgeCircle.title = done ? "点击取消此步完成状态" : "点击标记此步已完成，进入下一步";
        badgeCircle.textContent = done ? "✓" : stepNum;
      }

      row.querySelectorAll(".lf-next-tag, .lf-done-toggle, .lf-prog-pill").forEach((n) => n.remove());
      const headLine = row.querySelector(".lf-head-line");
      if (headLine) {
        const stObj = status.steps.find((x) => x.num === stepNum);
        const progInfo = stObj && stObj.progress;
        if (!done && progInfo && progInfo.label) {
          const pp = document.createElement("span");
          pp.className = "lf-prog-pill";
          pp.textContent = progInfo.label;
          headLine.appendChild(pp);
        }
        const togBtn = document.createElement("button");
        togBtn.type = "button";
        togBtn.className = "lf-done-toggle" + (done ? " is-done" : "");
        togBtn.dataset.toggleStep = stepNum;
        togBtn.textContent = done ? "✓ 已完成" : "标记完成";
        headLine.appendChild(togBtn);
      }

      if (!done && !markedNext) {
        markedNext = true;
        row.classList.add("is-next-up");
        if (headLine) {
          const badge = document.createElement("span");
          badge.className = "lf-next-tag";
          badge.textContent = "现在做这一步";
          headLine.appendChild(badge);
        }
      } else {
        row.classList.remove("is-next-up");
      }
    });
  }

  function renderGuideChecklist() {
    const prog = getSprintProgress();
    const day = prog.activeDay || S().days[0];
    const tasks = (day && Array.isArray(day.tasks)) ? day.tasks : [];
    const done = tasks.filter((t) => t.done).length;
    const total = tasks.length;
    const allDone = total > 0 && done === total;

    syncGuideDynamicTargets(prog, day, tasks);

    // 1) Update topbar live pill next to Guide
    const topBtn = $("btnOpenChecklist");
    const topCount = $("topbarChecklistCount");
    if (topCount) topCount.textContent = `${done}/${total}`;
    if (topBtn) topBtn.classList.toggle("is-all-done", allDone);

    // 2) Update right-hand checklist card inside Guide modal
    const labelEl = $("gcDayLabel");
    const ratioEl = $("gcRatio");
    const fillEl = $("gcBarFill");
    const listEl = $("guideChecklistItems");
    if (!listEl) return;

    if (labelEl) labelEl.textContent = `DAY ${prog.activeSeq || 1} · ${allDone ? "今日全部完成" : "进行中"}`;
    if (ratioEl) ratioEl.textContent = `${done} / ${total}`;
    if (fillEl) fillEl.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;

    if (!tasks.length) {
      listEl.innerHTML = `<div class="muted" style="font-size:12px;">今日暂无任务</div>`;
      return;
    }

    function getTaskJumpMeta(t) {
      const tag = String(t.tag || "");
      const txt = String(t.text || "");
      if (tag === "词汇" || txt.includes("串文") || txt.includes("拼写")) return { attr: `data-cl-jump="daily"`, label: "去串文" };
      if (tag === "听力" || txt.includes("听力") || txt.includes("精听")) return { attr: `data-cl-jump="practice" data-cl-mode="listening"`, label: "听力工作台" };
      if (tag === "阅读" || txt.includes("阅读") || txt.includes("精读")) return { attr: `data-cl-jump="practice" data-cl-mode="reading"`, label: "阅读工作台" };
      if (tag === "口语" || txt.includes("口语")) return { attr: `data-cl-jump="speaking"`, label: "口语库" };
      if (tag === "写作" || txt.includes("写作") || txt.includes("作文")) return { attr: `data-cl-jump="writing"`, label: "写作" };
      return { attr: `data-cl-jump="daily"`, label: "去完成" };
    }

    listEl.innerHTML = tasks.map((t) => {
      const jmp = getTaskJumpMeta(t);
      return `
      <div class="gc-item-row ${t.done ? "is-done" : ""}" data-gc-day="${esc(day.id)}" data-gc-task="${esc(t.id)}">
        <label class="gc-item-check">
          <input type="checkbox" ${t.done ? "checked" : ""} />
          <div class="gc-item-body">
            <span class="gc-item-tag">${esc(t.tag || "任务")}${t.done ? " · 已完成" : ""}</span>
            <span class="gc-item-text">${esc(t.text)}</span>
          </div>
        </label>
        <button type="button" class="gc-jump-btn" ${jmp.attr}>${jmp.label}</button>
      </div>
    `;
    }).join("");
  }

  function bindGuide() {
    const btnOpen = $("btnOpenGuide");
    const btnChecklist = $("btnOpenChecklist");
    const modal = $("modalGuide");
    const modalCl = $("modalChecklist");
    const seg = $("guideSegTabs");
    if (!btnOpen || !modal) return;

    function switchGuidePanel(panelKey) {
      modal.querySelectorAll(".guide-seg-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.guideTab === panelKey);
      });
      modal.querySelectorAll(".guide-panel").forEach((p) => {
        p.classList.toggle("active", p.dataset.guidePanel === panelKey);
      });
      const body = $("guideBody");
      if (body) body.scrollTop = 0;
    }

    btnOpen.addEventListener("click", () => {
      modal.classList.remove("hidden");
    });

    if (btnChecklist && modalCl) {
      btnChecklist.addEventListener("click", () => {
        renderGuideChecklist();
        modalCl.classList.remove("hidden");
      });
    }

    if (seg) {
      seg.addEventListener("click", (e) => {
        const btn = e.target.closest(".guide-seg-btn");
        if (!btn) return;
        switchGuidePanel(btn.dataset.guideTab);
      });
    }

    function navigateWithSpotlight(tabName, targetKey) {
      if (tabName && App && typeof App.goTab === "function") {
        App.goTab(tabName);
      }
      const key = targetKey || tabName;
      const META = {
        calendar: {
          find: () => {
            const h = document.querySelector(".cal-card-head");
            return (h && h.closest(".card")) || document.querySelector(".cal-grid");
          },
          toast: "已定位到冲刺备考日历（点日期格可跳转对应学习日）"
        },
        passage: {
          find: () => document.querySelector("#tab-daily .pane-left") || $("passageTitle"),
          toast: "已定位到今日 50 词串文（点击粗体词看标准释义与同义替换）"
        },
        daily: {
          find: () => document.querySelector("#tab-daily .pane-left") || document.querySelector("#tab-daily .day-header-card"),
          toast: "已进入每日计划 & 串词精读"
        },
        vocab: {
          find: () => document.querySelector("#tab-vocab .card"),
          toast: "已定位到我的生词本（只输英文按回车自动补全音标与同义词）"
        },
        practice: {
          find: () => document.querySelector("#tab-practice .card"),
          toast: "已定位到精听 & 精读记录（保存记录后自动勾选今日听力/阅读）"
        },
        speaking: {
          find: () => $("speakingList") || document.querySelector("#tab-speaking .card"),
          toast: "已定位到口语话题库（保存回答草稿后自动勾选今日口语任务）"
        },
        writing: {
          find: () => document.querySelector("#tab-writing .card"),
          toast: "已定位到写作批改工作台（含实时字数统计与机考倒计时）"
        },
        dashboard: {
          find: () => document.querySelector("#dashboardRoot .dash-hero") || $("dashboardRoot"),
          toast: "已回到冲刺总览"
        }
      };
      const cfg = META[key] || META[tabName];
      setTimeout(() => {
        const el = cfg && typeof cfg.find === "function" ? cfg.find() : null;
        if (el) {
          if (App && typeof App.scrollToEl === "function") {
            App.scrollToEl(el, 14);
          } else {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          el.classList.remove("jump-spotlight-pulse");
          void el.offsetWidth;
          el.classList.add("jump-spotlight-pulse");
          setTimeout(() => el.classList.remove("jump-spotlight-pulse"), 1850);
        }
        if (cfg && cfg.toast && App.toast) App.toast(cfg.toast);
      }, 70);
    }

    if (modalCl) {
      const gcList = $("guideChecklistItems");
      if (gcList) {
        gcList.addEventListener("change", (e) => {
          const row = e.target.closest("[data-gc-task]");
          if (!row || !App || typeof App.toggleTaskDone !== "function") return;
          App.toggleTaskDone(row.dataset.gcDay, row.dataset.gcTask);
          renderGuideChecklist();
        });
      }

      const addQuickTask = () => {
        const inp = $("clQuickTaskInput");
        const txt = (inp && inp.value || "").trim();
        if (!txt) return;
        const prog = getSprintProgress();
        const day = prog.activeDay || S().days[0];
        if (!day) return;
        if (!Array.isArray(day.tasks)) day.tasks = [];
        day.tasks.push({ id: "t-" + Date.now(), tag: "自定", text: txt, done: false });
        delete day.completedAt;
        inp.value = "";
        App.save();
        App.refresh();
        renderGuideChecklist();
        App.toast("已添加到今日完成清单");
      };
      if ($("btnClQuickAdd")) $("btnClQuickAdd").addEventListener("click", addQuickTask);
      if ($("clQuickTaskInput")) {
        $("clQuickTaskInput").addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); addQuickTask(); }
        });
      }

      modalCl.addEventListener("click", (e) => {
        const jmp = e.target.closest("[data-cl-jump]");
        if (jmp) {
          modalCl.classList.add("hidden");
          const tab = jmp.dataset.clJump;
          navigateWithSpotlight(tab, tab === "daily" ? "passage" : tab);
          if (jmp.dataset.clMode) {
            const modeBtn = document.querySelector(`#practiceModeSwitch [data-pr-mode="${jmp.dataset.clMode}"]`);
            if (modeBtn && !modeBtn.classList.contains("active")) modeBtn.click();
          }
          return;
        }
        const act = e.target.closest("[data-cl-action]");
        if (act) {
          modalCl.classList.add("hidden");
          if (act.dataset.clAction === "analyzer") {
            openPassageAnalyzer("", "");
            if (App.toast) App.toast("粘贴剑桥原文点击「开始扫描匹配」，再点「存入精听精读」自动打勾并溯源");
          }
          return;
        }
        if (e.target.closest("#btnClSwitchGuide")) {
          modalCl.classList.add("hidden");
          modal.classList.remove("hidden");
          return;
        }
        if (e.target.closest("#btnClOpenReport")) {
          modalCl.classList.add("hidden");
          openReport();
        }
      });
    }

    function runGuideAct(act) {
      if (act === "read-passage") {
        navigateWithSpotlight("daily", "passage");
        setTimeout(() => {
          const btn = $("btnToggleCloze");
          const bar = $("clozeBar");
          // Ensure normal reading mode is shown first (not cloze)
          if (btn && bar && !bar.classList.contains("hidden")) btn.click();
        }, 80);
      } else if (act === "cloze") {
        navigateWithSpotlight("daily", "passage");
        setTimeout(() => {
          const btn = $("btnToggleCloze");
          const bar = $("clozeBar");
          if (btn && bar && bar.classList.contains("hidden")) btn.click();
        }, 140);
      } else if (act === "flashcards" && openFlashcardsFn) {
        openFlashcardsFn("today");
        if (App.toast) App.toast("已启动动态闪卡（键盘 1–4 速选 · Space 重听英音）");
      } else if (act === "flashcards-weak" && openFlashcardsFn) {
        openFlashcardsFn("weak");
        if (App.toast) App.toast("已启动不熟词专项闪卡（若暂无不熟词将自动刷今日词）");
      } else if (act === "analyzer") {
        openPassageAnalyzer("", "");
        if (App.toast) App.toast("粘贴剑桥原文扫描生词，点「存入精听精读」自动打勾并建立真题溯源");
      } else if (act === "search") {
        openSearch();
      } else if (act === "report") {
        openReport();
      } else if (act === "cloud" && $("btnBackup")) {
        $("btnBackup").click();
      }
    }

    runRouteStep = (meta) => {
      if (meta.act) return runGuideAct(meta.act);
      if (!meta.jump) return;
      navigateWithSpotlight(meta.jump, meta.jump);
      if (meta.mode) {
        const modeBtn = document.querySelector(`#practiceModeSwitch [data-pr-mode="${meta.mode}"]`);
        if (modeBtn && !modeBtn.classList.contains("active")) modeBtn.click();
      }
    };

    modal.addEventListener("click", (e) => {
      const stepTog = e.target.closest("[data-toggle-step]");
      if (stepTog) {
        e.stopPropagation();
        const stepNum = String(stepTog.dataset.toggleStep || "");
        const row = stepTog.closest(".lf-row");
        if (stepNum) {
          App.setStepDone(stepNum, !(row && row.classList.contains("is-step-done")), "manual");
          renderGuideChecklist();
        }
        return;
      }

      const actionBtn = e.target.closest("[data-guide-action]");
      if (actionBtn) {
        modal.classList.add("hidden");
        runGuideAct(actionBtn.dataset.guideAction);
        return;
      }
      const jump = e.target.closest("[data-guide-jump]");
      if (!jump) return;
      const targetTab = jump.dataset.guideJump;
      const targetKey = jump.dataset.guideTarget || targetTab;
      const targetMode = jump.dataset.guideMode || "";
      modal.classList.add("hidden");
      navigateWithSpotlight(targetTab, targetKey);
      if (targetTab === "practice" && targetMode) {
        setTimeout(() => {
          const sw = document.querySelector(`#practiceModeSwitch [data-pr-mode="${targetMode}"]`);
          if (sw) sw.click();
        }, 60);
      }
    });
  }

  // ==================== DYNAMIC FLASHCARDS (不背单词 2-ROUND ENGINE) ====================
  function bindFlashcards() {
    const modal = $("modalFlashcard");
    const stage = $("fcStage");
    if (!modal || !stage) return;

    const FALLBACK_DISTRACTORS = [
      "adj. 强制性的，必修的",
      "n. 押金，保证金，订金",
      "v. 集中注意力；聚集分布",
      "adj. 临时的，暂时的，短期的",
      "n. 宣传册，小册子",
      "adj. 负担得起的，实惠的",
      "v. 适应，习惯；调整校准",
      "n. 居民，住户",
      "adj. 不堪重负的，不知所措的",
      "n. 截止日期，最后期限",
      "v. 确认，核实；证实",
      "n. 设施，配套设备"
    ];

    const fc = {
      scope: "today", // today | weak | all
      mode: "visual", // visual | audio
      pool: [],
      queue: [],
      cursor: 0,
      answered: false,
      rightCount: 0,
      weakWords: new Map(), // lower -> item
      currentChoices: [],
      correctIdx: -1,
      requeuedOnce: new Set(),
      view: "question", // question | detail | group | summary
      attempt: 0,
      firstWrong: null,
      sessionLog: new Map(),
      groupLog: [],
      groupNo: 0
    };

    function parseChoiceMeaning(itemOrStr, fullText) {
      const isObj = itemOrStr && typeof itemOrStr === "object";
      const rawPos = isObj ? String(itemOrStr.pos || "").trim() : "";
      const rawText = isObj ? String(itemOrStr.cn || itemOrStr.meaning || "").trim() : String(itemOrStr || "").trim();

      // Strip bracketed grammar tags like [U], [C], [U/C], [pl.], [often passive] so they never get sliced into "[U"
      const stripBrackets = (s) => s.replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
      const extractPos = (s) => {
        const clean = stripBrackets(s);
        const m = clean.match(/\b(n|v|vt|vi|adj|adv|prep|conj|pron|phr|int)\./i);
        return m ? m[0].toLowerCase() : "";
      };

      let pos = extractPos(rawPos) || extractPos(rawText);
      // Remove all leading POS prefixes & grammar brackets from the Chinese body
      let cn = rawText
        .replace(/^(?:\s*(?:n|v|vt|vi|adj|adv|prep|conj|pron|phr|int)\.\s*(?:\/\s*(?:n|v|vt|vi|adj|adv|prep|conj|pron|phr|int)\.\s*)*(?:\[[^\]]*\]\s*)*)+/i, "")
        .replace(/^\[[^\]]*\]\s*/g, "")
        .replace(/\[[A-Za-z/\s]+\]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!cn) cn = stripBrackets(rawText);
      if (!fullText && cn.length > 38) cn = cn.slice(0, 37) + "…";
      return {
        pos: pos || "释义",
        cn,
        key: `${pos}|${cn}`
      };
    }

    function collectPool(scope) {
      const s = S();
      const curDayId = App.getCurrentDayId ? App.getCurrentDayId() : (s.days[0] && s.days[0].id);
      const curDay = s.days.find((d) => d.id === curDayId) || s.days[0];
      const map = new Map();

      const addCore = (w) => {
        if (!w || !w.word) return;
        const k = w.word.toLowerCase();
        if (map.has(k)) return;
        const synObjs = Array.isArray(w.synonyms)
          ? w.synonyms.map((x) => (typeof x === "string" ? { en: x, cn: "" } : { en: x.en || "", cn: x.cn || "" })).filter((x) => x.en)
          : [];
        map.set(k, {
          word: w.word,
          forms: w.forms || [],
          phonetic: w.phonetic || "",
          pos: w.pos || "",
          cn: w.cn || "",
          meaning: `${w.pos ? w.pos + " " : ""}${w.cn || ""}`.trim(),
          enDef: w.enDef || "",
          senses: Array.isArray(w.senses) ? w.senses : [],
          collocations: Array.isArray(w.collocations) ? w.collocations : [],
          category: w.category || "核心词",
          synonyms: synObjs,
          example: w.example || "",
          exampleCn: w.exampleCn || "",
          tip: w.tip || ""
        });
      };

      const addVocab = (v) => {
        if (!v || !v.word || !v.meaning || v.meaning === "（待补充翻译）" || v.meaning === "正在自动查词…") return;
        const k = v.word.toLowerCase();
        if (map.has(k)) return;
        const synObjs = Array.isArray(v.synonyms)
          ? v.synonyms.map((x) => (typeof x === "string" ? { en: x, cn: "" } : { en: x.en || "", cn: x.cn || "" })).filter((x) => x.en)
          : [];
        map.set(k, {
          word: v.word,
          forms: [],
          phonetic: v.phonetic || "",
          pos: "",
          cn: v.meaning,
          meaning: v.meaning,
          enDef: v.enDef || "",
          senses: Array.isArray(v.senses) ? v.senses : [],
          collocations: [],
          category: v.category || "生词本",
          synonyms: synObjs,
          example: v.example || "",
          exampleCn: "",
          tip: v.note || ""
        });
      };

      if (scope === "today") {
        if (curDay && Array.isArray(curDay.words)) curDay.words.forEach(addCore);
      } else if (scope === "weak") {
        const stats = s.wordStats || {};
        (s.vocabBook || []).filter((v) => !v.mastered).forEach(addVocab);
        (s.days || []).forEach((d) => (d.words || []).forEach((w) => {
          const st = stats[w.word.toLowerCase()];
          if (st && st.status === "weak") addCore(w);
        }));
      } else {
        (s.days || []).forEach((d) => (d.words || []).forEach(addCore));
        (s.vocabBook || []).forEach(addVocab);
      }

      return Array.from(map.values());
    }

    function collectDistractorBank() {
      const s = S();
      const seen = new Set();
      const bank = [];
      const pushParsed = (obj, ownerWord) => {
        const p = parseChoiceMeaning(obj);
        if (p.cn && !seen.has(p.cn)) {
          seen.add(p.cn);
          p.word = ownerWord || "";
          bank.push(p);
        }
      };
      (s.days || []).forEach((d) => (d.words || []).forEach((w) => {
        if (w.cn) pushParsed(w, w.word);
      }));
      (s.vocabBook || []).forEach((v) => {
        if (v.meaning && v.meaning !== "（待补充翻译）") pushParsed(v, v.word);
      });
      FALLBACK_DISTRACTORS.forEach((x) => pushParsed(x));
      return bank;
    }

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    const GROUP_SIZE = 10;
    const FC_STATUS = {
      ok: { cls: "is-ok", text: "答对了" },
      retry: { cls: "is-retry", text: "提示后答对 · 稍后再测" },
      bad: { cls: "is-bad", text: "选错了 · 稍后再测" },
      peek: { cls: "is-peek", text: "已看答案 · 稍后再测" },
      late: { cls: "is-bad", text: "已标不熟 · 稍后再测" }
    };

    function maskWordInSentenceHtml(sentenceEn, word) {
      const sent = String(sentenceEn || "").trim();
      const base = String(word || "").toLowerCase();
      if (!sent || !base) return esc(sent);
      const stem = base.length >= 5 ? base.slice(0, Math.max(4, base.length - 1)) : base;
      return sent.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g).map((tok) => {
        if (!/^[A-Za-z]/.test(tok)) return esc(tok);
        const low = tok.toLowerCase();
        const hit = low === base || (base.length >= 4 && low.startsWith(stem));
        return hit ? `<span class="fc-mask">${"_".repeat(Math.min(Math.max(tok.length, 4), 10))}</span>` : esc(tok);
      }).join("");
    }

    function isItemStarred(item) {
      if (!item || !item.word) return false;
      const low = item.word.toLowerCase();
      const st = (S().wordStats || {})[low];
      return !!(st && st.status === "weak");
    }

    function syncStarBtn() {
      const starBtn = $("btnFcStar");
      if (!starBtn) return;
      const onCard = fc.cursor < fc.queue.length && (fc.view === "question" || fc.view === "detail");
      starBtn.disabled = !onCard;
      const lit = onCard && isItemStarred(fc.queue[fc.cursor]);
      starBtn.classList.toggle("is-starred", lit);
      starBtn.setAttribute("aria-pressed", lit ? "true" : "false");
      starBtn.title = lit ? "已收藏为不熟词（再次点击取消）" : "收藏到生词本 / 标为不熟";
    }

    function closeFcScopeMenu() {
      const menu = $("fcMoreMenu");
      const btn = $("btnFcScopeMenu");
      if (menu) menu.classList.add("hidden");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }

    function toggleFcScopeMenu() {
      const menu = $("fcMoreMenu");
      const btn = $("btnFcScopeMenu");
      if (!menu || !btn) return;
      const willOpen = menu.classList.contains("hidden");
      menu.classList.toggle("hidden", !willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    }

    function syncTopControls() {
      const SCOPE_LABELS = { today: "今日", weak: "不熟", all: "全部" };
      const MODE_LABELS = { visual: "看词", audio: "听音" };
      if ($("fcScopeTriggerLbl")) {
        $("fcScopeTriggerLbl").textContent = `${SCOPE_LABELS[fc.scope] || "今日"} · ${MODE_LABELS[fc.mode] || "看词"}`;
      }
      modal.querySelectorAll("[data-fc-scope]").forEach((b) => {
        b.classList.toggle("active", b.dataset.fcScope === fc.scope);
      });
      modal.querySelectorAll("[data-fc-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.fcMode === fc.mode);
      });
    }

    function updateProgressBar() {
      const total = fc.queue.length;
      const done = Math.min(fc.cursor + (fc.view === "detail" ? 1 : 0), total);
      const pct = total ? Math.round((done / total) * 100) : 0;
      $("fcProgressFill").style.width = `${pct}%`;
      $("fcProgressText").textContent = `${done}/${total}`;
      $("fcStatPill").textContent = `一次答对 ${fc.rightCount} · 不熟 ${fc.weakWords.size}`;
      const prevBtn = $("btnFcPrev");
      if (prevBtn) prevBtn.disabled = fc.cursor <= 0;
      const masterBtn = $("btnFcQuickMaster");
      if (masterBtn) masterBtn.disabled = fc.cursor >= total || fc.view === "group" || fc.view === "summary";
      syncStarBtn();
    }

    function logResult(item, status) {
      const key = item.word.toLowerCase();
      const prev = fc.sessionLog.get(key);
      fc.sessionLog.set(key, { item, first: prev ? prev.first : status, last: status });
      const gi = fc.groupLog.findIndex((r) => r.key === key);
      if (gi >= 0) fc.groupLog[gi].status = status;
      else fc.groupLog.push({ key, item, status });
    }

    function startSession(scope, mode, customItems) {
      fc.scope = scope || fc.scope;
      fc.mode = mode || fc.mode;
      fc.pool = Array.isArray(customItems) ? customItems : collectPool(fc.scope);
      fc.queue = shuffle(fc.pool);
      fc.cursor = 0;
      fc.answered = false;
      fc.attempt = 0;
      fc.firstWrong = null;
      fc.rightCount = 0;
      fc.weakWords = new Map();
      fc.requeuedOnce = new Set();
      fc.sessionLog = new Map();
      fc.groupLog = [];
      fc.groupNo = 0;
      syncTopControls();
      renderCurrentCard();
    }

    function renderWordRowsHtml(rows) {
      return rows.map((r) => {
        const m = parseChoiceMeaning(r.item, true);
        const meta = FC_STATUS[r.status] || FC_STATUS.ok;
        return `
          <button type="button" class="fc-row" data-fc-speak="${esc(r.item.word)}" title="点击朗读">
            <i class="fc-row-dot ${meta.cls}" aria-hidden="true"></i>
            <b class="fc-row-word">${esc(r.item.word)}</b>
            <span class="fc-row-cn">${m.pos !== "释义" ? `<em>${esc(m.pos)}</em> ` : ""}${esc(m.cn)}</span>
          </button>`;
      }).join("");
    }

    function goNext() {
      fc.cursor++;
      if (fc.groupLog.length >= GROUP_SIZE && fc.cursor < fc.queue.length) {
        renderGroupSummary();
        return;
      }
      renderCurrentCard();
    }

    function renderGroupSummary() {
      fc.view = "group";
      const rows = fc.groupLog.slice();
      fc.groupLog = [];
      fc.groupNo++;
      const okN = rows.filter((r) => r.status === "ok").length;
      updateProgressBar();
      stage.innerHTML = `
        <div class="fc-card-shell fc-list-view">
          <div class="fc-scroll">
            <div class="fc-list-head">
              <span class="fc-eyebrow">第 ${fc.groupNo} 组 · 本组小结</span>
              <h3 class="fc-list-title">这 ${rows.length} 个词过完一遍</h3>
              <p class="fc-list-sub">一次答对 ${okN} · 需再巩固 ${rows.length - okN} · 点任意单词可重听发音</p>
            </div>
            <div class="fc-rows">${renderWordRowsHtml(rows)}</div>
          </div>
          <div class="fc-dock">
            <button type="button" class="fc-text-btn is-ok" id="btnFcContinue"><span>继续下一组</span><i class="fc-peek-bar" aria-hidden="true"></i></button>
          </div>
        </div>`;
    }

    function renderSummary() {
      fc.view = "summary";
      updateProgressBar();
      if (fc.pool.length > 0 && App.recordFlashcardRoundDone) {
        const fcRes = App.recordFlashcardRoundDone(fc.mode);
        if (fcRes && !fcRes.justCompleted && fcRes.progress && !fcRes.progress.complete) {
          App.toast(`已完成本轮闪卡（${fcRes.progress.label}），两轮全部完成自动打勾第 7 步`);
        }
      }

      const rows = Array.from(fc.sessionLog.values()).map((r) => ({ item: r.item, status: r.first }));
      const oneShot = rows.filter((r) => r.status === "ok").length;
      const acc = Math.min(100, Math.round((oneShot / Math.max(fc.pool.length, 1)) * 100));
      const weakArr = Array.from(fc.weakWords.values());
      const weakRows = rows.filter((r) => r.status !== "ok" || fc.weakWords.has(r.item.word.toLowerCase()));
      const isRound1 = fc.mode === "visual";

      stage.innerHTML = `
        <div class="fc-card-shell fc-list-view">
          <div class="fc-scroll">
            <div class="fc-list-head">
              <span class="fc-eyebrow">${isRound1 ? "第 1 轮 · 看词选义完成" : "第 2 轮 · 听音选义完成"}</span>
              <div class="fc-summary-score">${acc}<small>%</small></div>
              <p class="fc-list-sub">共 ${fc.pool.length} 词 · 一次答对 ${oneShot} · 需再巩固 ${weakArr.length}</p>
            </div>
            ${weakRows.length
              ? `<div class="fc-rows-lbl">需再巩固 · 已同步生词本，明日串文复现</div><div class="fc-rows">${renderWordRowsHtml(weakRows)}</div>`
              : `<div class="fc-rows-lbl is-ok">本轮全部一次答对</div>`}
            <div class="fc-summary-btns">
              ${isRound1
                ? `<button type="button" class="fc-pill-btn is-primary" id="btnFcNextRound">进入第 2 轮 · 听音选义</button>`
                : `<button type="button" class="fc-pill-btn is-primary" id="btnFcRestartAll">再来一轮</button>`}
              ${weakArr.length ? `<button type="button" class="fc-pill-btn" id="btnFcDrillWeak">只刷这 ${weakArr.length} 个不熟词</button>` : ""}
              ${weakArr.length ? `<button type="button" class="fc-pill-btn" id="btnFcCopyWeak">复制不熟词发 AI</button>` : ""}
            </div>
          </div>
        </div>`;
    }

    function renderCurrentCard() {
      if (!fc.queue.length) {
        fc.view = "summary";
        updateProgressBar();
        stage.innerHTML = `
          <div class="fc-card-shell fc-list-view">
            <div class="fc-list-head">
              <span class="fc-eyebrow">暂无可刷的词</span>
              <p class="fc-list-sub">当前范围下还没有词，可先刷今日核心词。</p>
            </div>
            <div class="fc-summary-btns">
              <button type="button" class="fc-pill-btn is-primary" id="btnFcFallbackToday">刷今日核心词</button>
            </div>
          </div>`;
        return;
      }
      if (fc.cursor >= fc.queue.length) {
        renderSummary();
        return;
      }

      fc.view = "question";
      fc.answered = false;
      fc.attempt = 0;
      fc.firstWrong = null;
      updateProgressBar();
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        try { document.activeElement.blur(); } catch (e) { /* ignore */ }
      }
      const item = fc.queue[fc.cursor];
      const info = App.getWordEncounterStats ? App.getWordEncounterStats(item.word, item.forms || []) : { totalSeen: 1, weakMarks: 0, status: "learning" };
      const encText = (info.totalSeen > 1 ? `复现第 ${info.totalSeen} 次` : "第 1 次见") + (info.weakMarks > 0 ? ` · 不熟 ×${info.weakMarks}` : "");

      const correctChoice = parseChoiceMeaning(item);
      const itemLow = item.word.toLowerCase();
      const bank = collectDistractorBank().filter((p) => p.cn !== correctChoice.cn && !p.cn.includes(correctChoice.cn.slice(0, 4)) && String(p.word || "").toLowerCase() !== itemLow);
      const distractors = shuffle(bank).slice(0, 3);
      while (distractors.length < 3) {
        distractors.push(parseChoiceMeaning(FALLBACK_DISTRACTORS[distractors.length % FALLBACK_DISTRACTORS.length]));
      }
      const options = shuffle([correctChoice, ...distractors]);
      fc.currentChoices = options;
      fc.correctIdx = options.indexOf(correctChoice);

      const isAudio = fc.mode === "audio";
      const masteryDots = info.status === "mastered" ? 3 : info.status === "weak" ? 1 : (info.totalSeen > 1 ? 2 : 1);
      const dotsHtml = `<span class="fc-mastery-dots" title="${esc(encText)}" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= masteryDots ? (info.status === "weak" ? "is-weak" : "is-lit") : ""}"></i>`).join("")}</span>`;

      stage.innerHTML = `
        <div class="fc-card-shell fc-q-view">
          <div class="fc-hero-head">
            ${isAudio ? `
              <div class="fc-audio-row">
                <button type="button" class="fc-audio-orb" id="btnFcPlayAudio" title="重听英音 (Space)" aria-label="播放英音">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
                </button>
                <div class="fc-audio-info">
                  <div class="fc-audio-reveal" id="fcAudioReveal">听音选义</div>
                  <div class="fc-audio-sub" id="fcAudioSub">点喇叭或按 Space 重播</div>
                </div>
                ${dotsHtml}
              </div>
            ` : `
              <div class="fc-word-line">
                <h2 class="fc-word-big" data-fc-speak="${esc(item.word)}" title="点击朗读英音">${esc(item.word)}</h2>
                ${dotsHtml}
              </div>
              <div class="fc-phonetic-row">
                <button type="button" class="fc-uk-pill" id="btnFcPlayAudio" title="播放英音 (Space)">
                  <span>英</span>${SF_SPEAK}
                </button>
                <span class="fc-phonetic-big">${esc(item.phonetic || "")}</span>
              </div>
            `}
            <div class="fc-hint-slot" id="fcHintSlot">
              <p class="fc-hero-hint" id="fcHeroHint">${isAudio ? "先听音回想词义再选择，想不起来「看答案」" : "先回想词义再选择，想不起来「看答案」"}</p>
            </div>
          </div>

          <div class="fc-mid-slot" id="fcMidSlot">
            <div class="fc-choices" id="fcChoices">
              ${options.map((opt, idx) => `
                <button type="button" class="fc-choice" data-fc-idx="${idx}">
                  ${opt.pos !== "释义" ? `<span class="fc-choice-pos">${esc(opt.pos)}</span>` : ""}
                  <span class="fc-choice-txt">${esc(opt.cn)}</span>
                  <span class="fc-choice-key">${idx + 1}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="fc-dock" id="fcDock">
            <button type="button" class="fc-text-btn" id="btnFcMarkWeak">
              <span>看答案</span>
              <i class="fc-peek-bar" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      `;

      if (App && typeof App.preloadAudio === "function") {
        App.preloadAudio(item.word);
        if (fc.queue[fc.cursor + 1]) App.preloadAudio(fc.queue[fc.cursor + 1].word);
        if (fc.queue[fc.cursor + 2]) App.preloadAudio(fc.queue[fc.cursor + 2].word);
      }
      setTimeout(() => App.speak(item.word, isAudio ? 0.88 : 0.94), 80);
    }

    // 不背单词核心机制：选错第 1 次 → 给出原声/雅思语境例句提示 → 再选一次
    function showRetryHint(item) {
      const slot = $("fcHintSlot");
      if (!slot) return;
      const isAudio = fc.mode === "audio";
      let body = "";
      let speakText = "";
      let label = "看例句提示，再选一次";
      if (item.example) {
        body = isAudio ? maskWordInSentenceHtml(item.example, item.word) : highlightWordInSentenceHtml(item.example, item.word, item.word);
        speakText = item.example;
      } else if (item.enDef) {
        label = "看英文释义，再选一次";
        body = esc(item.enDef);
        speakText = item.enDef;
      } else if (Array.isArray(item.collocations) && item.collocations.length) {
        label = "看常见搭配，再选一次";
        body = item.collocations.slice(0, 2).map((c) => esc(c)).join(" · ");
      } else if (Array.isArray(item.synonyms) && item.synonyms.length) {
        label = "看近义词提示，再选一次";
        body = item.synonyms.slice(0, 3).map((s) => esc(s.en)).join(" / ");
      } else {
        label = "再想一想，还有一次机会";
      }
      slot.innerHTML = `
        <div class="fc-hint-card">
          <div class="fc-hint-lbl">
            <span>${label}</span>
            ${speakText ? `<button type="button" class="fc-ex-speak" data-fc-speak="${esc(speakText)}" aria-label="朗读例句提示">${SF_SPEAK}</button>` : ""}
          </div>
          ${body ? `<div class="fc-hint-en">${body}</div>` : ""}
        </div>`;
    }

    function renderDetailView(item, opts) {
      fc.view = "detail";
      const { status, wrongChoice } = opts;
      const meta = FC_STATUS[status] || FC_STATUS.ok;
      const main = parseChoiceMeaning(item, true);
      const info = App.getWordEncounterStats ? App.getWordEncounterStats(item.word, item.forms || []) : { totalSeen: 1, weakMarks: 0, status: "learning" };
      const masteryDots = info.status === "mastered" ? 3 : info.status === "weak" ? 1 : (info.totalSeen > 1 ? 2 : 1);
      const dotsHtml = `<span class="fc-mastery-dots" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= masteryDots ? (info.status === "weak" ? "is-weak" : "is-lit") : ""}"></i>`).join("")}</span>`;
      updateProgressBar();

      const wrongLine = wrongChoice
        ? `<div class="fc-d-wrong">刚才选的「${esc(wrongChoice.cn)}」${wrongChoice.word ? `是 <b>${esc(wrongChoice.word)}</b> 的意思` : "不是这个词的意思"}</div>`
        : "";

      const sensesHtml = Array.isArray(item.senses) && item.senses.length
        ? `<div class="fc-d-senses">${item.senses.slice(0, 4).map((s) => `<div class="fc-d-sense">${esc(s)}</div>`).join("")}</div>`
        : "";

      const exBlock = item.example ? `
        <section class="fc-d-sec">
          <div class="fc-d-lbl">
            <span>例句</span>
            <button type="button" class="fc-ex-speak" data-fc-speak="${esc(item.example)}" title="朗读例句" aria-label="朗读例句">${SF_SPEAK}</button>
          </div>
          <div class="fc-d-ex">
            <div class="fc-d-ex-en">${highlightWordInSentenceHtml(item.example, item.word, item.word)}</div>
            ${item.exampleCn ? `<div class="fc-d-ex-cn">${esc(item.exampleCn)}</div>` : ""}
          </div>
        </section>` : "";

      const collocBlock = Array.isArray(item.collocations) && item.collocations.length ? `
        <section class="fc-d-sec">
          <div class="fc-d-lbl"><span>常用搭配</span></div>
          <div class="fc-ans-collocs">${item.collocations.slice(0, 5).map((c) => `<span class="fc-colloc-pill">${esc(c)}</span>`).join("")}</div>
        </section>` : "";

      const synBlock = Array.isArray(item.synonyms) && item.synonyms.length ? `
        <section class="fc-d-sec">
          <div class="fc-d-lbl"><span>同义替换</span><small>点击朗读</small></div>
          <div class="fc-ans-chips">
            ${item.synonyms.slice(0, 6).map((s) => `
              <button type="button" class="fc-syn-chip" data-fc-speak="${esc(s.en)}"><b>${esc(s.en)}</b>${s.cn ? `<span>${esc(s.cn)}</span>` : ""}</button>
            `).join("")}
          </div>
        </section>` : "";

      const tipBlock = item.tip ? `
        <section class="fc-d-sec">
          <div class="fc-d-lbl"><span>助记</span></div>
          <div class="fc-d-tip">${esc(item.tip)}</div>
        </section>` : "";

      const occHtml = renderOccPillsHtml(item.word, item.forms);
      const occBlock = occHtml ? `
        <section class="fc-d-sec">
          <div class="fc-d-lbl"><span>剑桥真题出现</span></div>
          <div class="fc-ans-occ">${occHtml}</div>
        </section>` : "";

      const nextBarCls = status === "ok" ? "is-ok" : status === "retry" ? "is-retry" : "";

      stage.innerHTML = `
        <div class="fc-card-shell fc-detail-view">
          <div class="fc-scroll" id="fcMidSlot">
            <div class="fc-d-hero">
              <div class="fc-word-line">
                <h2 class="fc-word-big" data-fc-speak="${esc(item.word)}" title="点击朗读英音">${esc(item.word)}</h2>
                ${dotsHtml}
                <span class="fc-d-status ${meta.cls}" id="fcDetailStatus"><i aria-hidden="true"></i>${meta.text}</span>
              </div>
              <div class="fc-phonetic-row">
                <button type="button" class="fc-uk-pill" id="btnFcPlayAudio" title="播放英音 (Space)"><span>英</span>${SF_SPEAK}</button>
                <span class="fc-phonetic-big">${esc(item.phonetic || "")}</span>
                ${item.category ? `<span class="fc-cat-tag">${esc(item.category)}</span>` : ""}
              </div>
            </div>
            ${wrongLine}
            <section class="fc-d-sec fc-d-meaning">
              <div class="fc-d-mean">
                ${main.pos !== "释义" ? `<span class="fc-d-pos">${esc(main.pos)}</span>` : ""}
                <span class="fc-d-cn">${esc(main.cn)}</span>
              </div>
              ${item.enDef ? `<div class="fc-d-endef">${esc(item.enDef)}</div>` : ""}
              ${sensesHtml}
            </section>
            ${exBlock}
            ${collocBlock}
            ${synBlock}
            ${tipBlock}
            ${occBlock}
          </div>
          <div class="fc-dock ${status === "ok" ? "is-split" : ""}" id="fcDock">
            ${status === "ok" ? `
              <button type="button" class="fc-text-btn is-muted" id="btnFcLateWeak">
                <span>记错了</span>
                <i class="fc-peek-bar is-soft" aria-hidden="true"></i>
              </button>
            ` : ""}
            <button type="button" class="fc-text-btn ${nextBarCls}" id="btnFcNextCard">
              <span>下一个</span>
              <i class="fc-peek-bar" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      `;
      if (fc.mode === "audio") setTimeout(() => App.speak(item.word, 0.94), 60);
    }

    function handleAnswer(chosenIdx, forcedWeak = false) {
      if (fc.view !== "question" || fc.answered || fc.cursor >= fc.queue.length) return;
      const item = fc.queue[fc.cursor];
      const btns = Array.from(stage.querySelectorAll(".fc-choice"));
      if (!forcedWeak && chosenIdx >= 0 && btns[chosenIdx] && btns[chosenIdx].disabled) return;
      const isRight = !forcedWeak && chosenIdx === fc.correctIdx;

      // First wrong pick: mark it red, show example hint, allow one more try
      if (!forcedWeak && !isRight && fc.attempt === 0 && chosenIdx >= 0) {
        fc.attempt = 1;
        fc.firstWrong = fc.currentChoices[chosenIdx];
        const b = btns[chosenIdx];
        if (b) {
          b.disabled = true;
          b.classList.add("is-wrong");
        }
        if (document.activeElement && typeof document.activeElement.blur === "function") {
          try { document.activeElement.blur(); } catch (e) { /* ignore */ }
        }
        showRetryHint(item);
        return;
      }

      fc.answered = true;
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        try { document.activeElement.blur(); } catch (e) { /* ignore */ }
      }
      const cleanRight = isRight && fc.attempt === 0;
      const status = cleanRight ? "ok" : isRight ? "retry" : (forcedWeak && fc.attempt === 0) ? "peek" : "bad";
      const wrongChoice = !isRight && !forcedWeak && chosenIdx >= 0 ? fc.currentChoices[chosenIdx] : fc.firstWrong;
      const cardCursor = fc.cursor;

      btns.forEach((b, i) => {
        b.disabled = true;
        if (i === fc.correctIdx) b.classList.add("is-correct");
        else if (i === chosenIdx && !isRight) b.classList.add("is-wrong");
        else if (!b.classList.contains("is-wrong")) b.classList.add("is-dimmed");
      });

      const audioReveal = $("fcAudioReveal");
      if (audioReveal) audioReveal.innerHTML = `<strong class="fc-reveal-word">${esc(item.word)}</strong>`;
      const audioSub = $("fcAudioSub");
      if (audioSub && item.phonetic) audioSub.textContent = item.phonetic;

      const key = item.word.toLowerCase();
      if (cleanRight) {
        if (!fc.sessionLog.has(key)) fc.rightCount++;
        if (fc.mode === "audio" && !fc.weakWords.has(key) && App.markWordMastered) {
          App.markWordMastered(item, { fromQuiz: true, silent: true });
        }
      } else {
        fc.weakWords.set(key, item);
        if (App.markWordWeak) App.markWordWeak(item, { fromQuiz: true, silent: true });
        if (!fc.requeuedOnce.has(key)) {
          fc.requeuedOnce.add(key);
          const insertAt = Math.min(fc.queue.length, fc.cursor + 4);
          fc.queue.splice(insertAt, 0, item);
        }
      }
      logResult(item, status);
      updateProgressBar();

      const delay = status === "peek" ? 0 : cleanRight ? 280 : 500;
      setTimeout(() => {
        if (fc.cursor !== cardCursor || !fc.answered || fc.view !== "question") return;
        renderDetailView(item, { status, wrongChoice });
      }, delay);
    }

    function syncFcBodyLock() {
      const isOpen = !modal.classList.contains("hidden");
      document.body.classList.toggle("fc-open", isOpen);
      if (!isOpen) {
        if (App && typeof App.stopSpeak === "function") App.stopSpeak();
        renderRoute();
      }
    }
    if (window.MutationObserver) {
      new MutationObserver(syncFcBodyLock).observe(modal, { attributes: true, attributeFilter: ["class"] });
    }

    function openFlashcards(defaultScope) {
      if (App && typeof App.stopSpeak === "function") App.stopSpeak();
      modal.classList.remove("hidden");
      syncFcBodyLock();
      const weakCount = collectPool("weak").length;
      const scope = defaultScope === "weak" && weakCount === 0 ? "today" : (defaultScope || "today");
      startSession(scope, "visual");
    }
    openFlashcardsFn = openFlashcards;

    const btnDaily = $("btnOpenFlashcards");
    if (btnDaily) btnDaily.addEventListener("click", () => openFlashcards("today"));
    const btnVocab = $("btnOpenFlashcardsVocab");
    if (btnVocab) btnVocab.addEventListener("click", () => openFlashcards("weak"));

    if ($("btnFcScopeMenu")) {
      $("btnFcScopeMenu").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFcScopeMenu();
      });
    }
    if ($("btnFcModeQuick")) {
      $("btnFcModeQuick").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFcScopeMenu();
      });
    }
    document.addEventListener("click", (e) => {
      const wrap = $("fcScopeWrap");
      const quick = $("btnFcModeQuick");
      if (wrap && !wrap.contains(e.target) && (!quick || !quick.contains(e.target))) {
        closeFcScopeMenu();
      }
    });

    if ($("btnFcPrev")) {
      $("btnFcPrev").addEventListener("click", () => {
        if (fc.cursor <= 0) return;
        fc.cursor--;
        renderCurrentCard();
      });
    }

    if ($("btnFcStar")) {
      $("btnFcStar").addEventListener("click", () => {
        if (fc.cursor >= fc.queue.length || (fc.view !== "question" && fc.view !== "detail")) return;
        const item = fc.queue[fc.cursor];
        const key = item.word.toLowerCase();
        const wasStarred = isItemStarred(item);
        if (App.markWordWeak) App.markWordWeak(item, { fromQuiz: false, silent: true });
        if (wasStarred) {
          fc.weakWords.delete(key);
          App.toast(`已取消「${item.word}」生词收藏`);
        } else {
          fc.weakWords.set(key, item);
          App.toast(`已收藏「${item.word}」到生词本 · 明日复现`);
        }
        updateProgressBar();
      });
    }

    if ($("btnFcQuickMaster")) {
      $("btnFcQuickMaster").addEventListener("click", () => {
        if (fc.cursor >= fc.queue.length || fc.view === "group" || fc.view === "summary") return;
        const item = fc.queue[fc.cursor];
        if (fc.view === "question") {
          const key = item.word.toLowerCase();
          if (!fc.sessionLog.has(key)) fc.rightCount++;
          logResult(item, "ok");
        }
        if (App.markWordMastered) App.markWordMastered(item, { fromQuiz: true, silent: true });
        App.toast(`已标熟「${item.word}」`);
        goNext();
      });
    }

    $("fcScopePills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-fc-scope]");
      if (!b) return;
      closeFcScopeMenu();
      startSession(b.dataset.fcScope, fc.mode);
    });

    $("fcModePills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-fc-mode]");
      if (!b) return;
      closeFcScopeMenu();
      startSession(fc.scope, b.dataset.fcMode);
    });

    stage.addEventListener("click", (e) => {
      const speakTrigger = e.target.closest("[data-fc-speak]");
      if (speakTrigger) {
        App.speak(speakTrigger.dataset.fcSpeak, 0.94);
        return;
      }
      const playBtn = e.target.closest("#btnFcPlayAudio");
      if (playBtn && fc.queue[fc.cursor]) {
        App.speak(fc.queue[fc.cursor].word, fc.mode === "audio" ? 0.88 : 0.94);
        return;
      }
      const choiceBtn = e.target.closest("[data-fc-idx]");
      if (choiceBtn) {
        if (choiceBtn.disabled) return;
        handleAnswer(Number(choiceBtn.dataset.fcIdx), false);
        return;
      }
      if (e.target.closest("#btnFcMarkWeak")) {
        handleAnswer(-1, true);
        return;
      }
      if (e.target.closest("#btnFcLateWeak") && fc.queue[fc.cursor]) {
        const it = fc.queue[fc.cursor];
        const key = it.word.toLowerCase();
        if (fc.weakWords.has(key)) return;
        fc.weakWords.set(key, it);
        fc.rightCount = Math.max(0, fc.rightCount - 1);
        if (App.markWordWeak) App.markWordWeak(it, { fromQuiz: true, silent: true });
        const rec = fc.sessionLog.get(key);
        if (rec) { rec.first = "late"; rec.last = "late"; }
        const gi = fc.groupLog.findIndex((r) => r.key === key);
        if (gi >= 0) fc.groupLog[gi].status = "late";
        if (!fc.requeuedOnce.has(key)) {
          fc.requeuedOnce.add(key);
          fc.queue.splice(Math.min(fc.queue.length, fc.cursor + 4), 0, it);
        }
        updateProgressBar();
        const statusEl = $("fcDetailStatus");
        if (statusEl) {
          statusEl.className = "fc-d-status is-bad";
          statusEl.innerHTML = `<i aria-hidden="true"></i>${FC_STATUS.late.text}`;
        }
        const lateBtn = $("btnFcLateWeak");
        if (lateBtn) {
          lateBtn.innerHTML = `<span>已标不熟</span><i class="fc-peek-bar is-soft" aria-hidden="true"></i>`;
          lateBtn.disabled = true;
        }
        const nextBtn = $("btnFcNextCard");
        if (nextBtn) nextBtn.classList.remove("is-ok", "is-retry");
        return;
      }
      if (e.target.closest("#btnFcNextCard")) {
        goNext();
        return;
      }
      if (e.target.closest("#btnFcContinue")) {
        renderCurrentCard();
        return;
      }
      if (e.target.closest("#btnFcNextRound")) {
        startSession(fc.scope, "audio", fc.pool);
        return;
      }
      if (e.target.closest("#btnFcRestartAll")) {
        startSession(fc.scope, "visual", fc.pool);
        return;
      }
      if (e.target.closest("#btnFcDrillWeak")) {
        const weakArr = Array.from(fc.weakWords.values());
        startSession("weak", fc.mode, weakArr);
        return;
      }
      if (e.target.closest("#btnFcCopyWeak")) {
        const weakArr = Array.from(fc.weakWords.values());
        const txt = "这是我动态闪卡中标记为「不熟」的词，请编进明天的情景串文里复现：\n" +
          weakArr.map((w) => `- ${w.word}: ${w.meaning || w.cn}`).join("\n");
        navigator.clipboard.writeText(txt).then(
          () => App.toast(`已复制 ${weakArr.length} 个不熟词，可直接发给 AI`),
          () => App.toast("复制失败，请手动查看生词本")
        );
        return;
      }
      if (e.target.closest("#btnFcFallbackToday")) {
        startSession("today", "visual");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (modal.classList.contains("hidden")) return;
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        const menu = $("fcMoreMenu");
        if (menu && !menu.classList.contains("hidden")) {
          e.preventDefault();
          closeFcScopeMenu();
          return;
        }
        e.preventDefault();
        modal.classList.add("hidden");
        syncFcBodyLock();
        return;
      }
      if (fc.view === "question" && ["1", "2", "3", "4"].includes(e.key) && !fc.answered) {
        e.preventDefault();
        handleAnswer(Number(e.key) - 1, false);
      } else if (e.key === " " && fc.queue[fc.cursor] && (fc.view === "question" || fc.view === "detail")) {
        e.preventDefault();
        App.speak(fc.queue[fc.cursor].word, fc.mode === "audio" ? 0.88 : 0.94);
      } else if ((e.key === "w" || e.key === "W") && fc.view === "question" && !fc.answered) {
        e.preventDefault();
        handleAnswer(-1, true);
      } else if (e.key === "Enter" || e.key === "ArrowRight") {
        if (fc.view === "detail") {
          e.preventDefault();
          goNext();
        } else if (fc.view === "group") {
          e.preventDefault();
          renderCurrentCard();
        }
      } else if (e.key === "ArrowLeft" && fc.cursor > 0) {
        e.preventDefault();
        fc.cursor--;
        renderCurrentCard();
      }
    });
  }

  // ==================== 启动 ====================
  function syncEmptyTabBadges() {
    document.querySelectorAll(".nav-tab .tab-count").forEach((el) => {
      const txt = (el.textContent || "").trim();
      el.classList.toggle("is-zero", txt === "" || txt === "0");
    });
  }

  // Only repaint tabs that are on screen; hidden tabs are marked dirty and refreshed when opened
  const lazyDirty = { dashboard: false, writing: false };
  const isTabVisible = (name) => {
    const p = $("tab-" + name);
    return !!(p && p.classList.contains("active"));
  };

  function renderAll(force = false) {
    ensureFields();
    invalidateSearchCache();
    if (force || isTabVisible("dashboard")) {
      renderDashboard();
      lazyDirty.dashboard = false;
    } else {
      lazyDirty.dashboard = true;
    }
    renderRoute();
    if (force || isTabVisible("writing")) {
      renderWritingList();
      lazyDirty.writing = false;
    } else {
      lazyDirty.writing = true;
    }
    renderGuideChecklist();
    syncEmptyTabBadges();
  }

  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".nav-tab");
    if (!tab) return;
    const name = tab.dataset.tab;
    if (name === "dashboard" && lazyDirty.dashboard) {
      renderDashboard();
      renderRoute();
      lazyDirty.dashboard = false;
    } else if (name === "daily") {
      renderRoute();
    } else if (name === "writing" && lazyDirty.writing) {
      renderWritingList();
      lazyDirty.writing = false;
    }
  });

  initAuthGate();
  ensureFields();
  renderWritingShell();
  bindDashboard();
  bindWriting();
  bindSearch();
  bindAnalyzer();
  bindGuide();
  bindRoute();
  bindFlashcards();
  renderAll(true);

  let pending = false;
  document.addEventListener("ielts:saved", () => {
    if (!cloudState.applyingCloud) {
      cloudPush(false);
    }
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; renderAll(); });
  });
  // 跨天自动刷新（比如开着页面过了零点）
  let lastDay = today();
  setInterval(() => { if (today() !== lastDay) { lastDay = today(); renderAll(); } }, 60000);
})();
