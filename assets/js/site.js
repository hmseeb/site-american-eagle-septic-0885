/* American Eagle Septic — small progressive-enhancement script */
(function () {
  'use strict';

  var ENDPOINT = 'https://vision.leadrai.com/api/forms/b6358360f70d96d3cd01cf2ccbe6c7b1';
  var OK_TEXT = 'Thanks, your message was sent. For anything urgent, call (346) 218-2590.';

  function ready(fn) {
    if (document.readyState !== 'loading') { fn(); }
    else { document.addEventListener('DOMContentLoaded', fn); }
  }

  ready(function () {
    /* keep the fixed mobile call bar from covering page content */
    var bar = document.querySelector('.callbar');
    function sizeBar() {
      if (!bar) { return; }
      var visible = window.getComputedStyle(bar).display !== 'none';
      document.documentElement.style.setProperty('--bar-h', visible ? bar.offsetHeight + 'px' : '0px');
    }
    sizeBar();
    window.addEventListener('resize', sizeBar);

    /* current year in the footer */
    var y = document.querySelectorAll('[data-year]');
    for (var i = 0; i < y.length; i++) { y[i].textContent = String(new Date().getFullYear()); }

    /* once the page is loaded, let below-the-fold images finish fetching so
       nothing stays blank for slow scrollers or screenshot tools */
    function warmImages() {
      var imgs = document.querySelectorAll('img[loading="lazy"]');
      for (var n = 0; n < imgs.length; n++) {
        if (!imgs[n].complete) { imgs[n].loading = 'eager'; }
      }
    }
    if (document.readyState === 'complete') { window.setTimeout(warmImages, 400); }
    else { window.addEventListener('load', function () { window.setTimeout(warmImages, 400); }); }

    var showSubmitted = /[?&]submitted=1(&|$)/.test(window.location.search);

    var forms = document.querySelectorAll('form[data-leadr]');
    for (var f = 0; f < forms.length; f++) {
      initForm(forms[f], showSubmitted);
    }

    if (showSubmitted) {
      var firstStatus = document.querySelector('.form-status.is-visible');
      if (firstStatus) {
        firstStatus.setAttribute('tabindex', '-1');
        firstStatus.focus({ preventScroll: true });
      }
    }
  });

  /* one phone number we can call back: 10 digits, or a country code, with an optional extension */
  function validPhone(value) {
    var number = value.trim().replace(/[\s,;]*(?:extension|ext\.?|x|#)\s*\d{1,6}$/i, '');
    if (!/^\+?[\d\s().\-]+$/.test(number)) { return false; }
    var digits = number.replace(/\D/g, '');
    return number.charAt(0) === '+' ? /^[1-9]\d{9,14}$/.test(digits) : /^1?\d{10}$/.test(digits);
  }

  function initForm(form, showSubmitted) {
    var pageField = form.querySelector('input[name="_page"]');
    if (pageField) { pageField.value = window.location.href; }

    var status = form.parentNode.querySelector('.form-status');

    function setStatus(kind, text) {
      if (!status) { return; }
      status.textContent = text;
      status.className = 'form-status is-visible form-status--' + kind;
    }

    if (showSubmitted && status) { setStatus('ok', OK_TEXT); }

    var name = form.elements.name;
    var phone = form.elements.phone;
    var sending = false;

    function check() {
      name.setCustomValidity(!name.value || /\p{L}/u.test(name.value) ? '' : 'Please enter your name.');
      phone.setCustomValidity(!phone.value || validPhone(phone.value) ? '' : 'Please enter one full phone number, with area code.');
    }

    function lock(on) {
      for (var i = 0; i < form.elements.length; i++) { form.elements[i].disabled = on; }
    }

    form.addEventListener('input', function () {
      check();
      if (status) { status.className = 'form-status'; status.textContent = ''; }
    });

    form.addEventListener('submit', function (event) {
      if (!window.fetch || !window.FormData) { return; }
      event.preventDefault();
      if (sending) { return; }
      check();
      if (!form.reportValidity()) { return; }

      var button = form.querySelector('button[type="submit"]');
      var label = button ? button.textContent : '';
      if (button) { button.textContent = 'Sending…'; }

      var data = new FormData(form);
      data.set('_page', window.location.href);
      sending = true;
      lock(true);

      fetch(ENDPOINT, {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' }
      }).then(function (response) {
        return response.json().then(function (result) { return response.ok && result && result.ok === true; });
      }).then(function (saved) {
        if (saved) {
          form.reset();
          setStatus('ok', OK_TEXT);
          if (status && typeof status.scrollIntoView === 'function') {
            status.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        } else {
          throw new Error('rejected');
        }
      }).catch(function () {
        setStatus('err', 'That did not send. Please call (346) 218-2590 and we will take your details.');
      }).then(function () {
        sending = false;
        lock(false);
        if (button) { button.textContent = label; }
      });
    });
  }
})();
