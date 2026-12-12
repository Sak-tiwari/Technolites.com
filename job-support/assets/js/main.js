/* Technolites Job Support — site script (no cookies; cookie-free GoatCounter visit counts) */
(function () {
  "use strict";

  // Until GitHub's HTTPS enforcement is back on, send http visitors to the secure address.
  if (location.protocol === "http:" && location.hostname === "technolites.com") {
    location.replace("https://technolites.com" + location.pathname + location.search + location.hash);
    return;
  }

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
    nav.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.focus(); }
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

  // ---- Enquiry form ---------------------------------------------------------
  // Every enquiry is saved to the Technolites lead database and a copy is emailed.
  var LEAD_ENDPOINT = "https://technolites-leads.vercel.app/api/lead";
  var MAIL_ENDPOINT = "https://formsubmit.co/ajax/" + EMAIL;
  var JOB = ["Job support", "Interview and career help"];
  var PROJECT = ["Website development", "Mobile app development", "Custom software or SaaS", "AI and automation", "Hiring and recruitment", "Startup services"];
  var form = document.getElementById("enquiry");
  if (form) {
    var q = new URLSearchParams(window.location.search);
    var get = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };
    var setSel = function (n, v) { var el = form.querySelector('[name="' + n + '"]'); if (!el || !v) return; for (var i = 0; i < el.options.length; i++) { if (el.options[i].value === v) { el.selectedIndex = i; return; } } };
    var tz = form.querySelector('[name="timezone"]');
    if (tz && !tz.value) tz.value = localZone();
    var err = form.querySelector(".form-error");
    var ok = form.querySelector(".form-ok");
    var sent = false;

    // Pre-fill from the address: ?service=, ?tech=, ?plan=
    if (q.get("service")) setSel("service", q.get("service"));
    if (q.get("tech")) { setSel("tech", q.get("tech")); if (!get("service")) setSel("service", "Job support"); }
    if (q.get("plan")) { setSel("plan", q.get("plan") === "monthly" ? "Monthly" : (q.get("plan") === "biweekly" ? "Bi-weekly" : "")); if (!get("service")) setSel("service", "Job support"); }

    function showFields() {
      var svc = get("service");
      form.querySelectorAll('[data-for="jobsupport"]').forEach(function (el) { el.hidden = JOB.indexOf(svc) < 0; });
      form.querySelectorAll('[data-for="project"]').forEach(function (el) { el.hidden = PROJECT.indexOf(svc) < 0; });
    }
    var svcSel = form.querySelector('[name="service"]');
    if (svcSel) svcSel.addEventListener("change", showFields);
    showFields();

    function valid(needContact) {
      var msg = "";
      if (!get("service")) msg = "Please choose what you need help with.";
      else if (!get("name") || !get("message")) msg = "Please add your name and a short description.";
      else if (needContact && !get("email") && !get("phone")) msg = "Please add your email or WhatsApp number so we can reply.";
      else if (get("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email"))) msg = "Please check your email address.";
      if (err) err.textContent = msg;
      return !msg;
    }

    function isJob() { return JOB.indexOf(get("service")) > -1; }
    function isProject() { return PROJECT.indexOf(get("service")) > -1; }

    function text() {
      return [
        "Hello Technolites, I'd like a free consultation.",
        "",
        "Service: " + get("service"),
        "Name: " + get("name"),
        get("email") ? "Email: " + get("email") : "",
        get("phone") ? "WhatsApp: " + get("phone") : "",
        get("country") ? "Country: " + get("country") : "",
        isJob() && get("timezone") ? "Time zone: " + get("timezone") : "",
        isJob() && get("tech") ? "Technology: " + get("tech") : "",
        isJob() && get("plan") ? "Preferred plan: " + get("plan") : "",
        isJob() && get("sessions") ? "Sessions per week: " + get("sessions") : "",
        isProject() && get("company") ? "Company: " + get("company") : "",
        isProject() && get("budget") ? "Budget: " + get("budget") : "",
        "",
        "Details:",
        get("message")
      ].filter(function (l, i, arr) { return l !== "" || (arr[i - 1] !== ""); }).join("\n");
    }

    function payload(via) {
      return {
        service: get("service"), name: get("name"), email: get("email"), whatsapp: get("phone"),
        country: get("country"), time_zone: get("timezone"),
        technology: isJob() ? get("tech") : "", plan: isJob() ? get("plan") : "", sessions_per_week: isJob() ? get("sessions") : "",
        company: isProject() ? get("company") : "", budget: isProject() ? get("budget") : "",
        message: get("message"), sent_via: via, page: location.href
      };
    }

    function post(url, data) {
      return fetch(url, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().catch(function () { return { success: false }; }); })
        .then(function (j) { return !!j && (j.success === true || j.success === "true"); })
        .catch(function () { return false; });
    }

    // Save to the database (main record) and email a copy. Resolves true if either worked.
    function save(via) {
      if (sent || get("_honey")) return Promise.resolve(true);
      var data = payload(via);
      var mail = Object.assign({ _subject: "New enquiry: " + data.service + " (" + data.name + ")", _template: "table", _captcha: "false", _cc: "contact@technolites.com" }, data);
      if (data.email) mail._replyto = data.email;
      var a = post(LEAD_ENDPOINT, data);
      var b = post(MAIL_ENDPOINT, mail);
      return a.then(function (good) {
        if (good) { sent = true; return true; }
        return b.then(function (g2) { if (g2) sent = true; return g2; });
      });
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
          if (ok) { ok.hidden = false; ok.textContent = "Thank you, " + get("name") + ". Your enquiry has reached our team and we'll reply soon. For a faster reply, message us on WhatsApp as well."; ok.scrollIntoView({ block: "nearest" }); }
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
      // Open WhatsApp inside the click (pop-up blockers need this), then save a copy.
      var w = window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      track("enquiry-whatsapp");
      save("whatsapp");
      if (!w) window.location.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
    });
    if (mailBtn) mailBtn.addEventListener("click", function () {
      if (!valid(false)) return;
      track("enquiry-email");
      var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Enquiry: " + get("service")) + "&body=" + encodeURIComponent(text());
      save("email").then(function () { window.location.href = href; });
    });
  }
})();
