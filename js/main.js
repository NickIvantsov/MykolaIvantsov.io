(function () {
  var root = document.documentElement;
  var body = document.body;
  var storageKey = "theme";
  var toggle = document.getElementById("themeToggle");
  var mode = (body && body.dataset && body.dataset.themeMode) || "system";
  var mql = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getStoredTheme() {
    try {
      return window.localStorage.getItem(storageKey);
    } catch (e) {
      return null;
    }
  }

  function setStoredTheme(value) {
    try {
      window.localStorage.setItem(storageKey, value);
    } catch (e) {
      /* no-op */
    }
  }

  function resolveTheme() {
    var stored = getStoredTheme();
    if (stored === "light" || stored === "dark") {
      return stored;
    }

    if (mode === "dark") {
      return "dark";
    }

    if (mode === "light") {
      return "light";
    }

    if (mql && mql.matches) {
      return "dark";
    }

    return "light";
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(theme === "dark"));
      toggle.textContent = theme === "dark" ? "Light" : "Dark";
    }
  }

  function initializeTheme() {
    applyTheme(resolveTheme());

    if (toggle) {
      toggle.addEventListener("click", function () {
        var next = root.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(next);
        setStoredTheme(next);
      });
    }

    if (mql && typeof mql.addEventListener === "function") {
      mql.addEventListener("change", function () {
        if (!getStoredTheme() && mode === "system") {
          applyTheme(resolveTheme());
        }
      });
    }
  }

  function initializeReveal() {
    var targets = document.querySelectorAll(".fade-in");
    if (!targets.length) {
      return;
    }

    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (el) {
        el.classList.add("visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initializeNavActiveState() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll(".navbar a[href^='#']")
    );

    if (!links.length) {
      return;
    }

    var idToLink = new Map();
    var sections = [];

    links.forEach(function (link) {
      var href = link.getAttribute("href") || "";
      var id = href.charAt(0) === "#" ? href.slice(1) : href;
      var section = document.getElementById(id);
      if (!id || !section) {
        return;
      }

      idToLink.set(id, link);
      sections.push(section);
    });

    if (!sections.length) {
      return;
    }

    function setActiveById(id) {
      if (!idToLink.has(id)) {
        return;
      }

      links.forEach(function (link) {
        link.classList.remove("is-active");
      });

      var activeLink = idToLink.get(id);
      if (activeLink) {
        activeLink.classList.add("is-active");
      }
    }

    function getHashId() {
      if (!window.location.hash || window.location.hash.length < 2) {
        return null;
      }

      return window.location.hash.slice(1);
    }

    links.forEach(function (link) {
      link.addEventListener("click", function () {
        var href = link.getAttribute("href") || "";
        var id = href.charAt(0) === "#" ? href.slice(1) : href;
        if (id) {
          setActiveById(id);
        }
      });
    });

    window.addEventListener("hashchange", function () {
      var hashId = getHashId();
      if (hashId) {
        setActiveById(hashId);
      }
    });

    var sectionRatios = new Map();

    function getClosestSectionId() {
      var topOffset = 90;
      var closestId = null;
      var closestDistance = Number.POSITIVE_INFINITY;

      sections.forEach(function (section) {
        var distance = Math.abs(section.getBoundingClientRect().top - topOffset);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestId = section.id;
        }
      });

      return closestId;
    }

    function updateActiveFromViewport() {
      var bestId = null;
      var bestRatio = 0;

      sections.forEach(function (section) {
        var ratio = sectionRatios.has(section.id) ? sectionRatios.get(section.id) : 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = section.id;
        }
      });

      if (!bestId) {
        bestId = getClosestSectionId();
      }

      if (bestId) {
        setActiveById(bestId);
      }
    }

    if ("IntersectionObserver" in window) {
      var activeObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            sectionRatios.set(
              entry.target.id,
              entry.isIntersecting ? entry.intersectionRatio : 0
            );
          });

          updateActiveFromViewport();
        },
        {
          threshold: [0, 0.01, 0.1, 0.25, 0.5],
          rootMargin: "-90px 0px -45% 0px"
        }
      );

      sections.forEach(function (section) {
        sectionRatios.set(section.id, 0);
        activeObserver.observe(section);
      });
    } else {
      window.addEventListener("scroll", updateActiveFromViewport, { passive: true });
      window.addEventListener("resize", updateActiveFromViewport);
    }

    var initialHashId = getHashId();
    if (initialHashId) {
      setActiveById(initialHashId);
    } else {
      updateActiveFromViewport();
    }
  }

  initializeTheme();
  initializeReveal();
  initializeNavActiveState();
})();
