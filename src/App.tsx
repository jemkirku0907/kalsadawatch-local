import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CloudRain,
  Compass,
  HardDrive,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { InteractiveApp } from './components/InteractiveApp';
import type { WeatherSlot } from './types';

export function App() {
  const [viewMode, setViewMode] = useState<'landing' | 'app'>('landing');
  const [heroWeather, setHeroWeather] = useState<{ slot: WeatherSlot | null; area: string }>({
    slot: null,
    area: 'Metro Manila',
  });

  if (viewMode === 'app') {
    return (
      <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
        <header className="border-b border-slate-800 bg-[#0b1120]/95 backdrop-blur sticky top-0 z-[700]">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Showcase
              </button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-sky-500 text-slate-950 flex items-center justify-center">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-sm sm:text-base text-white">KalsadaWatch App</span>
              </div>
            </div>
            <span className="text-xs text-slate-400 hidden sm:inline">
              100% Local on Device • Saved in Browser Storage
            </span>
          </div>
        </header>

        <main className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 flex-1">
          <InteractiveApp />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-[700] border-b border-slate-800/80 bg-[#0b1120]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-white">KalsadaWatch</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#showcase" className="hover:text-white transition">
              Live Showcase
            </a>
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#mascot" className="hover:text-white transition">
              Meet Bantay
            </a>
            <a href="#run-local" className="hover:text-white transition">
              Run Locally
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setViewMode('app')}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            Launch App
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-semibold text-sky-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              100% Local-First Road &amp; Weather App — Zero API Keys Needed
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              Know if the road is <span className="text-amber-400">madulas</span>,{' '}
              <span className="text-sky-400">lubak</span>, or traffic before you ride.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              KalsadaWatch combines an interactive street map, hourly rain-to-road risk forecasts, and
              device-saved hazard pins so drivers and motorcycle riders can dodge slippery roads, hidden
              potholes, and flooding.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#showcase"
                className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold flex items-center gap-2 transition"
              >
                Try Interactive Showcase
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setViewMode('app')}
                className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-sm font-semibold cursor-pointer transition"
              >
                Open Fullscreen App
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800/80 max-w-md text-xs">
              <div>
                <div className="text-lg font-extrabold text-white font-mono-num">Now → +12h</div>
                <div className="text-slate-400">Rain-to-road forecast</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-white font-mono-num">4 Layers</div>
                <div className="text-slate-400">Lubak, Madulas, Baha, Traffic</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-white font-mono-num">Local</div>
                <div className="text-slate-400">Runs right on your PC</div>
              </div>
            </div>
          </div>

          {/* Mascot Showcase Card */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-full max-w-sm rounded-3xl bg-slate-900/90 border border-slate-800 p-6 shadow-2xl">
              <div className="flex justify-center">
                <img
                  src="./mascot.jpg"
                  alt="Bantay, the KalsadaWatch road safety mascot"
                  className="w-64 h-64 sm:w-72 sm:h-72 object-cover rounded-2xl mascot-float"
                />
              </div>

              <div className="mt-4 rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-400">Bantay • Your Road Buddy</span>
                  <span className="font-mono-num text-slate-400">
                    {heroWeather.slot ? `${heroWeather.slot.tempC}°C • ${heroWeather.area}` : heroWeather.area}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  “
                  {heroWeather.slot?.mascotQuote ??
                    'Kamusta! Check the live map below — I will warn you if rain is about to make the road madulas!'}
                  ”
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive App Showcase Section */}
      <section id="showcase" className="border-y border-slate-800/80 bg-slate-950/60 py-14 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Interactive App Showcase
              </h2>
              <p className="text-sm text-slate-400 max-w-2xl">
                Try KalsadaWatch live right here — click any road pin, scrub the hourly weather forecast,
                check a car or motorcycle route, or tap <strong className="text-slate-200">Pin Hazard</strong> to
                save a new report straight to your device.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('app')}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer transition"
            >
              Launch Fullscreen Mode →
            </button>
          </div>

          <div className="rounded-3xl bg-[#0b1120] border border-slate-800 p-3 sm:p-5 shadow-2xl">
            <InteractiveApp
              compact
              onExpandFullscreen={() => setViewMode('app')}
              onWeatherChange={(slot, area) => setHeroWeather({ slot, area })}
            />
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Built for real Philippine roads
          </h2>
          <p className="text-sm text-slate-400">
            Weather forecasts are only half the story — KalsadaWatch translates rain and wind directly
            into riding and driving safety.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: CloudRain,
              color: 'text-sky-400',
              title: 'Weather-to-Road Risk',
              desc: 'Scrub Now to +12h to see how incoming rain affects Slippery (Madulas) and Flood (Baha) risk before you leave.',
            },
            {
              icon: ShieldAlert,
              color: 'text-amber-400',
              title: 'Lubak & Baha Pinning',
              desc: 'Tap anywhere on the map to pin potholes, slippery spots, flooding, or traffic with automatic street-name lookup.',
            },
            {
              icon: Navigation,
              color: 'text-emerald-400',
              title: 'Car & Motorcycle Routes',
              desc: 'Preview travel time, distance, and how many active road hazards sit along your chosen route.',
            },
            {
              icon: HardDrive,
              color: 'text-blue-400',
              title: '100% Local on Your Device',
              desc: 'No cloud lock-in, no Firebase required, and zero paid API keys. Your pins stay stored locally in your browser.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="text-sm font-bold text-white">{f.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Meet Bantay Mascot Section */}
      <section id="mascot" className="border-t border-slate-800/80 bg-slate-900/40 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 flex justify-center">
            <img
              src="./mascot.jpg"
              alt="Bantay mascot close-up"
              className="w-52 h-52 rounded-3xl object-cover border border-slate-700 shadow-xl"
            />
          </div>
          <div className="md:col-span-8 space-y-4">
            <h2 className="text-2xl font-extrabold text-white">Meet Bantay — Your Road Safety Buddy</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Instead of making you decode raw millimeter rainfall charts, Bantay watches the hourly
              forecast and gives quick, practical reminders tailored for drivers and motorcycle riders:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-emerald-400">Clear &amp; Dry</div>
                <p className="text-slate-400">“Smooth ride ahead! Watch out for known lubak pins.”</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-amber-400">Light Rain / Madulas</div>
                <p className="text-slate-400">“First 15 mins of rain lift road oil — easy on the brakes.”</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-red-400">Heavy Storm / Baha</div>
                <p className="text-slate-400">“High baha risk! Puddles can hide deep potholes.”</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Run Locally Section */}
      <section id="run-local" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-wider">
              <Terminal className="w-4 h-4" />
              Run on Your Own Device
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Clone, install, and run locally in seconds
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              No environment variables or cloud setup needed. Works right out of the box with Node.js.
            </p>
          </div>
          <pre className="w-full md:w-auto px-4 py-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-mono-num overflow-x-auto">
{`npm install
npm run dev`}
          </pre>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-6 px-4 text-center text-xs text-slate-500">
        <div className="flex items-center justify-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-sky-400" />
          KalsadaWatch — Local-first road hazard &amp; weather companion app.
        </div>
      </footer>
    </div>
  );
}

export default App;
