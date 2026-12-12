(function () {
  var formId = "7XdJLA";
  var utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term"];
  var incoming = new URLSearchParams(window.location.search);
  var utm = new URLSearchParams();

  utmKeys.forEach(function (key) {
    var value = incoming.get(key);
    if (value) utm.append(key, value);
  });

  var utmQuery = utm.toString();
  var embedSrc =
    "https://tally.so/embed/" +
    formId +
    "?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1" +
    (utmQuery ? "&" + utmQuery : "");
  var fallbackHref = "https://tally.so/r/" + formId + (utmQuery ? "?" + utmQuery : "");

  var frame = document.getElementById("pilot-frame");
  if (frame) {
    frame.src = embedSrc;
    var tallyScript = document.createElement("script");
    tallyScript.src = "https://tally.so/widgets/embed.js";
    tallyScript.async = true;
    document.body.appendChild(tallyScript);
  }

  var fallback = document.getElementById("pilot-fallback");
  if (fallback) fallback.href = fallbackHref;

  var pendingEvents = [];
  var flushTimer = null;

  function flushEvents() {
    if (!window.goatcounter || typeof window.goatcounter.count !== "function") return;
    while (pendingEvents.length) {
      window.goatcounter.count(pendingEvents.shift());
    }
    if (flushTimer) {
      clearInterval(flushTimer);
      flushTimer = null;
    }
  }

  function track(path) {
    pendingEvents.push({ path: path, event: true });
    flushEvents();
    if (!pendingEvents.length || flushTimer) return;
    var attempts = 0;
    flushTimer = setInterval(function () {
      attempts += 1;
      flushEvents();
      if (attempts >= 40 && flushTimer) {
        clearInterval(flushTimer);
        flushTimer = null;
      }
    }, 250);
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;
    var link = target.closest("a");
    if (!link || link.getAttribute("href") !== "#pilot") return;
    if ((link.textContent || "").replace(/\s+/g, " ").trim() !== "Request Pilot Access") return;
    track("cta-pilot-click");
  });

  var pilot = document.getElementById("pilot");
  if (pilot && typeof window.IntersectionObserver === "function") {
    var sawForm = false;
    var observer = new window.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (sawForm || !entry.isIntersecting) return;
        sawForm = true;
        track("form-view");
        observer.disconnect();
      });
    });
    observer.observe(pilot);
  }

  window.addEventListener("message", function (event) {
    if (event.origin !== "https://tally.so") return;
    var data = event.data;
    var serialized = "";
    if (typeof data === "string") serialized = data;
    else if (data && typeof data === "object") {
      try {
        serialized = JSON.stringify(data);
      } catch (err) {
        return;
      }
    }
    if (serialized.indexOf("Tally.FormSubmitted") === -1) return;
    track("tally-submit");
  });
})();
