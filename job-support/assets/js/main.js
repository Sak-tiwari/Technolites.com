/* Technolites Job Support — site script (no tracking, no cookies) */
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
  var form = document.getElementById("enquiry");
  if (form) {
    var tz = form.querySelector('[name="timezone"]');
    if (tz && !tz.value) tz.value = localZone();

    function collect() {
      var get = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };
      var err = form.querySelector(".form-error");
      if (!get("name") || !get("tech") || !get("message")) {
        if (err) err.textContent = "Please add your name, the technology and a short description.";
        return null;
      }
      if (err) err.textContent = "";
      return [
        "Hello Technolites, I'd like a free job support consultation.",
        "",
        "Name: " + get("name"),
        get("email") ? "Email: " + get("email") : "",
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

    form.addEventListener("submit", function (e) { e.preventDefault(); });
    var waBtn = form.querySelector("[data-send='whatsapp']");
    var mailBtn = form.querySelector("[data-send='email']");
    if (waBtn) waBtn.addEventListener("click", function () {
      var msg = collect(); if (!msg) return;
      window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });
    if (mailBtn) mailBtn.addEventListener("click", function () {
      var msg = collect(); if (!msg) return;
      window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Job support enquiry") + "&body=" + encodeURIComponent(msg);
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
