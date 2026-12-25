/* Margin, markup and VAT maths. Browser: window.Margin. Node: require('./margin.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Margin = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function r(x, d) { var f = Math.pow(10, d == null ? 3 : d); return Math.round((x + Number.EPSILON) * f) / f; }
  function num(x, name) { var n = Number(x); if (!isFinite(n)) throw new Error(name + ' must be a number'); return n; }

  /**
   * Solve from cost plus one of: price (net of VAT), markupPct, marginPct.
   * Returns cost, price (net), profit, markupPct, marginPct, vat, gross (price + VAT).
   */
  function solve(o) {
    var cost = num(o.cost, 'Cost'), vatPct = Number(o.vatPct) || 0, d = o.decimals == null ? 3 : o.decimals, price;
    if (o.price != null && o.price !== '') price = o.priceIncludesVat ? num(o.price, 'Price') / (1 + vatPct / 100) : num(o.price, 'Price');
    else if (o.markupPct != null && o.markupPct !== '') price = cost * (1 + num(o.markupPct, 'Markup') / 100);
    else if (o.marginPct != null && o.marginPct !== '') {
      var m = num(o.marginPct, 'Margin');
      if (m >= 100) throw new Error('Margin must be below 100%');
      price = cost / (1 - m / 100);
    } else throw new Error('Give a price, a markup or a margin');
    var profit = price - cost;
    return {
      cost: r(cost, d), price: r(price, d), profit: r(profit, d),
      markupPct: cost ? r(profit / cost * 100, 2) : null,
      marginPct: price ? r(profit / price * 100, 2) : null,
      vat: r(price * vatPct / 100, d), gross: r(price * (1 + vatPct / 100), d)
    };
  }

  /** Round a price up to a "nice" step, e.g. 0.050 or 0.5 or 1. */
  function roundUp(x, step) { if (!step) return x; return Math.ceil(x / step - 1e-9) * step; }

  /** Lines "Name, cost" -> price list at a target margin. */
  function priceList(text, marginPct, vatPct, step, d) {
    return String(text).split(/\r?\n/).map(function (l) {
      var m = /^(.*?)[,\t;]\s*([\d.]+)\s*$/.exec(l.trim()); if (!m) return null;
      var s = solve({ cost: m[2], marginPct: marginPct, vatPct: vatPct, decimals: d });
      var gross = r(roundUp(s.gross, step), d);
      var net = gross / (1 + (Number(vatPct) || 0) / 100);
      return { name: m[1].trim(), cost: s.cost, gross: gross, net: r(net, d), marginPct: r((net - s.cost) / net * 100, 2) };
    }).filter(Boolean);
  }

  return { solve: solve, roundUp: roundUp, priceList: priceList };
});
