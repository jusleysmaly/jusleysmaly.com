(function () {
  'use strict';

  /* ---------------- header scroll state ---------------- */
  var header = document.getElementById('siteHeader');
  function onScroll() {
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- mobile nav overlay ---------------- */
  var navToggle = document.getElementById('navToggle');
  var navClose = document.getElementById('navClose');
  var overlay = document.getElementById('mobileOverlay');

  function openNav() {
    overlay.classList.add('is-open');
    document.body.classList.add('nav-open');
    navToggle.setAttribute('aria-expanded', 'true');
  }
  function closeNav() {
    overlay.classList.remove('is-open');
    document.body.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
  navToggle.addEventListener('click', openNav);
  navClose.addEventListener('click', closeNav);
  document.querySelectorAll('[data-nav-mobile]').forEach(function (a) {
    a.addEventListener('click', closeNav);
  });

  /* ---------------- active nav link on scroll ---------------- */
  var navLinks = document.querySelectorAll('[data-nav]');
  var sections = Array.prototype.slice.call(navLinks).map(function (a) {
    return document.querySelector(a.getAttribute('href'));
  }).filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var id = '#' + entry.target.id;
        var link = document.querySelector('[data-nav][href="' + id + '"]');
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove('is-active'); });
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------------- reveal on scroll ---------------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------- toast ---------------- */
  var toast = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2600);
  }
  document.querySelectorAll('[data-toast]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      showToast(btn.getAttribute('data-toast'));
    });
  });

  /* ---------------- copy HEX ---------------- */
  document.querySelectorAll('.copy[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var val = btn.getAttribute('data-copy');
      var done = function () {
        var original = btn.textContent;
        btn.textContent = 'Copiado!';
        showToast(val + ' copiado para a área de transferência.');
        setTimeout(function () { btn.textContent = original; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(done).catch(done);
      } else {
        done();
      }
    });
  });

  /* ---------------- download center: filter + search ---------------- */
  var filters = document.getElementById('dcFilters');
  var list = document.getElementById('dcList');
  var items = list ? Array.prototype.slice.call(list.querySelectorAll('.download-item')) : [];
  var countEl = document.getElementById('dcCount');
  var emptyEl = document.getElementById('dcEmpty');
  var searchInput = document.getElementById('dcSearch');
  var initialChip = filters && filters.querySelector('.filter-chip.is-active');
  var activeFilter = initialChip ? initialChip.getAttribute('data-filter') : 'all';

  function applyFilters() {
    var term = (searchInput && searchInput.value || '').trim().toLowerCase();
    var visible = 0;
    items.forEach(function (item) {
      var cat = item.getAttribute('data-cat');
      var name = item.getAttribute('data-name') || '';
      var isEssential = item.getAttribute('data-essential') === 'true';
      var matchesCat = activeFilter === 'all' || cat === activeFilter || (activeFilter === 'essential' && isEssential);
      var matchesTerm = term === '' || name.indexOf(term) !== -1;
      var show = matchesCat && matchesTerm;
      item.hidden = !show;
      if (show) visible++;
    });
    if (countEl) countEl.textContent = visible + (visible === 1 ? ' asset' : ' assets');
    if (emptyEl) emptyEl.classList.toggle('is-visible', visible === 0);
  }

  function setActiveFilter(value) {
    activeFilter = value;
    if (filters) {
      filters.querySelectorAll('.filter-chip').forEach(function (b) { b.classList.remove('is-active'); });
      var chip = filters.querySelector('.filter-chip[data-filter="' + value + '"]');
      if (chip) chip.classList.add('is-active');
    }
    applyFilters();
  }

  if (filters) {
    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('.filter-chip');
      if (!btn) return;
      setActiveFilter(btn.getAttribute('data-filter'));
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }
  applyFilters();

  /* ---------------- category previews / quick access: jump into a filtered Download Center ---------------- */
  document.querySelectorAll('[data-goto-filter]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      setActiveFilter(link.getAttribute('data-goto-filter'));
      var target = document.getElementById('downloads');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ---------------- templates: horizontal track controls ---------------- */
  var track = document.getElementById('templateTrack');
  var prevBtn = document.getElementById('trackPrev');
  var nextBtn = document.getElementById('trackNext');
  function scrollTrack(dir) {
    if (!track) return;
    var card = track.querySelector('.template-card');
    var amount = card ? card.getBoundingClientRect().width + 24 : 260;
    track.scrollBy({ left: dir * amount, behavior: 'smooth' });
  }
  if (prevBtn) prevBtn.addEventListener('click', function () { scrollTrack(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { scrollTrack(1); });

})();
