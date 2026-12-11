(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  var money = function (n) { return '₹' + inr.format(Math.round(n)); };

  var fields = {
    amount: { label: 'Loan amount', param: 'a' },
    rate:   { label: 'Interest rate', param: 'r' },
    years:  { label: 'Tenure', param: 'y' },
    extra:  { label: 'Extra payment', param: 'x' }
  };
  Object.keys(fields).forEach(function (k) {
    var f = fields[k];
    f.num = $(k); f.rng = $(k + '-r'); f.err = $(k + '-e');
  });
  var lastRows = [];

  function fill(r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); }

  function read(key) {
    var f = fields[key], v = parseFloat(f.num.value), min = +f.num.min, max = +f.num.max;
    var ok = !isNaN(v) && v >= min && v <= max;
    f.num.closest('.field').classList.toggle('bad', !ok);
    f.err.textContent = ok ? '' : f.label + ' must be between ' + inr.format(min) + ' and ' + inr.format(max) + '.';
    return ok ? v : null;
  }

  // Month-by-month simulation. extra is paid on top of the EMI every month.
  function schedule(P, annualRate, years, extra) {
    var r = annualRate / 12 / 100, n = years * 12;
    var emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    var bal = P, rows = [], yp = 0, yi = 0, paid = 0, m = 0;
    while (bal > 0.005 && m < n + 1) {
      m++;
      var interest = bal * r;
      var principal = Math.min(bal, emi + extra - interest);
      bal -= principal; yp += principal; yi += interest; paid += principal + interest;
      if (m % 12 === 0 || bal <= 0.005) {
        rows.push({ year: Math.ceil(m / 12), principal: yp, interest: yi, balance: bal < 1 ? 0 : bal });
        yp = 0; yi = 0;
      }
    }
    return { emi: emi, months: m, total: paid, interest: paid - P, rows: rows };
  }

  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function span(months) {
    var y = Math.floor(months / 12), mo = months % 12, out = [];
    if (y) { out.push(plural(y, 'year')); }
    if (mo) { out.push(plural(mo, 'month')); }
    return out.join(' ') || '0 months';
  }

  function render() {
    var P = read('amount'), R = read('rate'), Y = read('years'), X = read('extra');
    if (P === null || R === null || Y === null || X === null) { return; }
    var base = schedule(P, R, Y, 0), s = X > 0 ? schedule(P, R, Y, X) : base;
    var pct = s.total ? (s.interest / s.total) * 100 : 0;

    $('emi').textContent = money(s.emi);
    $('s-pri').textContent = money(P);
    $('s-int').textContent = money(s.interest);
    $('s-tot').textContent = money(s.total);
    $('int-pct').textContent = Math.round(pct) + '%';
    $('ring').setAttribute('stroke-dasharray', (100 - pct).toFixed(2) + ' ' + pct.toFixed(2));

    var note = $('save');
    if (X > 0) {
      note.hidden = false;
      note.textContent = 'Paying ' + money(X) + ' extra each month saves you ' + money(base.interest - s.interest) +
        ' in interest and clears the loan ' + span(base.months - s.months) + ' early, in ' + span(s.months) + '.';
    } else { note.hidden = true; }

    lastRows = s.rows;
    $('rows').innerHTML = s.rows.map(function (r) {
      return '<tr><td>' + r.year + '</td><td>' + money(r.principal) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.balance) + '</td></tr>';
    }).join('');

    // Keep the address bar in sync so the link can be shared.
    try {
      var q = new URLSearchParams();
      Object.keys(fields).forEach(function (k) { q.set(fields[k].param, fields[k].num.value); });
      history.replaceState(null, '', '?' + q.toString());
    } catch (e) { /* not available on file:// in some browsers */ }
  }

  function setValue(k, v) {
    var f = fields[k];
    f.num.value = v;
    f.rng.value = Math.min(Math.max(v, +f.rng.min), +f.rng.max);
    fill(f.rng);
  }

  function clearPresets() {
    document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('on'); });
  }

  Object.keys(fields).forEach(function (k) {
    var f = fields[k];
    fill(f.rng);
    f.rng.addEventListener('input', function () { f.num.value = f.rng.value; fill(f.rng); clearPresets(); render(); });
    f.num.addEventListener('input', function () {
      var v = parseFloat(f.num.value);
      if (!isNaN(v)) { f.rng.value = Math.min(Math.max(v, +f.rng.min), +f.rng.max); fill(f.rng); }
      clearPresets(); render();
    });
  });

  document.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      setValue('amount', +chip.dataset.a); setValue('rate', +chip.dataset.r);
      setValue('years', +chip.dataset.y); setValue('extra', 0);
      clearPresets(); chip.classList.add('on'); render();
    });
  });

  $('calculator').addEventListener('submit', function (e) { e.preventDefault(); });

  // Load values from a shared link, e.g. ?a=5000000&r=8.5&y=20&x=5000
  try {
    var q = new URLSearchParams(location.search);
    Object.keys(fields).forEach(function (k) {
      var v = parseFloat(q.get(fields[k].param));
      if (!isNaN(v)) { setValue(k, v); }
    });
  } catch (e) {}

  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.textContent = ''; }, 2500);
  }

  $('csv').addEventListener('click', function () {
    var lines = ['Year,Principal paid,Interest paid,Balance'];
    lastRows.forEach(function (r) {
      lines.push([r.year, Math.round(r.principal), Math.round(r.interest), Math.round(r.balance)].join(','));
    });
    var url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    var a = document.createElement('a');
    a.href = url; a.download = 'rupeewise-schedule.csv';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    toast('CSV downloaded');
  });

  $('share').addEventListener('click', function () {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(location.href).then(
        function () { toast('Link copied'); },
        function () { toast('Copy the link from your address bar'); }
      );
    } else { toast('Copy the link from your address bar'); }
  });

  $('print').addEventListener('click', function () { window.print(); });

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
