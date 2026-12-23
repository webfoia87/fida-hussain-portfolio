// Contact destination for Fida Hussain enquiries.
const CONFIG = {
  email: 'fida@inqueflow.com',
  whatsappNumber: '923025228404',
  // Add Fida's Formspree endpoint here after creating the form, e.g. https://formspree.io/f/abcdwxyz.
  formspreeEndpoint: ''
};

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

  // Contact form: Email uses Formspree; WhatsApp opens a pre-filled chat.
  initContactForm();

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

function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;

  const status = $('#form-status');
  const methodInputs = $$('input[name="contact_method"]', form);
  const emailPanel = $('[data-contact-panel="email"]', form);
  const whatsappPanel = $('[data-contact-panel="whatsapp"]', form);
  const emailInput = $('input[name="email"]', form);
  const whatsappInput = $('input[name="whatsapp"]', form);
  const submitButton = $('.ct-submit', form);
  const submitLabel = submitButton ? $('span:not(.ct-submit-arrow)', submitButton) : null;
  const originalButtonLabel = submitLabel?.textContent || 'Send Message';

  const setStatus = (message, state = '') => {
    if (!status) return;
    status.textContent = message;
    if (state) status.dataset.state = state;
    else status.removeAttribute('data-state');
  };

  const selectedMethod = () =>
    methodInputs.find(input => input.checked)?.value || 'email';

  const updateContactMethod = (method = selectedMethod()) => {
    const useEmail = method === 'email';

    if (emailPanel) emailPanel.hidden = !useEmail;
    if (whatsappPanel) whatsappPanel.hidden = useEmail;

    if (emailInput) {
      emailInput.disabled = !useEmail;
      emailInput.required = useEmail;
    }

    if (whatsappInput) {
      whatsappInput.disabled = useEmail;
      whatsappInput.required = !useEmail;
    }

    setStatus('');
  };

  methodInputs.forEach(input => {
    input.addEventListener('change', () => updateContactMethod(input.value));
  });
  updateContactMethod();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    setStatus('');

    // Ignore spam-bot submissions captured by the hidden honeypot.
    const honeypot = $('input[name="_gotcha"]', form);
    if (honeypot && honeypot.value.trim()) return;

    if (!form.checkValidity()) {
      form.reportValidity();
      setStatus('Please complete the required fields with valid details.', 'error');
      return;
    }

    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const service = String(data.get('service') || 'Not specified').trim();
    const message = String(data.get('message') || '').trim();
    const method = selectedMethod();

    if (!name || !message) {
      setStatus('Please enter your name and message.', 'error');
      return;
    }

    if (method === 'whatsapp') {
      const clientWhatsApp = String(data.get('whatsapp') || '').trim();
      const clientDigits = clientWhatsApp.replace(/[^\d]/g, '');

      if (clientDigits.length < 8 || clientDigits.length > 15) {
        setStatus('Please enter a valid WhatsApp number with country code, for example +92 300 1234567.', 'error');
        whatsappInput?.focus();
        return;
      }

      const whatsappMessage = [
        'Hello Fida Hussain, I would like to enquire about your services.',
        '',
        `Name: ${name}`,
        `My WhatsApp: ${clientWhatsApp}`,
        `Service: ${service}`,
        '',
        'Message:',
        message,
        '',
        'I understand that you aim to reply within 24 hours.'
      ].join('\n');

      const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
      const newWindow = window.open(whatsappUrl, '_blank');

      if (newWindow) {
        newWindow.opener = null;
      } else {
        // If the browser blocks a new tab, continue in the current tab.
        window.location.href = whatsappUrl;
      }

      setStatus('Your message is ready in WhatsApp. Please press Send in WhatsApp to complete your enquiry.', 'success');
      return;
    }

    const senderEmail = String(data.get('email') || '').trim();
    if (!senderEmail) {
      setStatus('Please enter your email address.', 'error');
      emailInput?.focus();
      return;
    }

    if (!CONFIG.formspreeEndpoint) {
      setStatus('Email is ready, but Formspree is not connected yet. Add the Formspree endpoint in js/script.js to enable email submissions.', 'error');
      return;
    }

    const formData = new FormData(form);
    formData.set('_subject', `New website enquiry from ${name}`);
    formData.set('_replyto', senderEmail);
    formData.set('preferred_contact', 'Email');

    if (submitButton) submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Sending...';

    try {
      const response = await fetch(CONFIG.formspreeEndpoint, {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json' }
      });

      if (!response.ok) {
        let detail = '';
        try {
          const result = await response.json();
          detail = Array.isArray(result.errors)
            ? result.errors.map(item => item.message).filter(Boolean).join(' ')
            : '';
        } catch (_) {}
        throw new Error(detail || 'The form could not be sent. Please try again.');
      }

      form.reset();
      updateContactMethod('email');
      setStatus('Your message has been sent successfully! Thank you for contacting Fida Hussain. Fida will get back to you within 24 hours.', 'success');
    } catch (error) {
      setStatus(error.message || 'Something went wrong. Please try again or contact Fida on WhatsApp.', 'error');
    } finally {
      if (submitButton) submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = originalButtonLabel;
    }
  });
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
