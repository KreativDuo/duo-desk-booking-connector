/*
  BUCHUNGSWIDGET — VARIANTE "NOIR"
  =================================
  Struktur wie booking-widget-studio.js:
    1. CONFIG  – Marke, Texte, Stammdaten
    2. helpers – reine Funktionen
    3. state   – Formularzustand inkl. aktuellem Schritt (state.step 0..4)
    4. render  – baut die aktive Schrittansicht + die Seitenleiste neu auf
    5. Events  – zentrale Event-Delegation, keine inline-Handler

  Anpassen: Werte in CONFIG ändern.
*/
(function () {
  'use strict';

  function initDuoDeskNoirSkin(ROOT) {
    if (!ROOT || ROOT.dataset.ddbSkinReady === '1') return;
    ROOT.dataset.ddbSkinReady = '1';

  /* ============================== 1. CONFIG ============================== */

  const CONFIG = {
    brandName: 'Maison Noir',
    currency: '€',

    stepTitles: [
      'Wählen Sie Ihr Paket.',
      'Ihre Expertin, Ihr Experte.',
      'Wann dürfen wir Sie erwarten?',
      'Etwas für zu Hause?',
      'Ihre Reservierung.',
    ],

    rituals: [
      { id: 'pak1', tag: 'Signature', name: 'Das Komplettpaket', desc: 'Unsere meistgebuchte Kombination — alle Kernleistungen in einem Termin, in Ruhe und ohne Aufpreis fürs Drumherum.', dur: 135, price: 129 },
      { id: 'pak2', tag: 'Intensiv', name: 'Das Intensivprogramm', desc: 'Ausführliche Bestandsaufnahme, Behandlung und Abschlussgespräch — für alles, was mehr Zeit verdient.', dur: 210, price: 249 },
      { id: 'pak3', tag: 'Express', name: 'Der kleine Auftritt', desc: 'Das Wichtigste in unter einer Stunde — ideal zwischen zwei Terminen.', dur: 55, price: 79 },
    ],
    singles: [
      { id: 'erst', name: 'Erstgespräch', dur: 30, price: 0 },
      { id: 'std', name: 'Standard-Termin', dur: 60, price: 65 },
      { id: 'folge', name: 'Folgetermin', dur: 45, price: 49 },
      { id: 'express', name: 'Express-Termin', dur: 20, price: 29 },
      { id: 'online', name: 'Online-Termin', dur: 45, price: 45 },
      { id: 'analyse', name: 'Analyse & Plan', dur: 45, price: 55 },
      { id: 'duo', name: 'Duo-Termin zu zweit', dur: 75, price: 110 },
      { id: 'haus', name: 'Vor-Ort-Besuch', dur: 60, price: 89 },
      { id: 'addon', name: 'Zusatzmodul +15 Min', dur: 15, price: 15 },
    ],
    experts: [
      { id: 0, name: 'Alex Bergmann', role: 'Direktion', rating: '4.9', initials: 'AB' },
      { id: 1, name: 'Sam Winter', role: 'Senior Expert:in', rating: '4.8', initials: 'SW' },
      { id: 2, name: 'Kim Novak', role: 'Expert:in', rating: '4.7', initials: 'KN' },
      { id: 3, name: 'Luca Brandt', role: 'Expert:in', rating: '4.9', initials: 'LB' },
    ],
    slots: ['10:00', '11:30', '13:00', '15:00', '16:30', '18:00'],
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
  function allServices() { return CONFIG.rituals.concat(CONFIG.singles); }
  function highlightMatch(text, q) {
    if (!q) return escapeHtml(text);
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return escapeHtml(text);
    return escapeHtml(text.slice(0, idx)) + '<mark class="ddb_hl">' + escapeHtml(text.slice(idx, idx + q.length)) + '</mark>' + escapeHtml(text.slice(idx + q.length));
  }

  // Salon geschlossen So + Mo. Liefert die nächsten 5 Öffnungstage.
  function getDays() {
    const out = []; const now = new Date();
    for (let i = 1; out.length < 5; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (dt.getDay() === 0 || dt.getDay() === 1) continue;
      out.push(dt);
    }
    return out;
  }
  function daySlots(dayIdx, expertIdx) {
    return CONFIG.slots.filter((t, i) => ((dayIdx * 5 + expertIdx * 3 + i * 2) % 7) > 2);
  }
  function findNextFree(days, expertIdx) {
    for (let i = 0; i < days.length; i++) {
      const slots = daySlots(i, expertIdx);
      if (slots.length) return { dayIdx: i, time: slots[0], date: days[i] };
    }
    return null;
  }
  function bookingCode() { return 'BK-' + String(Math.floor(1000 + Math.random() * 9000)); }
  function dateShort(d) { return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function dayLong(d) { return d.toLocaleDateString('de-DE', { weekday: 'long' }); }
  function dayLongSub(d) { return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }); }

  /* ============================== 3. STATE ============================== */

  const state = {
    step: 0, query: '', sel: [], prod: [], expert: 0, dayIdx: null, time: null, autoSlotApplied: false,
    name: '', email: '', phone: '', pay: null, okPrivacy: false, okTerms: false,
    done: false, code: '', sheetOpen: false,
  };
  const days = getDays();

  /* ============================== 4. DOM REFERENCES ============================== */

  const el = {
    booking: ROOT.querySelector('#' + 'ddbBooking'),
    done: ROOT.querySelector('#' + 'ddbDone'),
    back: ROOT.querySelector('#' + 'ddbBack'),
    brand: ROOT.querySelector('#' + 'ddbBrand'),
    progressFill: ROOT.querySelector('#' + 'ddbProgressFill'),
    stepTitle: ROOT.querySelector('#' + 'ddbStepTitle'),
    steps: [0, 1, 2, 3, 4].map(i => ROOT.querySelector('#' + 'ddbStep' + i)),
    search: ROOT.querySelector('#' + 'ddbSearch'),
    searchClear: ROOT.querySelector('#' + 'ddbSearchClear'),
    browseBlock: ROOT.querySelector('#' + 'ddbBrowseBlock'),
    searchResults: ROOT.querySelector('#' + 'ddbSearchResults'),
    searchList: ROOT.querySelector('#' + 'ddbSearchList'),
    noResults: ROOT.querySelector('#' + 'ddbNoResults'),
    packGrid: ROOT.querySelector('#' + 'ddbPackGrid'),
    singlesList: ROOT.querySelector('#' + 'ddbSinglesList'),
    expertGrid: ROOT.querySelector('#' + 'ddbExpertGrid'),
    availNote: ROOT.querySelector('#' + 'ddbAvailNote'),
    nextFreeValue: ROOT.querySelector('#' + 'ddbNextFreeValue'),
    dayRows: ROOT.querySelector('#' + 'ddbDayRows'),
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
    const nf = findNextFree(days, state.expert);
    if (!nf) return;
    state.dayIdx = nf.dayIdx;
    state.time = nf.time;
    state.autoSlotApplied = true;
  }
  /* ============================== 5. RENDER ============================== */

  function computeDerived() {
    const q = state.query.trim().toLowerCase();
    const filtered = q ? allServices().filter(s => s.name.toLowerCase().includes(q)) : [];
    const selServices = allServices().filter(s => state.sel.includes(s.id));
    const selProds = CONFIG.products.filter(p => state.prod.includes(p.id));
    const total = selServices.reduce((x, s) => x + s.price, 0) + selProds.reduce((x, p) => x + p.price, 0);
    const totalDur = selServices.reduce((x, s) => x + s.dur, 0);
    const pay = CONFIG.payMethods.find(p => p.id === state.pay) || null;
    const canNext = state.step === 0 ? state.sel.length > 0
      : state.step === 2 ? (state.dayIdx !== null && !!state.time)
      : state.step === 4 ? (state.name.trim().length > 1 && state.email.includes('@') && state.okPrivacy && state.okTerms)
      : true;
    const dateObj = state.dayIdx !== null ? days[state.dayIdx] : null;
    const whenLabel = dateObj ? dateShort(dateObj) + (state.time ? ', ' + state.time + ' Uhr' : '') : '';
    const expert = CONFIG.experts[state.expert] || null;
    return { q, filtered, selServices, selProds, total, totalDur, pay, canNext, dateObj, whenLabel, expert };
  }

  function render() {
    ensureNextFreeSelection();
    const d = computeDerived();
    renderHeader(d);
    renderStepVisibility();
    if (state.step === 0) renderStep0(d);
    if (state.step === 1) renderStep1();
    if (state.step === 2) renderStep2(d);
    if (state.step === 3) renderStep3();
    if (state.step === 4) renderStep4(d);
    renderSidebar(d);
    renderFooter(d);
  }

  function renderHeader(d) {
    el.back.hidden = state.step === 0;
    el.brand.hidden = state.step !== 0;
    el.progressFill.style.setProperty('--ddb-progress', ((state.step + 1) / 5 * 100) + '%');
    el.progressFill.style.width = ((state.step + 1) / 5 * 100) + '%';
    el.stepTitle.textContent = CONFIG.stepTitles[state.step];
  }

  function renderStepVisibility() {
    el.steps.forEach((s, i) => { s.hidden = i !== state.step; });
  }

  function renderStep0(d) {
    const searching = !!d.q;
    el.searchClear.hidden = !searching;
    el.searchResults.hidden = !searching;
    el.browseBlock.hidden = searching;
    if (searching) {
      el.searchList.innerHTML = d.filtered.map(s => {
        const on = state.sel.includes(s.id);
        return '<div class="ddb_single-row' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
          '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
          '<div class="ddb_single-info"><div class="ddb_single-name">' + highlightMatch(s.name, d.q) + '</div><div class="ddb_single-dur">' + s.dur + ' Min</div></div>' +
          '<div class="ddb_single-price">' + fmtPrice(s.price) + '</div>' +
          '</div>';
      }).join('');
      el.noResults.hidden = d.filtered.length !== 0;
      return;
    }
    el.packGrid.innerHTML = CONFIG.rituals.map(r => {
      const on = state.sel.includes(r.id);
      return '<div class="ddb_pack-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + r.id + '">' +
        '<div class="ddb_pack-top"><div class="ddb_gold-tag">' + escapeHtml(r.tag) + '</div><div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div></div>' +
        '<div class="ddb_pack-name">' + escapeHtml(r.name) + '</div>' +
        '<div class="ddb_pack-desc">' + escapeHtml(r.desc) + '</div>' +
        '<div class="ddb_pack-foot"><div class="ddb_pack-price">' + fmtPrice(r.price) + '</div><div class="ddb_pack-dur">' + fmtDur(r.dur) + '</div></div>' +
        '</div>';
    }).join('');

    el.singlesList.innerHTML = CONFIG.singles.map(s => {
      const on = state.sel.includes(s.id);
      return '<div class="ddb_single-row" data-action="toggle-service" data-id="' + s.id + '">' +
        '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
        '<div class="ddb_single-info"><div class="ddb_single-name">' + escapeHtml(s.name) + '</div><div class="ddb_single-dur">' + s.dur + ' Min</div></div>' +
        '<div class="ddb_single-price">' + fmtPrice(s.price) + '</div>' +
        '</div>';
    }).join('');
  }

  function renderStep1() {
    el.expertGrid.innerHTML = CONFIG.experts.map(e => {
      const on = state.expert === e.id;
      return '<div class="ddb_expert-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-expert" data-id="' + e.id + '">' +
        '<div class="ddb_expert-avatar">' + e.initials + '</div>' +
        '<div class="ddb_expert-name">' + escapeHtml(e.name) + '</div>' +
        '<div class="ddb_expert-role">' + escapeHtml(e.role) + '</div>' +
        (e.rating ? '<div class="ddb_expert-rating">★ ' + e.rating + '</div>' : '') +
        '</div>';
    }).join('');
  }

  function renderStep2(d) {
    const expertName = d.expert ? d.expert.name : '';
    el.availNote.innerHTML = 'Verfügbarkeit von <span class="ddb_gold-text">' + escapeHtml(expertName) + '</span> in den nächsten Tagen:';
    const nf = findNextFree(days, state.expert);
    el.nextFreeValue.textContent = nf ? (dateShort(nf.date) + ', ' + nf.time + ' Uhr') : '—';

    el.dayRows.innerHTML = days.map((date, i) => {
      const slots = daySlots(i, state.expert);
      const slotsHtml = slots.length
        ? slots.map(t => {
            const on = state.dayIdx === i && state.time === t;
            return '<div class="ddb_slot-chip' + (on ? ' ddb_is-selected' : '') + '" data-action="select-time" data-day="' + i + '" data-id="' + t + '">' + t + '</div>';
          }).join('')
        : '<div class="ddb_day-empty">Ausgebucht</div>';
      return '<div><div class="ddb_day-head"><div class="ddb_day-label">' + dayLong(date) + '</div><div class="ddb_day-sub">' + dayLongSub(date) + '</div></div>' +
        '<div class="ddb_day-slots">' + slotsHtml + '</div></div>';
    }).join('');
  }

  function renderStep3() {
    el.productGrid.innerHTML = CONFIG.products.map(p => {
      const on = state.prod.includes(p.id);
      return '<div class="ddb_prod-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-product" data-id="' + p.id + '">' +
        '<div class="ddb_prod-top"><div class="ddb_prod-price">' + fmtPrice(p.price) + '</div><div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div></div>' +
        '<div class="ddb_prod-name">' + escapeHtml(p.name) + '</div>' +
        '<div class="ddb_prod-desc">' + escapeHtml(p.desc) + '</div>' +
        '</div>';
    }).join('');
  }

  function renderStep4(d) {
    el.payList.innerHTML = CONFIG.payMethods.map(p => {
      const on = d.pay && d.pay.id === p.id;
      return '<div class="ddb_pay-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-pay" data-id="' + p.id + '">' +
        '<div class="ddb_pay-mark">' + escapeHtml(p.mark) + '</div>' +
        '<div class="ddb_pay-info"><div class="ddb_pay-label">' + escapeHtml(p.label) + '</div><div class="ddb_pay-note">' + escapeHtml(p.note) + '</div></div>' +
        '<div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div>' +
        '</div>';
    }).join('');
    renderConsent();

    const rows = d.selServices.map(s => '<div class="ddb_summary-row"><div>' + escapeHtml(s.name) + '</div><div class="ddb_gold-text">' + fmtPrice(s.price) + '</div></div>').join('');
    el.summaryMobile.innerHTML = rows +
      '<div class="ddb_summary-divider-sm"></div>' +
      '<div class="ddb_summary-kv"><span>Termin</span><span>' + escapeHtml(d.whenLabel) + '</span></div>' +
      '<div class="ddb_summary-kv"><span>Expert:in</span><span>' + escapeHtml(d.expert ? d.expert.name : '') + '</span></div>' +
      '<div class="ddb_summary-divider-sm"></div>' +
      '<div class="ddb_summary-total"><div class="ddb_gold-tag">Gesamt</div><div class="ddb_total-gold">' + fmtPrice(d.total) + '</div></div>';
  }

  function renderConsent() {
    el.privacyBox.classList.toggle('ddb_is-checked', state.okPrivacy);
    el.termsBox.classList.toggle('ddb_is-checked', state.okTerms);
  }

  function renderSidebar(d) {
    if (d.selServices.length === 0) {
      el.summarySide.innerHTML = '<div class="ddb_sidebar-empty">Noch keine Leistung gewählt.</div>';
    } else {
      el.summarySide.innerHTML = d.selServices.concat(d.selProds).map(s =>
        '<div class="ddb_sidebar-meta-row"><span>' + escapeHtml(s.name) + '</span><span class="ddb_gold-text">' + fmtPrice(s.price) + '</span></div>'
      ).join('');
    }
    let meta = '<div class="ddb_sidebar-meta-row"><span>Expert:in</span><span>' + escapeHtml(d.expert ? d.expert.name : '') + '</span></div>' +
      '<div class="ddb_sidebar-meta-row"><span>Termin</span><span>' + escapeHtml(d.whenLabel) + '</span></div>' +
      '<div class="ddb_sidebar-meta-row"><span>Dauer</span><span>' + fmtDur(d.totalDur) + '</span></div>';
    if (state.step === 4 && d.pay) meta += '<div class="ddb_sidebar-meta-row"><span>Zahlung</span><span>' + escapeHtml(d.pay.label) + '</span></div>';
    el.sidebarMeta.innerHTML = meta;
    el.sideTotal.textContent = fmtPrice(d.total);
    el.sheetServices.innerHTML = el.summarySide.innerHTML;
    el.sheetMeta.innerHTML = meta;
    el.sheetTotal.textContent = fmtPrice(d.total);
    el.sheetBackdrop.classList.toggle('ddb_is-open', state.sheetOpen);
    el.sheet.classList.toggle('ddb_is-open', state.sheetOpen);
    el.footerChevron.classList.toggle('ddb_is-open', state.sheetOpen);
  }

  function renderFooter(d) {
    const ctaLabel = state.step === 4 ? (d.pay && d.pay.id !== 'onsite' ? 'Bezahlen & buchen' : 'Reservieren') : 'Weiter';
    [el.nextBtn, el.nextBtnSide].forEach(btn => {
      btn.textContent = ctaLabel;
      btn.classList.toggle('ddb_is-ready', d.canNext);
      btn.disabled = !d.canNext;
    });
    el.sumLine.textContent = state.sel.length === 0
      ? 'Noch keine Leistung gewählt.'
      : state.sel.length + ' ' + (state.sel.length === 1 ? 'Position' : 'Positionen') + ' · ' + fmtPrice(d.total);
    el.sumSub.textContent = state.time ? d.whenLabel : (d.totalDur > 0 ? fmtDur(d.totalDur) : 'Wähle mindestens eine Leistung');
  }

  /* ============================== 6. AKTIONEN ============================== */

  function toggleInArray(arr, id) { const i = arr.indexOf(id); if (i === -1) arr.push(id); else arr.splice(i, 1); }

  function handleAction(action, target) {
    const id = target.dataset.id;
    switch (action) {
      case 'back':
        state.sheetOpen = false;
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
      case 'clear-query':
        state.query = '';
        el.search.value = '';
        break;
      case 'toggle-sheet':
        state.sheetOpen = !state.sheetOpen;
        break;
      case 'close-sheet':
        state.sheetOpen = false;
        break;
      case 'toggle-service':
        toggleInArray(state.sel, id);
        state.dayIdx = null; state.time = null; state.autoSlotApplied = false;
        break;
      case 'toggle-product':
        toggleInArray(state.prod, id);
        break;
      case 'select-expert':
        state.expert = Number(id);
        state.dayIdx = null; state.time = null; state.autoSlotApplied = false;
        break;
      case 'select-time':
        state.dayIdx = Number(target.dataset.day);
        state.time = id;
        state.autoSlotApplied = true;
        break;
      case 'apply-next-free': {
        const nf = findNextFree(days, state.expert);
        if (nf) { state.dayIdx = nf.dayIdx; state.time = nf.time; state.autoSlotApplied = true; }
        break;
      }
      case 'select-pay':
        state.pay = id;
        break;
      case 'toggle-privacy':
        state.okPrivacy = !state.okPrivacy;
        break;
      case 'toggle-terms':
        state.okTerms = !state.okTerms;
        break;
      case 'restart':
        Object.assign(state, { step: 0, query: '', sel: [], prod: [], expert: 0, dayIdx: null, time: null, autoSlotApplied: false, pay: null, okPrivacy: false, okTerms: false, done: false, code: '', sheetOpen: false });
        el.name.value = ''; el.email.value = ''; el.phone.value = ''; el.search.value = '';
        state.name = ''; state.email = ''; state.phone = '';
        el.done.classList.remove('ddb_is-visible');
        break;
      default:
        return;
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
      state.query = '';
      if (el.search) el.search.value = '';
      state.dayIdx = null;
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
render();
  loadLiveData(ROOT, CONFIG).finally(render);
  }

  function initAll(scope) {
    const base = scope && scope.querySelectorAll ? scope : document;
    if (base.matches && base.matches('.duo-desk-booking[data-renderer="template"][data-skin="noir"]')) initDuoDeskNoirSkin(base);
    base.querySelectorAll('.duo-desk-booking[data-renderer="template"][data-skin="noir"]').forEach(root => initDuoDeskNoirSkin(root));
  }

  window.DuoDeskBookingSkinInit = window.DuoDeskBookingSkinInit || {};
  window.DuoDeskBookingSkinInit['noir'] = initAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll(document));
  else initAll(document);
  document.addEventListener('duoDeskBookingTemplateMounted', event => {
    const root = event.detail && event.detail.root;
    if (root && root.matches && root.matches('.duo-desk-booking[data-renderer="template"][data-skin="noir"]')) initDuoDeskNoirSkin(root);
  });
})();
