/*
  BUCHUNGSWIDGET — VARIANTE "ATELIER"
  ====================================
  Aufbau wie die anderen Varianten (siehe booking-widget-studio.js):
    1. CONFIG  – Marke, Texte, Stammdaten (inkl. Kategorien je Leistung)
    2. helpers – reine Funktionen (Preis/Dauer, Kalender, Zuordnung)
    3. state   – Formularzustand inkl. Suchbegriff, Kalendermonat, Schritt
    4. render  – baut die aktive Schrittansicht + Seitenleiste neu auf
    5. Events  – zentrale Event-Delegation

  Anpassen: Werte in CONFIG ändern.
*/
(function () {
  'use strict';

  function initDuoDeskAtelierSkin(ROOT) {
    if (!ROOT || ROOT.dataset.ddbSkinReady === '1') return;
    ROOT.dataset.ddbSkinReady = '1';

  /* ============================== 1. CONFIG ============================== */

  const CONFIG = {
    brandName: 'Atelier Eins',
    currency: '€',
    stepTitles: ['Wonach suchst du?', 'In wessen Hände?', 'Such dir einen Tag aus.', 'Noch etwas dazu?', 'Fast geschafft.'],
    suggestions: ['Erstgespräch', 'Standard', 'Intensiv', 'Online'],
    slots: ['09:00', '09:45', '10:30', '11:15', '12:30', '14:00', '15:30', '16:15', '17:00', '18:30'],

    services: [
      { id: 'erst', cat: 'Beratung', name: 'Erstgespräch', dur: 30, price: 0, pop: true },
      { id: 'beratung60', cat: 'Beratung', name: 'Ausführliche Beratung', dur: 60, price: 65 },
      { id: 'analyse', cat: 'Beratung', name: 'Analyse & Plan', dur: 45, price: 55 },
      { id: 'std', cat: 'Standard', name: 'Standard-Termin', dur: 60, price: 65, pop: true },
      { id: 'folge', cat: 'Standard', name: 'Folgetermin', dur: 45, price: 49 },
      { id: 'doppel', cat: 'Standard', name: 'Doppel-Termin', dur: 120, price: 120 },
      { id: 'intensiv', cat: 'Intensiv', name: 'Intensiv-Termin', dur: 90, price: 95, pop: true },
      { id: 'paket3', cat: 'Intensiv', name: '3er-Paket Intensiv', dur: 90, price: 255 },
      { id: 'komplett', cat: 'Intensiv', name: 'Komplettprogramm', dur: 150, price: 165 },
      { id: 'express', cat: 'Express', name: 'Express-Termin', dur: 20, price: 29, pop: true },
      { id: 'mini', cat: 'Express', name: 'Mini-Session', dur: 15, price: 19 },
      { id: 'lunch', cat: 'Express', name: 'Lunch-Slot', dur: 30, price: 39 },
      { id: 'online45', cat: 'Online', name: 'Online-Termin', dur: 45, price: 45 },
      { id: 'online90', cat: 'Online', name: 'Online Intensiv', dur: 90, price: 79 },
      { id: 'ocheck', cat: 'Online', name: 'Online-Check', dur: 20, price: 25 },
      { id: 'haus', cat: 'Vor Ort', name: 'Vor-Ort-Besuch', dur: 60, price: 89 },
      { id: 'hausxl', cat: 'Vor Ort', name: 'Vor Ort XL', dur: 120, price: 149 },
      { id: 'notfall', cat: 'Vor Ort', name: 'Notfall-Termin', dur: 45, price: 119 },
      { id: 'abo', cat: 'Pakete', name: 'Monats-Abo (4 Termine)', dur: 60, price: 199 },
      { id: 'duo', cat: 'Pakete', name: 'Duo-Termin zu zweit', dur: 75, price: 110 },
      { id: 'jahr', cat: 'Pakete', name: 'Jahres-Check', dur: 60, price: 75 },
      { id: 'addon', cat: 'Extras', name: 'Zusatzmodul +15 Min', dur: 15, price: 15 },
      { id: 'doku', cat: 'Extras', name: 'Ausführliche Dokumentation', dur: 10, price: 12 },
      { id: 'upgrade', cat: 'Extras', name: 'Premium-Upgrade', dur: 10, price: 25 },
    ],

    experts: [
      { id: 0, name: 'Egal, wer Zeit hat', role: 'Schnellster freier Termin', rating: null, any: true },
      { id: 1, name: 'Alex Bergmann', role: 'Inhaber:in', rating: '4.9', skills: ['erst', 'beratung60', 'analyse', 'intensiv', 'paket3', 'komplett', 'haus', 'hausxl', 'notfall', 'abo', 'duo', 'jahr'] },
      { id: 2, name: 'Sam Winter', role: 'Senior Expert:in', rating: '4.8', skills: ['std', 'folge', 'doppel', 'intensiv', 'paket3', 'komplett', 'online45', 'online90', 'ocheck', 'addon', 'doku', 'upgrade'] },
      { id: 3, name: 'Kim Novak', role: 'Expert:in', rating: '4.7', skills: ['std', 'folge', 'doppel', 'express', 'mini', 'lunch', 'online45', 'online90', 'ocheck', 'addon', 'doku', 'upgrade'] },
    ],

    products: [
      { id: 'p1', name: 'Home-Care-Set', desc: 'Verlängert das Ergebnis deines Termins.', price: 34 },
      { id: 'p2', name: 'Geschenkgutschein', desc: 'Digital oder als Karte zum Verschenken.', price: 50 },
      { id: 'p3', name: 'Zubehör-Kit', desc: 'Das passende Werkzeug für zwischendurch.', price: 19 },
      { id: 'p4', name: 'Nachfüllpack', desc: 'Dein Verbrauchsmaterial, direkt mitgenommen.', price: 12 },
      { id: 'p5', name: 'Reisegröße', desc: 'Die Kernprodukte im Mini-Format.', price: 9 },
      { id: 'p6', name: 'Premium-Upgrade', desc: 'Hochwertigere Materialien bei deinem Termin.', price: 25 },
    ],
    payMethods: [
      { id: 'paypal', label: 'PayPal', note: 'Weiterleitung zu PayPal nach der Buchung', mark: 'PP' },
      { id: 'klarna', label: 'Klarna', note: 'Jetzt buchen, später bezahlen', mark: 'K.' },
      { id: 'onsite', label: 'Vor Ort bezahlen', note: 'Zahlung bequem beim Termin', mark: '€' },
    ],
    assignStrings: {
      assignIntro: 'Nicht alle gewählten Leistungen können von einer Person durchgeführt werden. Wähle pro Leistung, wer sie übernimmt.',
      autoTitle: 'Egal, wer Zeit hat',
      autoSub: 'Wir ordnen automatisch passende Expert:innen zu',
      autoResult: 'So würden wir zuordnen:',
      manualTitle: 'Selbst zuordnen',
      notOffered: 'Bietet nicht an:',
      sameVisit: 'Alle Leistungen finden nacheinander im selben Termin statt.',
      multiExperts: 'Mehrere Expert:innen',
      chooseAll: 'Bitte allen Leistungen eine Person zuordnen',
    },
  };

  /* ============================== 2. HELPERS ============================== */

  function roundMoney(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function fmtPrice(v) {
    const n = roundMoney(v);
    return n === 0 ? 'kostenlos' : n.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' ' + CONFIG.currency;
  }
  function fmtDur(m) {
    if (m >= 60) { const h = Math.floor(m / 60), r = m % 60; return r ? h + ' Std ' + r + ' Min' : h + ' Std'; }
    return m + ' Min';
  }
  function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function moreCategoryText() { return CONFIG.hiddenCategoryCount ? '+ ' + CONFIG.hiddenCategoryCount + ' weitere' : ''; }
  function visibleSuggestions() { return state.showAllCategories ? (CONFIG.allSuggestions || CONFIG.suggestions) : CONFIG.suggestions; }

  function canCover(expert, selIds) {
    if (expert.any) return false;
    if (!expert.skills) return true;
    return selIds.every(id => expert.skills.includes(id));
  }
  function hasConflict(experts, selIds) {
    if (selIds.length < 2) return false;
    return !experts.some(e => canCover(e, selIds));
  }
  function autoAssign(experts, selIds) {
    const open = selIds.slice(); const out = {};
    while (open.length) {
      let bestI = -1, bestCov = [];
      experts.forEach((e, i) => {
        if (e.any) return;
        const cov = open.filter(id => !e.skills || e.skills.includes(id));
        if (cov.length > bestCov.length) { bestI = i; bestCov = cov; }
      });
      if (bestI === -1) break;
      bestCov.forEach(id => { out[id] = bestI; open.splice(open.indexOf(id), 1); });
    }
    return out;
  }
  function missingFor(expert, selIds) {
    if (expert.any || !expert.skills) return [];
    return selIds.filter(id => !expert.skills.includes(id));
  }
  function bookingCode() { return 'BK-' + String(Math.floor(1000 + Math.random() * 9000)); }

  function slotFree(day, t, expertIdx) {
    return ((day * 3 + t.charCodeAt(0) + t.charCodeAt(3) + expertIdx * 2) % 4) !== 0;
  }
  function findNextFree(expertIdx) {
    const now = new Date();
    for (let i = 1; i <= 60; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (dt.getDay() === 0) continue;
      for (const t of CONFIG.slots) {
        if (slotFree(dt.getDate(), t, expertIdx)) {
          const monthOff = (dt.getFullYear() - now.getFullYear()) * 12 + dt.getMonth() - now.getMonth();
          return { dt, t, monthOff, day: dt.getDate() };
        }
      }
    }
    return null;
  }
  function dateShortLong(d) { return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' }); }

  /* ============================== 3. STATE ============================== */

  const state = {
    step: 0, query: '', sel: [], prod: [], expert: 0, assign: {},
    monthOff: 0, day: null, time: null, autoSlotApplied: false,
    name: '', email: '', phone: '', pay: null, okPrivacy: false, okTerms: false,
    done: false, code: '', sheetOpen: false, showAllCategories: false,
  };

  /* ============================== 4. DOM REFERENCES ============================== */

  const el = {
    done: ROOT.querySelector('#' + 'ddbDone'),
    back: ROOT.querySelector('#' + 'ddbBack'),
    brand: ROOT.querySelector('#' + 'ddbBrand'),
    stepBadge: ROOT.querySelector('#' + 'ddbStepBadge'),
    stepTitle: ROOT.querySelector('#' + 'ddbStepTitle'),
    steps: [0, 1, 2, 3, 4].map(i => ROOT.querySelector('#' + 'ddbStep' + i)),
    search: ROOT.querySelector('#' + 'ddbSearch'),
    searchClear: ROOT.querySelector('#' + 'ddbSearchClear'),
    backToAll: ROOT.querySelector('#' + 'ddbBackToAll'),
    suggestionWrap: ROOT.querySelector('#' + 'ddbSuggestionWrap'),
    suggestions: ROOT.querySelector('#' + 'ddbSuggestions'),
    popularStrip: ROOT.querySelector('#' + 'ddbPopularStrip'),
    groups: ROOT.querySelector('#' + 'ddbGroups'),
    noResults: ROOT.querySelector('#' + 'ddbNoResults'),
    expertList: ROOT.querySelector('#' + 'ddbExpertList'),
    conflictPanel: ROOT.querySelector('#' + 'ddbConflictPanel'),
    nextFreeValue: ROOT.querySelector('#' + 'ddbNextFreeValue'),
    monthLabel: ROOT.querySelector('#' + 'ddbMonthLabel'),
    prevMonth: ROOT.querySelector('#' + 'ddbPrevMonth'),
    weekdays: ROOT.querySelector('#' + 'ddbWeekdays'),
    calGrid: ROOT.querySelector('#' + 'ddbCalGrid'),
    timesGrid: ROOT.querySelector('#' + 'ddbTimesGrid'),
    productList: ROOT.querySelector('#' + 'ddbProductList'),
    payList: ROOT.querySelector('#' + 'ddbPayList'),
    privacyBox: ROOT.querySelector('#' + 'ddbPrivacyBox'),
    termsBox: ROOT.querySelector('#' + 'ddbTermsBox'),
    summaryMobile: ROOT.querySelector('#' + 'ddbSummaryMobile'),
    summarySide: ROOT.querySelector('#' + 'ddbSummarySide'),
    sidebarMeta: ROOT.querySelector('#' + 'ddbSidebarMeta'),
    sideTotal: ROOT.querySelector('#' + 'ddbSideTotal'),
    sumLine: ROOT.querySelector('#' + 'ddbSumLine'),
    sumPrice: ROOT.querySelector('#' + 'ddbSumPrice'),
    footerChevron: ROOT.querySelector('#' + 'ddbFooterChevron'),
    sheetBackdrop: ROOT.querySelector('#' + 'ddbSheetBackdrop'),
    sheet: ROOT.querySelector('#' + 'ddbSheet'),
    sheetServices: ROOT.querySelector('#' + 'ddbSheetServices'),
    sheetMeta: ROOT.querySelector('#' + 'ddbSheetMeta'),
    sheetTotal: ROOT.querySelector('#' + 'ddbSheetTotal'),
    nextBtn: ROOT.querySelector('#' + 'ddbNextBtn'),
    nextBtnSide: ROOT.querySelector('#' + 'ddbNextBtnSide'),
    name: ROOT.querySelector('#' + 'ddbName'),
    email: ROOT.querySelector('#' + 'ddbEmail'),
    phone: ROOT.querySelector('#' + 'ddbPhone'),
    doneEmail: ROOT.querySelector('#' + 'ddbDoneEmail'),
    doneWhen: ROOT.querySelector('#' + 'ddbDoneWhen'),
    doneServices: ROOT.querySelector('#' + 'ddbDoneServices'),
    doneCode: ROOT.querySelector('#' + 'ddbDoneCode'),
    donePay: ROOT.querySelector('#' + 'ddbDonePay'),
    doneNote: ROOT.querySelector('#' + 'ddbDoneNote'),
    restartBtn: ROOT.querySelector('#' + 'ddbRestartBtn'),
  };

  function ensureNextFreeSelection() {
    if (state.step !== 2 || state.autoSlotApplied || state.time) return;
    const nf = findNextFree(state.expert);
    if (!nf) return;
    state.monthOff = nf.monthOff;
    state.day = nf.day;
    state.time = nf.t;
    state.autoSlotApplied = true;
  }
  /* ============================== 5. RENDER ============================== */

  function computeDerived() {
    const now = new Date();
    const q = state.query.trim().toLowerCase();
    const filtered = q ? CONFIG.services.filter(s => (s.name + ' ' + s.cat).toLowerCase().includes(q)) : CONFIG.services;
    const cats = [...new Set(filtered.map(s => s.cat))];
    const selServices = CONFIG.services.filter(s => state.sel.includes(s.id));
    const selProds = CONFIG.products.filter(p => state.prod.includes(p.id));
    const total = selServices.reduce((x, s) => x + s.price, 0) + selProds.reduce((x, p) => x + p.price, 0);
    const totalDur = selServices.reduce((x, s) => x + s.dur, 0);
    const pay = CONFIG.payMethods.find(p => p.id === state.pay) || null;

    const conflict = hasConflict(CONFIG.experts, state.sel);
    const auto = conflict ? autoAssign(CONFIG.experts, state.sel) : {};
    const autoOn = conflict && state.expert === 0;
    const manualAllSet = conflict && state.sel.every(id => state.assign[id] != null);
    const expert = CONFIG.experts.find(e => e.id === state.expert) || null;
    const selExpertOk = state.expert === 0 || (expert && missingFor(expert, state.sel).length === 0);

    const canNext = state.step === 0 ? state.sel.length > 0
      : state.step === 1 ? (conflict ? (autoOn || manualAllSet) : selExpertOk)
      : state.step === 2 ? (state.day !== null && !!state.time)
      : state.step === 4 ? (state.name.trim().length > 1 && state.email.includes('@') && state.okPrivacy && state.okTerms)
      : true;

    const mBase = new Date(now.getFullYear(), now.getMonth() + state.monthOff, 1);
    const selDate = state.day !== null ? new Date(mBase.getFullYear(), mBase.getMonth(), state.day) : null;
    const whenLabel = selDate ? dateShortLong(selDate) + (state.time ? ', ' + state.time + ' Uhr' : '') : '';

    return { q, filtered, cats, selServices, selProds, total, totalDur, pay, conflict, auto, autoOn, manualAllSet, expert, canNext, mBase, selDate, whenLabel, now };
  }

  function render() {
    ensureNextFreeSelection();
    const d = computeDerived();
    renderHeader(d);
    renderStepVisibility();
    if (state.step === 0) renderStep0(d);
    if (state.step === 1) renderStep1(d);
    if (state.step === 2) renderStep2(d);
    if (state.step === 3) renderStep3();
    if (state.step === 4) renderStep4(d);
    renderSidebar(d);
    renderFooter(d);
  }

  function renderHeader(d) {
    el.back.hidden = state.step === 0;
    el.brand.hidden = state.step !== 0;
    el.stepBadge.textContent = 'Schritt ' + (state.step + 1) + ' von 5';
    el.stepTitle.textContent = CONFIG.stepTitles[state.step];
  }
  function renderStepVisibility() { el.steps.forEach((s, i) => { s.hidden = i !== state.step; }); }

  function renderStep0(d) {
    const showSuggestions = d.q === '';
    el.searchClear.hidden = !d.q;
    el.backToAll.hidden = !d.q;
    el.suggestionWrap.hidden = !showSuggestions;

    if (showSuggestions) {
      el.suggestions.innerHTML = visibleSuggestions().map(label =>
        '<div class="ddb_suggestion-chip" data-action="set-query" data-id="' + escapeHtml(label) + '">' + escapeHtml(label) + '</div>'
      ).join('') + (CONFIG.hiddenCategoryCount ? (state.showAllCategories ? '<div class="ddb_suggestion-chip ddb_suggestion-chip-more" data-action="hide-more-categories">Top Kategorien</div>' : '<div class="ddb_suggestion-chip ddb_suggestion-chip-more" data-action="show-more-categories">' + escapeHtml(moreCategoryText()) + '</div>') : '');
      el.popularStrip.innerHTML = CONFIG.services.filter(s => s.pop).map(s => {
        const on = state.sel.includes(s.id);
        return '<div class="ddb_popular-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
          '<div class="ddb_popular-tag">★ Beliebt</div>' +
          '<div class="ddb_popular-name">' + escapeHtml(s.name) + '</div>' +
          '<div class="ddb_popular-meta">' + s.dur + ' Min · ' + fmtPrice(s.price) + '</div></div>';
      }).join('');
    }

    el.groups.innerHTML = d.cats.map(cat => {
      const rows = d.filtered.filter(s => s.cat === cat).map(s => {
        const on = state.sel.includes(s.id);
        return '<div class="ddb_service-row" data-action="toggle-service" data-id="' + s.id + '">' +
          '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
          '<div class="ddb_service-info"><div class="ddb_service-name">' + escapeHtml(s.name) + '</div><div class="ddb_service-dur">' + s.dur + ' Min</div></div>' +
          '<div class="ddb_service-price">' + fmtPrice(s.price) + '</div></div>';
      }).join('');
      return '<div class="ddb_group-name">' + escapeHtml(cat) + '</div>' + rows;
    }).join('');
    el.noResults.hidden = d.filtered.length !== 0;
  }

  function renderStep1(d) {
    if (!d.conflict) {
      el.expertList.innerHTML = CONFIG.experts.map(e => {
        const missing = missingFor(e, state.sel);
        const dis = missing.length > 0;
        const on = !dis && state.expert === e.id;
        const missNames = missing.map(id => (CONFIG.services.find(s => s.id === id) || {}).name).filter(Boolean).join(', ');
        return '<div class="ddb_expert-row' + (dis ? ' ddb_is-disabled' : '') + '" data-action="' + (dis ? 'noop' : 'select-expert') + '" data-id="' + e.id + '">' +
          '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
          '<div class="ddb_expert-info"><div class="ddb_expert-name">' + escapeHtml(e.name) + '</div><div class="ddb_expert-role">' + escapeHtml(e.role) + '</div>' +
          (dis ? '<div class="ddb_expert-note">' + escapeHtml(CONFIG.assignStrings.notOffered) + ' ' + escapeHtml(missNames) + '</div>' : '') + '</div>' +
          (e.rating ? '<div class="ddb_expert-rating">★ ' + e.rating + '</div>' : '') +
          '</div>';
      }).join('');
      el.conflictPanel.innerHTML = '';
      return;
    }
    el.expertList.innerHTML = '';
    const AS = CONFIG.assignStrings;
    let html = '<div class="ddb_conflict-intro">' + escapeHtml(AS.assignIntro) + '</div>';
    html += '<div class="ddb_expert-row" data-action="select-auto" data-id="0">' +
      '<div class="ddb_check' + (d.autoOn ? ' ddb_is-checked' : '') + '"></div>' +
      '<div class="ddb_expert-info"><div class="ddb_expert-name">' + escapeHtml(AS.autoTitle) + '</div><div class="ddb_expert-role">' + escapeHtml(AS.autoSub) + '</div></div></div>';
    if (d.autoOn) {
      html += '<div class="ddb_auto-row-panel"><div class="ddb_auto-kicker">' + escapeHtml(AS.autoResult) + '</div>';
      html += d.selServices.map(s => {
        const who = CONFIG.experts.find(e => e.id === d.auto[s.id]);
        return '<div class="ddb_auto-row"><div>' + escapeHtml(s.name) + '</div><div class="ddb_auto-who">' + (who ? escapeHtml(who.name) : '—') + '</div></div>';
      }).join('');
      html += '<div class="ddb_conflict-note">' + escapeHtml(AS.sameVisit) + '</div></div>';
    }
    html += '<div class="ddb_conflict-kicker">' + escapeHtml(AS.manualTitle) + '</div>';
    html += d.selServices.map(s => {
      const options = CONFIG.experts.filter(e => !e.any && (!e.skills || e.skills.includes(s.id)));
      return '<div class="ddb_assign-group"><div class="ddb_assign-name">' + escapeHtml(s.name) + '</div><div class="ddb_assign-options">' +
        options.map(o => {
          const on = !d.autoOn && state.assign[s.id] === o.id;
          return '<div class="ddb_assign-chip' + (on ? ' ddb_is-selected' : '') + '" data-action="assign-expert" data-service="' + s.id + '" data-id="' + o.id + '">' + escapeHtml(o.name) + '</div>';
        }).join('') + '</div></div>';
    }).join('');
    if (!d.autoOn && !d.manualAllSet) html += '<div class="ddb_assign-hint">' + escapeHtml(AS.chooseAll) + '</div>';
    if (!d.autoOn && d.manualAllSet) html += '<div class="ddb_assign-hint">' + escapeHtml(AS.sameVisit) + '</div>';
    el.conflictPanel.innerHTML = html;
  }

  function renderStep2(d) {
    const nf = findNextFree(state.expert);
    el.nextFreeValue.textContent = nf ? (dateShortLong(nf.dt) + ', ' + nf.t + ' Uhr') : '—';
    el.monthLabel.textContent = d.mBase.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
    el.prevMonth.classList.toggle('ddb_is-disabled', state.monthOff <= 0);
    el.weekdays.innerHTML = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => '<div class="ddb_cal-weekday">' + w + '</div>').join('');

    const daysInMonth = new Date(d.mBase.getFullYear(), d.mBase.getMonth() + 1, 0).getDate();
    const lead = (d.mBase.getDay() + 6) % 7;
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<div class="ddb_cal-day ddb_is-empty"></div>';
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(d.mBase.getFullYear(), d.mBase.getMonth(), day);
      const dis = dt <= d.now || dt.getDay() === 0;
      const isSel = state.day === day;
      cells += '<div class="ddb_cal-day' + (isSel ? ' ddb_is-selected' : dis ? ' ddb_is-disabled' : '') + '" data-action="' + (dis ? 'noop' : 'select-day') + '" data-id="' + day + '">' + day + '</div>';
    }
    el.calGrid.innerHTML = cells;

    el.timesGrid.innerHTML = CONFIG.slots.map(t => {
      const free = state.day !== null && slotFree(state.day, t, state.expert);
      const on = state.time === t;
      const disabled = state.day !== null && !free;
      return '<div class="ddb_time-chip' + (on ? ' ddb_is-selected' : '') + (disabled ? ' ddb_is-disabled' : '') + '" data-action="select-time" data-id="' + t + '">' + t + ' Uhr</div>';
    }).join('');
  }

  function renderStep3() {
    el.productList.innerHTML = CONFIG.products.map(p => {
      const on = state.prod.includes(p.id);
      return '<div class="ddb_prod-row" data-action="toggle-product" data-id="' + p.id + '">' +
        '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
        '<div class="ddb_prod-info"><div class="ddb_prod-name">' + escapeHtml(p.name) + '</div><div class="ddb_prod-desc">' + escapeHtml(p.desc) + '</div></div>' +
        '<div class="ddb_prod-price">' + fmtPrice(p.price) + '</div></div>';
    }).join('');
  }

  function renderStep4(d) {
    el.payList.innerHTML = CONFIG.payMethods.map(p => {
      const on = d.pay && d.pay.id === p.id;
      return '<div class="ddb_pay-row" data-action="select-pay" data-id="' + p.id + '">' +
        '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
        '<div class="ddb_pay-info"><div class="ddb_pay-label">' + escapeHtml(p.label) + '</div><div class="ddb_pay-note">' + escapeHtml(p.note) + '</div></div>' +
        '<div class="ddb_pay-mark">' + escapeHtml(p.mark) + '</div></div>';
    }).join('');
    renderConsent();

    const rows = d.selServices.map(s => '<div class="ddb_summary-row"><div class="ddb_summary-name">' + escapeHtml(s.name) + '</div><div class="ddb_summary-price">' + fmtPrice(s.price) + '</div></div>').join('');
    el.summaryMobile.innerHTML = rows +
      '<div class="ddb_summary-kv"><span>Termin</span><span>' + escapeHtml(d.whenLabel) + '</span></div>' +
      '<div class="ddb_summary-total"><div class="ddb_total-label">Gesamt</div><div class="ddb_total-serif">' + fmtPrice(d.total) + '</div></div>';
  }

  function renderConsent() {
    el.privacyBox.classList.toggle('ddb_is-checked', state.okPrivacy);
    el.termsBox.classList.toggle('ddb_is-checked', state.okTerms);
  }

  function sumExpertText(d) {
    if (d.conflict) {
      if (d.autoOn || d.manualAllSet) {
        const names = [...new Set(state.sel.map(id => {
          const xi = d.autoOn ? d.auto[id] : state.assign[id];
          const x = CONFIG.experts.find(e => e.id === xi);
          return x ? x.name : null;
        }).filter(Boolean))];
        return names.join(' + ');
      }
      return CONFIG.assignStrings.multiExperts;
    }
    return d.expert ? d.expert.name : '';
  }

  function renderSidebar(d) {
    const h = summaryHtml(d);
    el.summarySide.innerHTML = h.services;
    el.sidebarMeta.innerHTML = h.meta;
    el.sideTotal.textContent = fmtPrice(d.total);
    el.sheetServices.innerHTML = h.services;
    el.sheetMeta.innerHTML = h.meta;
    el.sheetTotal.textContent = fmtPrice(d.total);
    el.sheetBackdrop.classList.toggle('ddb_is-open', state.sheetOpen);
    el.sheet.classList.toggle('ddb_is-open', state.sheetOpen);
    el.footerChevron.classList.toggle('ddb_is-open', state.sheetOpen);
  }

  function summaryHtml(d) {
    const services = d.selServices.length === 0
      ? '<div class="ddb_sidebar-empty">Noch keine Leistung gewählt.</div>'
      : d.selServices.concat(d.selProds).map(s => '<div class="ddb_sidebar-row"><span>' + escapeHtml(s.name) + '</span><span>' + fmtPrice(s.price) + '</span></div>').join('');
    let meta = '<div class="ddb_sidebar-meta-row"><span>Expert:in</span><span>' + escapeHtml(sumExpertText(d)) + '</span></div>' +
      '<div class="ddb_sidebar-meta-row"><span>Termin</span><span>' + escapeHtml(d.whenLabel) + '</span></div>' +
      '<div class="ddb_sidebar-meta-row"><span>Dauer</span><span>' + fmtDur(d.totalDur) + '</span></div>';
    if (state.step === 4 && d.pay) meta += '<div class="ddb_sidebar-meta-row"><span>Zahlung</span><span>' + escapeHtml(d.pay.label) + '</span></div>';
    return { services, meta };
  }

  function renderFooter(d) {
    const ctaLabel = state.step === 4 ? (d.pay && d.pay.id !== 'onsite' ? 'Bezahlen & buchen' : 'Jetzt buchen') : 'Weiter';
    [el.nextBtn, el.nextBtnSide].forEach(btn => {
      btn.textContent = ctaLabel;
      btn.classList.toggle('ddb_is-ready', d.canNext);
      btn.disabled = !d.canNext;
    });
    el.sumLine.textContent = state.sel.length === 0
      ? 'Wähle mindestens eine Leistung'
      : state.sel.length + ' ' + (state.sel.length === 1 ? 'Leistung' : 'Leistungen') + (d.totalDur ? ' · ' + fmtDur(d.totalDur) : '');
    el.sumPrice.textContent = d.total > 0 ? fmtPrice(d.total) : '—';
  }

  /* ============================== 6. AKTIONEN ============================== */

  function toggleInArray(arr, id) { const i = arr.indexOf(id); if (i === -1) arr.push(id); else arr.splice(i, 1); }

  function handleAction(action, target) {
    const id = target.dataset.id;
    switch (action) {
      case 'noop': return;
      case 'back': state.sheetOpen = false; state.step = Math.max(0, state.step - 1); break;
      case 'next': {
        state.sheetOpen = false;
        const d = computeDerived();
        if (!d.canNext) return;
        if (state.step === 4) { state.done = true; state.code = bookingCode(); showDone(d); return; }
        state.step += 1;
        break;
      }
      case 'set-query': state.query = id; state.showAllCategories = false; break;
      case 'show-more-categories': state.showAllCategories = true; break;
      case 'hide-more-categories': state.showAllCategories = false; break;
      case 'clear-query': state.query = ''; el.search.value = ''; break;
      case 'toggle-sheet': state.sheetOpen = !state.sheetOpen; break;
      case 'close-sheet': state.sheetOpen = false; break;
      case 'toggle-service': toggleInArray(state.sel, id); state.day = null; state.time = null; state.autoSlotApplied = false; break;
      case 'toggle-product': toggleInArray(state.prod, id); break;
      case 'select-expert': state.expert = Number(id); state.day = null; state.time = null; state.autoSlotApplied = false; break;
      case 'select-auto': state.expert = 0; break;
      case 'assign-expert': state.expert = -1; state.assign[target.dataset.service] = Number(id); state.day = null; state.time = null; state.autoSlotApplied = false; break;
      case 'prev-month': if (state.monthOff > 0) { state.monthOff -= 1; state.day = null; state.time = null; } break;
      case 'next-month': if (state.monthOff < 2) { state.monthOff += 1; state.day = null; state.time = null; } break;
      case 'select-day': state.day = Number(id); state.time = null; state.autoSlotApplied = true; break;
      case 'select-time': if (state.day !== null && slotFree(state.day, id, state.expert)) { state.time = id; state.autoSlotApplied = true; } break;
      case 'apply-next-free': {
        const nf = findNextFree(state.expert);
        if (nf) { state.monthOff = nf.monthOff; state.day = nf.day; state.time = nf.t; state.autoSlotApplied = true; }
        break;
      }
      case 'select-pay': state.pay = id; break;
      case 'toggle-privacy': state.okPrivacy = !state.okPrivacy; break;
      case 'toggle-terms': state.okTerms = !state.okTerms; break;
      case 'restart':
        Object.assign(state, { step: 0, query: '', sel: [], prod: [], expert: 0, assign: {}, monthOff: 0, day: null, time: null, autoSlotApplied: false, pay: null, okPrivacy: false, okTerms: false, done: false, code: '', sheetOpen: false, showAllCategories: false });
        el.name.value = ''; el.email.value = ''; el.phone.value = ''; el.search.value = '';
        state.name = ''; state.email = ''; state.phone = '';
        el.done.classList.remove('ddb_is-visible');
        break;
      default: return;
    }
    render();
  }

  function showDone(d) {
    el.doneEmail.textContent = state.email;
    el.doneWhen.textContent = d.whenLabel;
    el.doneServices.textContent = (d.selServices.length === 1 ? d.selServices[0].name : d.selServices.length + ' Leistungen') + ' · ' + sumExpertText(d);
    el.doneCode.textContent = state.code;
    el.donePay.textContent = d.pay ? d.pay.label : '—';
    el.doneNote.textContent = d.pay ? d.pay.note : '';
    el.done.classList.add('ddb_is-visible');
  }

  ROOT.addEventListener('click', e => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    handleAction(target.dataset.action, target);
  });
  el.restartBtn.addEventListener('click', () => handleAction('restart', el.restartBtn));
  el.search.addEventListener('input', () => { state.query = el.search.value; render(); });
  el.name.addEventListener('input', () => { state.name = el.name.value; render(); });
  el.email.addEventListener('input', () => { state.email = el.email.value; render(); });
  el.phone.addEventListener('input', () => { state.phone = el.phone.value; });

  function acceptsPromotionPayload(detail) {
    const instance = detail && detail.instance ? String(detail.instance) : '';
    if (!instance || instance === String(ROOT.dataset.instance || '')) return true;
    return document.querySelectorAll('.duo-desk-booking[data-module="booking"]').length === 1;
  }

  function applyPromotionPrefill(prefill) {
    const ids = (prefill && prefill.service_ids ? prefill.service_ids : []).map(id => String(id));
    if (ids.length) {
      state.sel = ids;
      state.query = '';
      if (el.search) el.search.value = '';
      state.day = null;
      state.time = null;
      state.autoSlotApplied = false;
      state.step = 0;
    }
    render();
    ROOT.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.addEventListener('duoDeskBookingPrefill', event => {
    const detail = event.detail || {};
    if (!acceptsPromotionPayload(detail)) return;
    applyPromotionPrefill(detail.prefill || {});
  });

  /* ============================== 7. INIT ============================== */
  loadLiveData(ROOT, CONFIG).finally(render);
  }

  function initAll(scope) {
    const base = scope && scope.querySelectorAll ? scope : document;
    if (base.matches && base.matches('.duo-desk-booking[data-renderer="template"][data-skin="atelier"]')) initDuoDeskAtelierSkin(base);
    base.querySelectorAll('.duo-desk-booking[data-renderer="template"][data-skin="atelier"]').forEach(root => initDuoDeskAtelierSkin(root));
  }

  window.DuoDeskBookingSkinInit = window.DuoDeskBookingSkinInit || {};
  window.DuoDeskBookingSkinInit['atelier'] = initAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll(document));
  else initAll(document);
  document.addEventListener('duoDeskBookingTemplateMounted', event => {
    const root = event.detail && event.detail.root;
    if (root && root.matches && root.matches('.duo-desk-booking[data-renderer="template"][data-skin="atelier"]')) initDuoDeskAtelierSkin(root);
  });
})();
