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

    var forms = document.querySelectorAll('form[data-leadr]');
    for (var f = 0; f < forms.length; f++) {
      initForm(forms[f]);
    }
  });

  /* one phone number we can call back: 10 digits, or a country code, with an optional extension */
  function validPhone(value) {
    var number = value.trim().replace(/[\s,;]*(?:extension|ext\.?|x|#)\s*\d{1,6}$/i, '');
    if (!/^\+?[\d\s().\-]+$/.test(number)) { return false; }
    var digits = number.replace(/\D/g, '');
    return number.charAt(0) === '+' ? /^[1-9]\d{9,14}$/.test(digits) : /^1?\d{10}$/.test(digits);
  }

  /* The thank-you message appears only when Vision confirms a request was saved, never from the address
     (?submitted=1). Without JavaScript, Vision shows its own thank-you page. */
  function initForm(form) {
    var status = form.parentNode.querySelector('.form-status');

    function setStatus(kind, text) {
      if (!status) { return; }
      status.textContent = text;
      status.className = 'form-status is-visible form-status--' + kind;
    }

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
        return response.json().then(function (result) {
          /* a readable answer: saved only when Vision says ok:true, otherwise it did not send */
          if (response.ok && result && result.ok === true) { return 'saved'; }
          return 'rejected';
        }, function () {
          /* the answer could not be read, so we cannot tell whether it was saved */
          return 'unknown';
        });
      }, function () {
        /* the request never completed, so we cannot tell whether it was saved */
        return 'unknown';
      }).then(function (outcome) {
        if (outcome === 'saved') {
          form.reset();
          setStatus('ok', OK_TEXT);
          if (status && typeof status.scrollIntoView === 'function') {
            status.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        } else if (outcome === 'rejected') {
          setStatus('err', 'That did not send. Please call (346) 218-2590 and we will take your details.');
        } else {
          setStatus('err', 'We could not confirm your request was sent \u2014 it may have been saved. To be sure, please call (346) 218-2590.');
        }
      }).then(function () {
        sending = false;
        lock(false);
        if (button) { button.textContent = label; }
      });
    });
  }
})();
