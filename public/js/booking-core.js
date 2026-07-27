(function () {
  function label(key, fallback) {
    return (window.DuoDeskBooking && DuoDeskBooking.labels && DuoDeskBooking.labels[key]) || fallback;
  }

  function post(endpoint, data) {
    return fetch(DuoDeskBooking.restUrl + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data || {})
    }).then(function (response) {
      return response.json().then(function (payload) {
        if (!response.ok || payload.success === false) {
          throw new Error(payload.message || label("networkError", "Network error"));
        }
        return payload;
      });
    });
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char];
    });
  }

  function safeUrl(value) {
    var url = String(value || "").trim();
    if (!url) {
      return "";
    }
    if (/^(https?:)?\/\//i.test(url) || /^mailto:/i.test(url) || url.charAt(0) === "/" || url.charAt(0) === "#") {
      return url;
    }
    return "";
  }

  function safeCssColor(value) {
    var color = String(value || "").trim();
    if (!color) {
      return "";
    }
    if (/^#[0-9a-f]{3,8}$/i.test(color) || /^rgba?\([0-9.,% ]+\)$/i.test(color) || /^hsla?\([0-9.,%deg ]+\)$/i.test(color)) {
      return color;
    }
    return "";
  }

  function csv(value) {
    return String(value || "").split(",").map(function (item) { return item.trim(); }).filter(Boolean);
  }

  function money(value, currency) {
    var amount = parseFloat(value || 0);
    if (!amount) {
      return "";
    }
    try {
      return amount.toLocaleString("de-DE", { style: "currency", currency: currency || "EUR" });
    } catch (error) {
      return amount.toLocaleString("de-DE") + " " + (currency || "EUR");
    }
  }

  function formatDateTime(value) {
    var date = new Date(String(value || "").replace(" ", "T"));
    if (isNaN(date.getTime())) {
      return { date: "", time: "" };
    }
    return {
      date: date.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }),
      time: date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
    };
  }

  function formatDate(value) {
    if (!value) {
      return "";
    }
    var date = new Date(String(value).replace(" ", "T"));
    if (isNaN(date.getTime())) {
      return String(value);
    }
    return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function addDaysIso(days) {
    var date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function datePart(value) {
    var text = String(value || "");
    return text ? text.slice(0, 10) : "";
  }

  function truthy(value) {
    return value === true || value === 1 || value === "1" || value === "true" || value === "yes" || value === "on";
  }

  function numberAttr(root, key, fallback) {
    var value = parseFloat(root.dataset[key]);
    return isNaN(value) ? fallback : value;
  }

  function calendarDateParam(date) {
    return String(date.getFullYear()) +
      String(date.getMonth() + 1).padStart(2, "0") +
      String(date.getDate()).padStart(2, "0") +
      "T" +
      String(date.getHours()).padStart(2, "0") +
      String(date.getMinutes()).padStart(2, "0") +
      "00";
  }

  function sameSlot(left, right) {
    if (!left || !right) {
      return false;
    }
    return String(left.start_date || "") === String(right.start_date || "")
      && String(left.staff_chain || left.staff_id || "") === String(right.staff_chain || right.staff_id || "");
  }

  function normalizeText(value) {
    var text = String(value || "").toLowerCase();
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text;
  }

  function serviceCategory(service) {
    var title = String(service.category_title || service.category_name || service.category_label || service.category || "").trim();
    if (title && title !== "0" && !/^\d+$/.test(title)) {
      return title;
    }
    return label("uncategorized", "Weitere");
  }

  function isTopService(service) {
    return service.is_top_service === true || service.is_top_service === 1 || service.is_top_service === "1";
  }

  function truthyField(service, keys) {
    return keys.some(function (key) {
      return service[key] === true || service[key] === 1 || service[key] === "1" || service[key] === "true";
    });
  }

  function serviceHasTodayAvailability(service) {
    var today = todayIso();
    var nextDate = String(service.next_available_date || service.first_available_date || service.earliest_date || "").slice(0, 10);
    return truthyField(service, ["available_today", "is_available_today", "today_available", "bookable_today"]) || nextDate === today;
  }

  function serviceHasDiscount(service) {
    var price = parseFloat(service.price || 0);
    var discounted = parseFloat(service.discounted_price || service.sale_price || 0);
    return truthyField(service, ["is_last_minute", "last_minute", "has_discount", "is_discounted"]) || (discounted > 0 && price > 0 && discounted < price);
  }

  function serviceIsNew(service) {
    return truthyField(service, ["is_new", "new_service", "is_recent", "recently_added"]);
  }

  function serviceMatchesQuick(service, quick) {
    if (!quick) {
      return true;
    }
    if (quick === "popular") {
      return isTopService(service);
    }
    if (quick === "today") {
      return serviceHasTodayAvailability(service);
    }
    if (quick === "lastminute") {
      return serviceHasDiscount(service);
    }
    if (quick === "new") {
      return serviceIsNew(service);
    }
    return true;
  }

  function quickFilterLabel(quick) {
    return ({
      popular: "Beliebt",
      today: "Heute verfuegbar",
      lastminute: "Last Minute",
      "new": "Neu"
    })[quick] || "Suchergebnisse";
  }

  function visibleCategoryLimit() {
    return 4;
  }

  function categoryOverflowText(count) {
    return count > 0 ? "+ " + count + " weitere" : "";
  }

  function imageHtml(url, alt, fallbackClass) {
    if (url) {
      return '<img src="' + escapeHtml(url) + '" alt="' + escapeHtml(alt) + '" loading="lazy">';
    }
    return '<span class="ddb-image-fallback ' + (fallbackClass || "") + '">' + escapeHtml(String(alt || "?").slice(0, 1).toUpperCase()) + '</span>';
  }

  function initialsFromName(name, fallback) {
    var text = String(name || "").trim();
    if (!text) {
      return fallback || "?";
    }
    var parts = text.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
  }

  function BookingWidget(root) {
    this.root = root;
    this.instance = root.dataset.instance || "";
    this.skin = root.dataset.skin || "lilac";
    this.currency = root.dataset.currency || "EUR";
    this.language = root.dataset.language || "de";
    this.brandName = root.dataset.brandName || "Duo Desk";
    this.isPreview = root.dataset.preview === "1";
    this.privacyUrl = root.dataset.privacyUrl || "";
    this.termsUrl = root.dataset.termsUrl || "";
    this.preselectedServices = csv(root.dataset.services).map(function (id) { return String(id); });
    this.allowedStaff = csv(root.dataset.staff).map(Number);
    this.allowedCategories = csv(root.dataset.categories);
    this.enableProducts = root.dataset.enableProducts !== "0";
    this.fallbacks = {
      service: root.dataset.fallbackServiceImage || "",
      category: root.dataset.fallbackCategoryImage || "",
      staff: root.dataset.fallbackStaffImage || "",
      product: root.dataset.fallbackProductImage || ""
    };
    this.payments = {
      onsite: root.dataset.payOnsite !== "0",
      paypal: root.dataset.payPaypal === "1",
      klarna: root.dataset.payKlarna === "1"
    };
    this.uid = root.id || ("ddb-" + Math.random().toString(36).slice(2));
    this.step = 0;
    this.query = "";
    this.activeCategory = "";
    this.activeQuick = "";
    this.showAllCategories = false;
    this.services = [];
    this.serviceMap = {};
    this.staff = {};
    this.staffSelections = {};
    this.slots = [];
    this.selectedServices = [];
    this.selectedSlot = null;
    this.selectedDate = todayIso();
    this.calendarMonthOffset = 0;
    this.earliestSlot = null;
    this.earliestLoading = false;
    this.selectedProducts = [];
    this.paymentMethods = [];
    this.selectedPaymentMethodId = this.payments.onsite ? 0 : null;
    this.appliedVoucher = null;
    this.contact = { firstName: "", lastName: "", email: "", phone: "", notes: "", voucher: "" };
    this.okPrivacy = false;
    this.okTerms = false;
    this.pendingPrefill = null;
  }

  BookingWidget.prototype.previewServices = function () {
    var serum = { id: 301, title: "Glow Serum", description: "Pflege fuer zuhause.", price: 29, category_title: "Pflege" };
    var mask = { id: 302, title: "Hydra Mask", description: "Feuchtigkeit als Add-on.", price: 19, category_title: "Pflege" };
    return [
      { id: 101, title: "Signature Facial", description: "Intensive Pflege mit Glow-Finish.", duration: 60, price: 89, category_title: "Hautpflege", is_top_service: 1, cross_sell_items: [serum, mask] },
      { id: 102, title: "Express Facial", description: "Schnelle Frische in der Mittagspause.", duration: 30, price: 39, category_title: "Hautpflege", is_top_service: 1 },
      { id: 103, title: "Brow Styling", description: "Form, Pflege und dezente Definition.", duration: 35, price: 45, category_title: "Brows", is_top_service: 0 },
      { id: 104, title: "Balayage Beratung", description: "Farbberatung mit Terminplanung.", duration: 45, price: 59, category_title: "Hair", is_top_service: 1 },
      { id: 105, title: "Manicure Deluxe", description: "Pflege, Shape und Polish.", duration: 50, price: 64, category_title: "Nails", is_top_service: 0 }
    ];
  };

  BookingWidget.prototype.previewStaffList = function () {
    return [
      this.staffAnyOption(),
      { id: 201, first_name: "Mina", last_name: "Keller", role: "Senior Expertin", rating: "4.9" },
      { id: 202, first_name: "Tara", last_name: "Weiss", role: "Skin Specialist", rating: "4.8" },
      { id: 203, first_name: "Lina", last_name: "Roth", role: "Stylistin", rating: "4.9" }
    ];
  };

  BookingWidget.prototype.previewSlotList = function () {
    var first = addDaysIso(1) + " 09:30:00";
    var second = addDaysIso(1) + " 14:00:00";
    var third = addDaysIso(2) + " 11:15:00";
    return [
      { start_date: first, staff_id: 0, staff_chain: "0", staff_label: "Erste freie Expertin", price: 89 },
      { start_date: second, staff_id: 201, staff_chain: "201", staff_label: "Mina Keller", price: 89 },
      { start_date: third, staff_id: 202, staff_chain: "202", staff_label: "Tara Weiss", price: 89 }
    ];
  };

  BookingWidget.prototype.loadPreviewData = function () {
    this.services = this.previewServices();
    this.serviceMap = {};
    this.services.forEach(function (service) {
      this.serviceMap[String(service.id)] = service;
    }, this);
    this.selectedServices = ["101"];
    this.staff = {};
    this.selectedServices.forEach(function (serviceId) {
      this.staff[serviceId] = this.previewStaffList();
      this.staffSelections[serviceId] = 0;
    }, this);
    this.slots = this.previewSlotList();
    this.earliestSlot = this.slots[0];
    this.paymentMethods = [
      { id: 0, title: "Vor Ort bezahlen", type: "onsite", description: "Direkt im Studio" },
      { id: 12, title: "PayPal", type: "paypal_payments_standard", description: "Online bezahlen" },
      { id: 13, title: "Klarna", type: "klarna", description: "Spaeter bezahlen" }
    ];
    this.selectedPaymentMethodId = 0;
  };

  BookingWidget.prototype.init = function () {
    this.renderFrame();
    this.bind();
    this.bindLayoutObserver();
    this.applyCurrentPromotionHash();
    if (this.isPreview) {
      this.loadPreviewData();
      this.render();
      return;
    }
    this.loadPaymentMethods();
    this.loadServices();
  };

  BookingWidget.prototype.acceptsPromotionInstance = function (instance) {
    instance = String(instance || "");
    if (!instance || instance === String(this.instance || "")) {
      return true;
    }

    return document.querySelectorAll('.duo-desk-booking[data-module="booking"]').length === 1;
  };

  BookingWidget.prototype.applyPromotionPayload = function (payload, shouldScroll) {
    if (!payload || !this.acceptsPromotionInstance(payload.instance || "")) {
      return false;
    }

    this.applyPrefill(payload.prefill || {});
    if (shouldScroll !== false && this.root.scrollIntoView) {
      this.root.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    return true;
  };

  BookingWidget.prototype.applyCurrentPromotionHash = function () {
    if (typeof promotionPayloadFromHash !== "function") {
      return;
    }

    this.applyPromotionPayload(promotionPayloadFromHash(window.location.hash || ""), false);
  };

  BookingWidget.prototype.updateLayoutMode = function () {
    var width = this.root.getBoundingClientRect ? this.root.getBoundingClientRect().width : 0;
    var viewportWidth = window.innerWidth || document.documentElement.clientWidth || width || 0;
    var forcedMobilePreview = !!(this.root.closest && this.root.closest(".ddb-ui-preview-frame.is-mobile"));
    if (!width && !viewportWidth && !forcedMobilePreview) {
      return;
    }
    var coarsePointer = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    var hasTouch = !!(navigator.maxTouchPoints || navigator.msMaxTouchPoints);
    var isMobileViewport = viewportWidth > 0 && viewportWidth < 760 && (coarsePointer || hasTouch);
    var isMobile = forcedMobilePreview || isMobileViewport;
    this.root.classList.toggle("is-ddb-mobile", isMobile);
    this.root.classList.toggle("is-ddb-desktop", !isMobile);
  };

  BookingWidget.prototype.bindLayoutObserver = function () {
    var self = this;
    this.updateLayoutMode();
    if (typeof ResizeObserver === "function") {
      this.layoutObserver = new ResizeObserver(function () {
        self.updateLayoutMode();
      });
      this.layoutObserver.observe(this.root);
      return;
    }
    window.addEventListener("resize", function () {
      self.updateLayoutMode();
    });
  };

  BookingWidget.prototype.isBoutique = function () {
    return this.skin === "boutique";
  };

  BookingWidget.prototype.isStudio = function () {
    return this.skin === "studio";
  };

  BookingWidget.prototype.staffAnyOption = function () {
    var isEnglish = String(this.language || "de").slice(0, 2).toLowerCase() === "en";
    if (this.skin === "boutique") {
      return { id: 0, name: isEnglish ? "Anyone" : "Beliebig", title: isEnglish ? "Anyone" : "Beliebig" };
    }
    if (this.skin === "studio") {
      return { id: 0, name: isEnglish ? "Anyone" : "Egal", title: isEnglish ? "Anyone" : "Egal" };
    }
    return { id: 0, name: isEnglish ? "Anyone available" : "Egal, wer Zeit hat", title: isEnglish ? "Anyone available" : "Egal, wer Zeit hat" };
  };

  BookingWidget.prototype.renderFrame = function () {
    if (this.isBoutique()) {
      this.root.innerHTML = [
        '<div class="ddb-shell ddb-shell-boutique">',
        '<header class="ddb-boutique-header ddb-boutique-header-mobile"><button type="button" class="ddb-back" data-action="back">&lsaquo;</button><div><strong class="ddb-step-title"></strong><span class="ddb-boutique-sub">' + escapeHtml(this.brandName) + '</span></div><span></span></header>',
        '<header class="ddb-boutique-desktop-header"><span class="ddb-boutique-brand-mark">' + escapeHtml(String(this.brandName || "D").slice(0, 1).toUpperCase()) + '</span><div><strong>' + escapeHtml(this.brandName) + '</strong><span>Online Termin buchen</span></div><button type="button" class="ddb-boutique-back-link" data-action="back">&lsaquo; Zurueck</button></header>',
        '<div class="ddb-boutique-stepper"></div>',
        '<div class="ddb-error" hidden></div>',
        '<main class="ddb-stage"></main>',
        '<footer class="ddb-boutique-footer"><div class="ddb-footer-copy"></div><button type="button" class="ddb-primary" data-action="next"></button></footer>',
        '</div>'
      ].join("");
      return;
    }

    if (this.isStudio()) {
      this.root.innerHTML = [
        '<div class="ddb-shell ddb-shell-studio">',
        '<main class="ddb-stage"></main>',
        '<aside class="ddb-summary"></aside>',
        '<footer class="ddb-footer"><div class="ddb-footer-copy"></div><button type="button" class="ddb-primary" data-action="next"></button></footer>',
        '<div class="ddb-error" hidden></div>',
        '</div>'
      ].join("");
      return;
    }

    this.root.innerHTML = [
      '<div class="ddb-shell">',
      '<header class="ddb-header"><button type="button" class="ddb-back" data-action="back">&lsaquo;</button><div><p>' + escapeHtml(this.brandName) + '</p><strong class="ddb-step-title"></strong></div><span class="ddb-step-badge"></span></header>',
      '<div class="ddb-progress"><span></span></div>',
      '<div class="ddb-error" hidden></div>',
      '<main class="ddb-stage"></main>',
      '<aside class="ddb-summary"></aside>',
      '<footer class="ddb-footer"><div class="ddb-footer-copy"></div><button type="button" class="ddb-primary" data-action="next"></button></footer>',
      '</div>'
    ].join("");
  };

  BookingWidget.prototype.bind = function () {
    var self = this;
    this.root.addEventListener("click", function (event) {
      var consentLink = event.target.closest("[data-consent-url]");
      if (consentLink) {
        event.preventDefault();
        event.stopPropagation();
        window.open(consentLink.dataset.consentUrl, "_blank", "noopener,noreferrer");
        return;
      }
      var action = event.target.closest("[data-action]");
      var dateChoice = event.target.closest("[data-date-choice]");
      var service = event.target.closest("[data-service-id]");
      var category = event.target.closest("[data-category]");
      var quick = event.target.closest("[data-quick-filter]");
      var staff = event.target.closest("[data-staff-service]");
      var slot = event.target.closest("[data-slot-index]");
      var product = event.target.closest("[data-product-id]");
      var slider = event.target.closest("[data-slider-dir]");
      if (slider) {
        self.handleSlider(slider);
      } else if (dateChoice) {
        self.selectDate(dateChoice.dataset.dateChoice || todayIso());
      } else if (service) {
        self.toggleService(String(service.dataset.serviceId || ""));
      } else if (category) {
        self.activeCategory = category.dataset.category || "";
        self.query = "";
        self.activeQuick = "";
        self.render();
      } else if (quick) {
        self.activeQuick = self.activeQuick === quick.dataset.quickFilter ? "" : (quick.dataset.quickFilter || "");
        self.activeCategory = "";
        self.query = "";
        self.render();
      } else if (action && action.dataset.action === "show-more-categories") {
        self.showAllCategories = true;
        self.render();
      } else if (action && action.dataset.action === "hide-more-categories") {
        self.showAllCategories = false;
        self.render();
      } else if (staff) {
        self.staffSelections[staff.dataset.staffService] = parseInt(staff.dataset.staffId, 10) || 0;
        self.selectedSlot = null;
        self.earliestSlot = null;
        if (self.isStudio()) {
          self.findSlots({ startDate: self.selectedDate, strictDay: true });
          return;
        }
        self.render();
      } else if (slot) {
        self.selectedSlot = self.slots[parseInt(slot.dataset.slotIndex, 10)] || null;
        self.render();
      } else if (product) {
        self.toggleProduct(parseInt(product.dataset.productId, 10));
      } else if (action) {
        self.handleAction(action.dataset.action);
      }
    });

    this.root.addEventListener("input", function (event) {
      if (event.target.classList.contains("ddb-search-input")) {
        self.query = event.target.value || "";
        self.activeCategory = "";
        self.activeQuick = "";
        self.render();
        return;
      }
      if (event.target.classList.contains("ddb-date-input")) {
        self.selectedDate = event.target.value || todayIso();
        self.selectedSlot = null;
        self.earliestSlot = null;
        self.syncNextButtons();
        return;
      }
      if (event.target.classList.contains("ddb-first-name")) {
        self.contact.firstName = event.target.value || "";
      } else if (event.target.classList.contains("ddb-last-name")) {
        self.contact.lastName = event.target.value || "";
      } else if (event.target.classList.contains("ddb-email")) {
        self.contact.email = event.target.value || "";
      } else if (event.target.classList.contains("ddb-phone")) {
        self.contact.phone = event.target.value || "";
      } else if (event.target.classList.contains("ddb-notes")) {
        self.contact.notes = event.target.value || "";
      } else if (event.target.classList.contains("ddb-voucher")) {
        self.contact.voucher = event.target.value || "";
      }
      if (event.target.closest(".ddb-contact, .ddb-review-card, .ddb-studio-section")) {
        self.syncNextButtons();
      }
    });

    this.root.addEventListener("change", function (event) {
      if (event.target.classList.contains("ddb-payment-input")) {
        self.selectedPaymentMethodId = parseInt(event.target.value, 10) || 0;
        self.render();
      } else if (event.target.classList.contains("ddb-legal")) {
        self.okPrivacy = event.target.checked;
        self.okTerms = event.target.checked;
        self.syncNextButtons();
      } else if (event.target.classList.contains("ddb-privacy")) {
        self.okPrivacy = event.target.checked;
        self.syncNextButtons();
      } else if (event.target.classList.contains("ddb-terms")) {
        self.okTerms = event.target.checked;
        self.syncNextButtons();
      }
    });

    document.addEventListener("duoDeskBookingPrefill", function (event) {
      var detail = event.detail || {};
      if (!self.acceptsPromotionInstance(detail.instance || "")) {
        return;
      }
      self.applyPromotionPayload(detail, true);
    });
  };

  BookingWidget.prototype.loadServices = function () {
    var self = this;
    this.setLoading(true);
    post("get_services", { instance: this.instance }).then(function (payload) {
      self.services = (payload.data || []).filter(function (service) {
        return !self.allowedCategories.length || self.allowedCategories.indexOf(serviceCategory(service)) !== -1;
      });
      self.serviceMap = {};
      self.services.forEach(function (service) {
        self.serviceMap[String(service.id)] = service;
      });
      if (self.preselectedServices.length) {
        self.selectedServices = self.preselectedServices.filter(function (id) { return self.serviceMap[id]; });
      }
      if (self.pendingPrefill) {
        self.applyPrefill(self.pendingPrefill);
        self.pendingPrefill = null;
      }
      self.render();
      if (self.selectedServices.length) {
        self.loadStaff();
      }
    }).catch(function (error) {
      self.showError(error.message);
    }).finally(function () {
      self.setLoading(false);
    });
  };

  BookingWidget.prototype.loadStaff = function () {
    var self = this;
    if (!this.selectedServices.length) {
      return;
    }
    if (this.isPreview) {
      this.selectedServices.forEach(function (serviceId) {
        this.staff[serviceId] = this.previewStaffList();
        if (this.staffSelections[serviceId] === undefined) {
          this.staffSelections[serviceId] = 0;
        }
      }, this);
      if (this.isStudio()) {
        this.findSlots({ startDate: this.selectedDate, strictDay: true });
        return;
      }
      this.render();
      return;
    }
    post("get_staff", { instance: this.instance, service_ids: this.selectedServices.join(",") }).then(function (payload) {
      self.staff = payload.data || {};
      self.selectedServices.forEach(function (serviceId) {
        var list = (self.staff[serviceId] || []).filter(function (person) {
          var id = parseInt(person.id, 10) || 0;
          return !self.allowedStaff.length || id === 0 || self.allowedStaff.indexOf(id) !== -1;
        });
        if (self.skin !== "noir" && !list.some(function (person) { return (parseInt(person.id, 10) || 0) === 0; })) {
          list.unshift(self.staffAnyOption());
        }
        self.staff[serviceId] = list;
        if (self.staffSelections[serviceId] === undefined) {
          self.staffSelections[serviceId] = list.length ? (parseInt(list[0].id, 10) || 0) : 0;
        }
      });
      if (self.isStudio()) {
        self.findSlots({ startDate: self.selectedDate, strictDay: true });
        return;
      }
      self.render();
    }).catch(function (error) {
      self.showError(error.message);
    });
  };

  BookingWidget.prototype.loadPaymentMethods = function () {
    var self = this;
    var methods = [];
    if (this.payments.onsite) {
      methods.push({ id: 0, title: "Vor Ort bezahlen", type: "onsite" });
    }

    post("get_payment_methods", { instance: this.instance }).then(function (payload) {
      (payload.data || []).forEach(function (method) {
        if (method.type === "paypal_payments_standard" && !self.payments.paypal) {
          return;
        }
        if (method.type === "klarna" && !self.payments.klarna) {
          return;
        }
        if (method.type === "stripe" && self.root.dataset.payStripe !== "1") {
          return;
        }
        methods.push(method);
      });
      self.paymentMethods = methods;
      if (!self.hasValidPaymentSelection() && methods.length) {
        self.selectedPaymentMethodId = parseInt(methods[0].id, 10) || 0;
      }
      if (self.isStudio() || self.steps()[self.step].key === "contact") {
        self.render();
      }
    }).catch(function () {
      self.paymentMethods = methods;
      if (self.isStudio() || self.steps()[self.step].key === "contact") {
        self.render();
      }
    });
  };

  BookingWidget.prototype.slotStepIndex = function () {
    var steps = this.steps();
    for (var i = 0; i < steps.length; i += 1) {
      if (steps[i].key === "slots") {
        return i;
      }
    }
    return this.step;
  };

  BookingWidget.prototype.stepIndexByKey = function (key) {
    var steps = this.steps();
    for (var i = 0; i < steps.length; i += 1) {
      if (steps[i].key === key) {
        return i;
      }
    }
    return -1;
  };
  BookingWidget.prototype.selectedStaffIds = function () {
    var self = this;
    return this.selectedServices.map(function (serviceId) { return self.staffSelections[serviceId] || 0; });
  };

  BookingWidget.prototype.findSlots = function (options) {
    options = options || {};
    var self = this;
    var dateInput = this.root.querySelector(".ddb-date-input");
    var startDate = options.startDate || (dateInput ? dateInput.value : this.selectedDate) || todayIso();
    var selectedTarget = options.selectedSlot || this.selectedSlot;
    var payload = {
      instance: this.instance,
      service_ids: this.selectedServices.join(","),
      staff_ids: this.selectedStaffIds().join(","),
      start_date: startDate,
      time_of_day: "any",
      limit: options.limit || 12
    };
    if (options.strictDay) {
      payload.strict_day = "1";
    }
    this.selectedDate = startDate;
    this.calendarMonthOffset = monthOffsetFromToday(this.selectedDate);
    if (this.isPreview) {
      this.slots = this.previewSlotList();
      if (options.selectFirst && this.slots.length) {
        this.selectedSlot = this.slots[0];
      } else if (selectedTarget) {
        this.selectedSlot = this.slots.filter(function (slot) { return sameSlot(slot, selectedTarget); })[0] || selectedTarget;
      }
      this.step = this.slotStepIndex();
      this.render();
      return Promise.resolve();
    }
    this.setLoading(true);
    this.clearError();
    return post("get_smart_slots", payload).then(function (payload) {
      self.slots = payload.data || [];
      if (options.selectFirst && self.slots.length) {
        self.selectedSlot = self.slots[0];
      } else if (selectedTarget) {
        self.selectedSlot = self.slots.filter(function (slot) { return sameSlot(slot, selectedTarget); })[0] || selectedTarget;
      } else {
        self.selectedSlot = null;
      }
      if (self.selectedSlot) {
        self.selectedDate = datePart(self.selectedSlot.start_date) || startDate;
      }
      self.calendarMonthOffset = monthOffsetFromToday(self.selectedDate);
      self.step = self.slotStepIndex();
      self.render();
    }).catch(function (error) {
      self.showError(error.message);
    }).finally(function () {
      self.setLoading(false);
    });
  };

  BookingWidget.prototype.findEarliestSlot = function () {
    var self = this;
    if (!this.selectedServices.length) {
      this.showError(label("chooseService", "Choose at least one service."));
      return Promise.resolve();
    }
    if (this.isPreview) {
      this.earliestSlot = this.previewSlotList()[0];
      this.selectedSlot = this.earliestSlot;
      this.selectedDate = datePart(this.selectedSlot.start_date) || this.selectedDate;
      this.step = this.slotStepIndex();
      this.render();
      return Promise.resolve();
    }
    this.earliestLoading = true;
    this.earliestSlot = null;
    this.setLoading(true);
    this.clearError();
    this.render();
    return post("get_smart_slots", {
      instance: this.instance,
      service_ids: this.selectedServices.join(","),
      staff_ids: this.selectedStaffIds().join(","),
      start_date: todayIso(),
      time_of_day: "any",
      limit: 1
    }).then(function (payload) {
      var slot = (payload.data || [])[0];
      if (!slot) {
        throw new Error(label("noEarliestSlot", "In den naechsten Tagen wurde kein Termin gefunden."));
      }
      self.earliestSlot = slot;
      self.selectedSlot = slot;
      self.selectedDate = datePart(slot.start_date) || todayIso();
      self.calendarMonthOffset = monthOffsetFromToday(self.selectedDate);
      self.earliestLoading = false;
      return self.findSlots({ startDate: self.selectedDate, selectedSlot: slot, strictDay: true });
    }).catch(function (error) {
      self.earliestLoading = false;
      self.showError(error.message);
    }).finally(function () {
      self.setLoading(false);
    });
  };

  BookingWidget.prototype.render = function () {
    if (this.isStudio()) {
      this.renderStudio();
      return;
    }

    if (this.isBoutique()) {
      this.renderBoutique();
      return;
    }

    this.renderClassic();
  };

  BookingWidget.prototype.renderClassic = function () {
    var steps = this.steps();
    if (this.step >= steps.length) {
      this.step = steps.length - 1;
    }
    this.root.querySelector(".ddb-step-title").textContent = steps[this.step].title;
    this.root.querySelector(".ddb-step-badge").textContent = (this.step + 1) + "/" + steps.length;
    this.root.querySelector(".ddb-progress span").style.width = ((this.step + 1) / steps.length * 100) + "%";
    this.root.querySelector(".ddb-stage").innerHTML = steps[this.step].render.call(this);
    this.root.querySelector(".ddb-summary").innerHTML = this.summaryHtml();
    this.root.querySelector(".ddb-footer-copy").innerHTML = this.footerSummaryHtml();
    this.root.querySelectorAll('[data-action="next"]').forEach(function (button) {
      var disabled = !this.canGoNext();
      button.textContent = this.nextLabel();
      button.disabled = disabled;
      button.setAttribute("aria-disabled", disabled ? "true" : "false");
      button.classList.toggle("is-disabled", disabled);
    }, this);
    this.root.querySelector(".ddb-back").hidden = this.step === 0;
    this.enhanceSliders();
  };

  BookingWidget.prototype.steps = function () {
    if (this.isBoutique()) {
      return this.boutiqueSteps();
    }

    var list = [
      { key: "services", title: "Leistung waehlen", render: this.renderServices },
      { key: "staff", title: "Expertin waehlen", render: this.renderStaff },
      { key: "slots", title: "Termin finden", render: this.renderSlots },
    ];
    if (this.hasProductStep()) {
      list.push({ key: "products", title: label("products", "Passend zu deiner Buchung"), render: this.renderProducts });
    }
    list.push({ key: "contact", title: label("contact", "Deine Kontaktdaten"), render: this.renderContact });
    return list;
  };

  BookingWidget.prototype.boutiqueSteps = function () {
    var list = [
      { key: "services", title: "Leistung waehlen", caption: "Leistung", render: this.renderBoutiqueServices },
      { key: "staff", title: "Wer verwoehnt dich?", caption: "Expertin", render: this.renderBoutiqueStaff },
      { key: "slots", title: "Wann passt es dir?", caption: "Termin", render: this.renderBoutiqueSlots }
    ];
    if (this.hasProductStep()) {
      list.push({ key: "products", title: "Passend zu deiner Buchung", caption: "Produkte", render: this.renderBoutiqueProducts });
    }
    list.push({ key: "contact", title: "Pruefen & buchen", caption: "Buchen", render: this.renderBoutiqueContact });
    return list;
  };

  BookingWidget.prototype.hasProductStep = function () {
    if (!this.enableProducts) {
      return false;
    }
    if (!this.selectedServices.length) {
      return true;
    }
    return this.products().length > 0;
  };

  BookingWidget.prototype.renderBoutique = function () {
    var steps = this.steps();
    if (this.step >= steps.length) {
      this.step = steps.length - 1;
    }
    var current = steps[this.step];
    this.root.querySelectorAll(".ddb-step-title").forEach(function (title) {
      title.textContent = current.title;
    });
    var stage = this.root.querySelector(".ddb-stage");
    if (stage) {
      stage.innerHTML = current.render.call(this);
    }
    var stepper = this.root.querySelector(".ddb-boutique-stepper");
    if (stepper) {
      var stepCaption = "Schritt " + (this.step + 1) + " von " + steps.length + " · " + (current.caption || current.title);
      stepper.innerHTML = '<div class="ddb-boutique-segments">' + steps.map(function (step, index) {
        return '<span class="' + (index <= this.step ? "is-active" : "") + '"></span>';
      }, this).join("") + '</div><div class="ddb-boutique-caption">' + escapeHtml(stepCaption) + '</div>';
    }
    var footer = this.root.querySelector(".ddb-footer-copy");
    if (footer) {
      footer.innerHTML = this.boutiqueFooterCopy();
    }
    this.root.querySelectorAll('[data-action="next"]').forEach(function (button) {
      var disabled = !this.canGoNext();
      button.textContent = this.nextLabel();
      button.disabled = disabled;
      button.setAttribute("aria-disabled", disabled ? "true" : "false");
      button.classList.toggle("is-disabled", disabled);
    }, this);
    this.root.querySelectorAll(".ddb-back, .ddb-boutique-back-link").forEach(function (back) {
      back.hidden = this.step === 0;
    }, this);
    this.enhanceSliders();
  };

  BookingWidget.prototype.renderStudio = function () {
    var stage = this.root.querySelector(".ddb-stage");
    if (!stage) {
      return;
    }
    var sections = [
      '<div class="ddb-studio-head"><div><strong>Termin buchen</strong><p>' + escapeHtml(this.footerCopy()) + '</p></div><span>' + escapeHtml(this.brandName) + '</span></div>',
      this.studioSection("01", "Leistung", this.renderStudioServices()),
      this.studioSection("02", "Expertin", this.renderStudioStaff()),
      this.studioSection("03", "Termin", this.renderStudioSlots())
    ];
    if (this.hasProductStep()) {
      sections.push(this.studioSection("04", "Produkte", this.renderStudioProducts()));
      sections.push(this.studioSection("05", "Buchung", this.renderStudioBooking()));
    } else {
      sections.push(this.studioSection("04", "Buchung", this.renderStudioBooking()));
    }
    sections.push('<div class="ddb-studio-mobile-summary">' + this.studioSummaryHtml() + '</div>');
    stage.innerHTML = sections.join("");

    var summary = this.root.querySelector(".ddb-summary");
    if (summary) {
      summary.innerHTML = this.studioSummaryHtml();
    }
    var footer = this.root.querySelector(".ddb-footer-copy");
    if (footer) {
      footer.innerHTML = '<strong>' + escapeHtml(this.summaryTotalLabel() || "0 EUR") + '</strong><span>' + escapeHtml(this.studioMissingHint()) + '</span>';
    }
    this.root.querySelectorAll('[data-action="next"]').forEach(function (button) {
      var disabled = !this.canGoNext();
      button.textContent = this.nextLabel();
      button.disabled = disabled;
      button.setAttribute("aria-disabled", disabled ? "true" : "false");
      button.classList.toggle("is-disabled", disabled);
    }, this);
    this.enhanceSliders();
  };

  BookingWidget.prototype.studioSection = function (number, title, body) {
    return '<section class="ddb-studio-section"><div class="ddb-studio-section-head"><span>' + number + '</span><strong>' + escapeHtml(title) + '</strong><i></i></div>' + body + '</section>';
  };

  BookingWidget.prototype.enhanceSliders = function () {
    var selectors = [
      ".ddb-quick-picks",
      ".ddb-date-strip-lilac",
      ".ddb-date-strip-studio",
      ".ddb-atelier-popular .ddb-card-grid",
      ".ddb-studio-popular",
      ".ddb-studio-chips",
      ".ddb-popular .ddb-card-grid"
    ];
    selectors.forEach(function (selector) {
      Array.prototype.slice.call(this.root.querySelectorAll(selector)).forEach(function (track) {
        if (this.skin === "lilac" && track.matches(".ddb-card-grid") && track.closest(".ddb-popular")) {
          return;
        }
        if (track.closest(".ddb-slider") || track.children.length < 2) {
          return;
        }
        track.classList.add("ddb-slider-track");
        var slider = document.createElement("div");
        slider.className = "ddb-slider";
        var prev = document.createElement("button");
        var next = document.createElement("button");
        prev.type = "button";
        next.type = "button";
        prev.className = "ddb-slider-nav is-prev";
        next.className = "ddb-slider-nav is-next";
        prev.dataset.sliderDir = "prev";
        next.dataset.sliderDir = "next";
        prev.setAttribute("aria-label", "Zurueck");
        next.setAttribute("aria-label", "Weiter");
        prev.innerHTML = "&lsaquo;";
        next.innerHTML = "&rsaquo;";
        track.parentNode.insertBefore(slider, track);
        slider.appendChild(prev);
        slider.appendChild(track);
        slider.appendChild(next);
        window.requestAnimationFrame(function () {
          this.updateSliderNav(slider);
        }.bind(this));
        track.addEventListener("scroll", function () {
          this.updateSliderNav(slider);
        }.bind(this), { passive: true });
      }, this);
    }, this);
  };

  BookingWidget.prototype.handleSlider = function (button) {
    var slider = button.closest(".ddb-slider");
    var track = slider ? slider.querySelector(".ddb-slider-track") : null;
    if (!track) {
      return;
    }
    var direction = button.dataset.sliderDir === "prev" ? -1 : 1;
    var distance = Math.max(220, Math.floor(track.clientWidth * 0.82));
    track.scrollBy({ left: direction * distance, behavior: "smooth" });
    window.setTimeout(function () {
      this.updateSliderNav(slider);
    }.bind(this), 240);
  };

  BookingWidget.prototype.updateSliderNav = function (slider) {
    var track = slider ? slider.querySelector(".ddb-slider-track") : null;
    if (!track) {
      return;
    }
    var prev = slider.querySelector('[data-slider-dir="prev"]');
    var next = slider.querySelector('[data-slider-dir="next"]');
    var max = Math.max(0, track.scrollWidth - track.clientWidth - 2);
    if (prev) {
      prev.disabled = track.scrollLeft <= 2;
    }
    if (next) {
      next.disabled = track.scrollLeft >= max;
    }
    slider.classList.toggle("is-scrollable", max > 2);
  };

  BookingWidget.prototype.renderServices = function () {
    if (this.skin === "lilac") {
      return this.renderLilacServices();
    }
    if (this.skin === "atelier") {
      return this.renderAtelierServices();
    }
    if (this.skin === "noir") {
      return this.renderNoirServices();
    }

    var allCategories = this.categories();
    var categories = this.showAllCategories ? allCategories : allCategories.slice(0, visibleCategoryLimit());
    var overflow = allCategories.length - categories.length;
    var services = this.filteredServices();
    var popular = this.services.filter(isTopService).slice(0, 4);
    var categoryCards = categories.map(function (category) {
      return '<button type="button" class="ddb-category-card" data-category="' + escapeHtml(category.title) + '">' + imageHtml(category.image_url || this.fallbacks.category, category.title, "is-category") + '<strong>' + escapeHtml(category.title) + '</strong><span>' + category.count + ' Leistungen</span></button>';
    }, this).join("");
    if (this.showAllCategories && allCategories.length > visibleCategoryLimit()) {
      categoryCards += '<button type="button" class="ddb-category-card ddb-category-card-more" data-action="hide-more-categories"><strong>Top Kategorien</strong><span>kompakte Ansicht</span></button>';
    } else if (overflow > 0) {
      categoryCards += '<button type="button" class="ddb-category-card ddb-category-card-more" data-action="show-more-categories"><strong>' + escapeHtml(categoryOverflowText(overflow)) + '</strong><span>alle anzeigen</span></button>';
    }
    return [
      '<section class="ddb-search"><span>Suche</span><input class="ddb-search-input" type="search" value="' + escapeHtml(this.query) + '" placeholder="Leistung suchen"></section>',
      popular.length ? '<section class="ddb-block ddb-popular"><h3>Beliebte Leistungen</h3><div class="ddb-card-grid">' + popular.map(this.serviceCardHtml, this).join("") + '</div></section>' : "",
      '<section class="ddb-block"><h3>Wonach suchst du?</h3><div class="ddb-category-grid">' + categoryCards + '</div></section>',
      '<section class="ddb-block"><h3>' + escapeHtml(this.activeCategory || (this.query ? "Suchergebnisse" : "Alle Leistungen")) + '</h3><div class="ddb-service-list">' + (services.map(this.serviceCardHtml, this).join("") || '<p class="ddb-empty">Keine Treffer.</p>') + '</div></section>'
    ].join("");
  };

  BookingWidget.prototype.renderLilacServices = function () {
    var allCategories = this.categories();
    var categories = this.showAllCategories ? allCategories : allCategories.slice(0, visibleCategoryLimit());
    var overflow = allCategories.length - categories.length;
    var categoryCards = categories.map(this.categoryTileHtml, this).join("");
    if (this.showAllCategories && allCategories.length > visibleCategoryLimit()) {
      categoryCards += '<button type="button" class="ddb-category-card ddb-category-card-lilac ddb-category-card-more" data-action="hide-more-categories"><strong>Top Kategorien</strong><span>kompakte Ansicht</span></button>';
    } else if (overflow > 0) {
      categoryCards += '<button type="button" class="ddb-category-card ddb-category-card-lilac ddb-category-card-more" data-action="show-more-categories"><strong>' + escapeHtml(categoryOverflowText(overflow)) + '</strong><span>alle anzeigen</span></button>';
    }
    var services = this.filteredServices();
    var popular = this.services.filter(isTopService).slice(0, 4);
    if (this.activeCategory || this.query) {
      return [
        '<button type="button" class="ddb-link-back" data-category="">&lsaquo; Alle Kategorien</button>',
        '<section class="ddb-block"><h3>' + escapeHtml(this.activeCategory || "Suchergebnisse") + '</h3><div class="ddb-service-list">' + (services.map(this.serviceRowHtml, this).join("") || '<p class="ddb-empty">Keine Treffer.</p>') + '</div></section>'
      ].join("");
    }
    return [
      popular.length ? '<section class="ddb-block ddb-popular"><p class="ddb-overline">Oft gebucht</p><div class="ddb-card-grid">' + popular.map(this.serviceCardHtml, this).join("") + '</div></section>' : "",
      '<section class="ddb-block"><p class="ddb-overline">Top Kategorien</p><div class="ddb-category-grid">' + categoryCards + '</div></section>'
    ].join("");
  };

  BookingWidget.prototype.renderAtelierServices = function () {
    var groups = this.groupedServices();
    var popular = this.services.filter(isTopService).slice(0, 4);
    return [
      '<section class="ddb-search ddb-search-line"><span>Suche</span><input class="ddb-search-input" type="search" value="' + escapeHtml(this.query) + '" placeholder="Wonach suchst du?"></section>',
      !this.query && popular.length ? '<div class="ddb-quick-picks">' + popular.map(function (service) {
        return '<button type="button" data-service-id="' + escapeHtml(String(service.id || "")) + '">' + escapeHtml(service.title || "") + '</button>';
      }).join("") + '</div>' : "",
      !this.query && popular.length ? '<section class="ddb-block ddb-atelier-popular"><p class="ddb-overline">Beliebte Leistungen</p><div class="ddb-card-grid">' + popular.map(this.serviceCardHtml, this).join("") + '</div></section>' : "",
      groups.map(function (group) {
        return '<section class="ddb-block ddb-atelier-group"><h3>' + escapeHtml(group.title) + '</h3><div class="ddb-service-list">' + group.services.map(this.serviceRowHtml, this).join("") + '</div></section>';
      }, this).join("") || '<p class="ddb-empty">Keine Treffer.</p>'
    ].join("");
  };

  BookingWidget.prototype.renderNoirServices = function () {
    var rituals = this.services.filter(isTopService).slice(0, 3);
    var singles = this.services.filter(function (service) { return !isTopService(service); });
    if (!rituals.length) {
      rituals = this.services.slice(0, 3);
      singles = this.services.slice(3);
    }
    return [
      rituals.length ? '<section class="ddb-noir-rituals">' + rituals.map(this.serviceCardHtml, this).join("") + '</section>' : "",
      '<div class="ddb-noir-separator"><span></span><strong>Einzelleistungen</strong><span></span></div>',
      '<section class="ddb-service-list ddb-noir-singles">' + (singles.map(this.serviceRowHtml, this).join("") || '<p class="ddb-empty">Keine weiteren Leistungen.</p>') + '</section>'
    ].join("");
  };

  BookingWidget.prototype.serviceCardHtml = function (service) {
    var id = String(service.id || "");
    var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
    var selected = this.selectedServices.indexOf(id) !== -1 ? " is-selected" : "";
    var pressed = selected ? "true" : "false";
    var image = service.image_url || service.image || this.fallbacks.service;
    var check = this.serviceControlHtml(!!selected);
    var duration = (parseInt(service.duration || 0, 10) || 30) + ' Min.';
    var meta = duration + ' &middot; ' + money(price, this.currency);
    var category = escapeHtml(serviceCategory(service));
    var title = escapeHtml(service.title || "");
    var description = escapeHtml(service.description || "");

    if (this.skin === "lilac") {
      return '<button type="button" class="ddb-service-card ddb-service-card-lilac' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-service-top"><span class="ddb-pill">&#9733; Beliebt</span>' + check + '</span><strong>' + title + '</strong><small>' + meta + '</small></button>';
    }

    if (this.skin === "atelier") {
      return '<button type="button" class="ddb-service-card ddb-service-card-atelier' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-pill">&#9733; Beliebt</span><strong>' + title + '</strong><small>' + meta + '</small></button>';
    }

    if (this.skin === "noir") {
      return '<button type="button" class="ddb-service-card ddb-service-card-noir' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-service-top"><span class="ddb-pill">' + category + '</span>' + check + '</span><strong>' + title + '</strong><p>' + description + '</p><span class="ddb-service-price-row"><em>' + money(price, this.currency) + '</em><small>' + duration + '</small></span></button>';
    }

    if (this.skin === "studio") {
      return '<button type="button" class="ddb-service-card ddb-service-card-studio' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-pill">&#9733; Beliebt</span><strong>' + title + '</strong><small>' + meta + '</small></button>';
    }

    if (this.skin === "boutique") {
      return '<button type="button" class="ddb-service-card ddb-service-card-boutique' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-service-top"><span><span class="ddb-pill">Beliebt</span><span class="ddb-service-category">' + category + '</span></span>' + check + '</span><strong>' + title + '</strong><p>' + description + '</p><small>' + meta + '</small></button>';
    }

    return '<button type="button" class="ddb-service-card' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-service-top"><span>' + category + '</span>' + check + '</span>' + imageHtml(image, service.title, "is-service") + '<strong>' + title + '</strong><small>' + duration + '</small><em>' + money(price, this.currency) + '</em></button>';
  };

  BookingWidget.prototype.serviceRowHtml = function (service) {
    var id = String(service.id || "");
    var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
    var selected = this.selectedServices.indexOf(id) !== -1 ? " is-selected" : "";
    var pressed = selected ? "true" : "false";
    var badge = isTopService(service) ? '<span class="ddb-pill">Beliebt</span>' : "";
    var check = this.serviceControlHtml(!!selected);
    var duration = (parseInt(service.duration || 0, 10) || 30) + ' Min.';
    var meta = duration + ' &middot; ' + money(price, this.currency);
    var title = escapeHtml(service.title || "");
    var description = escapeHtml(service.description || "");
    var category = escapeHtml(serviceCategory(service));

    if (this.skin === "atelier") {
      return '<button type="button" class="ddb-service-row ddb-service-row-atelier' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '">' + check + '<div><strong>' + title + '</strong><small>' + duration + '</small></div><em>' + money(price, this.currency) + '</em></button>';
    }

    if (this.skin === "noir") {
      return '<button type="button" class="ddb-service-row ddb-service-row-noir' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '">' + check + '<div><strong>' + title + '</strong><small>' + duration + '</small></div><em>' + money(price, this.currency) + '</em></button>';
    }

    if (this.skin === "studio") {
      return '<button type="button" class="ddb-service-row ddb-service-row-studio' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><div><strong>' + title + '</strong><small>' + meta + '</small></div>' + check + '</button>';
    }

    if (this.skin === "boutique") {
      return '<button type="button" class="ddb-service-row ddb-service-row-boutique' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><div><div class="ddb-row-meta">' + badge + '<span>' + category + '</span></div><strong>' + title + '</strong><p>' + description + '</p><small>' + meta + '</small></div>' + check + '</button>';
    }

    return '<button type="button" class="ddb-service-row ddb-service-row-lilac' + selected + '" data-service-id="' + id + '" aria-pressed="' + pressed + '"><div><div class="ddb-row-meta">' + badge + '<span>' + category + '</span></div><strong>' + title + '</strong><p>' + description + '</p><small>' + meta + '</small></div>' + check + '</button>';
  };

  BookingWidget.prototype.serviceControlHtml = function (selected) {
    if (this.skin === "studio") {
      return '<i class="ddb-service-plus">' + (selected ? "&#10003;" : "+") + '</i>';
    }
    return '<i class="ddb-select-check">' + (selected ? "&#10003;" : "") + '</i>';
  };

  BookingWidget.prototype.categoryMediaHtml = function (category, variant) {
    var title = category.title || "";
    var image = category.image_url || this.fallbacks.category || "";
    var initial = String(title || "?").slice(0, 1).toUpperCase();
    var className = "ddb-category-media ddb-category-media-" + escapeHtml(variant || this.skin || "default");
    if (image) {
      return '<span class="' + className + '"><img src="' + escapeHtml(image) + '" alt="' + escapeHtml(title) + '" loading="lazy"></span>';
    }
    return '<span class="' + className + '"><i>' + escapeHtml(initial) + '</i></span>';
  };

  BookingWidget.prototype.categoryTileHtml = function (category) {
    var title = escapeHtml(category.title);
    var count = category.count + ' Leistungen';
    if (this.skin === "lilac") {
      return '<button type="button" class="ddb-category-card ddb-category-card-lilac" data-category="' + title + '">' + this.categoryMediaHtml(category, "lilac") + '<strong>' + title + '</strong><span>' + escapeHtml(count) + '</span></button>';
    }
    if (this.skin === "boutique") {
      return '<button type="button" class="ddb-category-card ddb-category-card-boutique" data-category="' + title + '">' + this.categoryMediaHtml(category, "boutique") + '<strong>' + title + '</strong><span>' + escapeHtml(count) + '</span></button>';
    }
    return '<button type="button" class="ddb-category-card" data-category="' + title + '">' + imageHtml(category.image_url || this.fallbacks.category, category.title, "is-category") + '<strong>' + title + '</strong><span>' + escapeHtml(count) + '</span></button>';
  };

  BookingWidget.prototype.productPrice = function (product) {
    return product.rate !== null && product.rate !== undefined ? product.rate : product.price;
  };

  BookingWidget.prototype.productControlHtml = function (selected) {
    if (this.skin === "studio") {
      return '<i class="ddb-product-plus">' + (selected ? "&#10003;" : "+") + '</i>';
    }
    return '<i class="ddb-select-check">' + (selected ? "&#10003;" : "") + '</i>';
  };

  BookingWidget.prototype.productSwatchHtml = function (product, extraClass) {
    var image = product.image_url || product.image || "";
    var title = product.title || product.name || "";
    if (image) {
      return imageHtml(image, title, "is-product " + (extraClass || ""));
    }
    return '<span class="ddb-product-swatch ' + escapeHtml(extraClass || "") + '">' + escapeHtml((title || "P").charAt(0).toUpperCase()) + '</span>';
  };

  BookingWidget.prototype.productCategory = function (product) {
    return product.category_title || product.category_name || product.category || label("products", "Produkte");
  };

  BookingWidget.prototype.productCardHtml = function (product) {
    var id = parseInt(product.id, 10);
    var selected = this.selectedProducts.indexOf(id) !== -1;
    var active = selected ? " is-selected" : "";
    var pressed = selected ? "true" : "false";
    var check = this.productControlHtml(selected);
    var title = escapeHtml(product.title || product.name || "");
    var description = escapeHtml(product.description || product.desc || "");
    var price = money(this.productPrice(product), this.currency);
    var category = escapeHtml(this.productCategory(product));

    if (this.skin === "lilac") {
      return '<button type="button" class="ddb-product-card ddb-product-card-lilac' + active + '" data-product-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-product-top">' + this.productSwatchHtml(product, "ddb-product-swatch-lilac") + check + '</span><strong>' + title + '</strong><span>' + description + '</span><em>' + price + '</em></button>';
    }

    if (this.skin === "atelier") {
      return '<button type="button" class="ddb-product-card ddb-product-row ddb-product-row-atelier' + active + '" data-product-id="' + id + '" aria-pressed="' + pressed + '">' + check + '<span class="ddb-product-main"><strong>' + title + '</strong><span>' + description + '</span></span><em>' + price + '</em></button>';
    }

    if (this.skin === "noir") {
      return '<button type="button" class="ddb-product-card ddb-product-card-noir' + active + '" data-product-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-product-top"><em>' + price + '</em>' + check + '</span><strong>' + title + '</strong><span>' + description + '</span></button>';
    }

    if (this.skin === "studio") {
      return '<button type="button" class="ddb-product-card ddb-product-row ddb-product-row-studio' + active + '" data-product-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-product-main"><strong>' + title + '</strong><span>' + description + ' &middot; ' + price + '</span></span>' + check + '</button>';
    }

    if (this.skin === "boutique") {
      return '<button type="button" class="ddb-product-card ddb-product-card-boutique' + active + '" data-product-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-product-boutique-inner">' + this.productSwatchHtml(product, "ddb-product-swatch-boutique") + '<span class="ddb-product-main"><small>' + category + '</small><strong>' + title + '</strong><span>' + description + '</span><span class="ddb-product-bottom"><em>' + price + '</em>' + check + '</span></span></span></button>';
    }

    return '<button type="button" class="ddb-product-card' + active + '" data-product-id="' + id + '" aria-pressed="' + pressed + '"><span class="ddb-product-top">' + this.productSwatchHtml(product, "") + check + '</span><strong>' + title + '</strong><span>' + description + '</span><em>' + price + '</em></button>';
  };
  BookingWidget.prototype.renderBoutiqueServices = function () {
    var allCategories = this.categories();
    var categories = this.showAllCategories ? allCategories : allCategories.slice(0, visibleCategoryLimit());
    var overflow = allCategories.length - categories.length;
    var services = this.filteredServices();
    var popular = this.services.filter(isTopService).slice(0, 4);
    var categoryCards = categories.map(this.boutiqueCategoryHtml, this).join("");
    if (this.showAllCategories && allCategories.length > visibleCategoryLimit()) {
      categoryCards += '<button type="button" class="ddb-boutique-category-card ddb-category-card-more" data-action="hide-more-categories"><strong>Top Kategorien</strong><span>kompakte Ansicht</span></button>';
    } else if (overflow > 0) {
      categoryCards += '<button type="button" class="ddb-boutique-category-card ddb-category-card-more" data-action="show-more-categories"><strong>' + escapeHtml(categoryOverflowText(overflow)) + '</strong><span>alle anzeigen</span></button>';
    }
    var isResult = !!(this.query || this.activeCategory || this.activeQuick);
    var resultTitle = this.activeQuick ? quickFilterLabel(this.activeQuick) : (this.activeCategory || "Suchergebnisse");
    var quickFilters = [
      { key: "popular", label: "Beliebt" },
      { key: "today", label: "Heute verfuegbar" },
      { key: "lastminute", label: "Last Minute" },
      { key: "new", label: "Neu" }
    ].map(function (quick) {
      var active = this.activeQuick === quick.key ? " is-active" : "";
      return '<button type="button" class="' + active + '" data-quick-filter="' + quick.key + '" aria-pressed="' + (active ? "true" : "false") + '">' + escapeHtml(quick.label) + '</button>';
    }, this).join("");
    return [
      '<section class="ddb-boutique-search ddb-search"><span>Suche</span><input class="ddb-search-input" type="search" value="' + escapeHtml(this.query) + '" placeholder="Leistung suchen, z. B. Balayage"></section>',
      isResult ? '<button type="button" class="ddb-link-back" data-category="">&lsaquo; Uebersicht</button><h2>' + escapeHtml(resultTitle) + '</h2><p class="ddb-overline">' + services.length + ' Treffer</p><div class="ddb-boutique-service-grid">' + (services.map(this.boutiqueServiceHtml, this).join("") || '<p class="ddb-empty">Keine Treffer.</p>') + '</div>' : [
        '<div class="ddb-quick-picks ddb-quick-picks-boutique">' + quickFilters + '</div>',
        '<h2>Wonach suchst du?</h2><div class="ddb-category-grid ddb-boutique-category-grid">' + categoryCards + '</div>',
        popular.length ? '<h2>Beliebte Leistungen</h2><div class="ddb-boutique-service-grid">' + popular.map(this.boutiqueServiceHtml, this).join("") + '</div>' : ""
      ].join("")
    ].join("");
  };

  BookingWidget.prototype.boutiqueServiceBadge = function (service) {
    if (service.is_last_minute || service.last_minute) {
      return "Last Minute";
    }
    if (service.is_new || service.is_new_service) {
      return "Neu";
    }
    if (isTopService(service)) {
      return "Beliebt";
    }
    return "";
  };

  BookingWidget.prototype.boutiqueServiceHtml = function (service) {
    var id = String(service.id || "");
    var selected = this.selectedServices.indexOf(id) !== -1;
    var active = selected ? " is-selected" : "";
    var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
    var duration = (parseInt(service.duration || 0, 10) || 30) + ' Min.';
    var category = serviceCategory(service);
    var badge = this.boutiqueServiceBadge(service);
    var description = service.description || "";
    return [
      '<button type="button" class="ddb-boutique-service-card' + active + '" data-service-id="' + id + '" aria-pressed="' + (selected ? "true" : "false") + '">',
      '<span class="ddb-boutique-service-head">',
      '<span class="ddb-boutique-service-kicker">',
      badge ? '<span class="ddb-boutique-badge">' + escapeHtml(badge) + '</span>' : '',
      '<span>' + escapeHtml(category) + '</span>',
      '</span>',
      '<span class="ddb-boutique-radio"><i></i></span>',
      '</span>',
      '<strong>' + escapeHtml(service.title || "") + '</strong>',
      description ? '<p>' + escapeHtml(description) + '</p>' : '',
      '<span class="ddb-boutique-service-meta"><small>' + escapeHtml(duration) + '</small><b>' + money(price, this.currency) + '</b></span>',
      '</button>'
    ].join("");
  };

  BookingWidget.prototype.boutiqueCategoryHtml = function (category) {
    var title = category.title || "";
    return [
      '<button type="button" class="ddb-boutique-category-card" data-category="' + escapeHtml(title) + '">',
      this.categoryMediaHtml(category, "boutique"),
      '<strong>' + escapeHtml(title) + '</strong>',
      '<span>' + category.count + ' Leistungen</span>',
      '</button>'
    ].join("");
  };

  BookingWidget.prototype.renderBoutiqueStaff = function () {
    return '<h2>Wer verwoehnt dich?</h2><p class="ddb-muted">Waehle eine Expertin oder ueberlass uns die Wahl.</p>' + this.boutiqueStaffListHtml();
  };

  BookingWidget.prototype.renderBoutiqueSlots = function () {
    var earliestParts = this.earliestSlot ? formatDateTime(this.earliestSlot.start_date) : null;
    var earliestLabel = this.earliestLoading
      ? label("earliestSearching", "Wird gesucht...")
      : earliestParts
        ? [earliestParts.date, earliestParts.time].filter(Boolean).join(" - ")
        : label("earliestHint", "Berechnet aus deiner Auswahl");
    return [
      '<h2>Wann passt es dir?</h2>',
      '<section class="ddb-next-free ddb-next-free-boutique"><button type="button" data-action="earliest-slot"><span>&rarr;</span><strong>' + escapeHtml(label("earliestAppointment", label("nextFree", "Fruehester Termin"))) + '</strong><small>' + escapeHtml(earliestLabel) + '</small></button></section>',
      this.boutiqueCalendarHtml(),
      this.renderSlotSections()
    ].join("");
  };

  BookingWidget.prototype.renderBoutiqueProducts = function () {
    var products = this.products();
    if (!products.length) {
      return '<h2>Passend zu deiner Buchung</h2><p class="ddb-empty">Fuer deine Auswahl haben wir aktuell keine passenden Produkte.</p>';
    }
    return '<h2>Passend zu deiner Buchung</h2><p class="ddb-muted">Ergaenze deinen Termin mit Pflegeprodukten - ganz optional.</p><section class="ddb-boutique-products"><div class="ddb-boutique-product-grid">' + products.map(this.boutiqueProductHtml, this).join("") + '</div></section>';
  };

  BookingWidget.prototype.boutiqueStaffListHtml = function () {
    if (!this.selectedServices.length) {
      return '<p class="ddb-empty">Bitte zuerst eine Leistung waehlen.</p>';
    }
    return this.selectedServices.map(function (serviceId) {
      var service = this.serviceMap[serviceId] || {};
      var people = this.staff[serviceId] || [];
      var title = this.selectedServices.length > 1 ? '<h3>' + escapeHtml(service.title || "") + '</h3>' : "";
      return '<section class="ddb-boutique-staff-block">' + title + '<div class="ddb-boutique-staff-grid">' + people.map(function (person) {
        return this.boutiqueStaffHtml(person, serviceId);
      }, this).join("") + '</div></section>';
    }, this).join("");
  };

  BookingWidget.prototype.boutiqueStaffHtml = function (person, serviceId) {
    var id = parseInt(person.id, 10) || 0;
    var selected = parseInt(this.staffSelections[serviceId], 10) === id;
    var name = this.staffName(person);
    var role = this.staffRole(person, "boutique");
    var rating = id === 0 || !person.rating ? "" : '<span class="ddb-boutique-staff-rating">&#9733; ' + escapeHtml(person.rating) + '</span>';
    return [
      '<button type="button" class="ddb-boutique-staff-card' + (selected ? ' is-selected' : '') + '" data-staff-service="' + serviceId + '" data-staff-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">',
      this.staffAvatarHtml(person, name, "boutique"),
      '<span class="ddb-boutique-staff-main"><strong>' + escapeHtml(name) + '</strong><span>' + escapeHtml(role) + '</span></span>',
      rating,
      '<span class="ddb-boutique-radio"><i></i></span>',
      '</button>'
    ].join("");
  };

  BookingWidget.prototype.boutiqueProductHtml = function (product) {
    var id = parseInt(product.id, 10);
    var selected = this.selectedProducts.indexOf(id) !== -1;
    var title = product.title || product.name || "";
    var description = product.description || product.desc || "";
    return [
      '<button type="button" class="ddb-boutique-product-card' + (selected ? ' is-selected' : '') + '" data-product-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">',
      '<span class="ddb-boutique-product-inner">',
      this.productSwatchHtml(product, "ddb-product-swatch-boutique"),
      '<span class="ddb-boutique-product-main">',
      '<small>' + escapeHtml(this.productCategory(product)) + '</small>',
      '<strong>' + escapeHtml(title) + '</strong>',
      description ? '<span>' + escapeHtml(description) + '</span>' : '',
      '<span class="ddb-boutique-product-bottom"><em>' + money(this.productPrice(product), this.currency) + '</em><i class="ddb-boutique-radio"><b></b></i></span>',
      '</span>',
      '</span>',
      '</button>'
    ].join("");
  };

  BookingWidget.prototype.consentLinkHtml = function (text, url) {
    var cleanUrl = safeUrl(url);
    if (cleanUrl) {
      return '<a class="ddb-consent-link" href="' + escapeHtml(cleanUrl) + '" data-consent-url="' + escapeHtml(cleanUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(text) + '</a>';
    }
    return '<span class="ddb-consent-link">' + escapeHtml(text) + '</span>';
  };

  BookingWidget.prototype.privacyConsentHtml = function (extraClass) {
    var className = extraClass ? ' ' + extraClass : '';
    return '<label class="ddb-check ddb-consent-option' + className + '"><input class="ddb-privacy" type="checkbox"' + (this.okPrivacy ? " checked" : "") + '><span class="ddb-consent-box"><b></b></span><span class="ddb-consent-copy">Ich akzeptiere die ' + this.consentLinkHtml("Datenschutzerklaerung", this.privacyUrl) + '. *</span></label>';
  };

  BookingWidget.prototype.termsConsentHtml = function (extraClass) {
    var className = extraClass ? ' ' + extraClass : '';
    return '<label class="ddb-check ddb-consent-option' + className + '"><input class="ddb-terms" type="checkbox"' + (this.okTerms ? " checked" : "") + '><span class="ddb-consent-box"><b></b></span><span class="ddb-consent-copy">Ich akzeptiere die ' + this.consentLinkHtml("Buchungsbedingungen", this.termsUrl) + '. *</span></label>';
  };

  BookingWidget.prototype.combinedConsentHtml = function (extraClass) {
    var className = extraClass ? ' ' + extraClass : '';
    return '<label class="ddb-check ddb-consent-option' + className + '"><input class="ddb-legal" type="checkbox"' + (this.okPrivacy && this.okTerms ? " checked" : "") + '><span class="ddb-consent-box"><b></b></span><span class="ddb-consent-copy">Ich akzeptiere die ' + this.consentLinkHtml("AGB", this.termsUrl) + ' und die ' + this.consentLinkHtml("Datenschutzerklaerung", this.privacyUrl) + ' und stimme der Kontaktaufnahme zur Terminbestaetigung zu.</span></label>';
  };

  BookingWidget.prototype.renderBoutiqueContact = function () {
    return [
      '<h2>Deine Kontaktdaten</h2>',
      '<p class="ddb-muted">Damit wir deinen Termin bestaetigen koennen.</p>',
      '<section class="ddb-contact ddb-contact-grid">',
      '<label><span>Vorname *</span><input class="ddb-first-name" value="' + escapeHtml(this.contact.firstName) + '" placeholder="Alex"></label>',
      '<label><span>Nachname</span><input class="ddb-last-name" value="' + escapeHtml(this.contact.lastName) + '" placeholder="Muster"></label>',
      '<label><span>E-Mail *</span><input class="ddb-email" type="email" value="' + escapeHtml(this.contact.email) + '" placeholder="name@email.de"></label>',
      '<label><span>Telefon</span><input class="ddb-phone" value="' + escapeHtml(this.contact.phone) + '" placeholder="+49 ..."></label>',
      '<label class="ddb-span-2"><span>Notiz optional</span><textarea class="ddb-notes" rows="3" placeholder="Wuensche, Allergien, Anmerkungen ...">' + escapeHtml(this.contact.notes) + '</textarea></label>',
      this.combinedConsentHtml("ddb-span-2"),
      '</section>',
      '<div class="ddb-final-review-head"><span>Pruefen</span><h2>Pruefen & buchen</h2></div>',
      '<div class="ddb-final-review">' + this.renderBoutiqueReview() + '</div>'
    ].join("");
  };

  BookingWidget.prototype.renderBoutiqueReview = function () {
    return [
      '<section class="ddb-review-card ddb-review-brand"><div class="ddb-review-image" aria-hidden="true"></div><div><h2>' + escapeHtml(this.brandName) + '</h2><p>Online Terminbuchung</p></div></section>',
      '<section class="ddb-review-card"><h3>Buchungsdetails</h3>' + this.bookingRowsHtml() + '</section>',
      '<section class="ddb-review-card"><h3>Zahlungsart</h3><div class="ddb-payment">' + this.paymentHtml() + '</div></section>',
      '<section class="ddb-review-card"><h3>Gutschein</h3><div class="ddb-voucher-row"><input class="ddb-voucher" value="' + escapeHtml(this.contact.voucher) + '" placeholder="Code eingeben"><button type="button" class="ddb-secondary" data-action="apply-voucher">Einloesen</button></div>' + (this.appliedVoucher ? '<p class="ddb-muted">Gutschein angewendet.</p>' : '') + '</section>',
      '<section class="ddb-review-card"><h3>Preisuebersicht</h3>' + this.pricingRowsHtml() + '</section>',
      '<p class="ddb-review-note">Die Verfuegbarkeit wird beim Buchen final geprueft. Es entstehen noch keine Kosten, sofern keine Online-Zahlung ausgewaehlt ist.</p>'
    ].join("");
  };

  BookingWidget.prototype.renderStudioServices = function () {
    var popular = this.services.filter(isTopService).slice(0, 4);
    return [
      popular.length ? '<div class="ddb-studio-popular">' + popular.map(this.serviceCardHtml, this).join("") + '</div>' : "",
      '<section class="ddb-search"><span>Suche</span><input class="ddb-search-input" type="search" value="' + escapeHtml(this.query) + '" placeholder="Leistung suchen"></section>',
      '<div class="ddb-studio-list">' + (this.filteredServices().map(this.serviceRowHtml, this).join("") || '<p class="ddb-empty">Keine Treffer.</p>') + '</div>'
    ].join("");
  };

  BookingWidget.prototype.renderStudioStaff = function () {
    if (!this.selectedServices.length) {
      return '<p class="ddb-empty">Bitte zuerst eine Leistung waehlen.</p>';
    }
    if (this.selectedServices.length === 1) {
      return this.renderStaffSections("studio", "ddb-studio-chips");
    }
    return this.staffAutoHtml("studio") + '<p class="ddb-staff-manual-title">Manuell pro Leistung</p>' + this.renderStaffSections("studio", "ddb-studio-chips");
  };

  BookingWidget.prototype.renderStudioSlots = function () {
    return this.renderStudioSlotsBlock();
  };

  BookingWidget.prototype.renderStudioProducts = function () {
    return this.renderProducts();
  };

  BookingWidget.prototype.renderStudioContact = function () {
    return [
      '<section class="ddb-contact ddb-contact-grid">',
      '<input class="ddb-first-name" value="' + escapeHtml(this.contact.firstName) + '" placeholder="Vorname *">',
      '<input class="ddb-last-name" value="' + escapeHtml(this.contact.lastName) + '" placeholder="Nachname">',
      '<input class="ddb-email" type="email" value="' + escapeHtml(this.contact.email) + '" placeholder="E-Mail *">',
      '<input class="ddb-phone" value="' + escapeHtml(this.contact.phone) + '" placeholder="Telefon">',
      '</section>'
    ].join("");
  };

  BookingWidget.prototype.renderStudioPayment = function () {
    return [
      '<div class="ddb-payment">' + this.paymentHtml() + '</div>',
      '<div class="ddb-studio-consents">',
      this.privacyConsentHtml(),
      this.termsConsentHtml(),
      '</div>'
    ].join("");
  };

  BookingWidget.prototype.renderStudioBooking = function () {
    return '<div class="ddb-studio-booking">' + this.renderStudioContact() + this.renderStudioPayment() + '</div>';
  };

  BookingWidget.prototype.renderStaff = function () {
    if (this.skin === "atelier") {
      return this.renderAtelierStaff();
    }
    if (this.skin === "noir") {
      return this.renderNoirStaff();
    }
    return this.renderLilacStaff();
  };

  BookingWidget.prototype.staffAutoActive = function () {
    if (!this.selectedServices.length) {
      return false;
    }
    return this.selectedServices.every(function (serviceId) {
      return (parseInt(this.staffSelections[serviceId], 10) || 0) === 0;
    }, this);
  };

  BookingWidget.prototype.autoStaffNameForService = function (serviceId) {
    var people = this.staff[serviceId] || [];
    var person = people.filter(function (item) {
      return (parseInt(item.id, 10) || 0) !== 0;
    })[0];
    return person ? this.staffName(person) : "Team";
  };

  BookingWidget.prototype.applyAutoStaff = function () {
    this.selectedServices.forEach(function (serviceId) {
      this.staffSelections[serviceId] = 0;
    }, this);
    this.selectedSlot = null;
    this.earliestSlot = null;
    this.slots = [];
    this.render();
  };

  BookingWidget.prototype.staffAutoHtml = function (variant) {
    var active = this.staffAutoActive();
    var rows = this.selectedServices.map(function (serviceId) {
      var service = this.serviceMap[serviceId] || {};
      return '<div class="ddb-staff-auto-row"><span>' + escapeHtml(service.title || "Leistung") + '</span><strong>' + escapeHtml(this.autoStaffNameForService(serviceId)) + '</strong></div>';
    }, this).join("");
    return [
      '<section class="ddb-staff-auto ddb-staff-auto-' + escapeHtml(variant) + (active ? ' is-selected' : '') + '">',
      '<button type="button" class="ddb-staff-auto-button" data-action="auto-staff" aria-pressed="' + (active ? 'true' : 'false') + '"><span class="ddb-staff-check">' + (active ? '&#10003;' : '') + '</span><span class="ddb-staff-auto-main"><strong>Automatisch zuordnen</strong><small>DUO Desk waehlt pro Leistung die passende verfuegbare Person.</small></span></button>',
      rows ? '<div class="ddb-staff-auto-rows">' + rows + '</div>' : '',
      '</section>'
    ].join("");
  };

  BookingWidget.prototype.renderStaffSections = function (variant, containerClass) {
    if (!this.selectedServices.length) {
      return '<p class="ddb-empty">Bitte zuerst eine Leistung waehlen.</p>';
    }
    return this.selectedServices.map(function (serviceId) {
      var service = this.serviceMap[serviceId] || {};
      var people = this.staff[serviceId] || [];
      var title = this.selectedServices.length > 1 ? '<h3>' + escapeHtml(service.title || "") + '</h3>' : "";
      return '<section class="ddb-block ddb-staff-block ddb-staff-block-' + variant + '">' + title + '<div class="' + containerClass + '">' + people.map(function (person) {
        return this.staffCardHtml(person, serviceId, variant);
      }, this).join("") + '</div></section>';
    }, this).join("");
  };

  BookingWidget.prototype.renderLilacStaff = function () {
    return this.renderStaffSections("lilac", "ddb-staff-list ddb-staff-list-lilac");
  };

  BookingWidget.prototype.renderAtelierStaff = function () {
    if (!this.selectedServices.length) {
      return '<p class="ddb-empty">Bitte zuerst eine Leistung waehlen.</p>';
    }
    if (this.selectedServices.length === 1) {
      return this.renderStaffSections("atelier", "ddb-staff-list ddb-staff-list-atelier");
    }
    return this.staffAutoHtml("atelier") + '<p class="ddb-staff-manual-title">Manuell pro Leistung</p>' + this.renderStaffSections("atelier", "ddb-staff-list ddb-staff-list-atelier");
  };

  BookingWidget.prototype.renderNoirStaff = function () {
    return this.renderStaffSections("noir", "ddb-staff-grid ddb-staff-grid-noir");
  };

  BookingWidget.prototype.renderBoutiqueStaffList = function () {
    return this.renderStaffSections("boutique", "ddb-staff-list ddb-staff-list-boutique");
  };

  BookingWidget.prototype.staffName = function (person) {
    var name = ((person.first_name || "") + " " + (person.last_name || "")).trim();
    return name || person.name || person.title || "Team";
  };

  BookingWidget.prototype.staffRole = function (person, variant) {
    var id = parseInt(person.id, 10) || 0;
    if (id === 0) {
      if (variant === "boutique") {
        return "Erste/r verfuegbare/r Experte/in";
      }
      if (variant === "studio") {
        return "Naechster freier Slot";
      }
      return "Schnellster freier Termin";
    }
    return person.role || person.job_title || person.position || person.specialization || "Expertin";
  };

  BookingWidget.prototype.staffAvatarHtml = function (person, name, variant) {
    var image = person.image_url || person.avatar_url || this.fallbacks.staff;
    var isPerson = parseInt(person.id, 10) || 0;
    var initials = isPerson ? escapeHtml(initialsFromName(name, "EX")) : "&#9733;";
    var avatarBg = safeCssColor(person.avatar_bg || person.avatar_background || person.tint || person.website_avatar_bg || "");
    var avatarColor = safeCssColor(person.avatar_color || person.fg || person.website_avatar_color || "");
    var style = [
      avatarBg ? "--ddb-staff-avatar-bg:" + avatarBg : "",
      avatarColor ? "--ddb-staff-avatar-color:" + avatarColor : ""
    ].filter(Boolean).join(";");
    return '<span class="ddb-staff-avatar ddb-staff-avatar-' + variant + '"' + (style ? ' style="' + escapeHtml(style) + '"' : '') + '>' + (image ? '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(name) + '" loading="lazy">' : '<i>' + initials + '</i>') + '</span>';
  };

  BookingWidget.prototype.staffRatingHtml = function (person) {
    if (!person.rating) {
      return "";
    }
    return '<small class="ddb-staff-rating">&#9733; ' + escapeHtml(person.rating) + '</small>';
  };

  BookingWidget.prototype.staffCardHtml = function (person, serviceId, variant) {
    var id = parseInt(person.id, 10) || 0;
    var active = parseInt(this.staffSelections[serviceId], 10) === id ? " is-selected" : "";
    var pressed = active ? "true" : "false";
    var name = this.staffName(person);
    var role = this.staffRole(person, variant);
    var rating = id === 0 ? "" : this.staffRatingHtml(person);
    var avatar = this.staffAvatarHtml(person, name, variant);
    var attrs = ' data-staff-service="' + serviceId + '" data-staff-id="' + id + '" aria-pressed="' + pressed + '"';

    if (variant === "atelier") {
      return '<button type="button" class="ddb-staff-card ddb-staff-card-atelier' + active + '"' + attrs + '><span class="ddb-staff-check">' + (active ? "&#10003;" : "") + '</span><span class="ddb-staff-main"><strong>' + escapeHtml(name) + '</strong><span class="ddb-staff-role">' + escapeHtml(role) + '</span></span>' + rating + '</button>';
    }
    if (variant === "noir") {
      return '<button type="button" class="ddb-staff-card ddb-staff-card-noir' + active + '"' + attrs + '>' + avatar + '<strong>' + escapeHtml(name) + '</strong><span class="ddb-staff-role">' + escapeHtml(role) + '</span>' + rating + '</button>';
    }
    if (variant === "studio") {
      return '<button type="button" class="ddb-studio-chip ddb-staff-card-studio' + active + '"' + attrs + '>' + avatar + '<span class="ddb-staff-main"><strong>' + escapeHtml(name) + '</strong><small class="ddb-staff-role">' + escapeHtml(role) + '</small></span></button>';
    }
    if (variant === "boutique") {
      return '<button type="button" class="ddb-staff-card ddb-staff-card-boutique' + active + '"' + attrs + '>' + avatar + '<span class="ddb-staff-main"><strong>' + escapeHtml(name) + '</strong><span class="ddb-staff-role">' + escapeHtml(role) + '</span></span>' + rating + '<span class="ddb-staff-radio"><i></i></span></button>';
    }
    return '<button type="button" class="ddb-staff-card ddb-staff-card-lilac' + active + '"' + attrs + '>' + avatar + '<span class="ddb-staff-main"><strong>' + escapeHtml(name) + '</strong><span class="ddb-staff-role">' + escapeHtml(role) + '</span></span>' + rating + '<span class="ddb-staff-radio"><i></i></span></button>';
  };

  BookingWidget.prototype.selectDate = function (date) {
    this.selectedDate = date || todayIso();
    this.calendarMonthOffset = monthOffsetFromToday(this.selectedDate);
    this.selectedSlot = null;
    this.earliestSlot = null;
    this.findSlots({ startDate: this.selectedDate, strictDay: true });
  };

  function monthOffsetFromToday(iso) {
    var today = new Date(todayIso() + "T12:00:00");
    var target = new Date(String(iso || todayIso()) + "T12:00:00");
    if (isNaN(target.getTime())) {
      return 0;
    }
    return Math.max(0, (target.getFullYear() - today.getFullYear()) * 12 + target.getMonth() - today.getMonth());
  }

  function isoFromDate(date) {
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  BookingWidget.prototype.atelierCalendarHtml = function () {
    var today = todayIso();
    var selectedDate = this.selectedDate || today;
    var base = new Date(today + "T12:00:00");
    base.setDate(1);
    base.setMonth(base.getMonth() + (this.calendarMonthOffset || 0));
    var month = base.getMonth();
    var year = base.getFullYear();
    var first = new Date(year, month, 1, 12, 0, 0, 0);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var leading = (first.getDay() + 6) % 7;
    var cells = [];
    var weekdays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    for (var h = 0; h < weekdays.length; h += 1) {
      cells.push('<span class="ddb-atelier-weekday">' + weekdays[h] + '</span>');
    }
    for (var i = 0; i < leading; i += 1) {
      cells.push('<span class="ddb-atelier-day is-empty"></span>');
    }
    for (var day = 1; day <= daysInMonth; day += 1) {
      var date = new Date(year, month, day, 12, 0, 0, 0);
      var iso = isoFromDate(date);
      var disabled = iso < today;
      var selected = iso === selectedDate;
      var attrs = disabled ? ' disabled aria-disabled="true"' : ' data-date-choice="' + iso + '"';
      cells.push('<button type="button" class="ddb-atelier-day' + (selected ? ' is-selected' : '') + (disabled ? ' is-disabled' : '') + '"' + attrs + '><span>' + day + '</span></button>');
    }
    return [
      '<section class="ddb-atelier-calendar">',
      '<header><button type="button" class="ddb-calendar-nav" data-action="calendar-prev"' + ((this.calendarMonthOffset || 0) <= 0 ? ' aria-disabled="true"' : '') + '>&lsaquo;</button><strong>' + escapeHtml(base.toLocaleDateString("de-DE", { month: "long", year: "numeric" })) + '</strong><button type="button" class="ddb-calendar-nav" data-action="calendar-next">&rsaquo;</button></header>',
      '<div class="ddb-atelier-calendar-grid">' + cells.join("") + '</div>',
      '</section>'
    ].join("");
  };

  BookingWidget.prototype.boutiqueCalendarHtml = function () {
    var today = todayIso();
    var selectedDate = this.selectedDate || today;
    var base = new Date(today + "T12:00:00");
    base.setDate(1);
    base.setMonth(base.getMonth() + (this.calendarMonthOffset || 0));
    var month = base.getMonth();
    var year = base.getFullYear();
    var first = new Date(year, month, 1, 12, 0, 0, 0);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var leading = first.getDay();
    var cells = [];
    var weekdays = ["SO", "MO", "DI", "MI", "DO", "FR", "SA"];
    for (var h = 0; h < weekdays.length; h += 1) {
      cells.push('<span class="ddb-boutique-weekday">' + weekdays[h] + '</span>');
    }
    for (var i = 0; i < leading; i += 1) {
      cells.push('<span class="ddb-boutique-day is-empty"></span>');
    }
    for (var day = 1; day <= daysInMonth; day += 1) {
      var date = new Date(year, month, day, 12, 0, 0, 0);
      var iso = isoFromDate(date);
      var disabled = iso < today;
      var selected = iso === selectedDate;
      var attrs = disabled ? ' disabled aria-disabled="true"' : ' data-date-choice="' + iso + '"';
      cells.push('<button type="button" class="ddb-boutique-day' + (selected ? ' is-selected' : '') + (disabled ? ' is-disabled' : '') + '"' + attrs + '><span>' + day + '</span></button>');
    }
    var monthLabel = base.toLocaleDateString("de-DE", { month: "short", year: "numeric" }).replace(".", "");
    return [
      '<section class="ddb-boutique-calendar">',
      '<header><strong>' + escapeHtml(monthLabel) + '</strong><span class="ddb-boutique-calendar-navs"><button type="button" class="ddb-calendar-nav" data-action="calendar-prev"' + ((this.calendarMonthOffset || 0) <= 0 ? ' aria-disabled="true"' : '') + '>&lsaquo;</button><button type="button" class="ddb-calendar-nav" data-action="calendar-next">&rsaquo;</button></span></header>',
      '<div class="ddb-boutique-calendar-grid">' + cells.join("") + '</div>',
      '</section>'
    ].join("");
  };
  BookingWidget.prototype.dateChoicesHtml = function () {
    var selectedDate = this.selectedDate || todayIso();
    var count = (this.skin === "atelier" || this.skin === "boutique") ? 21 : 7;
    var items = [];
    for (var i = 0; i < count; i += 1) {
      var iso = addDaysIso(i);
      var date = new Date(iso + "T12:00:00");
      var active = iso === selectedDate ? " is-selected" : "";
      var weekday = date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
      var day = date.toLocaleDateString("de-DE", { day: "2-digit" });
      var month = date.toLocaleDateString("de-DE", { month: "short" }).replace(".", "");
      items.push('<button type="button" class="ddb-date-choice' + active + '" data-date-choice="' + iso + '"><span>' + escapeHtml(weekday) + '</span><strong>' + escapeHtml(day) + '</strong><small>' + escapeHtml(month) + '</small></button>');
    }
    return '<section class="ddb-date-strip ddb-date-strip-' + escapeHtml(this.skin) + '">' + items.join("") + '</section>';
  };
  BookingWidget.prototype.slotPeriod = function (slot) {
    var parts = formatDateTime(slot.start_date);
    var hour = parseInt((parts.time || "00:00").slice(0, 2), 10);
    if (Number.isNaN(hour)) {
      hour = 0;
    }
    if (hour < 12) {
      return { key: "morning", label: "Vormittag" };
    }
    if (hour < 17) {
      return { key: "afternoon", label: "Nachmittag" };
    }
    return { key: "evening", label: "Abend" };
  };

  BookingWidget.prototype.slotDayKey = function (slot) {
    return datePart(slot.start_date) || this.selectedDate || todayIso();
  };

  BookingWidget.prototype.renderTimeChip = function (slot, index) {
    var parts = formatDateTime(slot.start_date);
    var active = sameSlot(this.selectedSlot, slot) ? " is-selected" : "";
    var dateLabel = parts.date ? '<span>' + escapeHtml(parts.date) + '</span>' : "";
    return '<button type="button" class="ddb-time-chip ddb-slot-card' + active + '" data-slot-index="' + index + '"><strong>' + escapeHtml(parts.time || "") + '</strong>' + dateLabel + '</button>';
  };

  BookingWidget.prototype.earliestMeta = function () {
    var earliestParts = this.earliestSlot ? formatDateTime(this.earliestSlot.start_date) : null;
    return {
      parts: earliestParts,
      label: this.earliestLoading
        ? label("earliestSearching", "Wird gesucht...")
        : earliestParts
          ? [earliestParts.date, earliestParts.time].filter(Boolean).join(" - ")
          : label("earliestHint", "Berechnet aus deiner Auswahl")
    };
  };

  BookingWidget.prototype.renderSlotSections = function () {
    var slots = this.slots || [];
    var self = this;
    if (!slots.length) {
      return '<section class="ddb-time-sections"><p class="ddb-empty">' + escapeHtml(label("noSlotsLoaded", "Noch keine Zeiten geladen.")) + '</p></section>';
    }

    if (this.skin === "studio") {
      return '<section class="ddb-time-sections ddb-time-sections-studio"><div class="ddb-time-grid">' + slots.map(function (slot, index) {
        return self.renderTimeChip(slot, index);
      }).join("") + '</div></section>';
    }

    if (this.skin === "noir") {
      var dayGroups = [];
      slots.forEach(function (slot, index) {
        var key = self.slotDayKey(slot);
        var group = dayGroups.filter(function (item) { return item.key === key; })[0];
        if (!group) {
          var d = new Date(key + "T12:00:00");
          group = {
            key: key,
            label: d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "short" }),
            slots: []
          };
          dayGroups.push(group);
        }
        group.slots.push({ slot: slot, index: index });
      });
      return '<section class="ddb-time-sections ddb-time-sections-noir">' + dayGroups.map(function (group) {
        return '<div class="ddb-time-section ddb-time-section-day"><h3>' + escapeHtml(group.label) + '</h3><div class="ddb-time-grid">' + group.slots.map(function (entry) {
          return self.renderTimeChip(entry.slot, entry.index);
        }).join("") + '</div></div>';
      }).join("") + '</section>';
    }

    var periods = [
      { key: "morning", label: "Vormittag", slots: [] },
      { key: "afternoon", label: "Nachmittag", slots: [] },
      { key: "evening", label: "Abend", slots: [] }
    ];
    slots.forEach(function (slot, index) {
      var period = self.slotPeriod(slot);
      var group = periods.filter(function (item) { return item.key === period.key; })[0] || periods[0];
      group.slots.push({ slot: slot, index: index });
    });

    return '<section class="ddb-time-sections ddb-time-sections-' + escapeHtml(this.skin) + '">' + periods.filter(function (group) {
      return group.slots.length;
    }).map(function (group) {
      return '<div class="ddb-time-section ddb-time-section-' + escapeHtml(group.key) + '"><h3>' + escapeHtml(group.label) + '</h3><div class="ddb-time-grid">' + group.slots.map(function (entry) {
        return self.renderTimeChip(entry.slot, entry.index);
      }).join("") + '</div></div>';
    }).join("") + '</section>';
  };

  BookingWidget.prototype.renderAtelierSlots = function () {
    var earliestLabel = this.earliestMeta().label;
    return [
      '<section class="ddb-next-free ddb-next-free-atelier"><button type="button" data-action="earliest-slot"><span>&rarr;</span><strong>' + escapeHtml(label("earliestAppointment", label("nextFree", "Fruehester Termin"))) + '</strong><small>' + escapeHtml(earliestLabel) + '</small></button></section>',
      '<div class="ddb-atelier-slot-layout">',
      '<div class="ddb-atelier-slot-calendar">' + this.atelierCalendarHtml() + '</div>',
      '<div class="ddb-atelier-slot-times"><p class="ddb-overline">Freie Zeiten</p>' + this.renderSlotSections() + '</div>',
      '</div>'
    ].join("");
  };

  BookingWidget.prototype.renderLilacSlots = function () {
    var earliestLabel = this.earliestMeta().label;
    return [
      '<section class="ddb-next-free ddb-next-free-lilac"><button type="button" data-action="earliest-slot"><span>&rarr;</span><strong>' + escapeHtml(label("earliestAppointment", label("nextFree", "Fruehester Termin"))) + '</strong><small>' + escapeHtml(earliestLabel) + '</small></button></section>',
      this.dateChoicesHtml(),
      this.renderSlotSections()
    ].join("");
  };

  BookingWidget.prototype.renderNoirSlots = function () {
    var earliestLabel = this.earliestMeta().label;
    var expert = this.summaryExpert();
    return [
      '<p class="ddb-noir-availability">Verfuegbarkeit fuer <span>' + escapeHtml(expert || "deine Auswahl") + '</span></p>',
      '<section class="ddb-next-free ddb-next-free-noir"><button type="button" data-action="earliest-slot"><strong>' + escapeHtml(label("earliestAppointment", label("nextFree", "Fruehester Termin"))) + '</strong><span>' + escapeHtml(earliestLabel) + '</span><small>Direkt uebernehmen</small><i>&rarr;</i></button></section>',
      this.renderSlotSections()
    ].join("");
  };

  BookingWidget.prototype.renderStudioSlotsBlock = function () {
    var earliestLabel = this.earliestMeta().label;
    return [
      '<section class="ddb-next-free ddb-next-free-studio"><button type="button" data-action="earliest-slot"><div class="ddb-next-free-main"><small>' + escapeHtml(label("earliestAppointment", label("nextFree", "Fruehester Termin"))) + '</small><strong>' + escapeHtml(earliestLabel) + '</strong></div><em>Uebernehmen &rarr;</em></button></section>',
      this.dateChoicesHtml(),
      this.renderSlotSections()
    ].join("");
  };

  BookingWidget.prototype.renderSlots = function () {
    if (this.skin === "atelier") {
      return this.renderAtelierSlots();
    }
    if (this.skin === "lilac") {
      return this.renderLilacSlots();
    }
    if (this.skin === "noir") {
      return this.renderNoirSlots();
    }
    if (this.skin === "studio") {
      return this.renderStudioSlotsBlock();
    }
    var today = todayIso();
    var selectedDate = this.selectedDate || today;
    var earliestParts = this.earliestSlot ? formatDateTime(this.earliestSlot.start_date) : null;
    var earliestLabel = this.earliestLoading
      ? label("earliestSearching", "Wird gesucht...")
      : earliestParts
        ? [earliestParts.date, earliestParts.time].filter(Boolean).join(" - ")
        : label("earliestHint", "Berechnet aus deiner Auswahl");
    return [
      '<section class="ddb-next-free"><button type="button" data-action="earliest-slot"><span>&rarr;</span><strong>' + escapeHtml(label("earliestAppointment", label("nextFree", "Fruehester Termin"))) + '</strong><small>' + escapeHtml(earliestLabel) + '</small></button></section>',
      this.dateChoicesHtml(),
      '<section class="ddb-calendar ddb-calendar-manual"><input class="ddb-date-input" type="date" value="' + escapeHtml(selectedDate) + '" min="' + today + '"><button type="button" class="ddb-secondary" data-action="find-slots">' + escapeHtml(label("searchAppointments", "Termine suchen")) + '</button></section>',
      this.renderSlotSections()
    ].join("");
  };
  BookingWidget.prototype.renderProducts = function () {
    var products = this.products();
    if (!products.length) {
      return '<section class="ddb-block"><p class="ddb-empty">Fuer deine Auswahl sind aktuell keine passenden Produkte hinterlegt.</p></section>';
    }
    return '<section class="ddb-block"><p class="ddb-muted">Optional. Die Produkte werden nur aus den Services der API gelesen.</p><div class="ddb-product-list">' + products.map(this.productCardHtml, this).join("") + '</div></section>';
  };

  BookingWidget.prototype.renderContact = function () {
    return [
      '<section class="ddb-contact">',
      '<label><span>Name *</span><input class="ddb-first-name" value="' + escapeHtml(this.contact.firstName) + '" placeholder="Alex Muster"></label>',
      '<label><span>E-Mail *</span><input class="ddb-email" type="email" value="' + escapeHtml(this.contact.email) + '" placeholder="name@mail.de"></label>',
      '<label><span>Telefon</span><input class="ddb-phone" value="' + escapeHtml(this.contact.phone) + '" placeholder="+49 ..."></label>',
      '<div class="ddb-payment">' + this.paymentHtml() + '</div>',
      this.privacyConsentHtml(),
      this.termsConsentHtml(),
      '</section>'
    ].join("");
  };

  BookingWidget.prototype.paymentMark = function (method) {
    var raw = method.mark || method.icon || method.short_label || method.code || method.slug || method.title || method.label || "";
    var text = String(raw || "").trim();
    var lower = text.toLowerCase();
    if (lower.indexOf("paypal") !== -1) {
      return "P";
    }
    if (lower.indexOf("klarna") !== -1) {
      return "K";
    }
    if (lower.indexOf("bar") !== -1 || lower.indexOf("cash") !== -1 || lower.indexOf("onsite") !== -1 || lower.indexOf("vor ort") !== -1) {
      return "EUR";
    }
    if (text === "") {
      return "EUR";
    }
    return text.slice(0, 3).toUpperCase();
  };
  BookingWidget.prototype.paymentHtml = function () {
    if (!this.paymentMethods.length) {
      return '<p class="ddb-empty">Keine Zahlungsart konfiguriert.</p>';
    }
    return this.paymentMethods.map(function (method) {
      var id = parseInt(method.id, 10) || 0;
      var checked = id === (parseInt(this.selectedPaymentMethodId, 10) || 0) ? " checked" : "";
      var active = checked ? " is-selected" : "";
      var title = method.title || method.label || "Zahlungsart";
      var note = method.description || method.note || "";
      return '<label class="ddb-payment-option' + active + '"><input class="ddb-payment-input" type="radio" name="ddb-payment-' + escapeHtml(this.uid) + '" value="' + id + '"' + checked + '><i class="ddb-payment-mark">' + escapeHtml(this.paymentMark(method)) + '</i><i class="ddb-payment-check"><b></b></i><span class="ddb-payment-main"><strong>' + escapeHtml(title) + '</strong>' + (note ? '<small>' + escapeHtml(note) + '</small>' : '') + '</span></label>';
    }, this).join("");
  };

  BookingWidget.prototype.restart = function () {
    this.step = 0;
    this.activeCategory = null;
    this.activeQuick = "";
    this.showAllCategories = false;
    this.query = "";
    this.selectedServices = [];
    this.selectedProducts = [];
    this.selectedSlot = null;
    this.selectedDate = todayIso();
    this.calendarMonthOffset = 0;
    this.earliestSlot = null;
    this.staff = {};
    this.staffSelections = {};
    this.appliedVoucher = null;
    this.contact = { firstName: "", lastName: "", email: "", phone: "", notes: "", voucher: "" };
    this.okPrivacy = false;
    this.okTerms = false;
    this.renderFrame();
    this.render();
  };
  BookingWidget.prototype.handleAction = function (action) {
    if (action === "back") {
      this.step = Math.max(0, this.step - 1);
      this.render();
      return;
    }
    if (action === "auto-staff") {
      this.applyAutoStaff();
      return;
    }
    if (action === "calendar-prev") {
      this.calendarMonthOffset = Math.max(0, this.calendarMonthOffset - 1);
      this.render();
      return;
    }
    if (action === "calendar-next") {
      this.calendarMonthOffset += 1;
      this.render();
      return;
    }
    if (action === "find-slots") {
      this.findSlots();
      return;
    }
    if (action === "earliest-slot") {
      this.findEarliestSlot();
      return;
    }
    if (action === "apply-voucher") {
      this.applyVoucher();
      return;
    }
    if (action === "clear-selection") {
      this.clearSelection();
      return;
    }
    if (action === "restart") {
      this.restart();
      return;
    }
    if (action === "add-calendar") {
      var url = this.calendarUrl();
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      return;
    }
    if (action === "next") {
      this.next();
    }
  };

  BookingWidget.prototype.next = function () {
    if (this.isStudio()) {
      if (!this.canGoNext()) {
        this.showError(this.studioMissingHint());
        return;
      }
      this.submitBooking();
      return;
    }

    var key = this.steps()[this.step].key;
    if (key === "services") {
      if (!this.selectedServices.length) {
        this.showError(label("chooseService", "Choose at least one service."));
        return;
      }
      this.loadStaff();
      this.step += 1;
    } else if (key === "staff") {
      this.step += 1;
      if (!this.slots.length) {
        this.findSlots();
        return;
      }
    } else if (key === "slots") {
      if (!this.selectedSlot) {
        this.showError(label("chooseSlot", "Choose an appointment time."));
        return;
      }
      this.step += 1;
    } else if (key === "products") {
      this.step += 1;
    } else if (key === "contact") {
      if (this.isBoutique()) {
        if (!this.contact.firstName || !this.contact.email || !this.okPrivacy || !this.okTerms) {
          this.showError("Bitte fuelle die Pflichtfelder aus und akzeptiere die Hinweise.");
          return;
        }
        if (!this.hasValidPaymentSelection()) {
          this.showError("Bitte waehle eine Zahlungsart aus.");
          return;
        }
        this.submitBooking();
        return;
      } else {
        this.submitBooking();
        return;
      }

    }
    this.clearError();
    this.render();
  };

  BookingWidget.prototype.clearSelection = function () {
    this.selectedServices = [];
    this.selectedProducts = [];
    this.selectedSlot = null;
    this.earliestSlot = null;
    this.slots = [];
    this.staff = {};
    this.staffSelections = {};
    this.appliedVoucher = null;
    this.contact.voucher = "";
    this.activeCategory = "";
    this.activeQuick = "";
    this.query = "";
    this.step = 0;
    this.clearError();
    this.render();
  };

  BookingWidget.prototype.submitBooking = function () {
    var self = this;
    if (!this.selectedServices.length || !this.selectedSlot) {
      this.showError("Bitte waehle Leistung und Termin aus.");
      return;
    }
    if (!this.contact.firstName || !this.contact.email) {
      this.showError("Bitte fuelle Name und E-Mail aus.");
      return;
    }
    if (!this.okPrivacy || !this.okTerms) {
      this.showError("Bitte akzeptiere Datenschutz und Buchungsbedingungen.");
      return;
    }
    if (!this.hasValidPaymentSelection()) {
      this.showError("Bitte waehle eine Zahlungsart aus.");
      return;
    }
    if (this.isPreview) {
      this.renderDone({
        booking_code: "PREVIEW-001",
        message: "Preview: So sieht die Bestaetigung nach erfolgreicher Buchung aus."
      });
      return;
    }
    var payload = {
      instance: this.instance,
      service_ids: this.selectedServices.join(","),
      staff_chain: this.selectedServices.map(function (serviceId) { return self.staffSelections[serviceId] || 0; }).join(","),
      start_date: this.selectedSlot ? this.selectedSlot.start_date : "",
      first_name: this.contact.firstName,
      last_name: this.contact.lastName,
      email: this.contact.email,
      phone: this.contact.phone,
      notes: this.contact.notes,
      voucher_code: this.appliedVoucher ? this.appliedVoucher.code : this.contact.voucher,
      cross_sell_item_ids: this.selectedProducts.join(","),
      payment_method_id: this.selectedPaymentMethodId === null ? 0 : this.selectedPaymentMethodId,
      is_login_request: 0,
      create_account: 0
    };
    this.setLoading(true);
    post("create_booking", payload).then(function (response) {
      if (response.checkout_url) {
        window.location.href = response.checkout_url;
        return;
      }
      self.renderDone(response);
    }).catch(function (error) {
      self.showError(error.message);
    }).finally(function () {
      self.setLoading(false);
    });
  };

  BookingWidget.prototype.applyVoucher = function () {
    var self = this;
    var code = this.contact.voucher || this.value(".ddb-voucher");
    if (!code) {
      return;
    }
    this.contact.voucher = code;
    if (this.isPreview) {
      this.appliedVoucher = { code: code, amount: 10, discount_type: "percent" };
      this.render();
      return;
    }
    post("apply_voucher", {
      instance: this.instance,
      voucher_code: code,
      service_ids: this.selectedServices.join(",")
    }).then(function (response) {
      self.appliedVoucher = response;
      self.render();
    }).catch(function (error) {
      self.showError(error.message);
    });
  };

  BookingWidget.prototype.bookingReference = function (response) {
    response = response || {};
    return response.booking_code || response.code || response.reference || response.booking_reference || response.booking_id || response.id || "";
  };

  BookingWidget.prototype.doneTitle = function () {
    if (this.skin === "atelier") {
      return "Wir freuen uns auf dich.";
    }
    if (this.skin === "noir") {
      return "Ihr Termin ist reserviert.";
    }
    if (this.skin === "studio") {
      return "Gebucht. Bis bald!";
    }
    return "Buchung bestaetigt";
  };

  BookingWidget.prototype.doneServicesLine = function () {
    var count = this.selectedServices.length + this.selectedProducts.length;
    if (count === 0) {
      return "Keine Leistung ausgewaehlt";
    }
    var first = this.selectedServices.length ? (this.serviceMap[this.selectedServices[0]] || {}).title : "";
    if (count === 1 && first) {
      return first;
    }
    return count + " Positionen";
  };

  BookingWidget.prototype.renderDone = function (response) {
    var shell = this.root.querySelector(".ddb-shell");
    var reference = this.bookingReference(response);
    var message = response && response.message ? response.message : label("bookingSuccess", "Eine Bestaetigung wurde an deine E-Mail gesendet.");
    var email = this.contact.email || "";
    var details = [
      ["Buchungscode", reference || "-", "ddb-done-code"],
      ["Zahlung", this.paymentTitle(), "ddb-done-payment"],
      ["Gesamt", this.summaryTotalLabel(), "ddb-done-total"]
    ];
    var detailRows = details.map(function (row) {
      return '<div><span>' + escapeHtml(row[0]) + '</span><strong class="' + escapeHtml(row[2]) + '">' + escapeHtml(row[1]) + '</strong></div>';
    }).join("");
    var doneClass = "ddb-done ddb-done-" + escapeHtml(this.skin);
    var cardClass = "ddb-done-card ddb-done-card-" + escapeHtml(this.skin);
    var title = this.doneTitle();
    var emailText = email ? ' <span>' + escapeHtml(email) + '</span>' : "";
    var addCalendarButton = this.skin === "boutique" && this.selectedSlot
      ? '<button type="button" class="ddb-secondary ddb-done-calendar" data-action="add-calendar">Zum Kalender hinzufuegen</button>'
      : '';
    if (!shell) {
      return;
    }
    shell.innerHTML = [
      '<main class="' + doneClass + '">',
      '<div class="ddb-done-icon">&#10003;</div>',
      '<h2>' + escapeHtml(title) + '</h2>',
      '<p>' + escapeHtml(message) + emailText + '</p>',
      '<section class="' + cardClass + '">',
      '<strong class="ddb-done-when">' + escapeHtml(this.summaryWhenLong()) + '</strong>',
      '<span class="ddb-done-line">' + escapeHtml(this.doneServicesLine()) + ' &middot; ' + escapeHtml(this.summaryExpert()) + '</span>',
      '<i></i>',
      '<div class="ddb-done-details">' + detailRows + '</div>',
      '</section>',
      '<button type="button" class="ddb-secondary ddb-done-restart" data-action="restart">Neue Buchung starten</button>',
      addCalendarButton,
      '</main>'
    ].join("");
  };

  BookingWidget.prototype.filteredServices = function () {
    var query = normalizeText(this.query);
    return this.services.filter(function (service) {
      var category = serviceCategory(service);
      var matchesCategory = !this.activeCategory || category === this.activeCategory;
      var matchesQuick = serviceMatchesQuick(service, this.activeQuick);
      var text = normalizeText([service.title, service.description, category].join(" "));
      return matchesCategory && matchesQuick && (!query || text.indexOf(query) !== -1);
    }, this);
  };

  BookingWidget.prototype.categories = function () {
    var map = {};
    this.services.forEach(function (service) {
      var category = serviceCategory(service);
      if (!map[category]) {
        map[category] = { title: category, count: 0, image_url: service.category_image_url || "" };
      }
      if (!map[category].image_url && service.category_image_url) {
        map[category].image_url = service.category_image_url;
      }
      map[category].count += 1;
    });
    return Object.keys(map).map(function (key) { return map[key]; }).sort(function (left, right) {
      return right.count - left.count || left.title.localeCompare(right.title);
    });
  };

  BookingWidget.prototype.groupedServices = function () {
    var groups = {};
    this.filteredServices().forEach(function (service) {
      var category = serviceCategory(service);
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(service);
    });
    return Object.keys(groups).sort(function (a, b) { return a.localeCompare(b); }).map(function (title) {
      return { title: title, services: groups[title] };
    });
  };

  BookingWidget.prototype.products = function () {
    var map = {};
    this.selectedServices.forEach(function (serviceId) {
      var service = this.serviceMap[serviceId] || {};
      (service.cross_sell_items || []).forEach(function (item) {
        map[parseInt(item.id, 10)] = item;
      });
    }, this);
    return Object.keys(map).map(function (key) { return map[key]; });
  };

  BookingWidget.prototype.toggleService = function (serviceId) {
    var index = this.selectedServices.indexOf(serviceId);
    if (index === -1) {
      this.selectedServices.push(serviceId);
    } else {
      this.selectedServices.splice(index, 1);
      delete this.staffSelections[serviceId];
    }
    this.selectedSlot = null;
    this.earliestSlot = null;
    this.slots = [];
    if (this.selectedServices.length) {
      this.loadStaff();
    }
    this.render();
  };

  BookingWidget.prototype.toggleProduct = function (productId) {
    var index = this.selectedProducts.indexOf(productId);
    if (index === -1) {
      this.selectedProducts.push(productId);
    } else {
      this.selectedProducts.splice(index, 1);
    }
    this.render();
  };

  BookingWidget.prototype.applyPrefill = function (prefill) {
    if (!Object.keys(this.serviceMap).length) {
      this.pendingPrefill = prefill;
      return;
    }
    if (prefill.voucher_code) {
      this.contact.voucher = prefill.voucher_code;
    }
    if (prefill.service_ids && prefill.service_ids.length) {
      this.selectedServices = (prefill.service_ids || []).map(function (id) { return String(id); }).filter(function (id) { return this.serviceMap[id]; }, this);
      this.staffSelections = prefill.staff_selections || {};
      if (prefill.start_date) {
        this.selectedSlot = { start_date: prefill.start_date, staff_chain: prefill.staff_chain || "" };
        this.selectedDate = datePart(prefill.start_date) || this.selectedDate;
        this.calendarMonthOffset = monthOffsetFromToday(this.selectedDate);
        this.earliestSlot = this.selectedSlot;
        this.slots = [this.selectedSlot];
        var productStep = this.stepIndexByKey("products");
        var contactStep = this.stepIndexByKey("contact");
        this.step = productStep !== -1 ? productStep : Math.max(contactStep, this.slotStepIndex());
      } else {
        this.selectedSlot = null;
        this.earliestSlot = null;
        this.slots = [];
        this.step = 0;
      }
      this.loadStaff();
    }
    this.render();
  };

  BookingWidget.prototype.summaryTitle = function () {
    if (this.skin === "atelier" || this.skin === "lilac") {
      return "Zusammenfassung";
    }
    if (this.skin === "noir") {
      return "Summary";
    }
    return "Deine Auswahl";
  };

  BookingWidget.prototype.summaryHtml = function () {
    var services = this.summaryServiceRows().join("");
    return [
      '<div class="ddb-summary-panel ddb-summary-panel-' + escapeHtml(this.skin) + '">',
      '<h3>' + escapeHtml(this.summaryTitle()) + '</h3>',
      '<ul>' + (services || '<li><span>Noch nichts ausgewaehlt</span></li>') + '</ul>',
      '<div class="ddb-summary-details">' + this.bookingRowsHtml() + '</div>',
      '<div class="ddb-summary-total"><span>Total &middot; ' + escapeHtml(this.summaryDuration()) + '</span><strong>' + this.summaryTotalLabel() + '</strong></div>',
      '<div class="ddb-summary-actions"><p>' + escapeHtml(this.footerCopy()) + '</p><button type="button" class="ddb-primary ddb-summary-next" data-action="next"></button></div>',
      '<p class="ddb-summary-note">Die Verfuegbarkeit wird beim Buchen final geprueft.</p>',
      '</div>'
    ].join("");
  };

  BookingWidget.prototype.footerCopy = function () {
    if (!this.selectedServices.length) {
      return "Waehle zuerst eine Leistung";
    }
    if (!this.selectedSlot) {
      return this.selectedServices.length + " Leistung(en) ausgewaehlt";
    }
    return this.summaryWhenLong();
  };
  BookingWidget.prototype.footerSummaryHtml = function () {
    var count = this.selectedServices.length + this.selectedProducts.length;
    var line = count ? count + (count === 1 ? " Position" : " Positionen") : "Noch keine Leistung gewaehlt";
    var sub = this.selectedSlot ? this.summaryWhenLong() : (this.summaryDuration() || this.footerCopy());
    return '<div class="ddb-footer-summary ddb-footer-summary-' + escapeHtml(this.skin) + '"><span><strong>' + escapeHtml(line) + '</strong><small>' + escapeHtml(sub) + '</small></span><b>' + this.summaryTotalLabel() + '</b></div>';
  };

  BookingWidget.prototype.nextLabel = function () {
    if (this.isStudio()) {
      return label("bookNow", "Termin buchen");
    }
    var key = this.steps()[this.step].key;
    return key === "contact" ? label("bookNow", "Termin buchen") : label("continue", "Weiter");
  };

  BookingWidget.prototype.hasValidPaymentSelection = function () {
    if (!this.paymentMethods.length) {
      return true;
    }
    var selected = parseInt(this.selectedPaymentMethodId, 10);
    if (Number.isNaN(selected)) {
      return false;
    }
    return this.paymentMethods.some(function (method) {
      return (parseInt(method.id, 10) || 0) === selected;
    });
  };

  BookingWidget.prototype.canGoNext = function () {
    if (this.isStudio()) {
      return !!(this.selectedServices.length && this.selectedSlot && this.contact.firstName && this.contact.email && this.okPrivacy && this.okTerms && this.hasValidPaymentSelection());
    }
    var key = this.steps()[this.step].key;
    if (key === "services") {
      return this.selectedServices.length > 0;
    }
    if (key === "slots") {
      return !!this.selectedSlot;
    }
    if (key === "contact") {
      return !!(this.contact.firstName && this.contact.email && this.okPrivacy && this.okTerms && this.hasValidPaymentSelection());
    }

    return true;
  };

  BookingWidget.prototype.syncNextButtons = function () {
    this.root.querySelectorAll('[data-action="next"]').forEach(function (button) {
      var disabled = !this.canGoNext();
      button.disabled = disabled;
      button.setAttribute("aria-disabled", disabled ? "true" : "false");
      button.classList.toggle("is-disabled", disabled);
    }, this);
  };

  BookingWidget.prototype.selectedProductObjects = function () {
    var selected = this.selectedProducts || [];
    return this.products().filter(function (product) {
      return selected.indexOf(parseInt(product.id, 10)) !== -1;
    });
  };

  BookingWidget.prototype.summaryServiceRows = function () {
    var rows = this.selectedServices.map(function (id) {
      var service = this.serviceMap[id] || {};
      var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
      return '<li><span>' + escapeHtml(service.title || "") + '</span><strong>' + money(price, this.currency) + '</strong></li>';
    }, this);
    this.selectedProductObjects().forEach(function (product) {
      rows.push('<li><span>' + escapeHtml(product.title || product.name || "") + '</span><strong>' + money(this.productPrice(product), this.currency) + '</strong></li>');
    }, this);
    return rows;
  };

  BookingWidget.prototype.cartSubtotal = function () {
    var total = 0;
    this.selectedServices.forEach(function (id) {
      var service = this.serviceMap[id] || {};
      var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
      total += parseFloat(price || 0);
    }, this);
    this.selectedProductObjects().forEach(function (product) {
      total += parseFloat(this.productPrice(product) || 0);
    }, this);
    return total;
  };

  BookingWidget.prototype.voucherDiscount = function () {
    if (!this.appliedVoucher) {
      return 0;
    }
    return Math.max(0, parseFloat(this.appliedVoucher.discount_amount || this.appliedVoucher.amount || 0) || 0);
  };

  BookingWidget.prototype.summaryTotal = function () {
    return Math.max(0, this.cartSubtotal() - this.voucherDiscount());
  };

  BookingWidget.prototype.summaryTotalLabel = function () {
    return money(this.summaryTotal(), this.currency) || "0 " + this.currency;
  };

  BookingWidget.prototype.summaryDuration = function () {
    var minutes = this.summaryDurationMinutes();
    return minutes ? minutes + " Min." : "Dauer offen";
  };

  BookingWidget.prototype.summaryDurationMinutes = function () {
    var minutes = 0;
    this.selectedServices.forEach(function (id) {
      minutes += parseInt((this.serviceMap[id] || {}).duration || 0, 10);
    }, this);
    return minutes;
  };

  BookingWidget.prototype.calendarUrl = function () {
    if (!this.selectedSlot || !this.selectedSlot.start_date) {
      return "";
    }
    var start = new Date(String(this.selectedSlot.start_date).replace(" ", "T"));
    if (isNaN(start.getTime())) {
      return "";
    }
    var end = new Date(start.getTime() + Math.max(15, this.summaryDurationMinutes() || 60) * 60000);
    var params = new URLSearchParams({
      action: "TEMPLATE",
      text: this.brandName + " - " + (this.selectedServiceTitles() || "Termin"),
      dates: calendarDateParam(start) + "/" + calendarDateParam(end),
      details: [
        "Leistung: " + (this.selectedServiceTitles() || "-"),
        "Expert:in: " + this.summaryExpert(),
        "Zahlung: " + this.paymentTitle()
      ].join("\n")
    });
    return "https://calendar.google.com/calendar/render?" + params.toString();
  };

  BookingWidget.prototype.summaryExpert = function () {
    var names = [];
    this.selectedServices.forEach(function (serviceId) {
      var selected = parseInt(this.staffSelections[serviceId], 10) || 0;
      var people = this.staff[serviceId] || [];
      var person = people.filter(function (item) { return (parseInt(item.id, 10) || 0) === selected; })[0];
      if (!person || selected === 0) {
        names.push("Team");
      } else {
        names.push(((person.first_name || "") + " " + (person.last_name || "")).trim());
      }
    }, this);
    return names.filter(Boolean).join(", ") || "Noch offen";
  };

  BookingWidget.prototype.summaryWhenLong = function () {
    if (!this.selectedSlot) {
      return "Termin noch offen";
    }
    var parts = formatDateTime(this.selectedSlot.start_date);
    return [parts.date, parts.time].filter(Boolean).join(" um ");
  };

  BookingWidget.prototype.paymentTitle = function () {
    var selected = parseInt(this.selectedPaymentMethodId, 10) || 0;
    var method = this.paymentMethods.filter(function (item) { return (parseInt(item.id, 10) || 0) === selected; })[0];
    return method ? (method.title || method.label || "Zahlungsart") : "Noch offen";
  };

  BookingWidget.prototype.selectedServiceTitles = function () {
    return this.selectedServices.map(function (id) {
      return (this.serviceMap[id] || {}).title || "";
    }, this).filter(Boolean).join(", ");
  };

  BookingWidget.prototype.selectedProductTitles = function () {
    return this.selectedProductObjects().map(function (product) {
      return product.title || product.name || "";
    }).filter(Boolean).join(", ");
  };

  BookingWidget.prototype.bookingRowsHtml = function () {
    var rows = [
      [this.selectedServices.length > 1 ? "Leistungen" : "Leistung", this.selectedServiceTitles() || "Noch offen"],
      ["Expertin", this.summaryExpert()],
      ["Termin", this.summaryWhenLong()],
      ["Dauer", this.summaryDuration()]
    ];
    var products = this.selectedProductTitles();
    if (products) {
      rows.push([this.selectedProducts.length > 1 ? "Produkte" : "Produkt", products]);
    }
    rows.push(["Zahlung", this.paymentTitle()]);
    return '<div class="ddb-booking-rows">' + rows.map(function (row) {
      return '<div><span>' + escapeHtml(row[0]) + '</span><strong>' + escapeHtml(row[1]) + '</strong></div>';
    }).join("") + '</div>';
  };

  BookingWidget.prototype.pricingRowsHtml = function () {
    var rows = [];
    this.selectedServices.forEach(function (id) {
      var service = this.serviceMap[id] || {};
      var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
      rows.push([service.title || "Leistung", money(price, this.currency), ""]);
    }, this);
    this.selectedProductObjects().forEach(function (product) {
      rows.push([product.title || product.name || "Produkt", money(this.productPrice(product), this.currency), ""]);
    }, this);
    if (this.voucherDiscount() > 0) {
      rows.push(["Gutschein" + (this.appliedVoucher && this.appliedVoucher.code ? " (" + this.appliedVoucher.code + ")" : ""), "-" + money(this.voucherDiscount(), this.currency), "is-discount"]);
    }
    rows.push(["Gesamt", this.summaryTotalLabel(), "is-total"]);
    return '<div class="ddb-price-list">' + rows.map(function (row) {
      return '<div class="' + escapeHtml(row[2]) + '"><span>' + escapeHtml(row[0]) + '</span><strong>' + escapeHtml(row[1]) + '</strong></div>';
    }).join("") + '</div>';
  };

  BookingWidget.prototype.boutiqueFooterCopy = function () {
    var count = this.selectedServices.length + this.selectedProducts.length;
    var line = count ? count + (count === 1 ? " Position" : " Positionen") + " - " + this.summaryDuration() : "Noch keine Leistung gewaehlt";
    var clear = count ? '<button type="button" class="ddb-footer-clear" data-action="clear-selection">leeren</button>' : "";
    return '<div class="ddb-footer-summary ddb-footer-summary-boutique"><span><small>' + escapeHtml(line) + '</small><strong>' + escapeHtml(this.summaryTotalLabel()) + '</strong></span>' + clear + '</div>';
  };

  BookingWidget.prototype.studioMissingHint = function () {
    if (!this.selectedServices.length) {
      return "Leistung fehlt";
    }
    if (!this.selectedSlot) {
      return "Termin fehlt";
    }
    if (!this.contact.firstName || !this.contact.email) {
      return "Kontaktdaten fehlen";
    }
    if (!this.okPrivacy || !this.okTerms) {
      return "Zustimmung fehlt";
    }
    return "Bereit zur Buchung";
  };

  BookingWidget.prototype.studioSummaryHtml = function () {
    var rows = this.summaryServiceRows().join("");
    var meta = [
      this.summaryExpert(),
      this.summaryWhenLong(),
      this.paymentTitle()
    ].filter(Boolean).map(escapeHtml).join("<br>");
    return [
      '<div class="ddb-studio-summary-label">Zusammenfassung</div>',
      rows ? '<ul class="ddb-studio-summary-list">' + rows + '</ul>' : '<p class="ddb-studio-summary-empty">Waehle oben Leistung, Expertin und Termin - hier entsteht deine Buchung live.</p>',
      rows ? '<div class="ddb-studio-summary-rule"></div><div class="ddb-studio-summary-meta">' + meta + '</div>' : '',
      '<div class="ddb-summary-total ddb-studio-total"><span>Total &middot; ' + escapeHtml(this.summaryDuration()) + '</span><strong>' + this.summaryTotalLabel() + '</strong></div>',
      '<button type="button" class="ddb-primary ddb-summary-next" data-action="next">' + escapeHtml(this.nextLabel()) + '</button>',
      '<p class="ddb-studio-summary-hint">' + escapeHtml(this.studioMissingHint()) + '</p>'
    ].join("");
  };

  BookingWidget.prototype.value = function (selector) {
    var field = this.root.querySelector(selector);
    return field ? field.value.trim() : "";
  };

  BookingWidget.prototype.showError = function (message) {
    var box = this.root.querySelector(".ddb-error");
    box.hidden = false;
    box.textContent = message;
  };

  BookingWidget.prototype.clearError = function () {
    var box = this.root.querySelector(".ddb-error");
    box.hidden = true;
    box.textContent = "";
  };

  BookingWidget.prototype.setLoading = function (loading) {
    this.root.classList.toggle("is-loading", loading);
  };

  function LastMinuteWidget(root) {
    this.root = root;
    this.instance = root.dataset.instance || "";
    this.currency = root.dataset.currency || "EUR";
    this.fallbacks = { service: root.dataset.fallbackServiceImage || "", staff: root.dataset.fallbackStaffImage || "" };
  }

  LastMinuteWidget.prototype.init = function () {
    var self = this;
    post("get_last_minute_slots", {
      instance: this.instance,
      service_ids: this.root.dataset.services || "",
      staff_ids: this.root.dataset.staff || "",
      limit: this.root.dataset.limit || 6,
      days: this.root.dataset.days || 3,
      min_notice_minutes: this.root.dataset.minNoticeMinutes || 60
    }).then(function (payload) {
      self.render(payload.data || []);
    }).catch(function (error) {
      self.root.innerHTML = '<div class="ddb-error">' + escapeHtml(error.message) + '</div>';
    });
  };

  LastMinuteWidget.prototype.render = function (slots) {
    var emptyText = this.root.dataset.emptyText || "Keine Last-Minute-Termine verfuegbar.";
    if (!slots.length) {
      this.root.innerHTML = '<div class="ddb-empty">' + escapeHtml(emptyText) + '</div>';
      return;
    }
    var cta = this.root.dataset.ctaText || "Termin buchen";
    this.root.innerHTML = '<div class="ddb-last-grid">' + slots.map(function (slot, index) {
      var parts = formatDateTime(slot.start_date);
      var price = slot.service_discounted_price || slot.service_price;
      return '<button type="button" class="ddb-last-card" data-last-index="' + index + '">' + imageHtml(slot.service_image_url || this.fallbacks.service, slot.service_title, "is-service") + '<span>' + escapeHtml(slot.service_title || "") + '</span><strong>' + parts.time + '</strong><em>' + parts.date + '</em><small>' + escapeHtml(slot.staff_label || "") + '</small><b>' + money(price, this.currency) + '</b><i>' + escapeHtml(cta) + '</i></button>';
    }, this).join("") + '</div>';
    this.root.querySelectorAll("[data-last-index]").forEach(function (button) {
      button.addEventListener("click", function () {
        var slot = slots[parseInt(button.dataset.lastIndex, 10)];
        document.dispatchEvent(new CustomEvent("duoDeskBookingPrefill", {
          detail: { instance: this.instance, prefill: slot.prefill || {} }
        }));
      }.bind(this));
    }, this);
  };

  function PromotionsWidget(root) {
    this.root = root;
    this.instance = root.dataset.instance || "";
    this.currency = root.dataset.currency || "EUR";
    this.fallbacks = {
      service: root.dataset.fallbackServiceImage || "",
      category: root.dataset.fallbackCategoryImage || ""
    };
  }

  PromotionsWidget.prototype.init = function () {
    var self = this;
    post("get_promotions", {
      instance: this.instance,
      source: this.root.dataset.source || "all",
      status: this.root.dataset.status || "active",
      limit: this.root.dataset.limit || 6,
      service_ids: this.root.dataset.services || "",
      category_ids: this.root.dataset.categories || ""
    }).then(function (payload) {
      self.render(payload.data || []);
    }).catch(function (error) {
      self.root.innerHTML = '<div class="ddb-error">' + escapeHtml(error.message) + '</div>';
    });
  };

  PromotionsWidget.prototype.render = function (promotions) {
    var emptyText = this.root.dataset.emptyText || label("promotionEmpty", "No promotions are available right now.");
    if (!promotions.length) {
      this.root.innerHTML = '<div class="ddb-empty">' + escapeHtml(emptyText) + '</div>';
      return;
    }
    var cta = this.root.dataset.ctaText || label("bookNow", "Termin buchen");
    var simulateHighlight = truthy(this.root.dataset.simulateHighlight);
    this.root.innerHTML = [
      '<div class="ddb-promo-carousel">',
      '<div class="swiper ddb-promo-swiper">',
      '<div class="swiper-wrapper">',
      promotions.map(function (promotion, index) {
      var period = [formatDate(promotion.starts_at), formatDate(promotion.ends_at)].filter(Boolean).join(" - ");
      var image = promotion.image_url || this.fallbacks.service || this.fallbacks.category;
      var services = promotion.service_label || (promotion.services || []).map(function (service) { return service.title || ""; }).filter(Boolean).join(", ");
      var isHighlight = truthy(promotion.is_highlight) || (simulateHighlight && index === 0);
      var highlightClass = isHighlight ? " is-highlight" : "";
      return [
        '<div class="swiper-slide' + highlightClass + '" data-highlight="' + (isHighlight ? '1' : '0') + '">',
        '<button type="button" class="ddb-promo-card" data-promotion-index="' + index + '">',
        imageHtml(image, promotion.title, "is-promotion"),
        '<span class="ddb-promo-badge">' + escapeHtml(promotion.badge || promotion.discount_label || label("promotions", "Aktionen")) + '</span>',
        '<strong>' + escapeHtml(promotion.title || "") + '</strong>',
        services ? '<em class="ddb-promo-services">' + escapeHtml(services) + '</em>' : '',
        promotion.description ? '<p>' + escapeHtml(promotion.description) + '</p>' : '',
        promotion.discount_label ? '<b>' + escapeHtml(promotion.discount_label) + '</b>' : '',
        period ? '<small>' + escapeHtml(period) + '</small>' : '',
        '<i>' + escapeHtml(promotion.cta_label || cta) + '</i>',
        '</button>',
        '</div>'
      ].join("");
      }, this).join(""),
      '</div>',
      '</div>',
      '<button type="button" class="ddb-promo-nav ddb-promo-prev" aria-label="Previous promotion"></button>',
      '<button type="button" class="ddb-promo-nav ddb-promo-next" aria-label="Next promotion"></button>',
      '<div class="ddb-promo-pagination"></div>',
      '<div class="ddb-promo-scrollbar"></div>',
      '</div>'
    ].join("");
    initPromotionSwiper(this.root);
    this.root.querySelectorAll("[data-promotion-index]").forEach(function (button) {
      button.addEventListener("click", function () {
        var promotion = promotions[parseInt(button.dataset.promotionIndex, 10)];
        document.dispatchEvent(new CustomEvent("duoDeskBookingPrefill", {
          detail: { instance: this.instance, prefill: promotion.prefill || {} }
        }));
      }.bind(this));
    }, this);
  };

  function promotionSwiperConfig(root) {
    var slidesDesktop = numberAttr(root, "slidesDesktop", root.dataset.display === "slider" ? 1 : 3);
    var slidesTablet = numberAttr(root, "slidesTablet", root.dataset.display === "slider" ? 1 : 2);
    var slidesMobile = numberAttr(root, "slidesMobile", root.dataset.display === "slider" ? 1 : 1.1);
    var spaceDesktop = numberAttr(root, "spaceDesktop", 24);
    var spaceTablet = numberAttr(root, "spaceTablet", 18);
    var spaceMobile = numberAttr(root, "spaceMobile", 14);
    var config = {
      slidesPerView: slidesMobile,
      spaceBetween: spaceMobile,
      speed: numberAttr(root, "speed", 450),
      loop: truthy(root.dataset.loop),
      centeredSlides: truthy(root.dataset.centered),
      grabCursor: truthy(root.dataset.grabCursor),
      autoHeight: truthy(root.dataset.autoHeight),
      watchOverflow: true,
      breakpoints: {
        768: {
          slidesPerView: slidesTablet,
          spaceBetween: spaceTablet
        },
        1025: {
          slidesPerView: slidesDesktop,
          spaceBetween: spaceDesktop
        }
      }
    };

    if (truthy(root.dataset.autoplay)) {
      config.autoplay = {
        delay: numberAttr(root, "autoplayDelay", 4500),
        pauseOnMouseEnter: truthy(root.dataset.autoplayPause),
        disableOnInteraction: false
      };
    }

    if (truthy(root.dataset.arrows)) {
      config.navigation = {
        nextEl: root.querySelector(".ddb-promo-next"),
        prevEl: root.querySelector(".ddb-promo-prev")
      };
    }

    if (truthy(root.dataset.pagination)) {
      var paginationType = root.dataset.paginationType || "bullets";
      if (["bullets", "fraction", "progressbar"].indexOf(paginationType) === -1) {
        paginationType = "bullets";
      }
      config.pagination = {
        el: root.querySelector(".ddb-promo-pagination"),
        clickable: true,
        type: paginationType
      };
    }

    if (truthy(root.dataset.scrollbar)) {
      config.scrollbar = {
        el: root.querySelector(".ddb-promo-scrollbar"),
        draggable: true
      };
    }

    return config;
  }

  function initPromotionSwiper(root) {
    if (!root || root.dataset.swiper !== "1" || root.dataset.ddbSwiperInitialized === "1") {
      return;
    }
    var slider = root.querySelector(".ddb-promo-swiper");
    if (!slider) {
      return;
    }
    if (typeof window.Swiper !== "function") {
      root.classList.add("ddb-swiper-unavailable");
      return;
    }
    root.dataset.ddbSwiperInitialized = "1";
    root.ddbSwiper = new window.Swiper(slider, promotionSwiperConfig(root));
  }

  function initPromotionSwipers(scope) {
    var rootScope = scope && scope.querySelectorAll ? scope : document;
    var roots = Array.prototype.slice.call(rootScope.querySelectorAll('[data-swiper="1"] .ddb-promo-swiper'));
    if (rootScope.matches && rootScope.matches('[data-swiper="1"]')) {
      roots.unshift(rootScope.querySelector(".ddb-promo-swiper"));
    }
    roots.forEach(function (slider) {
      var root = slider && slider.closest ? slider.closest('[data-swiper="1"]') : null;
      initPromotionSwiper(root);
    });
  }

  /**
   * Adds a DUO Desk visual scrollbar to native scroll containers.
   *
   * The native scrollbar stays hidden while keyboard, wheel, and touch scrolling
   * continue to use browser scrolling behavior.
   *
   * @param {HTMLElement} root Booking widget root element.
   * @return {void}
   */
  function enhanceBookingScrollbars(root) {
    if (!root || !root.querySelectorAll || root.dataset.ddbScrollbarsInitialized === "1") {
      return;
    }

    root.dataset.ddbScrollbarsInitialized = "1";
    prepareServiceScrollAreas(root);
    var selectors = root.dataset.skin === "studio"
      ? ".ddb_scroll, .ddb_service-scroll"
      : ".ddb_service-scroll, .ddb_step:not(#ddbStep0)";
    Array.prototype.slice.call(root.querySelectorAll(selectors)).forEach(function (scrollArea) {
      createVisualScrollbar(root, scrollArea);
    });
  }

  /**
   * Moves long service/category collections into inner scroll groups.
   *
   * @param {HTMLElement} root Booking widget root element.
   * @return {void}
   */
  function prepareServiceScrollAreas(root) {
    var skin = root.dataset.skin || "";
    var step = root.querySelector("#ddbStep0");
    if (!step || step.dataset.ddbServiceScrollPrepared === "1") {
      return;
    }

    step.dataset.ddbServiceScrollPrepared = "1";
    if (skin === "lilac") {
      wrapScrollGroup(step, ["#ddbCatsBlock", "#ddbServicesBlock", "#ddbSearchResults"], "ddb_service-scroll--service-step");
      return;
    }
    if (skin === "atelier") {
      wrapScrollGroup(step, ["#ddbSuggestionWrap", "#ddbGroups", "#ddbNoResults"], "ddb_service-scroll--service-step");
      return;
    }
    if (skin === "noir") {
      wrapScrollGroup(step, ["#ddbBrowseBlock", "#ddbSearchResults"], "ddb_service-scroll--service-step");
      return;
    }
    if (skin === "boutique") {
      var entryBlock = root.querySelector("#ddbEntryBlock");
      var resultsBlock = root.querySelector("#ddbResultsBlock");
      if (entryBlock) {
        entryBlock.classList.add("ddb-has-inner-scroll");
        wrapScrollGroup(entryBlock, ["#ddbCatGrid", ".ddb_section-title--spaced", "#ddbTopGrid"], "ddb_service-scroll--entry");
      }
      if (resultsBlock) {
        resultsBlock.classList.add("ddb-has-inner-scroll");
        wrapScrollGroup(resultsBlock, ["#ddbResultGrid", "#ddbNoResults"], "ddb_service-scroll--results");
      }
      return;
    }
    if (skin === "studio") {
      wrapScrollGroup(root.querySelector(".ddb_scroll") || step, ["#ddbPopularStrip", "#ddbServiceGrid", "#ddbNoResults"], "ddb_service-scroll--studio");
    }
  }

  /**
   * Wraps selected existing nodes in a custom scroll container.
   *
   * @param {HTMLElement} context DOM context.
   * @param {string[]} selectors Selectors for direct or descendant nodes.
   * @param {string} modifier Additional class name.
   * @return {HTMLElement|null}
   */
  function wrapScrollGroup(context, selectors, modifier) {
    if (!context || context.querySelector(".ddb_service-scroll." + modifier)) {
      return null;
    }

    var nodes = selectors.map(function (selector) {
      return context.querySelector(selector);
    }).filter(function (node) {
      return !!node;
    });
    if (!nodes.length) {
      return null;
    }

    var wrapper = document.createElement("div");
    wrapper.className = "ddb_service-scroll " + modifier;
    nodes[0].parentNode.insertBefore(wrapper, nodes[0]);
    nodes.forEach(function (node) {
      wrapper.appendChild(node);
    });

    return wrapper;
  }

  /**
   * Creates and syncs a custom scrollbar for one scroll area.
   *
   * @param {HTMLElement} root Booking widget root element.
   * @param {HTMLElement} scrollArea Native scrollable content area.
   * @return {void}
   */
  function createVisualScrollbar(root, scrollArea) {
    var host = scrollArea.parentElement || root;
    var rail = document.createElement("div");
    var thumb = document.createElement("div");
    var scrollTimer = null;
    var dragging = false;
    var dragStartY = 0;
    var dragStartScrollTop = 0;

    scrollArea.classList.add("ddb-js-scroll");
    host.classList.add("ddb-scrollbar-host");
    rail.className = "ddb-custom-scrollbar";
    rail.setAttribute("aria-hidden", "true");
    thumb.className = "ddb-custom-scrollbar__thumb";
    rail.appendChild(thumb);
    host.appendChild(rail);

    function metrics() {
      var maxScroll = Math.max(0, scrollArea.scrollHeight - scrollArea.clientHeight);
      var railHeight = Math.max(0, rail.clientHeight);
      var thumbHeight = maxScroll > 0
        ? Math.max(32, Math.round(scrollArea.clientHeight / scrollArea.scrollHeight * railHeight))
        : railHeight;

      return {
        maxScroll: maxScroll,
        railHeight: railHeight,
        thumbHeight: Math.min(railHeight, thumbHeight),
        maxThumbTop: Math.max(0, railHeight - thumbHeight)
      };
    }

    function updateRailPosition() {
      var hostRect = host.getBoundingClientRect();
      var areaRect = scrollArea.getBoundingClientRect();
      var top = Math.max(0, Math.round(areaRect.top - hostRect.top + 12));
      var bottom = Math.max(0, Math.round(hostRect.bottom - areaRect.bottom + 12));

      rail.style.top = top + "px";
      rail.style.bottom = bottom + "px";
    }

    function update() {
      updateRailPosition();
      var data = metrics();
      var hasScroll = data.maxScroll > 2 && data.railHeight > 36;
      host.classList.toggle("ddb-has-scroll", hasScroll);
      rail.hidden = !hasScroll;
      if (!hasScroll) {
        return;
      }

      thumb.style.height = data.thumbHeight + "px";
      var top = data.maxScroll > 0 ? scrollArea.scrollTop / data.maxScroll * data.maxThumbTop : 0;
      thumb.style.transform = "translateY(" + Math.round(top) + "px)";
    }

    function queueUpdate() {
      window.requestAnimationFrame(update);
    }

    function showWhileScrolling() {
      host.classList.add("ddb-is-scrolling");
      if (scrollTimer) {
        window.clearTimeout(scrollTimer);
      }
      scrollTimer = window.setTimeout(function () {
        host.classList.remove("ddb-is-scrolling");
      }, 700);
      queueUpdate();
    }

    function scrollToPointer(clientY) {
      var data = metrics();
      var rect = rail.getBoundingClientRect();
      var targetTop = Math.max(0, Math.min(data.maxThumbTop, clientY - rect.top - data.thumbHeight / 2));
      scrollArea.scrollTop = data.maxThumbTop > 0 ? targetTop / data.maxThumbTop * data.maxScroll : 0;
    }

    scrollArea.addEventListener("scroll", showWhileScrolling, { passive: true });
    rail.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      dragging = event.target === thumb;
      host.classList.add("ddb-is-dragging");
      if (dragging) {
        dragStartY = event.clientY;
        dragStartScrollTop = scrollArea.scrollTop;
      } else {
        scrollToPointer(event.clientY);
      }
      if (rail.setPointerCapture) {
        rail.setPointerCapture(event.pointerId);
      }
    });
    rail.addEventListener("pointermove", function (event) {
      if (!host.classList.contains("ddb-is-dragging")) {
        return;
      }
      event.preventDefault();
      if (!dragging) {
        scrollToPointer(event.clientY);
        return;
      }
      var data = metrics();
      var delta = event.clientY - dragStartY;
      scrollArea.scrollTop = dragStartScrollTop + (data.maxThumbTop > 0 ? delta / data.maxThumbTop * data.maxScroll : 0);
    });
    rail.addEventListener("pointerup", function (event) {
      host.classList.remove("ddb-is-dragging");
      dragging = false;
      if (rail.releasePointerCapture) {
        rail.releasePointerCapture(event.pointerId);
      }
      queueUpdate();
    });
    rail.addEventListener("pointercancel", function () {
      host.classList.remove("ddb-is-dragging");
      dragging = false;
      queueUpdate();
    });

    if (typeof ResizeObserver === "function") {
      var resizeObserver = new ResizeObserver(queueUpdate);
      resizeObserver.observe(scrollArea);
      resizeObserver.observe(host);
    }

    if (typeof MutationObserver === "function") {
      var mutationObserver = new MutationObserver(queueUpdate);
      mutationObserver.observe(scrollArea, { childList: true, subtree: true, attributes: true });
    }

    window.addEventListener("resize", queueUpdate);
    queueUpdate();
  }

  function initBookingWidgets(scope) {
    var rootScope = scope && scope.querySelectorAll ? scope : document;
    var bookingRoots = Array.prototype.slice.call(rootScope.querySelectorAll('.duo-desk-booking[data-module="booking"]'));
    var lastMinuteRoots = Array.prototype.slice.call(rootScope.querySelectorAll('.duo-desk-booking[data-module="last-minute"]'));
    var promotionRoots = Array.prototype.slice.call(rootScope.querySelectorAll('.duo-desk-booking[data-module="promotions"]'));
    if (rootScope.matches && rootScope.matches('.duo-desk-booking[data-module="booking"]')) {
      bookingRoots.unshift(rootScope);
    }
    if (rootScope.matches && rootScope.matches('.duo-desk-booking[data-module="last-minute"]')) {
      lastMinuteRoots.unshift(rootScope);
    }
    if (rootScope.matches && rootScope.matches('.duo-desk-booking[data-module="promotions"]')) {
      promotionRoots.unshift(rootScope);
    }

    bookingRoots.forEach(function (root) {
      if (root.dataset.ddbInitialized === "1") {
        enhanceBookingScrollbars(root);
        return;
      }
      if (root.dataset.renderer === "template") {
        root.dataset.ddbInitialized = "1";
        enhanceBookingScrollbars(root);
        document.dispatchEvent(new CustomEvent("duoDeskBookingTemplateMounted", {
          detail: { root: root, skin: root.dataset.skin || "" }
        }));
        return;
      }
      root.dataset.ddbInitialized = "1";
      root.ddbWidget = new BookingWidget(root);
      root.ddbWidget.init();
      enhanceBookingScrollbars(root);
    });
    lastMinuteRoots.forEach(function (root) {
      if (root.dataset.ddbInitialized === "1") {
        return;
      }
      root.dataset.ddbInitialized = "1";
      new LastMinuteWidget(root).init();
    });
    promotionRoots.forEach(function (root) {
      if (root.dataset.ddbInitialized === "1") {
        return;
      }
      root.dataset.ddbInitialized = "1";
      new PromotionsWidget(root).init();
    });
    initPromotionSwipers(rootScope);
  }

  function promotionPayloadFromHash(hash) {
    var prefix = "#duo-desk-promotion=";
    if (hash.indexOf(prefix) !== 0) {
      return null;
    }

    try {
      return JSON.parse(decodeURIComponent(hash.slice(prefix.length)));
    } catch (error) {
      return null;
    }
  }

  function dispatchPromotionPayload(payload) {
    if (!payload) {
      return;
    }

    document.dispatchEvent(new CustomEvent("duoDeskBookingPrefill", {
      detail: { instance: payload.instance || "", prefill: payload.prefill || {} }
    }));
  }

  function handlePromotionHash(hash) {
    dispatchPromotionPayload(promotionPayloadFromHash(hash || window.location.hash || ""));
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest('a[href*="#duo-desk-promotion="]');
    if (!link) {
      return;
    }

    var targetUrl;
    try {
      targetUrl = new URL(link.href, window.location.href);
    } catch (error) {
      return;
    }

    if (targetUrl.origin !== window.location.origin || targetUrl.pathname !== window.location.pathname || targetUrl.search !== window.location.search) {
      return;
    }

    var payload = promotionPayloadFromHash(targetUrl.hash || "");
    if (!payload) {
      return;
    }

    event.preventDefault();
    if (window.history && window.history.pushState) {
      window.history.pushState(null, "", targetUrl.hash);
    } else {
      window.location.hash = targetUrl.hash;
    }
    dispatchPromotionPayload(payload);
  });

  window.addEventListener("hashchange", handlePromotionHash);

  window.DuoDeskBookingInit = initBookingWidgets;
  window.DuoDeskBookingRefreshScrollbars = enhanceBookingScrollbars;
  function resetTemplateDemoData(root, config) {
    if (!root || !config || root.dataset.preview === "1") {
      return;
    }

    if (Array.isArray(config.services)) {
      config.services = [];
    }
    if (Array.isArray(config.cats)) {
      config.cats = [];
    }
    if (Array.isArray(config.suggestions)) {
      config.suggestions = [];
    }
    if (Array.isArray(config.rituals)) {
      config.rituals = [];
    }
    if (Array.isArray(config.singles)) {
      config.singles = [];
    }
  }

  window.loadLiveData = window.loadLiveData || function (root, config) {
    if (!root || !config || !root.dataset || !root.dataset.instance) {
      return Promise.resolve();
    }

    resetTemplateDemoData(root, config);

    return post("get_services", {
      instance: root.dataset.instance,
      service_ids: root.dataset.services || "",
      category_ids: root.dataset.categories || ""
    }).then(function (payload) {
      function cleanText(value) {
        value = String(value || "").trim();
        return value && value !== "0" ? value : "";
      }
      function moneyValue(value) {
        return Math.round((parseFloat(value) || 0) * 100) / 100;
      }
      function serviceCategoryTitle(service) {
        var title = cleanText(service.category_title || service.category_name || service.category_label || service.category);
        if (title && !/^\d+$/.test(title)) {
          return title;
        }
        return "Weitere";
      }
      function serviceCategoryId(service, fallbackTitle) {
        return cleanText(service.category_id || service.category_key || service.category_slug) || fallbackTitle || "Weitere";
      }
      var services = (payload.data || []).map(function (service) {
        var categoryTitle = serviceCategoryTitle(service);
        var categoryId = serviceCategoryId(service, categoryTitle);
        var price = service.discounted_price !== null && service.discounted_price !== undefined ? service.discounted_price : service.price;
        return {
          id: String(service.id || ""),
          cat: categoryTitle,
          catId: String(categoryId),
          category_id: String(categoryId),
          category_title: categoryTitle,
          name: service.title || service.name || "",
          desc: service.description || "",
          dur: parseInt(service.duration, 10) || 0,
          price: moneyValue(price),
          discount: service.discounted_price !== null && service.discounted_price !== undefined ? moneyValue(service.discounted_price) : null,
          pop: truthy(service.is_top_service),
          top: truthy(service.is_top_service),
          today: false,
          isNew: false,
          tags: [],
          image: service.image_url || "",
          raw: service
        };
      });
      if (!services.length) {
        return;
      }

      config.services = services;
      if (Array.isArray(config.singles)) {
        config.singles = services;
      }
      if (Array.isArray(config.rituals)) {
        config.rituals = [];
      }
      var categories = {};
      (payload.data || []).forEach(function (service) {
        var categoryTitle = serviceCategoryTitle(service);
        var categoryId = serviceCategoryId(service, categoryTitle);
        if (!categories[categoryTitle]) {
          categories[categoryTitle] = {
            id: categoryTitle,
            catId: categoryId,
            name: categoryTitle,
            initial: categoryTitle.slice(0, 1).toUpperCase(),
            count: 0
          };
        }
        categories[categoryTitle].count += 1;
      });
      var categoryList = Object.keys(categories).map(function (key) {
        return categories[key];
      }).sort(function (left, right) {
        return right.count - left.count || left.name.localeCompare(right.name);
      });
      if (Array.isArray(config.cats)) {
        config.cats = categoryList;
      }
      config.visibleCats = categoryList.slice(0, visibleCategoryLimit());
      config.hiddenCategoryCount = Math.max(0, categoryList.length - config.visibleCats.length);
      config.allSuggestions = categoryList.map(function (category) {
        return category.name || category.id || "";
      }).filter(Boolean);
      if (Array.isArray(config.suggestions)) {
        config.suggestions = config.visibleCats.map(function (category) {
          return category.name || category.id || "";
        }).filter(Boolean);
      }
    }).catch(function () {});
  };

  function bindElementorHooks() {
    if (!window.elementorFrontend || !window.elementorFrontend.hooks || window.DuoDeskBookingElementorBound) {
      return;
    }
    window.DuoDeskBookingElementorBound = true;
    window.elementorFrontend.hooks.addAction("frontend/element_ready/duo_desk_booking.default", function ($scope) {
      initBookingWidgets($scope && $scope[0] ? $scope[0] : document);
    });
    window.elementorFrontend.hooks.addAction("frontend/element_ready/duo_desk_last_minute.default", function ($scope) {
      initBookingWidgets($scope && $scope[0] ? $scope[0] : document);
    });
    window.elementorFrontend.hooks.addAction("frontend/element_ready/duo_desk_promotions.default", function ($scope) {
      initBookingWidgets($scope && $scope[0] ? $scope[0] : document);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initBookingWidgets(document);
    bindElementorHooks();
    handlePromotionHash();
  });

  bindElementorHooks();

  if (window.jQuery) {
    window.jQuery(window).on("elementor/frontend/init", bindElementorHooks);
  }
})();










