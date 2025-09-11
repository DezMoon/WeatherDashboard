# 🌍 Vue 3 Weather Dashboard

A modern, responsive, timezone‑aware weather dashboard built with Vue 3 + Vite, featuring multilingual support (English / German), dynamic theming, an interactive hourly chart, enhanced metrics, skeleton loading states, and flexible runtime API key management.

## ✨ Key Features

- **🔍 Smart City Search** with debouncing & caching (memory + localStorage)
- **📍 Current Location** via Geolocation API (graceful fallbacks & errors)
- **🌤️ Current Conditions Card** + AI-style narrative (placeholder async service)
- **🧠 Narrative Skeleton** shimmer while text loads
- **📈 Timezone‑Aware Hourly Chart**: sliding window (past & upcoming hours); scrollable + nav buttons + “now” marker; temperature line with gradient fill; precipitation probability (%) bar overlay (dual y‑axes); dark / light adaptive styling & locale time labels
- **🗓️ 3‑Day Forecast** (transformed One Call API daily data)
- **🧩 Enhanced Detail Panel** (UV Index w/ level & color, dew point, cloud cover, wind gust, sunrise/sunset, alerts)
- **⚠️ Weather Alerts** (if provided by API)
- **🌓 Theme Cycle**: system → dark → light (persisted) with FOUC prevention
- **🌐 i18n**: English & German with locale-driven API `lang` param
- **🧪 Robust Error Codes**: API_KEY_INVALID, CITY_NOT_FOUND, NETWORK_ERROR, etc.
- **🦴 Skeleton Loaders** for narrative, forecast, enhanced metrics
- **🔑 Runtime API Key Modal** (override without rebuild) + multiple resolution sources
- **♻️ Offline Restore**: cached last successful data reused when offline
- **📦 Tailwind CSS v4.1** + glassmorphism UI

## 🚀 Live Demo

Perfect for presenting technical capabilities in interviews or client meetings.

## 🛠️ Tech Stack

| Area         | Tooling                                        |
| ------------ | ---------------------------------------------- |
| Framework    | Vue 3 (Composition API)                        |
| Build        | Vite                                           |
| Styling      | Tailwind CSS v4.1                              |
| Charts       | Chart.js (lazy loaded)                         |
| i18n         | vue-i18n                                       |
| HTTP         | Axios                                          |
| Weather Data | OpenWeather One Call 3.0 + Geocoding           |
| Misc         | LocalStorage caching, runtime config injection |

## 📦 Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd vue-weather-dashboard
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Get OpenWeather API Key**

   - Sign up at <https://openweathermap.org/api>
   - Copy `.env.example` → `.env`
   - Add your key: `VITE_OPENWEATHER_API_KEY=YOUR_KEY`
   - Restart dev server after adding (Vite only reads env at build time)

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Build for production**

   ```bash
   npm run build
   ```

## 🌟 Usage

1. Enter a city and click Search (or press Enter).
2. Use the 📍 button for current location weather (if permitted).
3. Switch language (EN/DE) – data refetched with localized descriptions.
4. Toggle units °C / °F; components update & hourly chart re-renders.
5. Cycle theme (system → dark → light) from the header.
6. Open 🔑 to set / override API key at runtime (stored in localStorage).
7. Scroll or use ◀ ▶ in hourly chart; “now” vertical line shows current local hour for the selected city.

## 🏗️ Project Structure (simplified)

```text
src/
   components/
      EnhancedWeatherCard.vue   # UV, dew point, clouds, gusts, alerts
      ForecastCard.vue          # 3‑day forecast (transformed daily)
      HourlyChart.vue           # Timezone-aware sliding hourly chart
      SearchBar.vue             # Search + geolocation trigger
      SkeletonBlock.vue         # Reusable shimmer block
      WeatherCard.vue           # Current conditions + narrative
   locales/
      en.json / de.json         # i18n keys
   services/
      weatherService.js         # Key resolution + API adapters
      aiService.js              # Async narrative placeholder
   views/
      Home.vue                  # Data orchestration & caching
   App.vue                     # Global controls (theme, units, lang, key)
   main.js                     # Bootstrap + i18n setup
```

## 🎯 Key Features Demonstration

### Vue.js Competence

- Composition API usage
- Component architecture
- Reactive state management
- Event handling and props

### API Integration & Resilience

- Central key resolver (URL param, localStorage, window.\_\_APP_CONFIG, Vite env)
- Unified error codes surfaced to UI
- Geocoding + One Call 3.0 merging with legacy shape compatibility
- Caching + offline fallback

### Internationalization

- Vue I18n implementation
- Dynamic language switching
- Localized date formatting
- Cultural awareness

### Responsive Design

- Mobile-first approach
- Tailwind CSS utilities
- Glass morphism effects
- Smooth animations

### Error Handling & UX

- Distinct error codes mapped to translation keys
- Skeletons + graceful empty states
- Runtime key modal & console guidance when key missing
- “API_KEY_INVALID” fast‑fail before unnecessary calls

## 🌐 API Key Resolution Order

1. URL query `?apiKey=...` (temporary / debug)
2. `localStorage.weather:apiKey` (set via 🔑 modal)
3. `window.__APP_CONFIG.openweatherApiKey` (injectable in `index.html`)
4. `import.meta.env.VITE_OPENWEATHER_API_KEY` (build-time)
5. Otherwise: warning + UI guidance

Update or add the key → reload. For Vercel: set `VITE_OPENWEATHER_API_KEY` in Project Settings (Production + Preview) then redeploy.

## 🎨 Styling & Theming

- Tailwind CSS v4.1 (plugin-based) with dark mode root class
- Early theme script prevents flash of incorrect theme
- Glassmorphism + subtle gradients
- Adaptive chart colors and dual‑axis precipitation overlay

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## ✅ Demonstrated Competencies

- Component architecture & Composition API patterns
- i18n with reactive refetch & locale persistence
- Advanced chart integration with performance guards
- Resilient API layer + structured error taxonomy
- Runtime configuration & key management strategies
- UX polish: skeletons, theming, accessibility considerations

Ideal for quickly showcasing modern front-end engineering practices.
