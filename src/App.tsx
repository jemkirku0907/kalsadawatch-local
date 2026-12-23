import React, { useState } from 'react';
import {
  ArrowRight,
  CloudRain,
  Compass,
  MapPin,
  Navigation,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Waves,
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
      <div className="min-h-[100dvh] bg-[#060a14] flex items-center justify-center">
        <InteractiveApp onBackToLanding={() => setViewMode('landing')} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-[700] border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <a href="#top" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-white">KalsadaWatch</span>
          </a>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#showcase" className="hover:text-white transition">
              Phone Showcase
            </a>
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#mascot" className="hover:text-white transition">
              Meet Bantay
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setViewMode('app')}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Open Mobile App
          </button>
        </div>
      </header>

      {/* Hero + Interactive Phone Showcase */}
      <section id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Pitch + Bantay Speech */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-semibold text-sky-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Mobile Web App • Installable on Phone
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              Know if the road is <span className="text-amber-400">madulas</span>,{' '}
              <span className="text-sky-400">lubak</span>, or traffic before you ride.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Built for your phone — check live road hazards, traffic corridors, hourly rain-to-road
              slippery &amp; flood forecasts, and motorcycle/car routes in one tap.
            </p>

            {/* Mascot Quick Quote Card */}
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex items-center gap-4 max-w-lg">
              <img
                src="./mascot.jpg"
                alt="Bantay, the KalsadaWatch road safety mascot"
                className="w-16 h-16 rounded-2xl object-cover border border-slate-700 shrink-0 mascot-float"
              />
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-400">Bantay • Road Buddy</span>
                  <span className="font-mono-num text-slate-400">
                    {heroWeather.slot ? `${heroWeather.slot.tempC}°C • ${heroWeather.area}` : heroWeather.area}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  “
                  {heroWeather.slot?.mascotQuote ??
                    'Try the live phone app right here — tap any pin or switch tabs below!'}
                  ”
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setViewMode('app')}
                className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold flex items-center gap-2 cursor-pointer transition"
              >
                Launch Fullscreen Mobile App
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-sm font-semibold transition"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Right: Interactive Mobile Phone Frame Showcase */}
          <div id="showcase" className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[390px] rounded-[40px] bg-slate-900 p-2.5 border-[4px] border-slate-700 shadow-2xl shadow-sky-950/50">
              {/* Phone Notch */}
              <div className="w-24 h-4 bg-slate-950 rounded-b-2xl mx-auto mb-1.5" />
              <InteractiveApp
                embeddedPhone
                onExpandFullscreen={() => setViewMode('app')}
                onWeatherChange={(slot, area) => setHeroWeather({ slot, area })}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-slate-800/80 bg-slate-950/50 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Designed for one-handed phone use
            </h2>
            <p className="text-sm text-slate-400">
              Bottom tab navigation, large touch buttons, and instant hazard pinning—install it right to
              your phone home screen via your browser menu.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: CloudRain,
                color: 'text-sky-400',
                title: 'Weather-to-Road Risk',
                desc: 'Scrub Now to +12h inside the Bantay tab to see Slippery (Madulas) and Flood (Baha) risk before leaving.',
              },
              {
                icon: ShieldAlert,
                color: 'text-amber-400',
                title: 'One-Tap Hazard Pinning',
                desc: 'Tap Pin Hazard on the map to report lubak, madulas, baha, or traffic with automatic street lookup.',
              },
              {
                icon: Navigation,
                color: 'text-emerald-400',
                title: 'Car & Motorcycle Routes',
                desc: 'Check ETA, distance, and active hazards along your route before starting your ride.',
              },
              {
                icon: Waves,
                color: 'text-blue-400',
                title: 'Traffic & Night Map',
                desc: 'Toggle weather-reactive traffic corridors and switch cleanly between Day Map and Night Map.',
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
        </div>
      </section>

      {/* Meet Bantay Section */}
      <section id="mascot" className="border-t border-slate-800/80 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 flex justify-center">
            <img
              src="./mascot.jpg"
              alt="Bantay mascot close-up"
              className="w-52 h-52 rounded-3xl object-cover border border-slate-700 shadow-xl"
            />
          </div>
          <div className="md:col-span-8 space-y-4">
            <h2 className="text-2xl font-extrabold text-white">Meet Bantay — Your Mobile Road Buddy</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Bantay turns hourly rainfall and wind forecasts into clear, quick reminders for drivers
              and motorcycle riders on the go:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="font-bold text-emerald-400">Clear &amp; Dry</div>
                <p className="text-slate-400">“Smooth ride ahead! Watch out for known lubak pins.”</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="font-bold text-amber-400">Light Rain / Madulas</div>
                <p className="text-slate-400">“First 15 mins of rain lift road oil — easy on the brakes.”</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="font-bold text-red-400">Heavy Storm / Baha</div>
                <p className="text-slate-400">“High baha risk! Puddles can hide deep potholes.”</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-6 px-4 text-center text-xs text-slate-500">
        <div className="flex items-center justify-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-sky-400" />
          KalsadaWatch — Mobile Road Hazard &amp; Weather Web App
        </div>
      </footer>
    </div>
  );
}

export default App;
