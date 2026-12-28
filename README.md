# Mansoura International Airport Website

A passenger website for a demonstration Mansoura International Airport, with booking, check-in, flight-board, parking, transport and terminal-guide sections in a dark warm charcoal, copper and gold design.

**Live demo:** https://bashmohandes-ahmed.github.io/airport/
**Repository:** https://github.com/bashmohandes-ahmed/airport

## Passenger options

- Book a flight, online check-in, manage booking and reserve parking tabs, each with its own fields and required-field validation
- Departures and arrivals flight board with search and status badges
- Security wait, weather and airport operating status
- Parking options: short stay, long stay, premium valet and EV charging
- Transport: taxis, ride-hailing, buses, car hire and drop-off guidance
- Shops, duty free, restaurants, cafés and lounges
- Terminal guide for check-in, security, gates, arrivals and baggage belts
- Accessibility, left luggage, lost property and passenger help

## Design

Dark warm charcoal backgrounds with copper and gold accents and cream text; no blue or white backgrounds. Flight-status badges keep readable green, amber and red colours on dark tints. Fully responsive for phone, tablet and desktop, with keyboard focus outlines and labelled controls.

## Run locally

Open `index.html` in any browser. No build step, server or API key is required; the favicon is inline and the only external requests are the two hero/parking photographs, which fall back to the dark warm background if they cannot load.

## Repository layout

The published site is the standalone root `index.html` (HTML, CSS and JavaScript in one file). The `mansoura-airport/` folder holds earlier Vite/React and Supabase source material. It is not used by the published demo and is not needed to run it.

## Validation

```bash
python3 scripts/validate.py
```

Checks that the page structure, in-page anchors, script targets and local references resolve, that the demo disclaimer is present, that no blue or white background declarations remain, that the README demo and repository links agree, and that `LICENSE` contains the complete MIT text.

## Data note

This is a demonstration website. Flight, weather, waiting-time and price data are samples, not an official airport or airline service.

## Author

Ahmed Farag — https://github.com/bashmohandes-ahmed

## License

[MIT](LICENSE)
