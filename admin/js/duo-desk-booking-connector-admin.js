(function () {
  function field(row, name) {
    return row.querySelector('[data-field="' + name + '"]');
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function deriveKey(row) {
    var keyInput = field(row, "key");
    if (!keyInput || keyInput.value.trim()) {
      return keyInput ? keyInput.value.trim() : "";
    }

    var label = field(row, "label");
    var url = field(row, "api_base_url");
    var nextKey = slugify((label && label.value) || (url && url.value) || "booking");
    keyInput.value = nextKey || "booking";
    return keyInput.value;
  }

  function testInstance(button) {
    var row = button.closest(".duo-desk-booking-admin__row");
    if (!row) {
      return;
    }

    var savedInstance = button.getAttribute("data-instance") || "";
    var instance = deriveKey(row) || savedInstance;
    var apiBaseUrl = field(row, "api_base_url");
    var apiToken = field(row, "api_token");
    var payload = {
      instance: instance,
      api_base_url: apiBaseUrl ? apiBaseUrl.value.trim() : "",
      api_token: apiToken ? apiToken.value.trim() : ""
    };

    if ((!payload.api_base_url || !payload.api_token) && !savedInstance) {
      button.classList.remove("is-ok");
      button.classList.add("is-error");
      button.textContent = "Fehlt";
      window.alert(DuoDeskBookingAdmin.missingUrlOrToken || DuoDeskBookingAdmin.failed);
      return;
    }

    button.classList.remove("is-ok", "is-error");
    button.disabled = true;
    button.textContent = DuoDeskBookingAdmin.testing;

    fetch(DuoDeskBookingAdmin.restUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-WP-Nonce": DuoDeskBookingAdmin.nonce
      },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json().then(function (payload) {
          if (!response.ok || !payload.success) {
            throw new Error(payload.message || DuoDeskBookingAdmin.failed);
          }
          return payload;
        });
      })
      .then(function (payload) {
        button.classList.add("is-ok");
        button.textContent = "OK (" + (payload.service_count || 0) + ")";
      })
      .catch(function () {
        button.classList.add("is-error");
        button.textContent = "Fehler";
      })
      .finally(function () {
        button.disabled = false;
      });
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value);
    }

    var textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "readonly");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }
    return Promise.resolve();
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest(".duo-desk-booking-test");
    if (button) {
      testInstance(button);
      return;
    }

    var copyButton = event.target.closest(".duo-desk-booking-copy");
    if (copyButton) {
      var value = copyButton.getAttribute("data-copy") || "";
      if (!value) {
        return;
      }
      copyText(value).then(function () {
        var label = copyButton.textContent;
        copyButton.textContent = DuoDeskBookingAdmin.copied || "Copied";
        window.setTimeout(function () {
          copyButton.textContent = label;
        }, 1400);
      });
    }
  });

  document.addEventListener("blur", function (event) {
    if (event.target.matches('[data-field="label"], [data-field="api_base_url"]')) {
      var row = event.target.closest(".duo-desk-booking-admin__row");
      if (row) {
        deriveKey(row);
      }
    }
  }, true);

  function acfControl(key) {
    var fieldWrap = document.querySelector('.acf-field[data-key="' + key + '"]');
    if (!fieldWrap) {
      return null;
    }
    return fieldWrap.querySelector(".wp-color-picker")
      || fieldWrap.querySelector("select")
      || fieldWrap.querySelector("input:not([type='hidden'])")
      || fieldWrap.querySelector("textarea")
      || fieldWrap.querySelector("input");
  }

  function fieldValue(key, fallback) {
    var control = acfControl(key);
    if (!control) {
      return fallback || "";
    }
    if (control.type === "checkbox") {
      return control.checked ? "1" : "0";
    }
    return control.value || fallback || "";
  }

  function quoteFont(value) {
    value = String(value || "").trim();
    if (value === "System UI") {
      return "system-ui";
    }
    return value.indexOf(" ") === -1 ? value : '"' + value.replace(/"/g, "") + '"';
  }

  function skinValue(skin, key, fallback) {
    return skin && skin[key] ? skin[key] : fallback;
  }

  function boolDatasetValue(value) {
    return value === "1" || value === "true" || value === true ? "1" : "0";
  }

  function normalizeColor(value) {
    return String(value || "").trim().toLowerCase();
  }

  function htmlAttr(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function scriptSafeJson(value) {
    return JSON.stringify(value).replace(/<\/script/gi, "<\\/script");
  }

  function cssDecl(name, value) {
    if (value === null || value === undefined || value === "") {
      return "";
    }
    return name + ":" + value + ";";
  }

  function fieldLooksCustomized(value, skinDefault, pluginDefault) {
    value = String(value || "").trim();
    if (!value) {
      return false;
    }
    if (normalizeColor(value) && normalizeColor(value) === normalizeColor(pluginDefault)) {
      return false;
    }
    if (String(value).trim() === String(skinDefault || "").trim()) {
      return false;
    }
    return true;
  }

  function heightValue(value, fallback) {
    var height = parseInt(value, 10);
    if (!height) {
      height = parseInt(fallback, 10) || 620;
    }
    return Math.max(420, Math.min(1400, height));
  }

  function previewStyle(values, skin, defaults) {
    var style = "";
    var colorPairs = [
      ["accent", values.accent, skinValue(skin, "accent", ""), defaults.accent_color || "", ["--ddb-accent", "--ddb-gold"]],
      ["background", values.background, skinValue(skin, "background", ""), defaults.background_color || "", ["--ddb-bg"]],
      ["surface", values.surface, skinValue(skin, "surface", ""), defaults.surface_color || "", ["--ddb-surface", "--ddb-card"]],
      ["text", values.text, skinValue(skin, "text", ""), defaults.text_color || "", ["--ddb-text", "--ddb-ink"]],
      ["muted", values.muted, skinValue(skin, "muted", ""), defaults.muted_color || "", ["--ddb-muted", "--ddb-faint"]],
      ["border", values.border, skinValue(skin, "border", ""), defaults.border_color || "", ["--ddb-border", "--ddb-line", "--ddb-line2", "--ddb-input-border", "--ddb-check-border"]],
      ["primaryText", values.primaryText, "#ffffff", defaults.primary_text_color || "#ffffff", ["--ddb-primary-text"]]
    ];

    colorPairs.forEach(function (entry) {
      if (!fieldLooksCustomized(entry[1], entry[2], entry[3])) {
        return;
      }
      entry[4].forEach(function (varName) {
        style += cssDecl(varName, entry[1]);
      });
    });

    if (fieldLooksCustomized(values.heading, skinValue(skin, "heading_font", ""), defaults.heading_font || "")) {
      style += cssDecl("--ddb-heading-font", quoteFont(values.heading));
      style += cssDecl("--ddb-serif", quoteFont(values.heading));
    }
    if (fieldLooksCustomized(values.body, skinValue(skin, "body_font", ""), defaults.body_font || "")) {
      style += cssDecl("--ddb-body-font", quoteFont(values.body));
      style += cssDecl("--ddb-font", quoteFont(values.body));
      style += cssDecl("--ddb-sans", quoteFont(values.body));
    }

    style += cssDecl("--ddb-booking-max-height-desktop", heightValue(values.heightDesktop, defaults.booking_height_desktop || 860) + "px");
    style += cssDecl("--ddb-booking-max-height-laptop", heightValue(values.heightLaptop, defaults.booking_height_laptop || 780) + "px");
    style += cssDecl("--ddb-booking-max-height-tablet", heightValue(values.heightTablet, defaults.booking_height_tablet || 700) + "px");
    style += cssDecl("--ddb-booking-max-height-mobile", heightValue(values.heightMobile, defaults.booking_height_mobile || 620) + "px");

    return style;
  }

  function buildPreviewDocument(values, skin, skinKey) {
    var config = window.DuoDeskBookingUiOptions || {};
    var assets = config.assets || {};
    var skinAssets = assets.skins && assets.skins[skinKey] ? assets.skins[skinKey] : {};
    var template = config.templates && config.templates[skinKey] ? config.templates[skinKey] : '<div class="ddb-loading">Preview template missing.</div>';
    var style = previewStyle(values, skin, config.defaults || {});
    var rootAttrs = [
      'class="duo-desk-booking ddb-ui-real-preview"',
      'data-module="booking"',
      'data-renderer="template"',
      'data-preview="1"',
      'data-instance="preview"',
      'data-skin="' + htmlAttr(skinKey) + '"',
      'data-brand-name="' + htmlAttr(values.brand) + '"',
      'data-currency="' + htmlAttr(values.currency) + '"',
      'data-language="' + htmlAttr(values.language) + '"',
      'data-enable-products="' + htmlAttr(values.enableProducts) + '"',
      'data-pay-onsite="' + htmlAttr(values.payOnsite) + '"',
      'data-pay-paypal="' + htmlAttr(values.payPaypal) + '"',
      'data-pay-klarna="' + htmlAttr(values.payKlarna) + '"'
    ];

    if (style) {
      rootAttrs.push('style="' + htmlAttr(style) + '"');
    }

    return '<!doctype html><html><head>'
      + '<meta charset="utf-8">'
      + '<meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<link rel="stylesheet" href="' + htmlAttr(assets.fontCss || "") + '">'
      + '<link rel="stylesheet" href="' + htmlAttr(assets.coreCss || "") + '">'
      + '<link rel="stylesheet" href="' + htmlAttr(skinAssets.css || "") + '">'
      + '<style>html,body{margin:0;min-height:100%;background:#f6f7f7;}body{overflow:auto;}.duo-desk-booking{min-height:100vh;}</style>'
      + '</head><body>'
      + '<div ' + rootAttrs.join(" ") + '>' + template + '</div>'
      + '<script>window.DuoDeskBooking={restUrl:"",labels:{}};function loadLiveData(){return Promise.resolve();}window.__DDB_PREVIEW__=' + scriptSafeJson({ skin: skinKey }) + ';<\/script>'
      + '<script src="' + htmlAttr(assets.coreJs || "") + '"><\/script>'
      + '<script src="' + htmlAttr(skinAssets.js || "") + '"><\/script>'
      + '</body></html>';
  }

  function updateUiPreview() {
    var frame = document.querySelector("[data-preview-frame]");
    if (!frame || !window.DuoDeskBookingUiOptions) {
      return;
    }

    var skins = DuoDeskBookingUiOptions.skins || {};
    var defaults = DuoDeskBookingUiOptions.defaults || {};
    var skinKey = fieldValue("field_ddb_default_skin", defaults.default_skin || "lilac");
    var skin = skins[skinKey] || skins.lilac || {};
    var accent = fieldValue("field_ddb_accent_color", skinValue(skin, "accent", "#7c3aed"));
    var background = fieldValue("field_ddb_background_color", skinValue(skin, "background", "#f4f1fb"));
    var surface = fieldValue("field_ddb_surface_color", skinValue(skin, "surface", "#fff"));
    var text = fieldValue("field_ddb_text_color", skinValue(skin, "text", "#1b1533"));
    var muted = fieldValue("field_ddb_muted_color", skinValue(skin, "muted", "#8a7eb5"));
    var border = fieldValue("field_ddb_border_color", skinValue(skin, "border", "#e7e2f5"));
    var primaryText = fieldValue("field_ddb_primary_text_color", "#ffffff");
    var brand = fieldValue("field_ddb_brand_name", defaults.brand_name || "Duo Desk");
    var heading = fieldValue("field_ddb_heading_font", skinValue(skin, "heading_font", "inherit"));
    var body = fieldValue("field_ddb_body_font", skinValue(skin, "body_font", "inherit"));
    var currency = fieldValue("field_ddb_currency", defaults.currency || "EUR");
    var language = fieldValue("field_ddb_language", defaults.language || "de");
    var enableProducts = boolDatasetValue(fieldValue("field_ddb_enable_products_step", defaults.enable_products_step ? "1" : "0"));
    var payOnsite = boolDatasetValue(fieldValue("field_ddb_pay_onsite", defaults.pay_onsite ? "1" : "0"));
    var payPaypal = boolDatasetValue(fieldValue("field_ddb_pay_paypal", defaults.pay_paypal ? "1" : "0"));
    var payKlarna = boolDatasetValue(fieldValue("field_ddb_pay_klarna", defaults.pay_klarna ? "1" : "0"));
    var heightDesktop = fieldValue("field_ddb_booking_height_desktop", defaults.booking_height_desktop || "860");
    var heightLaptop = fieldValue("field_ddb_booking_height_laptop", defaults.booking_height_laptop || "780");
    var heightTablet = fieldValue("field_ddb_booking_height_tablet", defaults.booking_height_tablet || "700");
    var heightMobile = fieldValue("field_ddb_booking_height_mobile", defaults.booking_height_mobile || "620");

    frame.dataset.skin = skinKey;
    var iframe = frame.querySelector("[data-preview-iframe]");
    if (!iframe) {
      return;
    }

    var values = {
      accent: accent,
      background: background,
      surface: surface,
      text: text,
      muted: muted,
      border: border,
      primaryText: primaryText,
      brand: brand,
      heading: heading,
      body: body,
      currency: currency,
      language: language,
      enableProducts: enableProducts,
      payOnsite: payOnsite,
      payPaypal: payPaypal,
      payKlarna: payKlarna,
      heightDesktop: heightDesktop,
      heightLaptop: heightLaptop,
      heightTablet: heightTablet,
      heightMobile: heightMobile
    };
    var srcdoc = buildPreviewDocument(values, skin, skinKey);
    if (iframe.dataset.previewSrcdoc === srcdoc) {
      return;
    }
    iframe.dataset.previewSrcdoc = srcdoc;
    iframe.srcdoc = srcdoc;
  }

  function bindUiPreview() {
    var frame = document.querySelector("[data-preview-frame]");
    if (!frame) {
      return;
    }

    document.addEventListener("input", function (event) {
      if (event.target.closest(".ddb-ui-options-fields")) {
        updateUiPreview();
      }
    });

    document.addEventListener("change", function (event) {
      if (event.target.closest(".ddb-ui-options-fields")) {
        updateUiPreview();
      }
    });

    document.addEventListener("click", function (event) {
      var device = event.target.closest("[data-preview-device]");
      if (!device) {
        return;
      }
      event.preventDefault();
      document.querySelectorAll("[data-preview-device]").forEach(function (button) {
        button.classList.toggle("is-active", button === device);
      });
      frame.classList.toggle("is-mobile", device.dataset.previewDevice === "mobile");
    });

    if (window.acf && window.acf.addAction) {
      window.acf.addAction("change", updateUiPreview);
      window.acf.addAction("ready", updateUiPreview);
    }

    if (window.jQuery) {
      window.jQuery(document).on("change input irischange colorchange", ".ddb-ui-options-fields input, .ddb-ui-options-fields select, .ddb-ui-options-fields textarea", updateUiPreview);
      window.jQuery(document).on("select2:select select2:clear", ".ddb-ui-options-fields select", updateUiPreview);
    }

    updateUiPreview();
  }

  function mirrorUiOptionsBeforeSubmit() {
    var form = document.querySelector(".ddb-ui-options-page form");
    if (!form || form.dataset.ddbMirrorBound === "1") {
      return;
    }
    form.dataset.ddbMirrorBound = "1";
    form.addEventListener("submit", function () {
      form.querySelectorAll(".ddb-ui-mirror-input").forEach(function (input) {
        input.parentNode.removeChild(input);
      });
      form.querySelectorAll(".ddb-ui-options-fields .acf-field[data-name]").forEach(function (fieldWrap) {
        var name = fieldWrap.getAttribute("data-name") || "";
        if (!name || name.indexOf("ddb_") !== 0) {
          return;
        }
        var control = fieldWrap.querySelector(".wp-color-picker")
          || fieldWrap.querySelector("select")
          || fieldWrap.querySelector("input:not([type='hidden'])")
          || fieldWrap.querySelector("textarea")
          || fieldWrap.querySelector("input[type='hidden']");
        if (!control) {
          return;
        }
        var hidden = document.createElement("input");
        hidden.type = "hidden";
        hidden.className = "ddb-ui-mirror-input";
        hidden.name = "duo_desk_booking_ui_options[" + name + "]";
        hidden.value = control.type === "checkbox" ? (control.checked ? "1" : "0") : (control.value || "");
        form.appendChild(hidden);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bindUiPreview();
      mirrorUiOptionsBeforeSubmit();
    });
  } else {
    bindUiPreview();
    mirrorUiOptionsBeforeSubmit();
  }
})();
