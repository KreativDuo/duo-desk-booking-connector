/*
  BUCHUNGSWIDGET — VARIANTE "STUDIO"
  ==================================
  Reines Vanilla-JS, keine Frameworks. Ablauf:

    1. CONFIG      – Marke, Texte, Stammdaten (Leistungen, Team, Zeiten, Produkte)
    2. helpers     – reine Funktionen (Preis-/Dauerformat, Terminlogik, Zuordnung)
    3. state       – ein Objekt mit dem kompletten Formularzustand
    4. render()    – baut alle dynamischen Bereiche aus dem State neu auf
                     (kein direktes Style-Setzen — nur Klassen/Text/Inhalt)
    5. Event-Bindung – ein zentraler Click-Handler pro Container (Event-Delegation),
                        keine inline onclick-Attribute im HTML

  Zum Anpassen: Werte in CONFIG ändern (Marke, Leistungen, Team, Produkte, Preise).
*/
(function () {
  'use strict';

  function initDuoDeskStudioSkin(ROOT) {
    if (!ROOT || ROOT.dataset.ddbSkinReady === '1') return;
    ROOT.dataset.ddbSkinReady = '1';

  /* ============================== 1. CONFIG ============================== */

  const CONFIG = {
    brandName: 'Werkraum',
    currency: '€',

    strings: {
      free: 'kostenlos',
      total: 'Gesamt',
      payAndBook: 'Bezahlen & buchen',
      bookNow: 'Jetzt buchen',
      confirmMailPre: 'Wir haben alle Details an',
      confirmMailPost: 'geschickt.',
      bookingCode: 'Buchungscode',
      payLabel: 'Zahlung',
      newBooking: 'Weitere Buchung',
      doneTitle: 'Gebucht. Bis bald!',
      emptyHint: 'Wähle oben Leistung, Expert:in und Termin — hier entsteht deine Buchung live.',
      servicesWord: 'Leistungen',
      privacyPre: 'Ich bin mit der Verarbeitung meiner Daten gemäß der ',
      privacyLink: 'Datenschutzerklärung',
      privacyPost: ' einverstanden.',
      termsPre: 'Ich habe die ',
      termsLink: 'AGB',
      termsPost: ' gelesen und akzeptiere diese.',
      assignIntro: 'Nicht alle gewählten Leistungen können von einer Person durchgeführt werden. Wähle pro Leistung, wer sie übernimmt.',
      autoTitle: 'Egal, wer Zeit hat',
      autoResult: 'So würden wir zuordnen:',
      manualTitle: 'Selbst zuordnen',
      sameVisit: 'Alle Leistungen finden nacheinander im selben Termin statt.',
      multiExperts: 'Mehrere Expert:innen',
      chooseAll: 'Bitte allen Leistungen eine Person zuordnen',
      missingService: 'Leistung fehlt noch',
      missingAssign: 'Leistungen noch zuordnen',
      missingTime: 'Termin fehlt noch',
      missingContact: 'Name & E-Mail fehlen noch',
      missingConsent: 'Datenschutz & AGB bestätigen',
      allSet: 'Alles bereit',
      nextFreeUnavailable: 'Erst Leistung wählen',
    },

    // Leistungen — id, Name, Dauer (Min.), Preis (0 = kostenlos), pop = in "Beliebt"-Reihe
    services: [
      { id: 'erst', name: 'Erstgespräch', dur: 30, price: 0, pop: true },
      { id: 'std', name: 'Standard-Termin', dur: 60, price: 65, pop: true },
      { id: 'intensiv', name: 'Intensiv-Termin', dur: 90, price: 95, pop: true },
      { id: 'express', name: 'Express-Termin', dur: 20, price: 29, pop: true },
      { id: 'folge', name: 'Folgetermin', dur: 45, price: 49 },
      { id: 'online', name: 'Online-Termin', dur: 45, price: 45 },
      { id: 'analyse', name: 'Analyse & Plan', dur: 45, price: 55 },
      { id: 'doppel', name: 'Doppel-Termin', dur: 120, price: 120 },
      { id: 'haus', name: 'Vor-Ort-Besuch', dur: 60, price: 89 },
      { id: 'duo', name: 'Duo-Termin zu zweit', dur: 75, price: 110 },
      { id: 'abo', name: 'Monats-Abo (4 Termine)', dur: 60, price: 199 },
      { id: 'addon', name: 'Zusatzmodul +15 Min', dur: 15, price: 15 },
    ],

    // Team — skills = Leistungs-IDs, die die Person anbietet. Kein skills-Feld = kann alles.
    experts: [
      { id: 0, name: 'Egal', role: 'Nächster freier Slot', initials: '✦', any: true },
      { id: 1, name: 'Alex', role: 'Inhaber:in', initials: 'A', skills: ['erst', 'analyse', 'intensiv', 'doppel', 'haus', 'duo', 'abo'] },
      { id: 2, name: 'Sam', role: 'Senior Expert:in', initials: 'S', skills: ['std', 'folge', 'intensiv', 'doppel', 'online', 'addon'] },
      { id: 3, name: 'Kim', role: 'Expert:in', initials: 'K', skills: ['std', 'folge', 'express', 'online', 'addon'] },
      { id: 4, name: 'Luca', role: 'Expert:in', initials: 'L', skills: ['erst', 'express', 'online', 'analyse', 'addon'] },
    ],

    slots: ['09:00', '10:00', '11:00', '12:30', '14:00', '15:00', '16:30', '17:30'],

    products: [
      { id: 'p1', name: 'Home-Care-Set', desc: 'Verlängert das Ergebnis deines Termins.', price: 34 },
      { id: 'p2', name: 'Geschenkgutschein', desc: 'Digital oder als Karte zum Verschenken.', price: 50 },
      { id: 'p3', name: 'Zubehör-Kit', desc: 'Das passende Werkzeug für zwischendurch.', price: 19 },
      { id: 'p4', name: 'Nachfüllpack', desc: 'Dein Verbrauchsmaterial, direkt mitgenommen.', price: 12 },
      { id: 'p5', name: 'Reisegröße', desc: 'Die Kernprodukte im Mini-Format.', price: 9 },
      { id: 'p6', name: 'Premium-Upgrade', desc: 'Hochwertigere Materialien bei deinem Termin.', price: 25 },
    ],

    // Zahlarten — Eintrag entfernen, um eine Methode auszublenden.
    payMethods: [
      { id: 'paypal', label: 'PayPal', note: 'Weiterleitung zu PayPal nach der Buchung', mark: 'PP' },
      { id: 'klarna', label: 'Klarna', note: 'Jetzt buchen, später bezahlen', mark: 'K.' },
      { id: 'onsite', label: 'Vor Ort bezahlen', note: 'Zahlung bequem beim Termin', mark: '€' },
    ],
  };

  /* ============================== 2. HELPERS ============================== */

  function fmtPrice(v) {
    const n = Math.round((Number(v) || 0) * 100) / 100;
    if (n === 0) return CONFIG.strings.free;
    return n.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' ' + CONFIG.currency;
  }

  function fmtDur(m) {
    if (m >= 60) {
      const h = Math.floor(m / 60), rest = m % 60;
      return rest ? h + ' Std ' + rest + ' Min' : h + ' Std';
    }
    return m + ' Min';
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s == null ? '' : String(s);
    return div.innerHTML;
  }

  function highlightMatch(text, q) {
    if (!q) return escapeHtml(text);
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return escapeHtml(text);
    return escapeHtml(text.slice(0, idx)) + '<mark class="ddb_hl">' + escapeHtml(text.slice(idx, idx + q.length)) + '</mark>' + escapeHtml(text.slice(idx + q.length));
  }

  // Nächste 10 Werktage (Sonntag ist Ruhetag), beginnend morgen.
  function getDates() {
    const out = [];
    const now = new Date();
    for (let i = 1; out.length < 10; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (d.getDay() === 0) continue;
      out.push(d);
    }
    return out;
  }

  // Deterministische Demo-Verfügbarkeit je Datum/Slot/Expert:in.
  function slotFree(dateIdx, slotIdx, expertIdx) {
    return ((dateIdx * 4 + slotIdx * 3 + expertIdx * 2) % 5) !== 0;
  }

  function findNextFree(dates, expertIdx) {
    for (let i = 0; i < dates.length; i++) {
      for (let j = 0; j < CONFIG.slots.length; j++) {
        if (slotFree(i, j, expertIdx)) return { dateIdx: i, time: CONFIG.slots[j], date: dates[i] };
      }
    }
    return null;
  }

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
    const open = selIds.slice();
    const out = {};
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

  function bookingCode() {
    return 'BK-' + String(Math.floor(1000 + Math.random() * 9000));
  }

  function weekdayShort(d) {
    return d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
  }
  function dateLong(d) {
    return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  /* ============================== 3. STATE ============================== */

  const state = {
    query: '',
    sel: [],
    prod: [],
    expert: 0,
    assign: {},
    dateIdx: null,
    time: null,
    autoSlotApplied: false,
    name: '',
    email: '',
    phone: '',
    pay: null,
    okPrivacy: false,
    okTerms: false,
    done: false,
    code: '',
    sheetOpen: false,
  };

  const dates = getDates();

  /* ============================== 4. DOM REFERENCES ============================== */

  const el = {
    booking: ROOT.querySelector('#' + 'ddbBooking'),
    done: ROOT.querySelector('#' + 'ddbDone'),
    search: ROOT.querySelector('#' + 'ddbSearch'),
    searchClear: ROOT.querySelector('#' + 'ddbSearchClear'),
    noResults: ROOT.querySelector('#' + 'ddbNoResults'),
    popularStrip: ROOT.querySelector('#' + 'ddbPopularStrip'),
    serviceGrid: ROOT.querySelector('#' + 'ddbServiceGrid'),
    expertStrip: ROOT.querySelector('#' + 'ddbExpertStrip'),
    conflictPanel: ROOT.querySelector('#' + 'ddbConflictPanel'),
    nextFree: ROOT.querySelector('#' + 'ddbNextFree'),
    nextFreeValue: ROOT.querySelector('#' + 'ddbNextFreeValue'),
    dateStrip: ROOT.querySelector('#' + 'ddbDateStrip'),
    timeGrid: ROOT.querySelector('#' + 'ddbTimeGrid'),
    productGrid: ROOT.querySelector('#' + 'ddbProductGrid'),
    payGrid: ROOT.querySelector('#' + 'ddbPayGrid'),
    privacyBox: ROOT.querySelector('#' + 'ddbPrivacyBox'),
    termsBox: ROOT.querySelector('#' + 'ddbTermsBox'),
    summaryMobile: ROOT.querySelector('#' + 'ddbSummaryMobile'),
    summarySide: ROOT.querySelector('#' + 'ddbSummarySide'),
    sideTotalLabel: ROOT.querySelector('#' + 'ddbSideTotalLabel'),
    sideTotalValue: ROOT.querySelector('#' + 'ddbSideTotalValue'),
    sideHint: ROOT.querySelector('#' + 'ddbSideHint'),
    footerTotal: ROOT.querySelector('#' + 'ddbFooterTotal'),
    footerHint: ROOT.querySelector('#' + 'ddbFooterHint'),
    footerChevron: ROOT.querySelector('#' + 'ddbFooterChevron'),
    sheetBackdrop: ROOT.querySelector('#' + 'ddbSheetBackdrop'),
    sheet: ROOT.querySelector('#' + 'ddbSheet'),
    sheetBody: ROOT.querySelector('#' + 'ddbSheetBody'),
    sheetTotalLabel: ROOT.querySelector('#' + 'ddbSheetTotalLabel'),
    sheetTotalValue: ROOT.querySelector('#' + 'ddbSheetTotalValue'),
    bookBtnMobile: ROOT.querySelector('#' + 'ddbBookBtnMobile'),
    bookBtnSide: ROOT.querySelector('#' + 'ddbBookBtnSide'),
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
    if (state.autoSlotApplied || state.time || state.sel.length === 0) return;
    const nf = findNextFree(dates, state.expert);
    if (!nf) return;
    state.dateIdx = nf.dateIdx;
    state.time = nf.time;
    state.autoSlotApplied = true;
  }
  /* ============================== 5. RENDER ============================== */

  function computeDerived() {
    const S = CONFIG.strings;
    const q = state.query.trim().toLowerCase();
    const filtered = q ? CONFIG.services.filter(s => s.name.toLowerCase().includes(q)) : CONFIG.services;
    const selServices = CONFIG.services.filter(s => state.sel.includes(s.id));
    const selProds = CONFIG.products.filter(p => state.prod.includes(p.id));
    const total = selServices.reduce((x, s) => x + s.price, 0) + selProds.reduce((x, p) => x + p.price, 0);
    const totalDur = selServices.reduce((x, s) => x + s.dur, 0);
    const conflict = hasConflict(CONFIG.experts, state.sel);
    const auto = conflict ? autoAssign(CONFIG.experts, state.sel) : {};
    const autoOn = conflict && state.expert === 0;
    const manualAllSet = conflict && state.sel.every(id => state.assign[id] != null);
    const assignOk = !conflict || autoOn || manualAllSet;
    const pay = CONFIG.payMethods.find(p => p.id === state.pay) || null;
    const dateObj = state.dateIdx !== null ? dates[state.dateIdx] : null;
    const ready = state.sel.length > 0 && assignOk && state.dateIdx !== null && !!state.time &&
      state.name.trim().length > 1 && state.email.includes('@') && state.okPrivacy && state.okTerms;

    let missing = S.allSet;
    if (state.sel.length === 0) missing = S.missingService;
    else if (!assignOk) missing = S.missingAssign;
    else if (state.dateIdx === null || !state.time) missing = S.missingTime;
    else if (!(state.name.trim().length > 1 && state.email.includes('@'))) missing = S.missingContact;
    else if (!(state.okPrivacy && state.okTerms)) missing = S.missingConsent;

    return { q, filtered, selServices, selProds, total, totalDur, conflict, auto, autoOn, manualAllSet, assignOk, pay, dateObj, ready, missing };
  }

  function render() {
    ensureNextFreeSelection();
    const d = computeDerived();
    renderPopular(d);
    renderServiceGrid(d);
    renderExperts(d);
    renderConflictPanel(d);
    renderNextFree(d);
    renderDateStrip();
    renderTimeGrid();
    renderProducts();
    renderPayGrid(d);
    renderConsent();
    renderSummary(d);
    renderCta(d);
  }

  function renderPopular(d) {
    el.searchClear.hidden = !d.q;
    el.popularStrip.hidden = !!d.q;
    if (d.q) { el.popularStrip.innerHTML = ''; return; }
    el.popularStrip.innerHTML = CONFIG.services.filter(s => s.pop).map(s => {
      const on = state.sel.includes(s.id);
      return '<div class="ddb_pop-card' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
        '<div class="ddb_pop-tag">★ Beliebt</div>' +
        '<div class="ddb_pop-name">' + escapeHtml(s.name) + '</div>' +
        '<div class="ddb_pop-meta">' + s.dur + ' Min · ' + fmtPrice(s.price) + '</div>' +
        '</div>';
    }).join('');
  }

  function renderServiceGrid(d) {
    el.serviceGrid.innerHTML = d.filtered.map(s => {
      const on = state.sel.includes(s.id);
      return '<div class="ddb_service-row' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-service" data-id="' + s.id + '">' +
        '<div class="ddb_service-info">' +
          '<div class="ddb_service-name">' + highlightMatch(s.name, d.q) + '</div>' +
          '<div class="ddb_service-meta">' + s.dur + ' Min · ' + fmtPrice(s.price) + '</div>' +
        '</div>' +
        '<div class="ddb_plus' + (on ? ' ddb_is-selected' : '') + '">' + (on ? '✓' : '+') + '</div>' +
        '</div>';
    }).join('');
    el.noResults.hidden = d.filtered.length !== 0;
  }

  function renderExperts(d) {
    el.expertStrip.innerHTML = CONFIG.experts.map(e => {
      const dis = d.conflict ? !e.any : false;
      const on = !dis && state.expert === e.id;
      return '<div class="ddb_expert-chip' + (on ? ' ddb_is-selected' : '') + (dis ? ' ddb_is-disabled' : '') + '" data-action="select-expert" data-id="' + e.id + '">' +
        '<div class="ddb_avatar">' + e.initials + '</div>' +
        '<div><div class="ddb_chip-name">' + escapeHtml(e.name) + '</div><div class="ddb_chip-role">' + escapeHtml(e.role) + '</div></div>' +
        '</div>';
    }).join('');
  }

  function renderConflictPanel(d) {
    if (!d.conflict) { el.conflictPanel.innerHTML = ''; return; }
    const S = CONFIG.strings;
    let html = '<div class="ddb_conflict-panel"><div class="ddb_conflict-intro">' + escapeHtml(S.assignIntro) + '</div>';
    if (d.autoOn) {
      html += '<div class="ddb_conflict-kicker">' + escapeHtml(S.autoResult) + '</div>';
      html += d.selServices.map(s => {
        const who = CONFIG.experts.find(e => e.id === d.auto[s.id]);
        return '<div class="ddb_auto-row"><div>' + escapeHtml(s.name) + '</div><div class="ddb_auto-who">' + (who ? escapeHtml(who.name) : '—') + '</div></div>';
      }).join('');
      html += '<div class="ddb_conflict-note">' + escapeHtml(S.sameVisit) + '</div>';
    }
    html += '<div class="ddb_conflict-kicker">' + escapeHtml(S.manualTitle) + '</div>';
    html += d.selServices.map(s => {
      const options = CONFIG.experts.filter(e => !e.any && (!e.skills || e.skills.includes(s.id)));
      return '<div class="ddb_assign-group"><div class="ddb_assign-name">' + escapeHtml(s.name) + '</div><div class="ddb_assign-options">' +
        options.map(o => {
          const on = !d.autoOn && state.assign[s.id] === o.id;
          return '<div class="ddb_assign-chip' + (on ? ' ddb_is-selected' : '') + '" data-action="assign-expert" data-service="' + s.id + '" data-id="' + o.id + '">' + escapeHtml(o.name) + '</div>';
        }).join('') + '</div></div>';
    }).join('');
    if (d.conflict && !d.autoOn && !d.manualAllSet) html += '<div class="ddb_conflict-note">' + escapeHtml(S.chooseAll) + '</div>';
    if (d.conflict && !d.autoOn && d.manualAllSet) html += '<div class="ddb_conflict-note">' + escapeHtml(S.sameVisit) + '</div>';
    html += '</div>';
    el.conflictPanel.innerHTML = html;
  }

  function renderNextFree(d) {
    const nf = findNextFree(dates, state.expert);
    const enabled = state.sel.length > 0;
    el.nextFree.classList.toggle('ddb_is-enabled', enabled);
    el.nextFreeValue.textContent = !enabled ? CONFIG.strings.nextFreeUnavailable
      : nf ? (weekdayShort(nf.date) + ', ' + nf.date.getDate() + '. ' + monthShort(nf.date) + ', ' + nf.time + ' Uhr') : '—';
    el.nextFree.dataset.hasTarget = nf ? '1' : '0';
  }

  function monthShort(d) {
    return d.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '');
  }

  function renderDateStrip() {
    el.dateStrip.innerHTML = dates.map((d, i) => {
      const on = state.dateIdx === i;
      return '<div class="ddb_date-chip' + (on ? ' ddb_is-selected' : '') + '" data-action="select-date" data-id="' + i + '">' +
        '<div class="ddb_date-wd">' + weekdayShort(d) + '</div>' +
        '<div class="ddb_date-day">' + d.getDate() + '</div>' +
        '</div>';
    }).join('');
  }

  function renderTimeGrid() {
    el.timeGrid.innerHTML = CONFIG.slots.map((t, i) => {
      const free = state.dateIdx !== null && slotFree(state.dateIdx, i, state.expert);
      const on = state.time === t;
      const disabled = state.dateIdx !== null && !free;
      return '<div class="ddb_time-chip' + (on ? ' ddb_is-selected' : '') + (disabled ? ' ddb_is-disabled' : '') + '" data-action="select-time" data-id="' + t + '">' + t + '</div>';
    }).join('');
  }

  function renderProducts() {
    el.productGrid.innerHTML = CONFIG.products.map(p => {
      const on = state.prod.includes(p.id);
      return '<div class="ddb_prod-row' + (on ? ' ddb_is-selected' : '') + '" data-action="toggle-product" data-id="' + p.id + '">' +
        '<div class="ddb_prod-info"><div class="ddb_prod-name">' + escapeHtml(p.name) + '</div>' +
        '<div class="ddb_prod-desc">' + escapeHtml(p.desc) + ' · ' + fmtPrice(p.price) + '</div></div>' +
        '<div class="ddb_plus' + (on ? ' ddb_is-selected' : '') + '">' + (on ? '✓' : '+') + '</div>' +
        '</div>';
    }).join('');
  }

  function renderPayGrid(d) {
    el.payGrid.innerHTML = CONFIG.payMethods.map(p => {
      const on = d.pay && d.pay.id === p.id;
      return '<div class="ddb_pay-card' + (on ? ' ddb_is-selected' : '') + '" data-action="select-pay" data-id="' + p.id + '">' +
        '<div class="ddb_pay-mark">' + escapeHtml(p.mark) + '</div>' +
        '<div class="ddb_pay-info"><div class="ddb_pay-label">' + escapeHtml(p.label) + '</div><div class="ddb_pay-note">' + escapeHtml(p.note) + '</div></div>' +
        '</div>';
    }).join('');
  }

  function renderConsent() {
    el.privacyBox.classList.toggle('ddb_is-checked', state.okPrivacy);
    el.termsBox.classList.toggle('ddb_is-checked', state.okTerms);
  }

  function summaryRowsHtml(d) {
    return d.selServices.map(s => '<div class="ddb_summary-row"><div class="ddb_summary-name">' + escapeHtml(s.name) + '</div><div class="ddb_summary-price">' + fmtPrice(s.price) + '</div></div>')
      .concat(d.selProds.map(p => '<div class="ddb_summary-row"><div class="ddb_summary-name">' + escapeHtml(p.name) + '</div><div class="ddb_summary-price">' + fmtPrice(p.price) + '</div></div>'))
      .join('');
  }

  function sumExpertText(d) {
    if (d.conflict) {
      if (d.autoOn || d.manualAllSet) {
        const names = [...new Set(state.sel.map(id => {
          const xi = d.autoOn ? d.auto[id] : state.assign[id];
          const x = CONFIG.experts.find(e => e.id === xi);
          return x ? x.name : null;
        }).filter(Boolean))];
        return 'Bei ' + names.join(' + ');
      }
      return CONFIG.strings.multiExperts;
    }
    if (state.expert === 0) return 'Expert:in: egal, wer Zeit hat';
    const e = CONFIG.experts.find(x => x.id === state.expert);
    return e ? 'Bei ' + e.name + ' · ' + e.role : '';
  }

  function renderSummary(d) {
    const hasSel = state.sel.length > 0;
    const S = CONFIG.strings;
    const whenLong = d.dateObj ? dateLong(d.dateObj) + (state.time ? ' · ' + state.time + ' Uhr' : '') : 'Termin noch offen';
    const payLine = d.pay ? (S.payLabel + ': ' + d.pay.label) : '';

    const bodyHtml = hasSel
      ? summaryRowsHtml(d) +
        '<div class="ddb_summary-divider"></div>' +
        '<div class="ddb_summary-meta">' + sumExpertText(d) + '<br>' + escapeHtml(whenLong) + '<br>' + escapeHtml(payLine) + '</div>'
      : '<div class="ddb_summary-empty">' + escapeHtml(S.emptyHint) + '</div>';

    const totalRow = '<div class="ddb_summary-total-row"><div class="ddb_summary-total-label">' + S.total + ' · ' + fmtDur(d.totalDur) + '</div><div class="ddb_summary-total-value">' + fmtPrice(d.total) + '</div></div>';
    el.summaryMobile.innerHTML = bodyHtml + totalRow;
    el.summarySide.innerHTML = bodyHtml;
    el.sideTotalLabel.textContent = S.total + ' · ' + fmtDur(d.totalDur);
    el.sideTotalValue.textContent = fmtPrice(d.total);
    el.sheetBody.innerHTML = bodyHtml;
    el.sheetTotalLabel.textContent = S.total + ' · ' + fmtDur(d.totalDur);
    el.sheetTotalValue.textContent = fmtPrice(d.total);
    el.sheetBackdrop.classList.toggle('ddb_is-open', state.sheetOpen);
    el.sheet.classList.toggle('ddb_is-open', state.sheetOpen);
    el.footerChevron.classList.toggle('ddb_is-open', state.sheetOpen);
  }

  function renderCta(d) {
    const S = CONFIG.strings;
    const ctaLabel = d.pay && d.pay.id !== 'onsite' ? S.payAndBook : S.bookNow;
    [el.bookBtnMobile, el.bookBtnSide].forEach(btn => {
      btn.textContent = ctaLabel;
      btn.classList.toggle('ddb_is-ready', d.ready);
      btn.disabled = !d.ready;
    });
    el.footerTotal.textContent = d.total > 0 ? fmtPrice(d.total) + ' gesamt' : 'Noch leer';
    el.footerHint.textContent = d.missing;
    el.sideHint.textContent = d.missing;
  }

  /* ============================== 6. AKTIONEN ============================== */

  function toggleInArray(arr, id) {
    const i = arr.indexOf(id);
    if (i === -1) arr.push(id); else arr.splice(i, 1);
  }

  function handleAction(action, target) {
    const id = target.dataset.id;
    switch (action) {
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
        state.dateIdx = null; state.time = null; state.autoSlotApplied = false;
        break;
      case 'toggle-product':
        toggleInArray(state.prod, id);
        break;
      case 'select-expert':
        state.expert = Number(id);
        state.dateIdx = null; state.time = null; state.autoSlotApplied = false;
        break;
      case 'assign-expert':
        state.expert = -1;
        state.assign[target.dataset.service] = Number(id);
        state.dateIdx = null; state.time = null; state.autoSlotApplied = false;
        break;
      case 'select-date':
        state.dateIdx = Number(id);
        state.time = null;
        state.autoSlotApplied = true;
        break;
      case 'select-time': {
        const idx = CONFIG.slots.indexOf(id);
        if (state.dateIdx !== null && slotFree(state.dateIdx, idx, state.expert)) { state.time = id; state.autoSlotApplied = true; }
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
      case 'apply-next-free': {
        const nf = findNextFree(dates, state.expert);
        if (nf && state.sel.length) { state.dateIdx = nf.dateIdx; state.time = nf.time; state.autoSlotApplied = true; }
        break;
      }
      case 'book': {
        const d = computeDerived();
        if (d.ready) { state.done = true; state.code = bookingCode(); state.sheetOpen = false; showDone(d); }
        break;
      }
      case 'restart':
        Object.assign(state, { query: '', sel: [], prod: [], expert: 0, assign: {}, dateIdx: null, time: null, autoSlotApplied: false, pay: null, okPrivacy: false, okTerms: false, done: false, code: '', sheetOpen: false });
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
    el.doneWhen.textContent = d.dateObj ? (dateLong(d.dateObj) + (state.time ? ' · ' + state.time + ' Uhr' : '')) : '';
    el.doneServices.textContent = (d.selServices.length === 1 ? d.selServices[0].name : d.selServices.length + ' ' + CONFIG.strings.servicesWord) + ' · ' + sumExpertText(d);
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

  el.nextFree.addEventListener('click', () => { if (el.nextFree.dataset.hasTarget === '1' && state.sel.length) handleAction('apply-next-free', el.nextFree); });
  el.bookBtnMobile.addEventListener('click', () => handleAction('book', el.bookBtnMobile));
  el.bookBtnSide.addEventListener('click', () => handleAction('book', el.bookBtnSide));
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
      state.dateIdx = null;
      state.time = null;
      state.autoSlotApplied = false;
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
    if (base.matches && base.matches('.duo-desk-booking[data-renderer="template"][data-skin="studio"]')) initDuoDeskStudioSkin(base);
    base.querySelectorAll('.duo-desk-booking[data-renderer="template"][data-skin="studio"]').forEach(root => initDuoDeskStudioSkin(root));
  }

  window.DuoDeskBookingSkinInit = window.DuoDeskBookingSkinInit || {};
  window.DuoDeskBookingSkinInit['studio'] = initAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll(document));
  else initAll(document);
  document.addEventListener('duoDeskBookingTemplateMounted', event => {
    const root = event.detail && event.detail.root;
    if (root && root.matches && root.matches('.duo-desk-booking[data-renderer="template"][data-skin="studio"]')) initDuoDeskStudioSkin(root);
  });
})();
