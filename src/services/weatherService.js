import axios from "axios";

// Prefer Vite environment variable; no Node `process.env` in browser build.
// Create a `.env` file with VITE_OPENWEATHER_API_KEY=your_key
const API_KEY =
  (import.meta &&
    import.meta.env &&
    import.meta.env.VITE_OPENWEATHER_API_KEY) ||
  "65f5e14d2eb8fc35b93a9723d8b17c50"; // fallback (replace with your real key)

const BASE_URL = "https://api.openweathermap.org/data/2.5"; // still used for legacy fallback
const ONE_CALL_URL = "https://api.openweathermap.org/data/3.0/onecall";
const GEO_URL = "https://api.openweathermap.org/geo/1.0";

class WeatherService {
  // Get coordinates for a city name using Geocoding API (preferred)
  async getCityCoordinates(city) {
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
    try {
      const response = await axios.get(ONE_CALL_URL, {
        params: {
          lat,
          lon,
          appid: API_KEY,
          units: "metric",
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

      return weatherData.hourly.slice(0, hours);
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
