# KalsadaWatch (Local App + Showcase)

**KalsadaWatch** is a 100% local-first interactive road condition and weather forecast web app with a dedicated landing page, interactive app showcase, and custom mascot (**Bantay**).

No cloud account, no Firebase setup, and **no API keys required**.

## Features
- **App Landing Page + Interactive Showcase**: Hero section with **Bantay** (your road-safety mascot), feature breakdown, embedded interactive app preview, and 1-click **Fullscreen App Mode**.
- **Interactive Street Map (Leaflet + OpenStreetMap)**: Explore roads, filter pins by **Lubak (Potholes)**, **Madulas (Slippery)**, **Baha (Flood)**, and **Traffic**, or tap anywhere on the map to pin a new hazard.
- **Weather-to-Road Risk Forecast (Open-Meteo)**: Real-time weather and **Now → +1h → +3h → +6h → +12h** hourly forecast converted into Slippery (*Madulas*) Risk, Flood (*Baha*) Risk, and a **0–100 Road Safety Score** with live advice from Bantay.
- **Route Safety Check (OSRM + Nominatim)**: Check routes for cars or motorcycles and see distance, ETA, and nearby reported hazards.
- **100% Local on Your Device (`localStorage`)**: All hazard reports, confirmations, and resolutions are stored locally in your browser.

## Run Locally on Your Device

```bash
npm install
npm run dev
```

Then open the local URL printed in your terminal (usually `http://localhost:5173`).

## Build for Production

```bash
npm run build
npm run preview
```
