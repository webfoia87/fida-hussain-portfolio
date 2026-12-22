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
  if (location.hash) { try { $(location.hash)?.scrollIntoView(); } catch (e) {} }
}
start();
