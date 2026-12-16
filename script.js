// Runs in <head>: the theme and language are set before the page is drawn.
var root = document.documentElement;
root.classList.add('js'); // lets CSS hide sections until they animate in

function load(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); } catch (e) {}
}

// ---------- Light / dark theme ----------
var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme(theme) {
  // theme is "light", "dark", or null (follow the system setting)
  if (theme) root.setAttribute('data-theme', theme);
  else root.removeAttribute('data-theme');
  var dark = theme ? theme === 'dark' : systemDark.matches;
  root.classList.toggle('is-dark', dark);
}

applyTheme(load('theme'));

// If the visitor hasn't picked a theme, follow system changes live
systemDark.addEventListener('change', function () {
  if (!load('theme')) applyTheme(null);
});

// ---------- Language (EN / UZ / RU) ----------
// Saved choice first, then the browser's language, then English.
function pickLanguage() {
  var saved = load('lang');
  if (saved && TRANSLATIONS[saved]) return saved;
  var browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return TRANSLATIONS[browser] ? browser : 'en';
}

var currentLang = pickLanguage();
root.lang = currentLang;

function applyLanguage(lang) {
  var t = TRANSLATIONS[lang];
  currentLang = lang;
  root.lang = lang;
  document.title = t['meta.title'];
  var desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', t['meta.description']);

  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    var text = t[el.getAttribute('data-i18n')];
    if (text) el.textContent = text;
  });
  // Texts with bold parts (from our own TRANSLATIONS file only)
  document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
    var html = t[el.getAttribute('data-i18n-html')];
    if (html) el.innerHTML = html;
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
    var label = t[el.getAttribute('data-i18n-aria')];
    if (label) el.setAttribute('aria-label', label);
  });
  document.querySelectorAll('.lang-switch button').forEach(function (btn) {
    var on = btn.getAttribute('data-lang') === lang;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  applyLanguage(currentLang);

  document.querySelectorAll('.lang-switch button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var lang = btn.getAttribute('data-lang');
      save('lang', lang);
      applyLanguage(lang);
    });
  });

  // ---------- Theme toggle button ----------
  var themeBtn = document.querySelector('.theme-toggle');
  themeBtn.addEventListener('click', function () {
    var next = root.classList.contains('is-dark') ? 'light' : 'dark';
    save('theme', next);
    applyTheme(next);
  });

  // ---------- Phone menu ----------
  var menuBtn = document.querySelector('.menu-toggle');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
  }
  menuBtn.addEventListener('click', function () {
    setMenu(!root.classList.contains('menu-open'));
  });
  // Close after choosing a section, on Escape, or when tapping outside
  document.querySelectorAll('.menu a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.site-header')) setMenu(false);
  });

  // ---------- Header border once the page is scrolled ----------
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Sections fade in as you scroll ----------
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // ---------- Highlight the menu link of the section on screen ----------
  var links = document.querySelectorAll('.menu a[href^="#"]');
  var sections = [];
  links.forEach(function (a) {
    var target = document.querySelector(a.getAttribute('href'));
    if (target) sections.push(target);
  });
  function updateActive() {
    var line = window.innerHeight * 0.35; // a point a third of the way down the screen
    var current = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= line) current = s.id;
    });
    // At the very bottom of the page, highlight the last section
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1].id;
    }
    links.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }
  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();

  // ---------- Footer year ----------
  document.getElementById('y').textContent = new Date().getFullYear();

  // ---------- Hide images whose file is missing (hero photo, SATashkent logo) ----------
  document.querySelectorAll('.hero-photo img, .org-logo').forEach(function (img) {
    var hide = function () { img.classList.add('missing'); };
    if (img.complete && img.naturalWidth === 0) hide();
    img.addEventListener('error', hide);
  });
});
