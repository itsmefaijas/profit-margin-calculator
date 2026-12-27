const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../margin.js');

test('markup and margin are different', () => {
  const a = M.solve({ cost: 10, markupPct: 25 });
  assert.equal(a.price, 12.5); assert.equal(a.marginPct, 20);
  const b = M.solve({ cost: 10, marginPct: 25 });
  assert.equal(b.price, 13.333); assert.equal(b.markupPct, 33.33);
});

test('from price, with and without VAT', () => {
  const a = M.solve({ cost: 8, price: 10, vatPct: 5 });
  assert.equal(a.profit, 2); assert.equal(a.marginPct, 20); assert.equal(a.gross, 10.5); assert.equal(a.vat, 0.5);
  const b = M.solve({ cost: 8, price: 10.5, priceIncludesVat: true, vatPct: 5 });
  assert.equal(b.price, 10); assert.equal(b.markupPct, 25);
});

test('errors', () => {
  assert.throws(() => M.solve({ cost: 10, marginPct: 100 }));
  assert.throws(() => M.solve({ cost: 10 }));
  assert.throws(() => M.solve({ cost: 'x', price: 1 }));
});

test('rounding up and price list', () => {
  assert.equal(M.roundUp(1.234, 0.05), 1.25);
  assert.equal(M.roundUp(2, 0.5), 2);
  const list = M.priceList('Tea, 0.080\nbad line\nCake;0.6', 40, 5, 0.05, 3);
  assert.equal(list.length, 2);
  assert.equal(list[0].name, 'Tea');
  assert.equal(list[0].gross, 0.15); // 0.08/0.6*1.05 = 0.14 -> 0.15
  assert.ok(list[0].marginPct >= 40);
});

test('discount impact shows the extra sales needed', () => {
  // cost 6, price 10: profit 4. 10% off: price 9, profit 3, need 33.3% more sales.
  const x = M.discountImpact(6, 10, 10);
  assert.equal(x.newPrice, 9); assert.equal(x.newProfit, 3); assert.equal(x.extraSalesPct, 33.3); assert.equal(x.newMarginPct, 33.33);
  assert.equal(M.discountImpact(6, 10, 50).extraSalesPct, null);
});

test('margin and markup convert both ways', () => {
  assert.equal(M.marginToMarkup(20), 25);
  assert.equal(M.markupToMargin(25), 20);
  assert.throws(() => M.marginToMarkup(100));
});

test('CSV import keeps name and cost columns', () => {
  const out = M.csvToLines('Item,Cost,Stock\n"Tea, large",0.120,40\nSamosa;0.050;100\nheader only');
  assert.equal(out, 'Tea  large, 0.120\nSamosa, 0.050');
});
