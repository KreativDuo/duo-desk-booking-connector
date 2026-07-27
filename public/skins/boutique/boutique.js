/*
  BUCHUNGSWIDGET — VARIANTE "BOUTIQUE"
  =====================================
  Aufbau wie die anderen Varianten:
    1. CONFIG  – Marke, Stammdaten (Kategorien, Leistungen, Produkte, Team, Zeiten)
    2. helpers – reine Funktionen (Preis/Dauer, Kalenderzellen, Badges)
    3. state   – kompletter Formularzustand inkl. Suchbegriff/Filter/Schritt
    4. render  – baut die aktive Schrittansicht + Fußleiste neu auf
    5. Events  – zentrale Event-Delegation

  Anpassen: Werte in CONFIG ändern. Der Kalender zeigt eine feste Demo-Woche
  (Dezember 2025) wie im Ausgangsentwurf — kein Live-Datum.
*/
(function () {
  'use strict';

  function initDuoDeskBoutiqueSkin(ROOT) {
    if (!ROOT || ROOT.dataset.ddbSkinReady === '1') return;
    ROOT.dataset.ddbSkinReady = '1';

  /* ============================== 1. CONFIG ============================== */

  const CONFIG = {
    salonName: 'Aline Silva Salon',
    salonAddress: '123 Maple Street, Los Angeles',

    stepTitles: ['Leistung wählen', 'Experte wählen', 'Termin wählen', 'Passende Produkte', 'Ihre Daten', 'Prüfen & buchen', 'Bestätigung'],
    stepShort: ['Leistung', 'Experte', 'Termin', 'Produkte', 'Daten', 'Buchen'],

    cats: [
      { id: 'haare', name: 'Haare', initial: 'H', tint: '#F1E7DA', fg: '#8A5A2B' },
      { id: 'naegel', name: 'Nägel', initial: 'N', tint: '#EDE4EF', fg: '#7C5A85' },
      { id: 'kosmetik', name: 'Kosmetik', initial: 'K', tint: '#E3EAEC', fg: '#4A6B75' },
      { id: 'massage', name: 'Massage', initial: 'M', tint: '#E6ECE2', fg: '#5A7150' },
      { id: 'makeup', name: 'Make-up', initial: 'U', tint: '#F2E3E0', fg: '#9A5A4E' },
      { id: 'brauen', name: 'Wimpern & Brauen', initial: 'W', tint: '#EFE9DB', fg: '#8A7440' },
    ],

    services: [
      { id: 'h1', cat: 'haare', name: 'Damen Haarschnitt & Styling', dur: 60, price: 55, top: true, tags: ['schnitt', 'föhnen', 'styling'], desc: 'Waschen, Schnitt und Styling nach Wunsch.' },
      { id: 'h2', cat: 'haare', name: 'Herren Haarschnitt', dur: 40, price: 32, tags: ['schnitt', 'herren'], desc: 'Präziser Schnitt inklusive Konturen.' },
      { id: 'h3', cat: 'haare', name: 'Waschen · Schneiden · Föhnen', dur: 75, price: 68, tags: ['föhnen', 'schnitt'], desc: 'Der Klassiker für frischen Schwung.' },
      { id: 'h4', cat: 'haare', name: 'Balayage / Foliensträhnen', dur: 150, price: 145, discount: 129, top: true, tags: ['farbe', 'strähnen', 'balayage'], desc: 'Natürliche Farbverläufe für mehr Tiefe.' },
      { id: 'h5', cat: 'haare', name: 'Ansatzfarbe', dur: 90, price: 79, tags: ['farbe', 'coloration'], desc: 'Auffrischung des Haaransatzes.' },
      { id: 'h6', cat: 'haare', name: 'Keratin Glättung', dur: 120, price: 120, isNew: true, tags: ['glättung', 'keratin'], desc: 'Langanhaltend glattes, glänzendes Haar.' },
      { id: 'n1', cat: 'naegel', name: 'Maniküre Classic', dur: 45, price: 35, tags: ['hände', 'maniküre'], desc: 'Formen, Pflege und Lack.' },
      { id: 'n2', cat: 'naegel', name: 'Gel-Maniküre', dur: 60, price: 45, top: true, today: true, tags: ['gel', 'maniküre'], desc: 'Langhaltender Gellack in Wunschfarbe.' },
      { id: 'n3', cat: 'naegel', name: 'Pediküre Spa', dur: 60, price: 49, tags: ['füße', 'pediküre'], desc: 'Wohltuende Fußpflege mit Peeling.' },
      { id: 'n4', cat: 'naegel', name: 'Nagelmodellage Neuset', dur: 90, price: 65, tags: ['modellage', 'acryl'], desc: 'Verstärkung und Verlängerung.' },
      { id: 'k1', cat: 'kosmetik', name: 'Gesichtsbehandlung Deluxe', dur: 75, price: 89, top: true, tags: ['facial', 'gesicht'], desc: 'Reinigung, Peeling, Maske und Massage.' },
      { id: 'k2', cat: 'kosmetik', name: 'Express Facial', dur: 30, price: 39, today: true, tags: ['facial', 'express'], desc: 'Schnelle Frische in der Mittagspause.' },
      { id: 'k3', cat: 'kosmetik', name: 'Microdermabrasion', dur: 60, price: 95, tags: ['peeling'], desc: 'Sanftes Abtragen für feineres Hautbild.' },
      { id: 'm1', cat: 'massage', name: 'Rücken- & Nackenmassage', dur: 30, price: 42, today: true, tags: ['rücken', 'nacken'], desc: 'Löst gezielt Verspannungen.' },
      { id: 'm2', cat: 'massage', name: 'Aroma Ganzkörpermassage', dur: 60, price: 75, discount: 65, tags: ['aroma', 'entspannung'], desc: 'Tiefe Entspannung mit ätherischen Ölen.' },
      { id: 'm3', cat: 'massage', name: 'Hot Stone Massage', dur: 90, price: 99, tags: ['hot stone'], desc: 'Warme Steine für wohlige Wärme.' },
      { id: 'u1', cat: 'makeup', name: 'Tages Make-up', dur: 45, price: 49, tags: ['makeup'], desc: 'Natürlich frisches Tages-Make-up.' },
      { id: 'u2', cat: 'makeup', name: 'Braut Make-up · Probe', dur: 90, price: 129, top: true, tags: ['braut', 'makeup'], desc: 'Probetermin für den großen Tag.' },
      { id: 'b1', cat: 'brauen', name: 'Wimpernlifting', dur: 60, price: 59, isNew: true, tags: ['wimpern', 'lifting'], desc: 'Geschwungene Wimpern ohne Extensions.' },
      { id: 'b2', cat: 'brauen', name: 'Brauen zupfen & färben', dur: 30, price: 29, today: true, tags: ['brauen'], desc: 'Definierte, gepflegte Augenbrauen.' },
    ],

    products: [
      { id: 'pr1', cat: 'haare', name: 'Repair Shampoo 250ml', price: 18, desc: 'Pflegt und stärkt strapaziertes Haar.' },
      { id: 'pr2', cat: 'haare', name: 'Glanz-Öl Elixier', price: 24, desc: 'Verleiht seidigen Glanz ohne Beschwerung.' },
      { id: 'pr3', cat: 'naegel', name: 'Nagelöl-Pen', price: 9, desc: 'Tägliche Pflege für Nagelhaut und Nägel.' },
      { id: 'pr4', cat: 'naegel', name: 'Handcreme Intensive', price: 14, desc: 'Reichhaltige Feuchtigkeit für strapazierte Hände.' },
      { id: 'pr5', cat: 'kosmetik', name: 'Hyaluron Feuchtigkeitscreme', price: 32, desc: '24 Std. Feuchtigkeitsversorgung für die Haut.' },
      { id: 'pr6', cat: 'kosmetik', name: 'Vitamin-C Serum', price: 38, desc: 'Strahlender Teint, reduziert feine Linien.' },
      { id: 'pr7', cat: 'massage', name: 'Aromaöl Set Reisegröße', price: 22, desc: 'Bring die Entspannung mit nach Hause.' },
      { id: 'pr8', cat: 'makeup', name: 'Setting Spray', price: 19, desc: 'Fixiert dein Make-up für den ganzen Tag.' },
      { id: 'pr9', cat: 'brauen', name: 'Augenbrauen-Gel', price: 12, desc: 'Definierte Brauen den ganzen Tag.' },
    ],

    staff: [
      { id: 'any', name: 'Beliebig', role: 'Erste/r verfügbare/r Experte/in', any: true, tint: '#EFE9DD', fg: '#8B8173', initials: '★' },
      { id: 'olivia', name: 'Olivia', role: 'Senior Hair Stylist', rating: '4.9', tint: '#F1E7DA', fg: '#8A5A2B', initials: 'OL' },
      { id: 'isabella', name: 'Isabella', role: 'Make-up Artist', rating: '4.8', tint: '#F2E3E0', fg: '#9A5A4E', initials: 'IS' },
      { id: 'sophia', name: 'Sophia', role: 'Coloring Expert', rating: '5.0', tint: '#EDE4EF', fg: '#7C5A85', initials: 'SO' },
      { id: 'harper', name: 'Harper', role: 'Senior Colorist', rating: '4.9', tint: '#E3EAEC', fg: '#4A6B75', initials: 'HA' },
      { id: 'charlotte', name: 'Charlotte', role: 'Nail Technician', rating: '4.7', tint: '#E6ECE2', fg: '#5A7150', initials: 'CH' },
      { id: 'mia', name: 'Mia', role: 'Kosmetik & Massage', rating: '4.9', tint: '#EFE9DB', fg: '#8A7440', initials: 'MI' },
    ],

    times: [
      { t: '09:00', av: true }, { t: '10:00', av: true }, { t: '11:00', av: false }, { t: '12:00', av: true },
      { t: '13:00', av: false }, { t: '14:00', av: true }, { t: '15:00', av: true }, { t: '16:00', av: true }, { t: '17:00', av: true },
    ],

    payMethods: [
      { id: 'paypal', label: 'PayPal', sub: 'Bequem & sicher online zahlen', icon: 'P' },
      { id: 'karte', label: 'Kredit-/EC-Karte', sub: 'Zahlung vor Ort im Salon', icon: 'K' },
      { id: 'bar', label: 'Barzahlung', sub: 'Direkt vor Ort in bar zahlen', icon: '€' },
    ],

    quickFilters: [
      { id: 'beliebt', label: 'Beliebt' }, { id: 'heute', label: 'Heute verfügbar' },
      { id: 'lastminute', label: 'Last Minute' }, { id: 'neu', label: 'Neu' },
    ],

    voucherCode: 'WELCOME10',
    voucherRate: 0.1,
  };

  /* ============================== 2. HELPERS ============================== */

  function roundMoney(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function fmtEur(n) {
    const value = roundMoney(n);
    return value.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
  }
  function fmtDur(min) {
    const h = Math.floor(min / 60), m = min % 60;
    if (h <= 0) return m + ' Min';
    if (m === 0) return h + ' Std';
    return h + ' Std ' + m + ' Min';
  }
  function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function catName(id) { const c = CONFIG.cats.find(x => x.id === id); return c ? c.name : ''; }
  function visibleCats() { return state.showAllCategories ? CONFIG.cats : (CONFIG.visibleCats || CONFIG.cats); }
  function moreCategoryText() { return CONFIG.hiddenCategoryCount ? '+ ' + CONFIG.hiddenCategoryCount + ' weitere' : ''; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function weekdayOf(day) { return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(2025, 11, day).getDay()]; }
  function bookingNumber() { return 'Buchung #DD-2025-0428'; }

  function badgeInfo(s) {
    if (s.top) return { text: 'Beliebt', cls: '' };
    if (s.isNew) return { text: 'Neu', cls: 'ddb_badge--new' };
    if (s.discount != null) return { text: 'Angebot', cls: 'ddb_badge--sale' };
    return { text: '', cls: '' };
  }

  /* ============================== 3. STATE ============================== */

  const state = {
    step: 0, query: '', quick: null, activeCategory: null,
    selected: [], selectedProducts: [], staff: 'any', date: null, time: null, autoSlotApplied: false,
    name: '', email: '', phone: '', notes: '', consent: false,
    voucher: '', voucherApplied: false, voucherError: false, paymentMethod: null, showAllCategories: false,
  };

  const CAL_TODAY = 3; // feste Demo-Woche: heute = 3. Dezember 2025
  const CAL_FIRST_DOW = new Date(2025, 11, 1).getDay();

  /* ============================== 4. DOM REFERENCES ============================== */

  const el = {
    headerTitle: ROOT.querySelector('#' + 'ddbHeaderTitle'),
    segments: ROOT.querySelector('#' + 'ddbSegments'),
    caption: ROOT.querySelector('#' + 'ddbCaption'),
    progressWrap: ROOT.querySelector('#' + 'ddbProgressWrap'),
    body: ROOT.querySelector('#' + 'ddbBody'),
    steps: [0, 1, 2, 3, 4, 5, 6].map(i => ROOT.querySelector('#' + 'ddbStep' + i)),
    query: ROOT.querySelector('#' + 'ddbQuery'),
    resultsBlock: ROOT.querySelector('#' + 'ddbResultsBlock'),
    entryBlock: ROOT.querySelector('#' + 'ddbEntryBlock'),
    resultTitle: ROOT.querySelector('#' + 'ddbResultTitle'),
    resultCount: ROOT.querySelector('#' + 'ddbResultCount'),
    resultGrid: ROOT.querySelector('#' + 'ddbResultGrid'),
    noResults: ROOT.querySelector('#' + 'ddbNoResults'),
    quickRow: ROOT.querySelector('#' + 'ddbQuickRow'),
    catGrid: ROOT.querySelector('#' + 'ddbCatGrid'),
    topGrid: ROOT.querySelector('#' + 'ddbTopGrid'),
    staffGrid: ROOT.querySelector('#' + 'ddbStaffGrid'),
    earliestLabel: ROOT.querySelector('#' + 'ddbEarliestLabel'),
    calGrid: ROOT.querySelector('#' + 'ddbCalGrid'),
    timeGrid: ROOT.querySelector('#' + 'ddbTimeGrid'),
    noDate: ROOT.querySelector('#' + 'ddbNoDate'),
    crossSellGrid: ROOT.querySelector('#' + 'ddbCrossSellGrid'),
    noCrossSell: ROOT.querySelector('#' + 'ddbNoCrossSell'),
    name: ROOT.querySelector('#' + 'ddbName'),
    email: ROOT.querySelector('#' + 'ddbEmail'),
    phone: ROOT.querySelector('#' + 'ddbPhone'),
    notes: ROOT.querySelector('#' + 'ddbNotes'),
    consentBox: ROOT.querySelector('#' + 'ddbConsentBox'),
    bookingRows: ROOT.querySelector('#' + 'ddbBookingRows'),
    payList: ROOT.querySelector('#' + 'ddbPayList'),
    voucher: ROOT.querySelector('#' + 'ddbVoucher'),
    voucherMsg: ROOT.querySelector('#' + 'ddbVoucherMsg'),
    pricingRows: ROOT.querySelector('#' + 'ddbPricingRows'),
    doneRows: ROOT.querySelector('#' + 'ddbDoneRows'),
    doneTotal: ROOT.querySelector('#' + 'ddbDoneTotal'),
    footer: ROOT.querySelector('#' + 'ddbFooter'),
    footerSummary: ROOT.querySelector('#' + 'ddbFooterSummary'),
    summaryLeft: ROOT.querySelector('#' + 'ddbSummaryLeft'),
    summaryRight: ROOT.querySelector('#' + 'ddbSummaryRight'),
    summaryClear: ROOT.querySelector('#' + 'ddbSummaryClear'),
    cta: ROOT.querySelector('#' + 'ddbCta'),
    restartBtn: ROOT.querySelector('#' + 'ddbRestartBtn'),
  };

  function ensureNextFreeSelection() {
    if (state.step !== 2 || state.autoSlotApplied || state.time) return;
    state.date = CAL_TODAY;
    state.time = '09:00';
    state.autoSlotApplied = true;
  }
  /* ============================== 5. RENDER ============================== */

  function computeDerived() {
    const selSvcs = state.selected.map(id => CONFIG.services.find(s => s.id === id)).filter(Boolean);
    const selProds = state.selectedProducts.map(id => CONFIG.products.find(p => p.id === id)).filter(Boolean);
    const totalDur = selSvcs.reduce((a, s) => a + s.dur, 0);
    const subtotal = selSvcs.reduce((a, s) => a + s.price, 0);
    const svcDiscount = selSvcs.reduce((a, s) => a + (s.discount != null ? s.price - s.discount : 0), 0);
    const afterSvc = subtotal - svcDiscount;
    const prodSubtotal = selProds.reduce((a, p) => a + p.price, 0);
    const beforeVoucher = afterSvc + prodSubtotal;
    const voucherDiscount = state.voucherApplied ? Math.round(beforeVoucher * CONFIG.voucherRate) : 0;
    const total = beforeVoucher - voucherDiscount;
    const count = selSvcs.length;

    const q = state.query.trim().toLowerCase();
    const entryIsResults = q.length >= 2 || !!state.quick || !!state.activeCategory;
    let base = CONFIG.services.slice();
    let resultTitle = '';
    if (state.activeCategory) { base = base.filter(s => s.cat === state.activeCategory); resultTitle = catName(state.activeCategory); }
    else if (state.quick === 'beliebt') { base = base.filter(s => s.top); resultTitle = 'Beliebt'; }
    else if (state.quick === 'heute') { base = base.filter(s => s.today); resultTitle = 'Heute verfügbar'; }
    else if (state.quick === 'lastminute') { base = base.filter(s => s.discount != null); resultTitle = 'Last Minute'; }
    else if (state.quick === 'neu') { base = base.filter(s => s.isNew); resultTitle = 'Neu'; }
    if (q.length >= 2) {
      base = base.filter(s => (s.name + ' ' + catName(s.cat) + ' ' + s.desc + ' ' + (s.tags || []).join(' ')).toLowerCase().includes(q));
      resultTitle = '„' + state.query.trim() + '“';
    }

    const selectedCats = [...new Set(selSvcs.map(s => s.cat))];
    const crossSellPool = selectedCats.length ? CONFIG.products.filter(p => selectedCats.includes(p.cat)) : CONFIG.products;

    const staffObj = CONFIG.staff.find(p => p.id === state.staff);
    const expertName = staffObj ? staffObj.name : '';
    const dateLabel = state.date ? weekdayOf(state.date) + ', ' + pad(state.date) + '. Dez 2025' : '—';
    const svcNames = selSvcs.map(s => s.name).join(', ') || '—';
    const prodNames = selProds.map(p => p.name).join(', ');
    const payObj = CONFIG.payMethods.find(m => m.id === state.paymentMethod);
    const payLabel = payObj ? payObj.label : '—';

    let ctaLabel = 'Weiter', ctaDisabled = false;
    if (state.step === 0) { ctaLabel = 'Weiter'; ctaDisabled = count === 0; }
    else if (state.step === 1) { ctaLabel = 'Weiter'; }
    else if (state.step === 2) { ctaLabel = 'Weiter'; ctaDisabled = !(state.date && state.time); }
    else if (state.step === 3) { ctaLabel = selProds.length ? 'Weiter' : 'Überspringen'; }
    else if (state.step === 4) { ctaLabel = 'Weiter zur Übersicht'; ctaDisabled = !(state.name && state.email && state.phone && state.consent); }
    else if (state.step === 5) { ctaLabel = 'Jetzt buchen'; ctaDisabled = !state.paymentMethod; }

    return { selSvcs, selProds, totalDur, subtotal, svcDiscount, prodSubtotal, voucherDiscount, total, count, q, base, resultTitle, entryIsResults, crossSellPool, expertName, dateLabel, svcNames, prodNames, payLabel, ctaLabel, ctaDisabled };
  }

  function render() {
    ensureNextFreeSelection();
    const d = computeDerived();
    renderHeader(d);
    renderProgress(d);
    renderStepVisibility();
    if (state.step === 0) renderStep0(d);
    if (state.step === 1) renderStep1();
    if (state.step === 2) renderStep2(d);
    if (state.step === 3) renderStep3(d);
    if (state.step === 4) renderStep4();
    if (state.step === 5) renderStep5(d);
    if (state.step === 6) renderStep6(d);
    renderFooter(d);
  }

  function renderHeader(d) {
    el.headerTitle.textContent = CONFIG.stepTitles[state.step];
  }

  function renderProgress(d) {
    el.progressWrap.hidden = state.step >= 6;
    if (state.step >= 6) return;
    el.segments.innerHTML = [0, 1, 2, 3, 4, 5].map(i =>
      '<div class="ddb_progress-seg' + (i <= state.step ? ' ddb_is-done' : '') + '" data-action="go-step" data-id="' + i + '"></div>'
    ).join('');
    el.caption.textContent = 'Schritt ' + (state.step + 1) + ' von 6 · ' + CONFIG.stepShort[state.step];
  }

  function renderStepVisibility() { el.steps.forEach((s, i) => { s.hidden = i !== state.step; }); }

  function svcCardHtml(s, extraTop) {
    const on = state.selected.includes(s.id);
    const b = badgeInfo(s);
    return '<div class="ddb_svc-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
      '<div class="ddb_svc-top"><div class="ddb_svc-body">' +
      '<div class="ddb_svc-badges">' + (b.text ? '<span class="ddb_badge ' + b.cls + '">' + b.text + '</span>' : '') + '<span class="ddb_cat-label">' + escapeHtml(catName(s.cat)) + '</span></div>' +
      '<div class="ddb_svc-name">' + escapeHtml(s.name) + '</div>' +
      (extraTop ? '<div class="ddb_svc-desc">' + escapeHtml(s.desc) + '</div>' : '') +
      '<div class="ddb_svc-meta"><span class="ddb_svc-dur">' + fmtDur(s.dur) + '</span>' +
      (s.discount != null ? '<span class="ddb_svc-old-price">' + fmtEur(s.price) + '</span>' : '') +
      '<span class="ddb_svc-price">' + fmtEur(s.discount != null ? s.discount : s.price) + '</span></div>' +
      '</div><div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div></div></div>';
  }

  function prodCardHtml(p) {
    const on = state.selectedProducts.includes(p.id);
    const cat = CONFIG.cats.find(c => c.id === p.cat);
    return '<div class="ddb_prod-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-product" data-id="' + p.id + '">' +
      '<div class="ddb_prod-inner"><div class="ddb_prod-swatch" style="background:' + (cat ? cat.tint : '#EFE9DD') + '"></div>' +
      '<div class="ddb_svc-body"><div class="ddb_cat-label">' + escapeHtml(cat ? cat.name : '') + '</div>' +
      '<div class="ddb_svc-name">' + escapeHtml(p.name) + '</div>' +
      '<div class="ddb_svc-desc">' + escapeHtml(p.desc) + '</div>' +
      '<div class="ddb_prod-foot"><span class="ddb_svc-price">' + fmtEur(p.price) + '</span><div class="ddb_check' + (on ? ' ddb_is-checked' : '') + '"></div></div>' +
      '</div></div></div>';
  }

  function renderStep0(d) {
    el.resultsBlock.hidden = !d.entryIsResults;
    el.entryBlock.hidden = d.entryIsResults;

    if (d.entryIsResults) {
      el.resultTitle.textContent = d.resultTitle;
      el.resultCount.textContent = d.base.length + (d.base.length === 1 ? ' Leistung' : ' Leistungen');
      el.resultGrid.innerHTML = d.base.map(s => svcCardHtml(s, true)).join('');
      el.noResults.hidden = d.base.length !== 0;
    } else {
      el.quickRow.innerHTML = CONFIG.quickFilters.map(qd =>
        '<div class="ddb_quick-chip' + (state.quick === qd.id ? ' ddb_is-active' : '') + '" data-action="toggle-quick" data-id="' + qd.id + '">' + qd.label + '</div>'
      ).join('');
      el.catGrid.innerHTML = visibleCats().map(c => {
        const n = c.count || CONFIG.services.filter(s => s.cat === c.id).length;
        return '<div class="ddb_cat-tile" data-action="select-category" data-id="' + c.id + '">' +
          '<div class="ddb_cat-icon" style="background:' + c.tint + ';color:' + c.fg + '">' + c.initial + '</div>' +
          '<div class="ddb_cat-name">' + escapeHtml(c.name) + '</div><div class="ddb_cat-count">' + n + ' Leistungen</div></div>';
      }).join('') + (CONFIG.hiddenCategoryCount ? (state.showAllCategories ? '<div class="ddb_cat-tile ddb_cat-tile-more" data-action="hide-more-categories"><div class="ddb_cat-icon">←</div><div class="ddb_cat-name">Top Kategorien</div><div class="ddb_cat-count">kompakte Ansicht</div></div>' : '<div class="ddb_cat-tile ddb_cat-tile-more" data-action="show-more-categories"><div class="ddb_cat-icon">+</div><div class="ddb_cat-name">' + escapeHtml(moreCategoryText()) + '</div><div class="ddb_cat-count">alle anzeigen</div></div>') : '');
      el.topGrid.innerHTML = CONFIG.services.filter(s => s.top).map(s => svcCardHtml(s, false)).join('');
    }
  }

  function renderStep1() {
    el.staffGrid.innerHTML = CONFIG.staff.map(p => {
      const on = state.staff === p.id;
      return '<div class="ddb_staff-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-staff" data-id="' + p.id + '">' +
        '<div class="ddb_staff-avatar" style="background:' + p.tint + ';color:' + p.fg + '">' + p.initials + '</div>' +
        '<div class="ddb_staff-info"><div class="ddb_staff-name">' + escapeHtml(p.name) + '</div><div class="ddb_staff-role">' + escapeHtml(p.role) + '</div></div>' +
        (!p.any ? '<span class="ddb_staff-rating">★ ' + p.rating + '</span>' : '') +
        '<div class="ddb_radio' + (on ? ' ddb_is-selected' : '') + '"></div></div>';
    }).join('');
  }

  function renderStep2(d) {
    const staffObj = CONFIG.staff.find(p => p.id === state.staff);
    el.earliestLabel.textContent = 'Mi, 03. Dez · 09:00 · ' + (staffObj ? staffObj.name : '');

    let cells = '';
    for (let i = 0; i < CAL_FIRST_DOW; i++) cells += '<div class="ddb_cal-day ddb_is-empty"></div>';
    for (let day = 1; day <= 31; day++) {
      const dow = new Date(2025, 11, day).getDay();
      const disabled = dow === 0 || day < CAL_TODAY;
      const isSel = state.date === day;
      cells += '<div class="ddb_cal-day' + (isSel ? ' ddb_is-selected' : disabled ? ' ddb_is-disabled' : '') + '" data-action="' + (disabled ? 'noop' : 'select-day') + '" data-id="' + day + '">' + day + '</div>';
    }
    el.calGrid.innerHTML = cells;

    el.timeGrid.innerHTML = CONFIG.times.map(ts => {
      const on = state.time === ts.t;
      return '<div class="ddb_time-chip' + (on ? ' ddb_is-selected' : '') + (!ts.av ? ' ddb_is-unavailable' : '') + '" data-action="' + (ts.av ? 'select-time' : 'noop') + '" data-id="' + ts.t + '">' + ts.t + '</div>';
    }).join('');
    el.noDate.hidden = state.date != null;
    el.timeGrid.style.display = state.date != null ? '' : 'none';
  }

  function renderStep3(d) {
    el.crossSellGrid.innerHTML = d.crossSellPool.map(p => prodCardHtml(p)).join('');
    el.noCrossSell.hidden = d.crossSellPool.length !== 0;
  }

  function renderStep4() {
    el.consentBox.classList.toggle('ddb_is-checked', state.consent);
  }

  function renderStep5(d) {
    const staffObj = CONFIG.staff.find(p => p.id === state.staff);
    const rows = [
      { label: d.count > 1 ? 'Leistungen' : 'Leistung', value: d.svcNames },
      { label: 'Style-Experte', value: staffObj ? staffObj.name : '' },
      { label: 'Datum', value: d.dateLabel },
      { label: 'Uhrzeit', value: state.time || '—' },
      { label: 'Dauer gesamt', value: fmtDur(d.totalDur) },
    ];
    if (d.prodNames) rows.push({ label: d.selProds.length > 1 ? 'Produkte' : 'Produkt', value: d.prodNames });
    rows.push({ label: 'Zahlungsart', value: d.payLabel });
    el.bookingRows.innerHTML = rows.map(r => kvRowHtml(r.label, r.value)).join('');

    el.payList.innerHTML = CONFIG.payMethods.map(m => {
      const on = state.paymentMethod === m.id;
      return '<div class="ddb_pay-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-pay" data-id="' + m.id + '">' +
        '<div class="ddb_pay-icon">' + m.icon + '</div>' +
        '<div class="ddb_pay-info"><div class="ddb_pay-label">' + escapeHtml(m.label) + '</div><div class="ddb_pay-sub">' + escapeHtml(m.sub) + '</div></div>' +
        '<div class="ddb_radio' + (on ? ' ddb_is-selected' : '') + '"></div></div>';
    }).join('');

    el.voucherMsg.hidden = !(state.voucherApplied || state.voucherError);
    el.voucherMsg.classList.toggle('ddb_is-error', state.voucherError);
    el.voucherMsg.textContent = state.voucherApplied ? '✓ Gutschein angewendet – 10 % Rabatt' : 'Code ungültig. Versuch WELCOME10.';

    let pricingHtml = d.selSvcs.map(s => kvRowHtml(s.name, fmtEur(s.price))).join('') +
      d.selProds.map(p => kvRowHtml(p.name, fmtEur(p.price))).join('');
    if (d.svcDiscount > 0) pricingHtml += kvRowHtml('Aktionsrabatt', '−' + fmtEur(d.svcDiscount), 'ddb_is-discount');
    if (d.voucherDiscount > 0) pricingHtml += kvRowHtml('Gutschein (WELCOME10)', '−' + fmtEur(d.voucherDiscount), 'ddb_is-discount');
    pricingHtml += kvRowHtml('Gesamt', fmtEur(d.total), 'ddb_is-total');
    el.pricingRows.innerHTML = pricingHtml;
  }

  function kvRowHtml(label, value, extraCls) {
    return '<div class="ddb_kv-row' + (extraCls ? ' ' + extraCls : '') + '"><span class="ddb_kv-label">' + escapeHtml(label) + '</span><span class="ddb_kv-value">' + escapeHtml(value) + '</span></div>';
  }

  function renderStep6(d) {
    const staffObj = CONFIG.staff.find(p => p.id === state.staff);
    const rows = [
      { label: d.count > 1 ? 'Leistungen' : 'Leistung', value: d.svcNames },
      { label: 'Style-Experte', value: staffObj ? staffObj.name : '' },
      { label: 'Datum', value: d.dateLabel },
      { label: 'Uhrzeit', value: state.time || '—' },
      { label: 'Dauer gesamt', value: fmtDur(d.totalDur) },
    ];
    if (d.prodNames) rows.push({ label: d.selProds.length > 1 ? 'Produkte' : 'Produkt', value: d.prodNames });
    rows.push({ label: 'Zahlungsart', value: d.payLabel });
    el.doneRows.innerHTML = rows.map(r => kvRowHtml(r.label, r.value)).join('');
    el.doneTotal.textContent = fmtEur(d.total);
  }

  function renderFooter(d) {
    el.footer.hidden = state.step >= 6;
    if (state.step >= 6) return;
    const showSummary = state.step === 0;
    el.footerSummary.hidden = !showSummary;
    if (showSummary) {
      el.summaryLeft.textContent = d.count === 0 ? 'Noch keine Leistung gewählt' : d.count + (d.count === 1 ? ' Leistung' : ' Leistungen') + ' · ' + fmtDur(d.totalDur);
      el.summaryRight.textContent = d.count === 0 ? '0 €' : fmtEur(d.total);
      el.summaryClear.hidden = d.count === 0;
    }
    el.cta.textContent = d.ctaLabel;
    el.cta.classList.toggle('ddb_is-disabled', d.ctaDisabled);
    el.cta.disabled = false; // "Überspringen" auf Schritt 3 bleibt immer klickbar
  }

  /* ============================== 6. AKTIONEN ============================== */

  function toggleInArray(arr, id) { const i = arr.indexOf(id); if (i === -1) arr.push(id); else arr.splice(i, 1); }

  function scrollBodyTop() { el.body.scrollTop = 0; }

  function goNext() {
    const d = computeDerived();
    if (d.ctaDisabled) return;
    state.step = Math.min(6, state.step + 1);
    scrollBodyTop();
  }

  function goBack() {
    if (state.step === 0) {
      if (state.query) { state.query = ''; el.query.value = ''; render(); return; }
      if (state.quick) { state.quick = null; render(); return; }
      if (state.activeCategory) { state.activeCategory = null; render(); return; }
      return;
    }
    state.step = Math.max(0, state.step - 1);
    scrollBodyTop();
  }

  function handleAction(action, target) {
    const id = target.dataset.id;
    switch (action) {
      case 'noop': return;
      case 'back': goBack(); break;
      case 'cta': goNext(); return;
      case 'go-step': { const n = Number(id); if (n <= state.step) state.step = n; break; }
      case 'toggle-service': toggleInArray(state.selected, id); state.date = null; state.time = null; state.autoSlotApplied = false; break;
      case 'toggle-product': toggleInArray(state.selectedProducts, id); break;
      case 'toggle-quick': state.quick = state.quick === id ? null : id; state.activeCategory = null; state.query = ''; el.query.value = ''; break;
      case 'select-category': state.activeCategory = id; state.quick = null; state.query = ''; state.showAllCategories = false; el.query.value = ''; break;
      case 'show-more-categories': state.showAllCategories = true; break;
      case 'hide-more-categories': state.showAllCategories = false; break;
      case 'clear-filters': state.query = ''; state.quick = null; state.activeCategory = null; el.query.value = ''; break;
      case 'clear-selection': state.selected = []; state.date = null; state.time = null; state.autoSlotApplied = false; break;
      case 'select-staff': state.staff = id; state.date = null; state.time = null; state.autoSlotApplied = false; break;
      case 'earliest': state.date = CAL_TODAY; state.time = '09:00'; state.autoSlotApplied = true; break;
      case 'select-day': state.date = Number(id); state.time = null; state.autoSlotApplied = true; break;
      case 'select-time': state.time = id; state.autoSlotApplied = true; break;
      case 'select-pay': state.paymentMethod = id; break;
      case 'toggle-consent': state.consent = !state.consent; break;
      case 'login-demo':
        state.name = 'Lena Bauer'; state.email = 'lena.bauer@email.de'; state.phone = '+49 170 1234567';
        el.name.value = state.name; el.email.value = state.email; el.phone.value = state.phone;
        break;
      case 'apply-voucher': {
        const ok = state.voucher.trim().toUpperCase() === CONFIG.voucherCode;
        state.voucherApplied = ok; state.voucherError = !ok;
        break;
      }
      case 'restart':
        Object.assign(state, { step: 0, query: '', quick: null, activeCategory: null, selected: [], selectedProducts: [], staff: 'any', date: null, time: null, autoSlotApplied: false, name: '', email: '', phone: '', notes: '', consent: false, voucher: '', voucherApplied: false, voucherError: false, paymentMethod: null, showAllCategories: false });
        el.query.value = ''; el.name.value = ''; el.email.value = ''; el.phone.value = ''; el.notes.value = ''; el.voucher.value = '';
        break;
      default: return;
    }
    render();
  }

  ROOT.addEventListener('click', e => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    handleAction(target.dataset.action, target);
  });
  el.restartBtn.addEventListener('click', () => handleAction('restart', el.restartBtn));

  el.query.addEventListener('input', () => { state.query = el.query.value; state.quick = null; state.activeCategory = null; render(); });
  el.name.addEventListener('input', () => { state.name = el.name.value; render(); });
  el.email.addEventListener('input', () => { state.email = el.email.value; render(); });
  el.phone.addEventListener('input', () => { state.phone = el.phone.value; render(); });
  el.notes.addEventListener('input', () => { state.notes = el.notes.value; });
  el.voucher.addEventListener('input', () => { state.voucher = el.voucher.value; state.voucherError = false; });

  function acceptsPromotionPayload(detail) {
    const instance = detail && detail.instance ? String(detail.instance) : '';
    if (!instance || instance === String(ROOT.dataset.instance || '')) return true;
    return document.querySelectorAll('.duo-desk-booking[data-module="booking"]').length === 1;
  }

  function applyPromotionPrefill(prefill) {
    const ids = (prefill && prefill.service_ids ? prefill.service_ids : []).map(id => String(id));
    if (ids.length) {
      state.selected = ids;
      state.query = '';
      state.quick = null;
      state.activeCategory = null;
      if (el.query) el.query.value = '';
      state.date = null;
      state.time = null;
      state.autoSlotApplied = false;
      state.step = 0;
    }
    if (prefill && prefill.voucher_code) {
      state.voucher = prefill.voucher_code;
      if (el.voucher) el.voucher.value = state.voucher;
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
    if (base.matches && base.matches('.duo-desk-booking[data-renderer="template"][data-skin="boutique"]')) initDuoDeskBoutiqueSkin(base);
    base.querySelectorAll('.duo-desk-booking[data-renderer="template"][data-skin="boutique"]').forEach(root => initDuoDeskBoutiqueSkin(root));
  }

  window.DuoDeskBookingSkinInit = window.DuoDeskBookingSkinInit || {};
  window.DuoDeskBookingSkinInit['boutique'] = initAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll(document));
  else initAll(document);
  document.addEventListener('duoDeskBookingTemplateMounted', event => {
    const root = event.detail && event.detail.root;
    if (root && root.matches && root.matches('.duo-desk-booking[data-renderer="template"][data-skin="boutique"]')) initDuoDeskBoutiqueSkin(root);
  });
})();
