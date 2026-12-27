(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var rows = [];
  function one() {
    var mode = $('mode').value, d = +$('dec').value;
    $('valLabel').textContent = mode === 'price' ? 'Selling price' : mode === 'markup' ? 'Markup %' : 'Margin %';
    $('incWrap').hidden = mode !== 'price';
    var o = { cost: $('cost').value, vatPct: $('vat').value, decimals: d, priceIncludesVat: $('inc').value === '1' };
    o[mode === 'price' ? 'price' : mode === 'markup' ? 'markupPct' : 'marginPct'] = $('val').value;
    var box = $('out'); box.innerHTML = '';
    try {
      var r = Margin.solve(o); $('error').hidden = true;
      [['Price before VAT', r.price.toFixed(d)], ['VAT', r.vat.toFixed(d)], ['Price with VAT', r.gross.toFixed(d)], ['Profit', r.profit.toFixed(d)], ['Margin', r.marginPct + '%'], ['Markup', r.markupPct + '%']].forEach(function (x) {
        var k = el('div', x[0], 'kpi'); k.appendChild(el('b', x[1])); box.appendChild(k);
      });
    } catch (e) { $('error').hidden = false; $('error').textContent = e.message; }
  }
  function list() {
    var d = +$('dec').value, tb = $('tbl').tBodies[0]; tb.innerHTML = '';
    try { rows = Margin.priceList($('list').value, $('lm').value, $('vat').value, +$('step').value, d); } catch (e) { rows = []; }
    rows.forEach(function (x) { var tr = el('tr'); [x.name, x.cost.toFixed(d), x.gross.toFixed(d), x.marginPct + '%'].forEach(function (v) { tr.appendChild(el('td', v)); }); tb.appendChild(tr); });
  }
  function fmtMoney(x, d) { return Number(x).toFixed(d); }
  function netPrice() {
    var mode = $('mode').value, o = { cost: $('cost').value, vatPct: $('vat').value, decimals: +$('dec').value, priceIncludesVat: $('inc').value === '1' };
    o[mode === 'price' ? 'price' : mode === 'markup' ? 'markupPct' : 'marginPct'] = $('val').value;
    return Margin.solve(o);
  }
  function discount() {
    var box = $('discOut'), d = +$('dec').value; box.innerHTML = ''; $('discNote').hidden = true;
    try {
      var s = netPrice(), x = Margin.discountImpact(s.cost, s.price, $('disc').value, d);
      [['Price after discount', fmtMoney(x.newPrice, d)], ['Profit per item', fmtMoney(x.newProfit, d), x.newProfit <= 0], ['New margin', x.newMarginPct + '%', x.newProfit <= 0], ['Extra sales needed', x.extraSalesPct == null ? 'not possible' : '+' + x.extraSalesPct + '%', x.extraSalesPct == null]].forEach(function (k) {
        var e = el('div', k[0], 'kpi' + (k[2] ? ' bad' : '')); e.appendChild(el('b', k[1])); box.appendChild(e);
      });
      $('discNote').hidden = false;
      $('discNote').textContent = x.extraSalesPct == null
        ? 'At this discount you sell at or below cost, so more sales cannot make up the profit.'
        : 'To earn the same total profit with a ' + (+$('disc').value) + '% discount, you need to sell ' + x.extraSalesPct + '% more items.';
    } catch (e) { /* main card shows the error */ }
  }
  function conv() {
    var tb = $('conv').tBodies[0], d = +$('dec').value, cost = Number($('cost').value) || 0; tb.innerHTML = '';
    [10, 15, 20, 25, 30, 35, 40, 50, 60].forEach(function (m) {
      var tr = el('tr'); [m + '%', Margin.marginToMarkup(m) + '%', fmtMoney(cost / (1 - m / 100), d)].forEach(function (v) { tr.appendChild(el('td', v)); }); tb.appendChild(tr);
    });
  }
  var IDS = ['cost', 'mode', 'val', 'vat', 'inc', 'dec', 'lm', 'step', 'list', 'disc'];
  function save() { var o = {}; IDS.forEach(function (id) { o[id] = $(id).value; }); try { localStorage.setItem('pmc-form', JSON.stringify(o)); } catch (e) { /* storage off */ } }
  function load() { try { var o = JSON.parse(localStorage.getItem('pmc-form') || 'null'); if (o) IDS.forEach(function (id) { if (o[id] != null) $(id).value = o[id]; }); } catch (e) { /* ignore */ } }
  function all() { one(); list(); discount(); conv(); save(); }
  IDS.forEach(function (id) { $(id).addEventListener('input', all); $(id).addEventListener('change', all); });
  $('csv').onclick = function () {
    var d = +$('dec').value, lines = ['product,cost,price_incl_vat,price_excl_vat,margin_pct'].concat(rows.map(function (x) { return '"' + x.name.replace(/"/g, '""') + '",' + x.cost.toFixed(d) + ',' + x.gross.toFixed(d) + ',' + x.net.toFixed(d) + ',' + x.marginPct; }));
    var a = el('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'price-list.csv'; a.click();
  };
  $('copyList').onclick = function () {
    var d = +$('dec').value, text = 'Price list (incl. VAT)\n' + rows.map(function (x) { return x.name + ': ' + x.gross.toFixed(d); }).join('\n');
    navigator.clipboard.writeText(text).then(function () { $('listMsg').textContent = 'Copied ' + rows.length + ' prices. Paste them into WhatsApp or a menu.'; });
  };
  $('importCsv').onchange = function () {
    var f = this.files[0]; if (!f) return;
    f.text().then(function (t) {
      var lines = Margin.csvToLines(t);
      $('list').value = lines; all();
      $('listMsg').textContent = lines ? 'Imported ' + lines.split('\n').length + ' products from ' + f.name + '.' : 'No "name, cost" rows found in ' + f.name + '.';
    });
    this.value = '';
  };
  load();
  all();
})();
