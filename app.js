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
  function all() { one(); list(); }
  ['cost', 'mode', 'val', 'vat', 'inc', 'dec', 'lm', 'step', 'list'].forEach(function (id) { $(id).addEventListener('input', all); $(id).addEventListener('change', all); });
  $('csv').onclick = function () {
    var d = +$('dec').value, lines = ['product,cost,price_incl_vat,price_excl_vat,margin_pct'].concat(rows.map(function (x) { return '"' + x.name.replace(/"/g, '""') + '",' + x.cost.toFixed(d) + ',' + x.gross.toFixed(d) + ',' + x.net.toFixed(d) + ',' + x.marginPct; }));
    var a = el('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'price-list.csv'; a.click();
  };
  all();
})();
