# FareTrack — Frontend prototype

A responsive, frontend-only prototype for FareTrack's initial tricycle pilot in Los Baños, Laguna.

## Requirements
- Windows, macOS, or Linux
- Visual Studio Code
- A modern browser (Chrome or Edge recommended)
- Internet connection for Google Fonts, Leaflet, and OpenStreetMap map tiles

## Run locally (recommended)
1. Extract the ZIP file.
2. Open the `faretrack-frontend` folder in Visual Studio Code.
3. Install the **Live Server** extension by Ritwick Dey (if you do not already have it).
4. Right-click `index.html` and choose **Open with Live Server**.
5. Open the local address shown by VS Code, usually `http://127.0.0.1:5500`.

You can also use another local static web server. Do not open `index.html` directly with a `file://` URL; browser location features generally require a secure context.

## Test GPS
- Allow location permission when the browser asks.
- Use HTTPS or localhost. Browser geolocation is normally blocked on insecure origins.
- On a phone, open the app through a secure HTTPS deployment or a local-network setup that provides a secure context. `localhost` on your computer does not automatically make a phone's LAN URL secure.
- GPS tracking may be paused or throttled when the browser tab is backgrounded or the phone is locked. Keep the page open during a test ride.
- GPS accuracy varies. This prototype ignores fixes with accuracy worse than 65 metres and filters tiny or implausible jumps. These are prototype heuristics, not a production-grade location validation system.

## Current frontend behavior
- Page navigation, transport selection, passenger category selection.
- Browser GPS tracking using `navigator.geolocation.watchPosition`.
- Distance accumulation using the Haversine formula between accepted GPS points.
- Live duration and route line on the map.
- Local storage of the last completed ride.
- Responsive layout.

## Important limitations
- No backend, user accounts, server storage, authentication, tariff database, or official fare calculation is connected.
- Fare values are intentionally not invented. The UI says official fare data is unavailable until verified local fare rules are integrated.
- The map uses Leaflet and OpenStreetMap tiles and needs an internet connection.
- GPS tracking is foreground browser tracking. Reliable background tracking may require a native mobile app later.
- This is a development prototype, not a certified fare meter or legal fare determination tool.

## Suggested next step
Have the backend developer implement the API contract in `backend-prompt.md`, then connect the frontend to those endpoints in a dedicated `api.js` module. Keep tariff values server-managed and versioned.

## Backend (in progress)

`backend/` holds the tricycle fare lookup for Ordinance 2026-2483 (provisional amounts). It is not yet connected to the app, and there is no server or database.

Run the tests (Node.js 18 or newer):

```
cd backend
npm test
```

## Destination and fare
Pickup is your current location. Choose a listed route, or pin an unlisted destination (no fare). Fares are provisional (Ordinance 2026-2483). The fare guide page shows the tariff; where two amounts are listed, the higher is shown. Changing destination mid-ride is not yet supported.
