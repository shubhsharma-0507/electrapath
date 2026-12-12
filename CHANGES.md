# Changes in this update

## Fixed
- Station "Submit" did nothing: the form returned silently when the auth token was not ready. Now shows a clear message, validates, and submits (cookie or Bearer token).
- Station location was hardcoded to New Delhi (28.6139, 77.2090). Removed. Owners now pick the location with a map (search e.g. "Freeganj, Ujjain", "My location", or drop/drag the pin). Address and city auto-fill from the pin.
- Find Charger searched around a hardcoded Delhi point. Removed; it uses your searched/GPS location.
- Add-charger and charger-status buttons failed silently; errors are now shown.
- Unapproved stations are no longer publicly readable or bookable.

## New
- Charger search: area search + GPS + radius + connector/power filters; ElectraPath stations (bookable) and OpenChargeMap stations (discovery only) on one Leaflet map with the real road route.
- Real road distance/ETA via OSRM. If routing fails, distances are clearly labelled as estimates.
- Owner: multiple charger bays, contact phone, "Correct location" on a station (live station goes back to PENDING for re-verification).
- Admin: approve / reject (reason required) / suspend, location link, owner info, audit log + owner notification.
- Seed no longer creates dummy Delhi/Bengaluru stations.

## Setup
- Add OPENCHARGEMAP_API_KEY (free) to .env.local for "Other stations".
- Optional: NOMINATIM_EMAIL, OSRM_BASE_URL (see .env.example).
- Existing stations saved with Delhi coordinates: open Owner > My Stations > Manage > "Correct location".
- Logic tests: npx tsx scripts/test-logic.ts
