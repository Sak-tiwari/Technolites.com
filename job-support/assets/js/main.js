/* Technolites Job Support — site script (no cookies; cookie-free GoatCounter visit counts) */
(function () {
  "use strict";

  var WA_NUMBER = "917701837315";
  var EMAIL = "support@technolites.com";

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Footer year
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // ---- Time zone helpers -------------------------------------------------
  function localZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; }
  }
  // Build a Date for a given IST wall-clock time today (IST = UTC+5:30, no DST)
  function istToday(h, m) {
    var now = new Date();
    var istNow = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60000);
    var utc = Date.UTC(istNow.getFullYear(), istNow.getMonth(), istNow.getDate(), h, m) - 330 * 60000;
    return new Date(utc);
  }
  function fmt(d, opts) {
    try { return new Intl.DateTimeFormat(undefined, opts).format(d); } catch (e) { return d.toLocaleString(); }
  }

  // Live clocks: elements with data-clock="ist" or data-clock="local"
  function tick() {
    var now = new Date();
    document.querySelectorAll('[data-clock="ist"]').forEach(function (el) {
      el.textContent = fmt(now, { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit" });
    });
    document.querySelectorAll('[data-clock="local"]').forEach(function (el) {
      el.textContent = fmt(now, { weekday: "short", hour: "2-digit", minute: "2-digit" });
    });
  }
  if (document.querySelector("[data-clock]")) { tick(); setInterval(tick, 30000); }

  // Office hours converted to the visitor's time zone: data-hours-from="09:00" data-hours-to="18:00"
  document.querySelectorAll("[data-hours-from]").forEach(function (el) {
    var f = el.getAttribute("data-hours-from").split(":");
    var t = el.getAttribute("data-hours-to").split(":");
    var a = istToday(+f[0], +f[1]);
    var b = istToday(+t[0], +t[1]);
    var o = { hour: "2-digit", minute: "2-digit" };
    function ymd(d, zone) {
      try {
        var p = {};
        new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" })
          .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
        return p.year + "-" + p.month + "-" + p.day;
      } catch (e) { return ""; }
    }
    function dayNote(d) {
      // compare the visitor's calendar date with the date in IST
      var loc = ymd(d, undefined), ist = ymd(d, "Asia/Kolkata");
      if (!loc || loc === ist) return "";
      return loc < ist ? " (previous day)" : " (next day)";
    }
    el.textContent = fmt(a, o) + dayNote(a) + " – " + fmt(b, o) + dayNote(b);
  });
  document.querySelectorAll("[data-zone]").forEach(function (el) {
    var z = localZone();
    el.textContent = z ? z.replace(/_/g, " ") : "your time zone";
  });

  // ---- Contact form: composes a WhatsApp or email message (nothing is stored) ----
  // ---- Visit and click counting (GoatCounter, no cookies) ----------------
  function track(name) {
    try {
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: name, title: location.pathname, event: true });
      }
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var h = a.getAttribute("href") || "";
    if (h.indexOf("wa.me/") > -1) track("click-whatsapp");
    else if (h.indexOf("mailto:") === 0) track("click-email");
    else if (h.indexOf("/contact/") > -1) track("click-contact");
  });

  // ---- Enquiry form: every enquiry is emailed to the team ------------------
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/" + EMAIL;
  var form = document.getElementById("enquiry");
  if (form) {
    var tz = form.querySelector('[name="timezone"]');
    if (tz && !tz.value) tz.value = localZone();
    var err = form.querySelector(".form-error");
    var ok = form.querySelector(".form-ok");
    var sent = false;
    var get = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };

    function valid(needContact) {
      var msg = "";
      if (!get("name") || !get("tech") || !get("message")) msg = "Please add your name, the technology and a short description.";
      else if (needContact && !get("email") && !get("phone")) msg = "Please add your email or WhatsApp number so we can reply.";
      else if (get("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email"))) msg = "Please check your email address.";
      if (err) err.textContent = msg;
      return !msg;
    }

    function text() {
      return [
        "Hello Technolites, I'd like a free job support consultation.",
        "",
        "Name: " + get("name"),
        get("email") ? "Email: " + get("email") : "",
        get("phone") ? "WhatsApp: " + get("phone") : "",
        get("country") ? "Country: " + get("country") : "",
        get("timezone") ? "Time zone: " + get("timezone") : "",
        "Technology: " + get("tech"),
        get("plan") ? "Preferred plan: " + get("plan") : "",
        get("sessions") ? "Sessions per week: " + get("sessions") : "",
        "",
        "What I need help with:",
        get("message")
      ].filter(function (l, i, arr) { return l !== "" || (arr[i - 1] !== ""); }).join("\n");
    }

    // Send the enquiry to the team's inbox. `via` records which button was used.
    function save(via) {
      if (sent || get("_honey")) return Promise.resolve(true);
      var data = {
        _subject: "New job support enquiry: " + get("tech") + " (" + get("name") + ")",
        _template: "table",
        _captcha: "false",
        name: get("name"), email: get("email"), whatsapp: get("phone"),
        country: get("country"), time_zone: get("timezone"), technology: get("tech"),
        plan: get("plan"), sessions_per_week: get("sessions"), message: get("message"),
        sent_via: via, page: location.href
      };
      if (get("email")) data._replyto = get("email");
      return fetch(FORM_ENDPOINT, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.ok ? r.json() : { success: false }; })
        .then(function (j) { var good = j && (j.success === true || j.success === "true"); if (good) sent = true; return good; })
        .catch(function () { return false; });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!valid(true)) return;
      var btn = form.querySelector("[data-send='form']");
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      save("form").then(function (good) {
        if (btn) { btn.disabled = false; btn.textContent = "Send enquiry"; }
        if (good) {
          track("enquiry-sent");
          if (ok) { ok.hidden = false; ok.textContent = "Thank you, " + get("name") + ". Your enquiry has reached our team and we'll reply soon. For a faster reply, message us on WhatsApp as well."; }
          if (err) err.textContent = "";
        } else if (err) {
          err.textContent = "Sorry, that didn't send. Please use Send on WhatsApp or Send by email instead.";
        }
      });
    });

    var waBtn = form.querySelector("[data-send='whatsapp']");
    var mailBtn = form.querySelector("[data-send='email']");
    if (waBtn) waBtn.addEventListener("click", function () {
      if (!valid(false)) return;
      var msg = text();
      // Open WhatsApp straight away (pop-up blockers need this inside the click), then save a copy.
      var w = window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      track("enquiry-whatsapp");
      save("whatsapp");
      if (!w) window.location.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
    });
    if (mailBtn) mailBtn.addEventListener("click", function () {
      if (!valid(false)) return;
      track("enquiry-email");
      var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Job support enquiry") + "&body=" + encodeURIComponent(text());
      save("email").then(function () { window.location.href = href; });
    });
  }

  // Pre-select technology on contact page from ?tech=
  var techSel = document.querySelector('#enquiry [name="tech"]');
  if (techSel) {
    var q = new URLSearchParams(window.location.search).get("tech");
    if (q) { for (var i = 0; i < techSel.options.length; i++) { if (techSel.options[i].value === q) techSel.selectedIndex = i; } }
    var pq = new URLSearchParams(window.location.search).get("plan");
    var planSel = document.querySelector('#enquiry [name="plan"]');
    if (pq && planSel) { planSel.value = pq === "monthly" ? "Monthly" : (pq === "biweekly" ? "Bi-weekly" : ""); }
  }
})();
