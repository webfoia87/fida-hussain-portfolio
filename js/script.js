// Contact destination for Fida Hussain enquiries.
const CONFIG = { email: 'fida@inqueflow.com' };

const SECTIONS = ['navbar', 'hero', 'about', 'services', 'skills', 'results', 'contact', 'footer'];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

async function load(name) {
  const res = await fetch(`sections/${name}/${name}.html`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.text();
}

async function start() {
  const out = await Promise.allSettled(SECTIONS.map(load));

  out.forEach((result, index) => {
    const sectionName = SECTIONS[index];
    const element = $(`[data-section="${sectionName}"]`);
    if (!element) return;

    element.innerHTML = result.status === 'fulfilled'
      ? result.value
      : '<p class="load-error">This section could not be loaded. Please refresh the page. If you opened the file directly, use a web server or GitHub Pages.</p>';
  });

  setup();
}

function setup() {
  // Mobile navigation.
  const nav = $('#navbar');
  const burger = $('.burger');

  if (nav && burger) {
    burger.addEventListener('click', () => {
      burger.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
    });

    $$('.nav-links a').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Highlight the navigation item for the section currently in view.
  const links = $$('.nav-links a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    $$('main > section[id]').forEach(section => spy.observe(section));
  }

  // Reveal elements when they enter the viewport.
  const revealElements = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealElements.forEach(element => revealObserver.observe(element));
  } else {
    revealElements.forEach(element => element.classList.add('in'));
  }

  // Update the footer year.
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Count skill percentages from zero when each skill card enters the viewport.
  const skillValues = $$('.skills-percent[data-skill-value]');
  if (skillValues.length) {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const countSkill = element => {
      const target = Number(element.dataset.skillValue);
      if (!Number.isFinite(target)) return;

      const progressbar = element.closest('.skills-card')?.querySelector('.skills-progress-track');
      if (reducedMotion) {
        element.textContent = `${target}%`;
        if (progressbar) progressbar.setAttribute('aria-valuenow', String(target));
        return;
      }

      const duration = 1450;
      const startTime = performance.now();

      const tick = now => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);

        element.textContent = `${current}%`;
        if (progressbar) progressbar.setAttribute('aria-valuenow', String(current));

        if (progress < 1) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window) {
      const skillObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            countSkill(entry.target);
            skillObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.65 });

      skillValues.forEach(element => skillObserver.observe(element));
    } else {
      skillValues.forEach(countSkill);
    }
  }

  // Email links and audit links.
  const mail = subject => `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}`;
  if (CONFIG.email) {
    $$('[data-contact]').forEach(link => {
      link.href = mail('Free Meta Ads Audit');
    });
  }

  // Contact form: open a pre-filled enquiry email in the visitor's email app.
  const form = $('#contact-form');
  const status = $('#form-status');

  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        if (status) {
          status.textContent = 'Please enter your name, a valid email address and a message.';
          status.style.color = 'var(--orange, #ff7028)';
        }
        return;
      }

      if (!CONFIG.email) {
        if (status) {
          status.textContent = 'The contact email has not been configured yet.';
          status.style.color = 'var(--orange, #ff7028)';
        }
        return;
      }

      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const senderEmail = String(data.get('email') || '').trim();
      const service = String(data.get('service') || 'Not specified').trim();
      const message = String(data.get('message') || '').trim();

      const subject = `New enquiry from ${name}`;
      const body = [
        `Name: ${name}`,
        `Email: ${senderEmail}`,
        `Service: ${service}`,
        '',
        'Message:',
        message
      ].join('\n');

      const emailUrl = `${mail(subject)}&body=${encodeURIComponent(body)}`;

      if (status) {
        status.textContent = 'Opening your email app with your enquiry…';
        status.style.color = 'var(--lime, #b8f52e)';
      }

      window.location.href = emailUrl;
    });
  }

  // Keep the existing Results count-up, reveal and 3D hover effects.
  initResults();

  // Restore the initial hash navigation after sections have loaded.
  if (window.location.hash) {
    try {
      $(window.location.hash)?.scrollIntoView();
    } catch (error) {
      // Ignore malformed URL fragments.
    }
  }
}

function initResults() {
  const section = $('#results');
  if (!section) return;

  const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const numbers = $$('.rs-n', section);

  if (motion) {
    numbers.forEach(number => {
      const decimals = Number(number.dataset.dec) || 0;
      number.textContent = (number.dataset.pre || '') + (0).toFixed(decimals) + (number.dataset.suf || '');
    });
  }

  const play = () => {
    section.classList.add('rs-in');
    if (!motion) return;

    numbers.forEach(number => {
      const target = Number(number.dataset.to);
      const decimals = Number(number.dataset.dec) || 0;
      const startTime = performance.now();

      const tick = now => {
        const progress = Math.min((now - startTime) / 1700, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        number.textContent = (number.dataset.pre || '')
          + (target * eased).toFixed(decimals)
          + (number.dataset.suf || '');

        if (progress < 1) requestAnimationFrame(tick);
      };

      window.setTimeout(() => requestAnimationFrame(tick), 600);
    });
  };

  if (!('IntersectionObserver' in window)) {
    play();
    return;
  }

  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      play();
      observer.disconnect();
    }
  }, { threshold: 0.2 });

  observer.observe(section);

  // Subtle pointer tilt for the Results illustration and metric cards on desktop.
  const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (motion && supportsFinePointer && window.innerWidth > 1000) {
    const stage = $('.rs-stage', section);

    if (stage) {
      section.addEventListener('pointermove', event => {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        stage.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3));
        stage.style.setProperty('--my', ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3));
      });
    }

    $$('.rs-card', section).forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const rotateY = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
        const rotateX = -((event.clientY - rect.top) / rect.height - 0.5) * 8;
        card.style.setProperty('--ry', `${rotateY.toFixed(1)}deg`);
        card.style.setProperty('--rx', `${rotateX.toFixed(1)}deg`);
      });

      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }
}

start();
