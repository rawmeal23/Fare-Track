import test from 'node:test';
import assert from 'node:assert/strict';
import { quote } from '../src/fares/quote.js';
const q = (o) => quote({ routeId: 'crossing-tulay', category: 'regular', date: '2026-12-29', ...o });

test('uses the provisional fare, not the existing one', () => assert.equal(q().amount, '22.00'));
test('uses the printed discount', () => assert.equal(q({ category: 'senior' }).amount, '18.00'));
test('labels provisional and notes student rule', () => {
  const r = q({ category: 'student' });
  assert.equal(r.verification, 'provisional');
  assert.match(r.warnings.join(), /post-graduate/);
});
test('unavailable states', () => {
  const reason = (o) => q(o).reason;
  assert.equal(reason({ date: '2026-04-22' }), 'not_yet_effective');
  assert.equal(reason({ date: '2027-02-01' }), 'review_overdue');
  assert.equal(reason({ routeId: 'x' }), 'route_not_listed');
  assert.equal(reason({ transportType: 'pedicab' }), 'not_covered');
  assert.equal(reason({ category: 'vip' }), 'invalid_request');
  assert.equal(reason({ routeId: 'sp-irri' }), 'special_trip_only');
  assert.equal(reason({ category: 'pwd', tripType: 'special' }), 'discounted_special_not_listed');
  assert.equal(reason({ routeId: 'crossing-umali' }), 'multiple_listed_amounts');
});
