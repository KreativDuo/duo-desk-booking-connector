/*
  BUCHUNGSWIDGET — VARIANTE "LILAC"
  ===================================
  Aufbau wie die anderen Varianten (siehe booking-widget-studio.js):
    1. CONFIG  – Marke, Texte, Stammdaten (Kategorien, Leistungen, Team, Zeiten)
    2. helpers – reine Funktionen (Preis/Dauer, Terminlogik)
    3. state   – Formularzustand inkl. gewählter Kategorie und Schritt
    4. render  – baut die aktive Schrittansicht + Seitenleiste neu auf
    5. Events  – zentrale Event-Delegation

  Anpassen: Werte in CONFIG ändern.
*/
(function () {
  'use strict';

  function initDuoDeskLilacSkin(ROOT) {
    if (!ROOT || ROOT.dataset.ddbSkinReady === '1') return;
    ROOT.dataset.ddbSkinReady = '1';

  /* ============================== 1. CONFIG ============================== */

  const CONFIG = {
    brandName: 'Studio Lumen',
    currency: '€',
    stepTitles: ['Leistung wählen', 'Wer soll es machen?', 'Wann passt es dir?', 'Passende Produkte', 'Buchung abschließen'],

    cats: [
      { id: 'beratung', name: 'Beratung' },
      { id: 'standard', name: 'Standard' },
      { id: 'intensiv', name: 'Intensiv' },
      { id: 'express', name: 'Express' },
      { id: 'online', name: 'Online' },
      { id: 'vorort', name: 'Vor Ort' },
      { id: 'pakete', name: 'Pakete' },
      { id: 'extras', name: 'Extras' },
    ],

    services: [
      { id: 'erst', cat: 'beratung', name: 'Erstgespräch', dur: 30, price: 0, pop: true },
      { id: 'beratung60', cat: 'beratung', name: 'Ausführliche Beratung', dur: 60, price: 65 },
      { id: 'analyse', cat: 'beratung', name: 'Analyse & Plan', dur: 45, price: 55 },
      { id: 'std', cat: 'standard', name: 'Standard-Termin', dur: 60, price: 65, pop: true },
      { id: 'folge', cat: 'standard', name: 'Folgetermin', dur: 45, price: 49 },
      { id: 'doppel', cat: 'standard', name: 'Doppel-Termin', dur: 120, price: 120 },
      { id: 'intensiv', cat: 'intensiv', name: 'Intensiv-Termin', dur: 90, price: 95, pop: true },
      { id: 'paket3', cat: 'intensiv', name: '3er-Paket Intensiv', dur: 90, price: 255 },
      { id: 'komplett', cat: 'intensiv', name: 'Komplettprogramm', dur: 150, price: 165 },
      { id: 'express', cat: 'express', name: 'Express-Termin', dur: 20, price: 29, pop: true },
      { id: 'mini', cat: 'express', name: 'Mini-Session', dur: 15, price: 19 },
      { id: 'lunch', cat: 'express', name: 'Lunch-Slot', dur: 30, price: 39 },
      { id: 'online45', cat: 'online', name: 'Online-Termin', dur: 45, price: 45 },
      { id: 'online90', cat: 'online', name: 'Online Intensiv', dur: 90, price: 79 },
      { id: 'ocheck', cat: 'online', name: 'Online-Check', dur: 20, price: 25 },
      { id: 'haus', cat: 'vorort', name: 'Vor-Ort-Besuch', dur: 60, price: 89 },
      { id: 'hausxl', cat: 'vorort', name: 'Vor Ort XL', dur: 120, price: 149 },
      { id: 'notfall', cat: 'vorort', name: 'Notfall-Termin', dur: 45, price: 119 },
      { id: 'abo', cat: 'pakete', name: 'Monats-Abo (4 Termine)', dur: 60, price: 199 },
      { id: 'duo', cat: 'pakete', name: 'Duo-Termin zu zweit', dur: 75, price: 110 },
      { id: 'jahr', cat: 'pakete', name: 'Jahres-Check', dur: 60, price: 75 },
      { id: 'addon', cat: 'extras', name: 'Zusatzmodul +15 Min', dur: 15, price: 15 },
      { id: 'doku', cat: 'extras', name: 'Ausführliche Dokumentation', dur: 10, price: 12 },
      { id: 'upgrade', cat: 'extras', name: 'Premium-Upgrade', dur: 10, price: 25 },
    ],

    experts: [
      { id: 0, name: 'Egal, wer Zeit hat', role: 'Schnellster freier Termin', rating: null, initials: '✦', tint: '#EDE6FB', fg: null },
      { id: 1, name: 'Alex Bergmann', role: 'Inhaber:in', rating: '4.9', initials: 'AB', tint: '#FBE6EF', fg: '#C2367E' },
      { id: 2, name: 'Sam Winter', role: 'Senior Expert:in', rating: '4.8', initials: 'SW', tint: '#E3EEFB', fg: '#2F6BC4' },
      { id: 3, name: 'Kim Novak', role: 'Expert:in', rating: '4.7', initials: 'KN', tint: '#E4F3E9', fg: '#2F8A57' },
    ],

    timeSections: [
      { label: 'Vormittag', slots: ['09:00', '09:45', '10:30', '11:15'] },
      { label: 'Nachmittag', slots: ['12:30', '13:15', '14:00', '15:30', '16:15'] },
      { label: 'Abend', slots: ['17:00', '17:45', '18:30'] },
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
  function catName(id) { const c = CONFIG.cats.find(c => c.id === id); return c ? c.name : ''; }
  function visibleCats() { return state.showAllCategories ? CONFIG.cats : (CONFIG.visibleCats || CONFIG.cats); }
  function moreCategoryText() { return CONFIG.hiddenCategoryCount ? '+ ' + CONFIG.hiddenCategoryCount + ' weitere' : ''; }
  function highlightMatch(text, q) {
    if (!q) return escapeHtml(text);
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return escapeHtml(text);
    return escapeHtml(text.slice(0, idx)) + '<mark class="ddb_hl">' + escapeHtml(text.slice(idx, idx + q.length)) + '</mark>' + escapeHtml(text.slice(idx + q.length));
  }

  function getDates() {
    const out = []; const now = new Date();
    for (let i = 1; out.length < 10; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (d.getDay() === 0) continue;
      out.push(d);
    }
    return out;
  }
  function slotFree(dateIdx, t, expertIdx) {
    return ((dateIdx * 7 + t.charCodeAt(0) + t.charCodeAt(3) * 3 + expertIdx * 2) % 5) !== 0 && !(dateIdx === 0 && t < '12');
  }
  function findNextFree(dates, expertIdx) {
    const flat = CONFIG.timeSections[0].slots.concat(CONFIG.timeSections[1].slots, CONFIG.timeSections[2].slots);
    for (let i = 0; i < dates.length; i++) for (const t of flat) if (slotFree(i, t, expertIdx)) return { dateIdx: i, time: t, date: dates[i] };
    return null;
  }
  function bookingCode() { return 'BK-' + String(Math.floor(1000 + Math.random() * 9000)); }
  function weekdayShort(d) { return d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''); }
  function dateShortLabel(d) { return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }); }

  /* ============================== 3. STATE ============================== */

  const state = {
    step: 0, cat: null, query: '', sel: [], prod: [], expert: 0, dateIdx: 0, time: null, autoSlotApplied: false,
    name: '', email: '', phone: '', pay: null, okPrivacy: false, okTerms: false,
    done: false, code: '', sheetOpen: false, showAllCategories: false,
  };
  const dates = getDates();

  /* ============================== 4. DOM REFERENCES ============================== */

  const el = {
    done: ROOT.querySelector('#' + 'ddbDone'),
    back: ROOT.querySelector('#' + 'ddbBack'),
    stepTitle: ROOT.querySelector('#' + 'ddbStepTitle'),
    stepBadge: ROOT.querySelector('#' + 'ddbStepBadge'),
    progressFill: ROOT.querySelector('#' + 'ddbProgressFill'),
    steps: [0, 1, 2, 3, 4].map(i => ROOT.querySelector('#' + 'ddbStep' + i)),
    catsBlock: ROOT.querySelector('#' + 'ddbCatsBlock'),
    servicesBlock: ROOT.querySelector('#' + 'ddbServicesBlock'),
    popularStrip: ROOT.querySelector('#' + 'ddbPopularStrip'),
    catGrid: ROOT.querySelector('#' + 'ddbCatGrid'),
    catServiceList: ROOT.querySelector('#' + 'ddbCatServiceList'),
    search: ROOT.querySelector('#' + 'ddbSearch'),
    searchClear: ROOT.querySelector('#' + 'ddbSearchClear'),
    searchResults: ROOT.querySelector('#' + 'ddbSearchResults'),
    searchList: ROOT.querySelector('#' + 'ddbSearchList'),
    noResults: ROOT.querySelector('#' + 'ddbNoResults'),
    expertList: ROOT.querySelector('#' + 'ddbExpertList'),
    nextFreeValue: ROOT.querySelector('#' + 'ddbNextFreeValue'),
    dateStrip: ROOT.querySelector('#' + 'ddbDateStrip'),
    timeSections: ROOT.querySelector('#' + 'ddbTimeSections'),
    productGrid: ROOT.querySelector('#' + 'ddbProductGrid'),
    payList: ROOT.querySelector('#' + 'ddbPayList'),
    privacyBox: ROOT.querySelector('#' + 'ddbPrivacyBox'),
    termsBox: ROOT.querySelector('#' + 'ddbTermsBox'),
    summaryMobile: ROOT.querySelector('#' + 'ddbSummaryMobile'),
    summarySide: ROOT.querySelector('#' + 'ddbSummarySide'),
    sidebarMeta: ROOT.querySelector('#' + 'ddbSidebarMeta'),
    sideTotal: ROOT.querySelector('#' + 'ddbSideTotal'),
    sumLine: ROOT.querySelector('#' + 'ddbSumLine'),
    sumSub: ROOT.querySelector('#' + 'ddbSumSub'),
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
    doneTotal: ROOT.querySelector('#' + 'ddbDoneTotal'),
    doneNote: ROOT.querySelector('#' + 'ddbDoneNote'),
    restartBtn: ROOT.querySelector('#' + 'ddbRestartBtn'),
  };

  function ensureNextFreeSelection() {
    if (state.step !== 2 || state.autoSlotApplied || state.time) return;
    const nf = findNextFree(dates, state.expert);
    if (!nf) return;
    state.dateIdx = nf.dateIdx;
    state.time = nf.time;
    state.autoSlotApplied = true;
  }
  /* ============================== 5. RENDER ============================== */

  function computeDerived() {
    const q = state.query.trim().toLowerCase();
    const filtered = q ? CONFIG.services.filter(s => (s.name + ' ' + catName(s.cat)).toLowerCase().includes(q)) : [];
    const selServices = CONFIG.services.filter(s => state.sel.includes(s.id));
    const selProds = CONFIG.products.filter(p => state.prod.includes(p.id));
    const total = selServices.reduce((x, s) => x + s.price, 0) + selProds.reduce((x, p) => x + p.price, 0);
    const totalDur = selServices.reduce((x, s) => x + s.dur, 0);
    const pay = CONFIG.payMethods.find(p => p.id === state.pay) || null;
    const canNext = state.step === 0 ? state.sel.length > 0
      : state.step === 2 ? !!state.time
      : state.step === 4 ? (state.name.trim().length > 1 && state.email.includes('@') && state.okPrivacy && state.okTerms)
      : true;
    const dateObj = dates[state.dateIdx];
    const whenLabel = dateObj ? dateShortLabel(dateObj) + (state.time ? ', ' + state.time + ' Uhr' : '') : '';
    const expert = CONFIG.experts.find(e => e.id === state.expert) || null;
    return { q, filtered, selServices, selProds, total, totalDur, pay, canNext, dateObj, whenLabel, expert };
  }

  function render() {
    ensureNextFreeSelection();
    const d = computeDerived();
    renderHeader(d);
    el.steps.forEach((s, i) => { s.hidden = i !== state.step; });
    if (state.step === 0) renderStep0(d);
    if (state.step === 1) renderStep1();
    if (state.step === 2) renderStep2(d);
    if (state.step === 3) renderStep3();
    if (state.step === 4) renderStep4(d);
    renderSidebar(d);
    renderFooter(d);
    renderSheet(d);
  }

  function renderHeader(d) {
    el.back.hidden = !(state.step > 0 || state.cat !== null);
    el.stepTitle.textContent = CONFIG.stepTitles[state.step];
    el.stepBadge.textContent = (state.step + 1) + ' / 5';
    el.progressFill.style.width = ((state.step + 1) / 5 * 100) + '%';
  }

  function renderStep0(d) {
    const searching = !!d.q;
    el.searchClear.hidden = !searching;
    el.searchResults.hidden = !searching;
    if (searching) {
      el.catsBlock.hidden = true;
      el.servicesBlock.hidden = true;
      el.searchList.innerHTML = d.filtered.map(s => {
        const on = state.sel.includes(s.id);
        return '<div class="ddb_svc-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
          '<div class="ddb_svc-info"><div class="ddb_svc-name">' + escapeHtml(s.name) + '</div><div class="ddb_svc-meta">' + s.dur + ' Min · ' + fmtPrice(s.price) + '</div></div>' +
          '<div class="ddb_check-round' + (on ? ' ddb_is-checked' : '') + '"></div></div>';
      }).join('');
      el.noResults.hidden = d.filtered.length !== 0;
      return;
    }
    const showCats = state.cat === null;
    el.catsBlock.hidden = !showCats;
    el.servicesBlock.hidden = showCats;
    if (showCats) {
      el.popularStrip.innerHTML = CONFIG.services.filter(s => s.pop).map(s => {
        const on = state.sel.includes(s.id);
        return '<div class="ddb_hero-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
          '<div class="ddb_hero-top"><div class="ddb_hero-tag">★ Beliebt</div><div class="ddb_check-round' + (on ? ' ddb_is-checked' : '') + '"></div></div>' +
          '<div class="ddb_hero-name">' + escapeHtml(s.name) + '</div>' +
          '<div class="ddb_hero-meta">' + s.dur + ' Min · ' + fmtPrice(s.price) + '</div></div>';
      }).join('');
      el.catGrid.innerHTML = visibleCats().map(c => {
        const n = c.count || CONFIG.services.filter(s => s.cat === c.id).length;
        return '<div class="ddb_cat-tile" data-action="select-cat" data-id="' + c.id + '">' +
          '<div class="ddb_cat-icon">' + c.name[0] + '</div>' +
          '<div class="ddb_cat-name">' + escapeHtml(c.name) + '</div><div class="ddb_cat-count">' + n + ' Leistungen</div></div>';
      }).join('') + (CONFIG.hiddenCategoryCount ? (state.showAllCategories ? '<div class="ddb_cat-tile ddb_cat-tile-more" data-action="hide-more-categories"><div class="ddb_cat-icon">←</div><div class="ddb_cat-name">Top Kategorien</div><div class="ddb_cat-count">kompakte Ansicht</div></div>' : '<div class="ddb_cat-tile ddb_cat-tile-more" data-action="show-more-categories"><div class="ddb_cat-icon">+</div><div class="ddb_cat-name">' + escapeHtml(moreCategoryText()) + '</div><div class="ddb_cat-count">alle anzeigen</div></div>') : '');
    } else {
      el.catServiceList.innerHTML = CONFIG.services.filter(s => s.cat === state.cat).map(s => {
        const on = state.sel.includes(s.id);
        return '<div class="ddb_svc-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
          '<div class="ddb_svc-info"><div class="ddb_svc-name">' + escapeHtml(s.name) + '</div><div class="ddb_svc-meta">' + s.dur + ' Min · ' + fmtPrice(s.price) + '</div></div>' +
          '<div class="ddb_check-round' + (on ? ' ddb_is-checked' : '') + '"></div></div>';
      }).join('');
    }
  }

  function renderStep1() {
    el.expertList.innerHTML = CONFIG.experts.map(e => {
      const on = state.expert === e.id;
      return '<div class="ddb_expert-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-expert" data-id="' + e.id + '">' +
        '<div class="ddb_expert-avatar" style="background:' + e.tint + ';color:' + (e.fg || 'var(--ddb-accent)') + '">' + e.initials + '</div>' +
        '<div class="ddb_expert-info"><div class="ddb_expert-name">' + escapeHtml(e.name) + '</div><div class="ddb_expert-role">' + escapeHtml(e.role) + '</div></div>' +
        (e.rating ? '<div class="ddb_expert-rating">★ ' + e.rating + '</div>' : '') +
        '<div class="ddb_radio' + (on ? ' ddb_is-selected' : '') + '"><div class="ddb_radio-dot"></div></div></div>';
    }).join('');
  }

  function renderStep2(d) {
    const nf = findNextFree(dates, state.expert);
    el.nextFreeValue.textContent = nf ? (dateShortLabel(nf.date) + ', ' + nf.time + ' Uhr') : '—';

    el.dateStrip.innerHTML = dates.map((date, i) => {
      const on = state.dateIdx === i;
      return '<div class="ddb_date-chip' + (on ? ' ddb_is-selected' : '') + '" data-action="select-date" data-id="' + i + '">' +
        '<div class="ddb_date-wd">' + weekdayShort(date) + '</div><div class="ddb_date-day">' + date.getDate() + '</div></div>';
    }).join('');

    el.timeSections.innerHTML = CONFIG.timeSections.map(sec => {
      const slots = sec.slots.map(t => {
        const free = slotFree(state.dateIdx, t, state.expert);
        const on = state.time === t;
        return '<div class="ddb_time-chip' + (on ? ' ddb_is-selected' : '') + (!free ? ' ddb_is-disabled' : '') + '" data-action="' + (free ? 'select-time' : 'noop') + '" data-id="' + t + '">' + t + '</div>';
      }).join('');
      return '<div class="ddb_time-section-label">' + sec.label + '</div><div class="ddb_time-grid">' + slots + '</div>';
    }).join('');
  }

  function renderStep3() {
    el.productGrid.innerHTML = CONFIG.products.map(p => {
      const on = state.prod.includes(p.id);
      return '<div class="ddb_prod-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-product" data-id="' + p.id + '">' +
        '<div class="ddb_prod-top"><div class="ddb_prod-icon">' + p.name[0] + '</div><div class="ddb_check-round' + (on ? ' ddb_is-checked' : '') + '"></div></div>' +
        '<div class="ddb_prod-name">' + escapeHtml(p.name) + '</div>' +
        '<div class="ddb_prod-desc">' + escapeHtml(p.desc) + '</div>' +
        '<div class="ddb_prod-price">' + fmtPrice(p.price) + '</div></div>';
    }).join('');
  }

  function renderStep4(d) {
    el.payList.innerHTML = CONFIG.payMethods.map(p => {
      const on = d.pay && d.pay.id === p.id;
      return '<div class="ddb_pay-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-pay" data-id="' + p.id + '">' +
        '<div class="ddb_pay-mark">' + escapeHtml(p.mark) + '</div>' +
        '<div class="ddb_pay-info"><div class="ddb_pay-label">' + escapeHtml(p.label) + '</div><div class="ddb_pay-note">' + escapeHtml(p.note) + '</div></div>' +
        '<div class="ddb_radio' + (on ? ' ddb_is-selected' : '') + '"><div class="ddb_radio-dot"></div></div></div>';
    }).join('');
    renderConsent();

    const rows = d.selServices.map(s => '<div class="ddb_summary-row"><div>' + escapeHtml(s.name) + '</div><div>' + fmtPrice(s.price) + '</div></div>').join('');
    el.summaryMobile.innerHTML = rows +
      '<div class="ddb_summary-kv"><span>Termin</span><span>' + escapeHtml(d.whenLabel) + '</span></div>' +
      '<div class="ddb_summary-divider-sm"></div>' +
      '<div class="ddb_summary-total"><div>Gesamt</div><div class="ddb_total-value">' + fmtPrice(d.total) + '</div></div>';
  }

  function renderConsent() {
    el.privacyBox.classList.toggle('ddb_is-checked', state.okPrivacy);
    el.termsBox.classList.toggle('ddb_is-checked', state.okTerms);
  }

  function summaryHtml(d) {
    const services = d.selServices.length === 0
      ? '<div class="ddb_sidebar-empty">Noch keine Leistung gewählt.</div>'
      : d.selServices.concat(d.selProds).map(s => '<div class="ddb_sidebar-row"><span>' + escapeHtml(s.name) + '</span><span>' + fmtPrice(s.price) + '</span></div>').join('');
    let meta = '<div class="ddb_sidebar-meta-row"><span>Expert:in</span><span>' + escapeHtml(d.expert ? d.expert.name : '') + '</span></div>' +
      '<div class="ddb_sidebar-meta-row"><span>Termin</span><span>' + escapeHtml(d.whenLabel) + '</span></div>' +
      '<div class="ddb_sidebar-meta-row"><span>Dauer</span><span>' + fmtDur(d.totalDur) + '</span></div>';
    if (state.step === 4 && d.pay) meta += '<div class="ddb_sidebar-meta-row"><span>Zahlung</span><span>' + escapeHtml(d.pay.label) + '</span></div>';
    return { services, meta };
  }

  function renderSidebar(d) {
    const h = summaryHtml(d);
    el.summarySide.innerHTML = h.services;
    el.sidebarMeta.innerHTML = h.meta;
    el.sideTotal.textContent = fmtPrice(d.total);
  }

  function renderSheet(d) {
    const h = summaryHtml(d);
    el.sheetServices.innerHTML = h.services;
    el.sheetMeta.innerHTML = h.meta;
    el.sheetTotal.textContent = fmtPrice(d.total);
    el.sheetBackdrop.classList.toggle('ddb_is-open', state.sheetOpen);
    el.sheet.classList.toggle('ddb_is-open', state.sheetOpen);
    el.footerChevron.classList.toggle('ddb_is-open', state.sheetOpen);
  }

  function renderFooter(d) {
    const ctaLabel = state.step === 4 ? (d.pay && d.pay.id !== 'onsite' ? 'Bezahlen & buchen' : 'Jetzt buchen') : 'Weiter';
    [el.nextBtn, el.nextBtnSide].forEach(btn => {
      btn.textContent = ctaLabel;
      btn.classList.toggle('ddb_is-ready', d.canNext);
      btn.disabled = !d.canNext;
    });
    el.sumLine.textContent = state.sel.length === 0 ? 'Noch nichts gewählt' : state.sel.length + ' ' + (state.sel.length === 1 ? 'Leistung' : 'Leistungen') + ' · ' + fmtPrice(d.total);
    el.sumSub.textContent = state.step >= 2 && state.time ? d.whenLabel : (d.totalDur > 0 ? fmtDur(d.totalDur) : 'Wähle mindestens eine Leistung');
  }

  /* ============================== 6. AKTIONEN ============================== */

  function toggleInArray(arr, id) { const i = arr.indexOf(id); if (i === -1) arr.push(id); else arr.splice(i, 1); }

  function handleAction(action, target) {
    const id = target.dataset.id;
    switch (action) {
      case 'noop': return;
      case 'back':
        state.sheetOpen = false;
        if (state.step === 0 && state.cat !== null) { state.cat = null; break; }
        state.step = Math.max(0, state.step - 1);
        break;
      case 'next': {
        state.sheetOpen = false;
        const d = computeDerived();
        if (!d.canNext) return;
        if (state.step === 4) { state.done = true; state.code = bookingCode(); showDone(d); return; }
        state.step += 1;
        break;
      }
      case 'select-cat': state.cat = id; state.showAllCategories = false; break;
      case 'show-more-categories': state.showAllCategories = true; break;
      case 'hide-more-categories': state.showAllCategories = false; break;
      case 'clear-cat': state.cat = null; break;
      case 'clear-query': state.query = ''; el.search.value = ''; break;
      case 'toggle-service': toggleInArray(state.sel, id); state.time = null; state.autoSlotApplied = false; break;
      case 'toggle-product': toggleInArray(state.prod, id); break;
      case 'select-expert': state.expert = Number(id); state.time = null; state.autoSlotApplied = false; break;
      case 'select-date': state.dateIdx = Number(id); state.time = null; state.autoSlotApplied = true; break;
      case 'select-time': state.time = id; state.autoSlotApplied = true; break;
      case 'apply-next-free': {
        const nf = findNextFree(dates, state.expert);
        if (nf) { state.dateIdx = nf.dateIdx; state.time = nf.time; state.autoSlotApplied = true; }
        break;
      }
      case 'toggle-sheet': state.sheetOpen = !state.sheetOpen; break;
      case 'close-sheet': state.sheetOpen = false; break;
      case 'select-pay': state.pay = id; break;
      case 'toggle-privacy': state.okPrivacy = !state.okPrivacy; break;
      case 'toggle-terms': state.okTerms = !state.okTerms; break;
      case 'restart':
        Object.assign(state, { step: 0, cat: null, query: '', sel: [], prod: [], expert: 0, dateIdx: 0, time: null, autoSlotApplied: false, pay: null, okPrivacy: false, okTerms: false, done: false, code: '', sheetOpen: false, showAllCategories: false });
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
    el.doneServices.textContent = (d.selServices.length === 1 ? d.selServices[0].name : d.selServices.length + ' Leistungen') + ' · ' + (d.expert ? d.expert.name : '');
    el.doneCode.textContent = state.code;
    el.donePay.textContent = d.pay ? d.pay.label : '—';
    el.doneTotal.textContent = fmtPrice(d.total);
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
      state.cat = null;
      state.query = '';
      if (el.search) el.search.value = '';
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
    if (base.matches && base.matches('.duo-desk-booking[data-renderer="template"][data-skin="lilac"]')) initDuoDeskLilacSkin(base);
    base.querySelectorAll('.duo-desk-booking[data-renderer="template"][data-skin="lilac"]').forEach(root => initDuoDeskLilacSkin(root));
  }

  window.DuoDeskBookingSkinInit = window.DuoDeskBookingSkinInit || {};
  window.DuoDeskBookingSkinInit['lilac'] = initAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll(document));
  else initAll(document);
  document.addEventListener('duoDeskBookingTemplateMounted', event => {
    const root = event.detail && event.detail.root;
    if (root && root.matches && root.matches('.duo-desk-booking[data-renderer="template"][data-skin="lilac"]')) initDuoDeskLilacSkin(root);
  });
})();
