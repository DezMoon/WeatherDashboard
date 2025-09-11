import axios from "axios";

// Centralized dynamic API key retrieval so changes (or debugging overrides) reflect without rebuild.
// Supports temporary override via URL query param ?apiKey= for local debugging ONLY (not persisted).
function _resolveApiKey() {
  // 1. URL override (?apiKey=) – highest priority, transient
  try {
    const urlOverride = new URL(window.location.href).searchParams.get(
      "apiKey"
    );
    if (urlOverride) return urlOverride.trim();
  } catch (_) {}
  // 2. LocalStorage (user-entered runtime key, optional manual persistence)
  try {
    const stored = localStorage.getItem("weather:apiKey");
    if (stored) return stored.trim();
  } catch (_) {}
  // 3. Global runtime config injection (e.g., set in index.html before bundle) window.__APP_CONFIG.openweatherApiKey
  try {
    if (window.__APP_CONFIG?.openweatherApiKey) {
      return String(window.__APP_CONFIG.openweatherApiKey).trim();
    }
  } catch (_) {}
  // 4. Vite build-time env variable
  try {
    if (typeof import.meta === "object" && "env" in import.meta) {
      if (import.meta.env?.VITE_OPENWEATHER_API_KEY) {
        return import.meta.env.VITE_OPENWEATHER_API_KEY;
      }
    }
  } catch (_) {}
  // 5. Nothing found
  return undefined;
}

function _logMissingKeyOnce() {
  const k = _resolveApiKey();
  if (!k && !window.__WEATHER_KEY_WARNED__) {
    window.__WEATHER_KEY_WARNED__ = true; // avoid noisy repeats
    // eslint-disable-next-line no-console
    console.warn(
      `[weatherService] Missing OpenWeather API key. To fix:\n` +
        `  1. In local dev: create .env with VITE_OPENWEATHER_API_KEY=YOUR_KEY then restart (npm run dev).\n` +
        `  2. In Vercel: Project Settings > Environment Variables > add VITE_OPENWEATHER_API_KEY (Production + Preview) then redeploy.\n` +
        `  3. (Temp) Append ?apiKey=YOUR_KEY to the URL or run localStorage.setItem('weather:apiKey','YOUR_KEY').\n` +
        `  4. (Optional) Inject window.__APP_CONFIG = { openweatherApiKey: 'YOUR_KEY' } before bundle.`
    );
  }
}
_logMissingKeyOnce();

const BASE_URL = "https://api.openweathermap.org/data/2.5"; // still used for legacy fallback
const ONE_CALL_URL = "https://api.openweathermap.org/data/3.0/onecall";
const GEO_URL = "https://api.openweathermap.org/geo/1.0";

class WeatherService {
  // Check if API key is available before making requests
  _validateApiKey() {
    const k = _resolveApiKey();
    if (!k || k.trim() === "") {
      throw new Error("API_KEY_INVALID");
    }
  }

  // Get coordinates for a city name using Geocoding API (preferred)
  async getCityCoordinates(city) {
    this._validateApiKey();
    const API_KEY = _resolveApiKey();
    const trimmed = (city || "").trim();
    if (!trimmed) throw new Error("CITY_NOT_FOUND");
    try {
      const response = await axios.get(`${GEO_URL}/direct`, {
        params: {
          q: trimmed,
          limit: 1,
          appid: API_KEY,
        },
      });
      if (!Array.isArray(response.data) || response.data.length === 0) {
        throw new Error("CITY_NOT_FOUND");
      }
      const loc = response.data[0];
      return {
        lat: loc.lat,
        lon: loc.lon,
        name: loc.name,
        country: loc.country,
      };
    } catch (error) {
      // If 401, surface a clearer error so UI can guide user to update key
      if (error.response?.status === 401) {
        throw new Error("API_KEY_INVALID");
      }
      // Fallback: attempt legacy weather endpoint only if not 401 (in case geocoding temporarily fails)
      if (!error.response || error.response.status !== 404) {
        try {
          const legacy = await axios.get(`${BASE_URL}/weather`, {
            params: { q: trimmed, appid: API_KEY },
          });
          return {
            lat: legacy.data.coord.lat,
            lon: legacy.data.coord.lon,
            name: legacy.data.name,
            country: legacy.data.sys.country,
          };
        } catch (legacyErr) {
          if (legacyErr.response?.status === 404) {
            throw new Error("CITY_NOT_FOUND");
          }
          if (legacyErr.response?.status === 401) {
            throw new Error("API_KEY_INVALID");
          }
        }
      }
      if (error.message === "CITY_NOT_FOUND") throw error;
      throw new Error("NETWORK_ERROR");
    }
  }

  // Get comprehensive weather data using One Call API 3.0
  async getWeatherData(lat, lon) {
    this._validateApiKey();
    const API_KEY = _resolveApiKey();
    // Determine current UI language (default to 'en') for localized weather descriptions
    let lang = "en";
    try {
      const stored = localStorage.getItem("weather-app-locale");
      if (stored) lang = stored.split("-")[0];
    } catch (_) {}
    try {
      const response = await axios.get(ONE_CALL_URL, {
        params: {
          lat,
          lon,
          appid: API_KEY,
          units: "metric",
          lang,
          exclude: "minutely", // reduce payload
        },
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 401) throw new Error("API_KEY_INVALID");
      if (error.response?.status === 400) throw new Error("BAD_REQUEST");
      throw new Error("NETWORK_ERROR");
    }
  }

  // Get weather data by city name
  async getCurrentWeather(city) {
    try {
      const coordinates = await this.getCityCoordinates(city);
      const weatherData = await this.getWeatherData(
        coordinates.lat,
        coordinates.lon
      );

      // Transform One Call API response to match old format for compatibility
      return {
        ...weatherData.current,
        name: coordinates.name,
        sys: { country: coordinates.country },
        coord: { lat: coordinates.lat, lon: coordinates.lon },
        main: {
          temp: weatherData.current.temp,
          feels_like: weatherData.current.feels_like,
          temp_min: weatherData.daily[0].temp.min,
          temp_max: weatherData.daily[0].temp.max,
          pressure: weatherData.current.pressure,
          humidity: weatherData.current.humidity,
        },
        weather: weatherData.current.weather,
        wind: {
          speed: weatherData.current.wind_speed,
          deg: weatherData.current.wind_deg,
        },
        visibility: weatherData.current.visibility,
        clouds: { all: weatherData.current.clouds },
      };
    } catch (error) {
      throw error;
    }
  }

  // Get forecast data (now using daily forecast from One Call API)
  async getForecast(city) {
    try {
      const coordinates = await this.getCityCoordinates(city);
      const weatherData = await this.getWeatherData(
        coordinates.lat,
        coordinates.lon
      );

      // Transform daily forecast to match old format
      return {
        list: weatherData.daily.slice(1, 4).map((day) => ({
          dt: day.dt,
          main: {
            temp: day.temp.day,
            temp_min: day.temp.min,
            temp_max: day.temp.max,
            humidity: day.humidity,
          },
          weather: day.weather,
          wind: {
            speed: day.wind_speed,
            deg: day.wind_deg,
          },
        })),
      };
    } catch (error) {
      throw error;
    }
  }

  // Get current location weather
  async getCurrentLocationWeather() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("GEOLOCATION_NOT_SUPPORTED"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const weatherData = await this.getWeatherData(latitude, longitude);
            const API_KEY = _resolveApiKey();

            // Get city name from reverse geocoding
            // Reverse geocoding to get city/country name
            let locationResponse = { data: {} };
            try {
              const rev = await axios.get(`${GEO_URL}/reverse`, {
                params: {
                  lat: latitude,
                  lon: longitude,
                  limit: 1,
                  appid: API_KEY,
                },
              });
              if (Array.isArray(rev.data) && rev.data.length > 0) {
                locationResponse.data.name = rev.data[0].name;
                locationResponse.data.sys = { country: rev.data[0].country };
              }
            } catch (_) {
              // Fallback legacy weather endpoint if reverse geocoding fails (non-fatal)
              try {
                const legacy = await axios.get(`${BASE_URL}/weather`, {
                  params: { lat: latitude, lon: longitude, appid: API_KEY },
                });
                locationResponse = legacy;
              } catch (_) {}
            }

            // Transform One Call API response
            resolve({
              ...weatherData.current,
              name: locationResponse.data.name,
              sys: { country: locationResponse.data.sys.country },
              coord: { lat: latitude, lon: longitude },
              main: {
                temp: weatherData.current.temp,
                feels_like: weatherData.current.feels_like,
                temp_min: weatherData.daily[0].temp.min,
                temp_max: weatherData.daily[0].temp.max,
                pressure: weatherData.current.pressure,
                humidity: weatherData.current.humidity,
              },
              weather: weatherData.current.weather,
              wind: {
                speed: weatherData.current.wind_speed,
                deg: weatherData.current.wind_deg,
              },
              visibility: weatherData.current.visibility,
              clouds: { all: weatherData.current.clouds },
            });
          } catch (error) {
            reject(new Error("NETWORK_ERROR"));
          }
        },
        () => {
          reject(new Error("LOCATION_ACCESS_DENIED"));
        }
      );
    });
  }

  // Get hourly forecast (new feature with One Call API)
  async getHourlyForecast(city, hours = 24) {
    try {
      const coordinates = await this.getCityCoordinates(city);
      const weatherData = await this.getWeatherData(
        coordinates.lat,
        coordinates.lon
      );
      return {
        hours: weatherData.hourly.slice(0, hours),
        timezoneOffset: weatherData.timezone_offset || 0,
      };
    } catch (error) {
      throw error;
    }
  }

  // Get weather alerts if available (new feature with One Call API)
  async getWeatherAlerts(city) {
    try {
      const coordinates = await this.getCityCoordinates(city);
      const weatherData = await this.getWeatherData(
        coordinates.lat,
        coordinates.lon
      );

      return weatherData.alerts || [];
    } catch (error) {
      throw error;
    }
  }

  getWeatherIcon(weatherCode, isDay = true) {
    const iconMap = {
      "01d": "☀️",
      "01n": "🌙",
      "02d": "⛅",
      "02n": "☁️",
      "03d": "☁️",
      "03n": "☁️",
      "04d": "☁️",
      "04n": "☁️",
      "09d": "🌧️",
      "09n": "🌧️",
      "10d": "🌦️",
      "10n": "🌧️",
      "11d": "⛈️",
      "11n": "⛈️",
      "13d": "🌨️",
      "13n": "🌨️",
      "50d": "🌫️",
      "50n": "🌫️",
    };
    return iconMap[weatherCode] || "🌤️";
  }

  // Get UV Index description
  getUVIndexDescription(uvIndex) {
    if (uvIndex < 3) return { level: "Low", color: "text-green-400" };
    if (uvIndex < 6) return { level: "Moderate", color: "text-yellow-400" };
    if (uvIndex < 8) return { level: "High", color: "text-orange-400" };
    if (uvIndex < 11) return { level: "Very High", color: "text-red-400" };
    return { level: "Extreme", color: "text-purple-400" };
  }

  // Format precipitation probability
  formatPrecipitation(pop) {
    return Math.round(pop * 100);
  }
}

export default new WeatherService();
