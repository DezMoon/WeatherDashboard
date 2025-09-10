import axios from "axios";

const API_KEY = "2651de329e1c03e2f8b0dfb5a80b5bbf"; // Demo key - replace with your own
const BASE_URL = "https://api.openweathermap.org/data/2.5";

class WeatherService {
  async getCurrentWeather(city) {
    try {
      const response = await axios.get(`${BASE_URL}/weather`, {
        params: {
          q: city,
          appid: API_KEY,
          units: "metric",
        },
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error("CITY_NOT_FOUND");
      }
      throw new Error("NETWORK_ERROR");
    }
  }

  async getForecast(city) {
    try {
      const response = await axios.get(`${BASE_URL}/forecast`, {
        params: {
          q: city,
          appid: API_KEY,
          units: "metric",
        },
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error("CITY_NOT_FOUND");
      }
      throw new Error("NETWORK_ERROR");
    }
  }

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
            const response = await axios.get(`${BASE_URL}/weather`, {
              params: {
                lat: latitude,
                lon: longitude,
                appid: API_KEY,
                units: "metric",
              },
            });
            resolve(response.data);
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
}

export default new WeatherService();
