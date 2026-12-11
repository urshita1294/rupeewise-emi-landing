(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  var money = function (n) { return '₹' + inr.format(Math.round(n)); };

  var fields = {
    amount: { num: $('amount'), rng: $('amount-r'), err: $('amount-e'), label: 'Loan amount' },
    rate:   { num: $('rate'),   rng: $('rate-r'),   err: $('rate-e'),   label: 'Interest rate' },
    years:  { num: $('years'),  rng: $('years-r'),  err: $('years-e'),  label: 'Tenure' }
  };

  function fill(r) {
    var p = ((r.value - r.min) / (r.max - r.min)) * 100;
    r.style.setProperty('--p', p + '%');
  }

  // Returns a number, or null (and shows a message) when the input is out of range.
  function read(key) {
    var f = fields[key], v = parseFloat(f.num.value), min = +f.num.min, max = +f.num.max;
    var wrap = f.num.closest('.field'), ok = !isNaN(v) && v >= min && v <= max;
    wrap.classList.toggle('bad', !ok);
    f.err.textContent = ok ? '' : f.label + ' must be between ' + inr.format(min) + ' and ' + inr.format(max) + '.';
    return ok ? v : null;
  }

  function schedule(P, annualRate, years) {
    var r = annualRate / 12 / 100, n = years * 12;
    var emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    var bal = P, rows = [], yp = 0, yi = 0;
    for (var m = 1; m <= n; m++) {
      var interest = bal * r, principal = emi - interest;
      bal = Math.max(0, bal - principal);
      yp += principal; yi += interest;
      if (m % 12 === 0) {
        rows.push({ year: m / 12, principal: yp, interest: yi, balance: bal < 1 ? 0 : bal });
        yp = 0; yi = 0;
      }
    }
    return { emi: emi, total: emi * n, rows: rows };
  }

  function render() {
    var P = read('amount'), R = read('rate'), Y = read('years');
    if (P === null || R === null || Y === null) { return; }
    var s = schedule(P, R, Y), interest = s.total - P, pct = s.total ? (interest / s.total) * 100 : 0;

    $('emi').textContent = money(s.emi);
    $('s-pri').textContent = money(P);
    $('s-int').textContent = money(interest);
    $('s-tot').textContent = money(s.total);
    $('int-pct').textContent = Math.round(pct) + '%';
    $('ring').setAttribute('stroke-dasharray', (100 - pct).toFixed(2) + ' ' + pct.toFixed(2));

    var html = '';
    s.rows.forEach(function (r) {
      html += '<tr><td>' + r.year + '</td><td>' + money(r.principal) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.balance) + '</td></tr>';
    });
    $('rows').innerHTML = html;
  }

  Object.keys(fields).forEach(function (k) {
    var f = fields[k];
    fill(f.rng);
    f.rng.addEventListener('input', function () { f.num.value = f.rng.value; fill(f.rng); render(); });
    f.num.addEventListener('input', function () {
      var v = parseFloat(f.num.value);
      if (!isNaN(v)) { f.rng.value = Math.min(Math.max(v, +f.rng.min), +f.rng.max); fill(f.rng); }
      render();
    });
  });
  $('calculator').addEventListener('submit', function (e) { e.preventDefault(); });
  render();

  // Theme toggle (remembers choice)
  var btn = $('theme'), root = document.documentElement;
  function isDark() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function sync() {
    btn.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
  }
  btn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('rw-theme', next); } catch (e) {}
    sync();
  });
  sync();
})();
