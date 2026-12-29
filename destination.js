// Destination choice and fare display. Pickup is wherever the passenger starts tracking.
import { quote } from './backend/src/fares/quote.js';
import { routes } from './backend/src/fares/ord-2026-2483.js';

const el = (html) => Object.assign(document.createElement('div'), { innerHTML: html }).firstElementChild;
const box = el(`<div class="form-section"><h2>Pickup and destination</h2>
  <p>Pickup: your current location when you start.</p>
  <p><label for="destination">Destination / listed route</label><br><select id="destination" style="width:100%;padding:12px;font:inherit"><option value="">Choose…</option></select></p>
  <p><label><input type="checkbox" id="specialTrip"> Special trip</label></p>
  <p id="farePreview" aria-live="polite">Choose a destination to see the fare.</p>
  <div id="pinMap" style="height:260px" hidden></div><p id="pinStatus" hidden>Tap the map to pin your destination.</p></div>`);
document.querySelector('#beginRide').before(box);
const select = box.querySelector('#destination');
for (const [id, label] of routes) select.add(new Option(label, id));
select.add(new Option('Not listed: pin on map', 'pin'));

let map, marker;
select.addEventListener('change', () => {
  const pinning = select.value === 'pin';
  box.querySelector('#pinMap').hidden = box.querySelector('#pinStatus').hidden = !pinning;
  if (!pinning || !window.L) return;
  if (!map) {
    map = L.map('pinMap').setView([14.17, 121.243], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    map.on('click', ({ latlng }) => {
      marker ? marker.setLatLng(latlng) : (marker = L.circleMarker(latlng, { radius: 8 }).addTo(map));
      box.querySelector('#pinStatus').textContent = 'Destination pinned. No listed fare applies to a pinned place.';
    });
  }
  setTimeout(() => map.invalidateSize(), 50);
});

const fareValue = document.querySelector('#fareValue');
while (fareValue.nextElementSibling) fareValue.nextElementSibling.remove();
const note = el('<small></small>');
fareValue.after(note);
const summaryTitle = document.querySelector('.summary-fare strong');
const summaryText = document.querySelector('.summary-fare p');

function showFare() {
  const id = select.value;
  const result = quote({
    routeId: id,
    category: document.querySelector('input[name="category"]:checked').value,
    tripType: id.startsWith('sp-') || box.querySelector('#specialTrip').checked ? 'special' : 'regular',
    date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()),
  });
  const ok = result.status === 'available';
  const reasons = {
    multiple_listed_amounts: `The ordinance lists two amounts: ₱${result.listedAmounts?.join(' and ₱')}.`,
    discounted_special_not_listed: 'No discounted special-trip fare is listed for this route.',
    review_overdue: 'The fare data needs to be rechecked.',
  };
  const amount = ok ? `PHP ${result.amount}` : 'Not available';
  const detail = ok
    ? `Provisional fare for ${result.route}. Applies only if your trip matches this route. ${result.warnings.join(' ')}`
    : reasons[result.reason] ?? 'No listed fare for this destination.';
  fareValue.textContent = amount;
  fareValue.classList.toggle('fare-pending', !ok);
  note.textContent = detail;
  summaryTitle.textContent = ok ? `Provisional fare: ${amount}` : 'Fare unavailable';
  summaryText.textContent = detail;
  box.querySelector('#farePreview').textContent = id ? `Fare: ${amount}. ${detail}` : 'Choose a destination to see the fare.';
}
box.addEventListener('change', showFare);
document.querySelectorAll('input[name="category"]').forEach((input) => input.addEventListener('change', showFare));
document.querySelector('#beginRide').addEventListener('click', showFare);
