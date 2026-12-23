// Set the email that receives enquiries, e.g. 'name@example.com'. Left empty on purpose.
const CONFIG = { email: '' };
const SECTIONS = ['navbar', 'hero', 'about', 'services', 'skills', 'results', 'contact', 'footer'];
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

async function load(name) {
  const res = await fetch(`sections/${name}/${name}.html`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.text();
}

async function start() {
  const out = await Promise.allSettled(SECTIONS.map(load));
  out.forEach((o, i) => {
    const el = $(`[data-section="${SECTIONS[i]}"]`);
    if (!el) return;
    el.innerHTML = o.status === 'fulfilled' ? o.value
      : '<p class="load-error">This section could not be loaded. Please refresh the page. If you opened the file directly, use a web server or GitHub Pages.</p>';
  });
  setup();
}

function setup() {
  const nav = $('#navbar'), burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('open')));
    $$('.nav-links a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));
  }
  const links = $$('.nav-links a[href^="#"]');
  const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting &&
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id))), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(s => spy.observe(s));
  const rev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }), { threshold: .12 });
  $$('.reveal').forEach(el => rev.observe(el));
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  // Count skill percentages from zero when each skill card enters the viewport.
  const skillValues = $$('.skills-percent[data-skill-value]');
  if (skillValues.length) {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const countSkill = el => {
      const target = Number(el.dataset.skillValue);
      if (!Number.isFinite(target)) return;
      const progressbar = el.closest('.skills-card')?.querySelector('.skills-progress-track');
      if (reducedMotion) {
        el.textContent = `${target}%`;
        if (progressbar) progressbar.setAttribute('aria-valuenow', String(target));
        return;
      }
      const duration = 1450;
      const startTime = performance.now();
      const tick = now => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);
        el.textContent = `${current}%`;
        if (progressbar) progressbar.setAttribute('aria-valuenow', String(current));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const skillObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        countSkill(entry.target);
        skillObserver.unobserve(entry.target);
      }
    }), { threshold: .65 });
    skillValues.forEach(el => skillObserver.observe(el));
  }

  const mail = s => `mailto:${CONFIG.email}?subject=${encodeURIComponent(s)}`;
  if (CONFIG.email) $$('[data-contact]').forEach(a => { a.href = mail('Free Meta Ads Audit'); });
  const form = $('#contact-form'), status = $('#form-status');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.checkValidity()) { status.textContent = 'Please fill in your name, a valid email and a message.'; return; }
    if (!CONFIG.email) { status.textContent = 'Contact email is not set up yet. Add it to CONFIG.email in js/script.js.'; return; }
    const d = new FormData(form);
    location.href = `${mail('Message from ' + d.get('name'))}&body=${encodeURIComponent(`${d.get('message')}\n\nFrom: ${d.get('name')} (${d.get('email')})`)}`;
    status.style.color = 'var(--lime)'; status.textContent = 'Opening your email app…';
  });
  initResults();
  if (location.hash) { try { $(location.hash)?.scrollIntoView(); } catch (e) {} }
}
function initResults() {
  const sec = $('#results'); if (!sec) return;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nums = $$('.rs-n', sec);
  if (motion) nums.forEach(n => { n.textContent = (n.dataset.pre || '') + (0).toFixed(+n.dataset.dec || 0) + (n.dataset.suf || ''); });
  const play = () => {
    sec.classList.add('rs-in');
    if (!motion) return;
    nums.forEach(n => {
      const to = +n.dataset.to, dec = +n.dataset.dec || 0, t0 = performance.now();
      const tick = t => { const p = Math.min((t - t0) / 1700, 1);
        n.textContent = (n.dataset.pre || '') + (to * (1 - Math.pow(1 - p, 3))).toFixed(dec) + (n.dataset.suf || '');
        if (p < 1) requestAnimationFrame(tick); };
      setTimeout(() => requestAnimationFrame(tick), 600);
    });
  };
  if (!('IntersectionObserver' in window)) return play();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { play(); io.disconnect(); } }, { threshold: .2 });
  io.observe(sec);
  if (motion && matchMedia('(hover: hover) and (pointer: fine)').matches && innerWidth > 1000) {
    const stage = $('.rs-stage', sec);
    sec.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect();
      stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      stage.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    $$('.rs-card', sec).forEach(c => {
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect();
        c.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 8).toFixed(1) + 'deg');
        c.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - .5) * 8).toFixed(1) + 'deg'); });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }
}

start();
