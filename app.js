/* TaskFlow — page behaviour: nav, anchoring, pricing toggle, contact form.
 * No dependencies. Loaded after validation.js.
 */
(function () {
  'use strict';

  var V = window.TaskFlowValidation;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- Header height + deterministic anchor scrolling ---------------- */

  var header = document.querySelector('.site-header');

  function headerHeight() {
    return header ? Math.round(header.getBoundingClientRect().height) : 0;
  }

  function syncHeaderHeight() {
    document.documentElement.style.setProperty('--header-h', headerHeight() + 'px');
  }

  function scrollToSection(target) {
    if (!target) return;
    var top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight() - 16;
    window.scrollTo({
      top: Math.max(top, 0),
      behavior: reduceMotion.matches ? 'auto' : 'smooth'
    });
  }

  function targetFor(hash) {
    if (!hash || hash === '#') return null;
    if (hash === '#top') return null; // top of page
    var id = hash.slice(1);
    return document.getElementById(id);
  }

  function handleAnchorClick(event) {
    var link = event.currentTarget;
    var hash = link.getAttribute('href');
    if (!hash || hash.charAt(0) !== '#') return;

    var target = targetFor(hash);
    event.preventDefault();

    closeMenu({ returnFocus: false });

    if (!target) {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    } else {
      scrollToSection(target);
    }

    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', hash);
    }
  }

  var anchorLinks = Array.prototype.slice.call(document.querySelectorAll('a[href^="#"]'));
  anchorLinks.forEach(function (link) {
    link.addEventListener('click', handleAnchorClick);
  });

  syncHeaderHeight();
  window.addEventListener('resize', syncHeaderHeight);

  if (window.ResizeObserver && header) {
    new ResizeObserver(syncHeaderHeight).observe(header);
  }

  // Header border once the page has moved.
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.pageYOffset > 8);
    syncHeaderHeight();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Deep link: land clear of the header on first paint.
  if (window.location.hash) {
    window.addEventListener('load', function () {
      var target = targetFor(window.location.hash);
      if (!target) return;
      window.setTimeout(function () {
        var top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight() - 16;
        window.scrollTo({ top: Math.max(top, 0), behavior: 'auto' });
      }, 60);
    });
  }

  /* ---------------- Mobile menu ---------------- */

  var navToggle = document.querySelector('.nav-toggle');
  var siteNav = document.getElementById('site-nav');

  function setMenu(open) {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    siteNav.classList.toggle('is-open', open);
  }

  function closeMenu(options) {
    var opts = options || {};
    if (!navToggle || !siteNav) return;
    var wasOpen = navToggle.getAttribute('aria-expanded') === 'true';
    if (!wasOpen) return;
    setMenu(false);
    if (opts.returnFocus) navToggle.focus();
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' || event.key === 'Esc') {
        closeMenu({ returnFocus: true });
      }
    });

    document.addEventListener('click', function (event) {
      if (navToggle.getAttribute('aria-expanded') !== 'true') return;
      if (siteNav.contains(event.target) || navToggle.contains(event.target)) return;
      setMenu(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setMenu(false);
    });
  }

  /* ---------------- Pricing toggle ---------------- */

  var billingButtons = Array.prototype.slice.call(document.querySelectorAll('.billing-option'));
  var billingNote = document.getElementById('billing-note');
  var billingStatus = document.getElementById('billing-status');
  var money = new Intl.NumberFormat('en-US');

  function setBilling(mode, options) {
    var opts = options || {};
    var annual = mode === 'annual';

    billingButtons.forEach(function (button) {
      var active = button.getAttribute('data-billing') === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    Array.prototype.forEach.call(document.querySelectorAll('.price-card'), function (card) {
      var amount = card.querySelector('.price-amount');
      var billed = card.querySelector('.price-billed');
      if (!amount) return;

      var monthly = Number(amount.getAttribute('data-monthly'));
      var yearlyMonthly = Number(amount.getAttribute('data-annual'));
      var perMonth = annual ? yearlyMonthly : monthly;

      amount.textContent = '$' + money.format(perMonth);

      if (billed) {
        billed.textContent = annual
          ? 'Billed $' + money.format(yearlyMonthly * 12) + ' once a year'
          : 'Billed monthly';
      }

      card.setAttribute('data-billing-mode', mode);
    });

    if (billingNote) {
      billingNote.textContent = annual
        ? 'Annual billing: 12 months up front, 20% cheaper than monthly.'
        : 'Billed monthly, cancel any time.';
    }

    if (billingStatus && !opts.silent) {
      var featured = document.querySelector('.price-card.is-featured .price-amount');
      var featuredName = document.querySelector('.price-card.is-featured .price-name');
      var featuredPrice = featured ? featured.textContent : '';
      billingStatus.textContent = annual
        ? 'Annual billing selected. ' + (featuredName ? featuredName.textContent : '') +
          ' is ' + featuredPrice + ' per seat per month, billed once a year. All prices updated.'
        : 'Monthly billing selected. All prices updated to monthly rates.';
    }
  }

  if (billingButtons.length) {
    billingButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        var mode = button.getAttribute('data-billing');
        if (mode) setBilling(mode);
      });
    });
    setBilling('monthly', { silent: true });
  }

  /* ---------------- Contact form ---------------- */

  var form = document.getElementById('contact-form');
  var successPanel = document.getElementById('form-success');
  var statusEl = document.getElementById('form-status');
  var successName = document.getElementById('success-name');
  var sendAnother = document.getElementById('send-another');

  if (form && V) {
    var inputs = {};

    V.FIELDS.forEach(function (field) {
      inputs[field] = form.elements[field];
    });

    function fieldWrap(field) {
      return inputs[field] ? inputs[field].closest('.field') : null;
    }

    function errorEl(field) {
      return document.getElementById(field + '-error');
    }

    function setError(field, message) {
      var input = inputs[field];
      var wrap = fieldWrap(field);
      var error = errorEl(field);
      if (!input || !wrap || !error) return;

      if (message) {
        wrap.classList.add('has-error');
        input.setAttribute('aria-invalid', 'true');
        error.textContent = message;
      } else {
        wrap.classList.remove('has-error');
        input.removeAttribute('aria-invalid');
        error.textContent = '';
      }
    }

    function clearStatus() {
      if (!statusEl) return;
      statusEl.textContent = '';
      statusEl.classList.remove('is-ok');
    }

    function focusField(field) {
      var input = inputs[field];
      if (!input) return;
      input.focus({ preventScroll: false });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var values = {};
      V.FIELDS.forEach(function (field) {
        values[field] = inputs[field] ? inputs[field].value : '';
      });

      var result = V.validateAll(values);

      V.FIELDS.forEach(function (field) {
        setError(field, result.errors[field] || '');
      });

      if (!result.valid) {
        if (statusEl) {
          statusEl.textContent = V.summary(result.errors);
          statusEl.classList.remove('is-ok');
        }
        focusField(result.firstInvalid);
        return;
      }

      showSuccess(values.name);
    });

    // Clear an error as soon as its field becomes valid; validate on blur otherwise.
    V.FIELDS.forEach(function (field) {
      var input = inputs[field];
      if (!input) return;

      input.addEventListener('input', function () {
        var wrap = fieldWrap(field);
        if (!wrap) return;

        if (wrap.classList.contains('has-error')) {
          setError(field, V.validateField(field, input.value));
        }

        // Keep the announced summary in step with the fields that are still wrong.
        if (!statusEl || !statusEl.textContent) return;
        var remaining = {};
        var left = 0;
        V.FIELDS.forEach(function (other) {
          var otherWrap = fieldWrap(other);
          if (otherWrap && otherWrap.classList.contains('has-error')) {
            remaining[other] = errorEl(other) ? errorEl(other).textContent : 'error';
            left++;
          }
        });
        if (left === 0) clearStatus();
        else statusEl.textContent = V.summary(remaining);
      });

      input.addEventListener('blur', function () {
        if (V.isBlank(input.value)) return;
        setError(field, V.validateField(field, input.value));
      });
    });

    function showSuccess(name) {
      V.FIELDS.forEach(function (field) { setError(field, ''); });
      clearStatus();
      form.reset();

      if (successName) successName.textContent = V.trim(name) || 'there';

      if (form && successPanel) {
        form.hidden = true;
        successPanel.hidden = false;
        successPanel.focus();
      }
    }

    if (sendAnother) {
      sendAnother.addEventListener('click', function () {
        if (!successPanel) return;
        successPanel.hidden = true;
        form.hidden = false;
        clearStatus();
        if (inputs.name) inputs.name.focus();
      });
    }

    // Never leave a stale error behind if the browser restores a value.
    form.addEventListener('reset', function () {
      V.FIELDS.forEach(function (field) { setError(field, ''); });
      clearStatus();
    });
  }
})();
