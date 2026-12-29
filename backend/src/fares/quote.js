import { source, routes } from './ord-2026-2483.js';

const CATEGORIES = ['regular', 'student', 'senior', 'pwd'];
const money = (pesos) => pesos.toFixed(2); // table values are whole pesos
const STUDENT_NOTE = 'Student discount follows national law, as the ordinance provides. RA 11314 excludes post-graduate and informal short-term courses. The driver may ask for proof.';

export function quote({ routeId, category, tripType = 'regular', date, serviceArea = source.serviceArea, transportType = source.transportType }) {
  const unavailable = (reason, extra = {}) => ({ status: 'fare_unavailable', reason, ...extra });
  if (!CATEGORIES.includes(category) || !['regular', 'special'].includes(tripType) || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? ''))
    return unavailable('invalid_request');
  if (serviceArea !== source.serviceArea || transportType !== source.transportType) return unavailable('not_covered');
  if (date < source.provisionalEffectiveFrom) return unavailable('not_yet_effective');
  if (date > source.reviewBy) return unavailable('review_overdue');
  const route = routes.find(([id]) => id === routeId);
  if (!route) return unavailable('route_not_listed');
  const [, label, options, note] = route;
  const specialOnly = options[0][0] === null;
  const trip = specialOnly ? 'special' : tripType;
  if (specialOnly && tripType === 'regular') return unavailable('special_trip_only');
  const discounted = category !== 'regular';
  if (discounted && trip === 'special' && !specialOnly) return unavailable('discounted_special_not_listed');
  const amounts = options.map(([regular, special, reduced]) =>
    money(discounted ? reduced : trip === 'special' ? special : regular));
  // Owner's choice: where two amounts are listed, use the higher and say so.
  const amount = amounts.reduce((a, b) => (Number(b) > Number(a) ? b : a));
  return {
    status: 'available', verification: 'provisional', amount, currency: 'PHP',
    category, tripType: trip, route: label, method: 'fixed_route', source,
    warnings: [amounts.length > 1 && `The ordinance lists ₱${amounts.join(' and ₱')}; the higher is shown.`, 'The legal effectivity date is not yet verified.', note, category === 'student' && STUDENT_NOTE].filter(Boolean),
  };
}
