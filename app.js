/* FareTrack frontend prototype.
   Fare calculations are intentionally disabled until verified local tariff data is supplied. */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const state = {
  category: "regular",
  watchId: null,
  map: null,
  marker: null,
  path: null,
  points: [],
  distanceMeters: 0,
  startedAt: null,
  timerId: null,
  lastPoint: null
};

const categoryNames = {
  regular: "Regular",
  student: "Student",
  senior: "Senior citizen",
  pwd: "Person with disability"
};

function showPage(name) {
  $$(".page").forEach(page => page.classList.toggle("active", page.id === `page-${name}`));
  $$(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.page === name));
  $(".desktop-nav").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "tracking") setTimeout(initializeMap, 120);
}

$$("[data-page]").forEach(control => {
  control.addEventListener("click", event => {
    event.preventDefault();
    showPage(control.dataset.page);
  });
});

$("#mobileMenu").addEventListener("click", () => $(".desktop-nav").classList.toggle("open"));

$$(".category-option").forEach(option => {
  option.addEventListener("click", () => {
    $$(".category-option").forEach(item => item.classList.remove("selected"));
    option.classList.add("selected");
    const input = option.querySelector("input");
    input.checked = true;
    state.category = input.value;
  });
});

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timeout);
  toast.timeout = setTimeout(() => el.classList.remove("show"), 3200);
}

function haversine(a, b) {
  const rad = n => n * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lng - a.lng);
  const lat1 = rad(a.lat), lat2 = rad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function initializeMap() {
  if (!window.L || state.map) return;
  // Approximate Los Baños town-centre view for the initial map viewport only.
  const center = [14.1700, 121.2430];
  state.map = L.map("rideMap", { zoomControl: true }).setView(center, 14);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(state.map);
  state.path = L.polyline([], { color: "#315b45", weight: 5, opacity: .85, lineCap: "round" }).addTo(state.map);
}

function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours ? `${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}` : `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;
}

function updateMetrics() {
  $("#distanceValue").innerHTML = `${(state.distanceMeters / 1000).toFixed(2)} <small>km</small>`;
  $("#rideClock").textContent = formatDuration(Date.now() - state.startedAt);
}

function handlePosition(position) {
  const point = { lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy, timestamp: position.timestamp };
  // Ignore low-quality fixes and implausible GPS jumps to reduce distance inflation.
  if (point.accuracy > 65) {
    $("#gpsStatus").innerHTML = '<span class="gps-indicator"></span> GPS accuracy is low — waiting for a better signal';
    return;
  }
  if (state.lastPoint) {
    const gap = haversine(state.lastPoint, point);
    const elapsedSeconds = Math.max(1, (point.timestamp - state.lastPoint.timestamp) / 1000);
    const impliedSpeed = gap / elapsedSeconds;
    if (gap < 5 || impliedSpeed > 45) return;
    state.distanceMeters += gap;
  }
  state.lastPoint = point;
  state.points.push(point);
  $("#gpsStatus").classList.add("good");
  $("#gpsStatus").innerHTML = '<span class="gps-indicator"></span> GPS signal received';
  $("#trackingStatus").textContent = "Your location is being recorded on this device.";
  updateMetrics();

  if (state.map) {
    const latlng = [point.lat, point.lng];
    if (!state.marker) state.marker = L.circleMarker(latlng, { radius: 7, color: "#fff", weight: 3, fillColor: "#315b45", fillOpacity: 1 }).addTo(state.map);
    else state.marker.setLatLng(latlng);
    state.path.addLatLng(latlng);
    if (state.points.length === 1) state.map.setView(latlng, 16);
    else state.map.panTo(latlng);
  }
}

function startRide() {
  if (!("geolocation" in navigator)) {
    toast("This browser does not support location tracking.");
    return;
  }
  state.points = [];
  state.distanceMeters = 0;
  state.lastPoint = null;
  state.startedAt = Date.now();
  state.marker = null;
  if (state.path) state.path.setLatLngs([]);
  $("#trackingCategory").textContent = categoryNames[state.category];
  $("#distanceValue").innerHTML = '0.00 <small>km</small>';
  $("#rideClock").textContent = "00:00";
  $("#trackingStatus").textContent = "Requesting your location…";
  $("#gpsStatus").classList.remove("good");
  $("#gpsStatus").innerHTML = '<span class="gps-indicator"></span> Waiting for GPS signal';
  showPage("tracking");

  state.watchId = navigator.geolocation.watchPosition(handlePosition, error => {
    const messages = {
      1: "Location permission was denied. Allow location access in your browser settings.",
      2: "Your location is currently unavailable. Try moving to an open area.",
      3: "Location request timed out. Please try again."
    };
    $("#trackingStatus").textContent = messages[error.code] || "Unable to access your location.";
    toast(messages[error.code] || "Unable to access your location.");
  }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });

  clearInterval(state.timerId);
  state.timerId = setInterval(updateMetrics, 1000);
}

$("#beginRide").addEventListener("click", startRide);

function stopRide() {
  if (state.watchId !== null) navigator.geolocation.clearWatch(state.watchId);
  state.watchId = null;
  clearInterval(state.timerId);
  const duration = Date.now() - state.startedAt;
  $("#summaryDistance").textContent = `${(state.distanceMeters / 1000).toFixed(2)} km`;
  $("#summaryDuration").textContent = formatDuration(duration);
  $("#summaryCategory").textContent = categoryNames[state.category];
  const ride = {
    transport: "tricycle",
    area: "Los Baños, Laguna",
    category: state.category,
    distanceMeters: Math.round(state.distanceMeters),
    durationMs: duration,
    startedAt: new Date(state.startedAt).toISOString(),
    endedAt: new Date().toISOString(),
    points: state.points
  };
  try { localStorage.setItem("faretrack:lastRide", JSON.stringify(ride)); } catch (e) { /* Storage is optional. */ }
  showPage("summary");
}
$("#stopRide").addEventListener("click", stopRide);

// No official tariff is bundled. The future API should provide a validated fare quote.
window.FareTrackFrontend = {
  getCurrentRide: () => ({
    category: state.category,
    distanceMeters: Math.round(state.distanceMeters),
    durationMs: state.startedAt ? Date.now() - state.startedAt : 0,
    points: [...state.points]
  }),
  applyFareQuote: quote => {
    if (!quote || typeof quote.amount !== "number" || !quote.currency) return;
    $("#fareValue").textContent = `${quote.currency} ${quote.amount.toFixed(2)}`;
    $("#fareValue").classList.remove("fare-pending");
  }
};

window.addEventListener("beforeunload", () => {
  if (state.watchId !== null) navigator.geolocation.clearWatch(state.watchId);
});
