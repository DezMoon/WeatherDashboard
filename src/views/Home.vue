<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <!-- Search Bar -->
    <SearchBar
      @search="handleSearch"
      @current-location="handleCurrentLocation"
      :is-loading="isLoading"
    />

    <!-- Error Message -->
    <div v-if="error" class="glass p-4">
      <div class="text-red-300 text-center">
        <p class="font-medium">{{ getErrorMessage(error) }}</p>
      </div>
    </div>

    <!-- Current Weather -->
    <WeatherCard
      v-if="currentWeather && !error"
      :weather-data="currentWeather"
    />

    <!-- Enhanced Weather Details -->
    <EnhancedWeatherCard
      v-if="currentWeather && !error"
      :weather-data="currentWeather"
      :alerts="weatherAlerts"
    />

    <!-- Forecast -->
    <ForecastCard
      v-if="forecast.length > 0 && !error"
      :forecast-data="forecast"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import SearchBar from "../components/SearchBar.vue";
import WeatherCard from "../components/WeatherCard.vue";
import ForecastCard from "../components/ForecastCard.vue";
import EnhancedWeatherCard from "../components/EnhancedWeatherCard.vue";
import weatherService from "../services/weatherService";

const { t } = useI18n();

const isLoading = ref(false);
const currentWeather = ref(null);
const forecast = ref([]);
const weatherAlerts = ref([]);
const error = ref(null);
const lastCity = ref(localStorage.getItem("weather:lastCity") || "Berlin");

// Simple in-memory cache keyed by city for current session
const cache = new Map();

const persistState = (city) => {
  localStorage.setItem("weather:lastCity", city);
  try {
    localStorage.setItem(
      "weather:lastData",
      JSON.stringify({
        currentWeather: currentWeather.value,
        forecast: forecast.value,
        alerts: weatherAlerts.value,
        ts: Date.now(),
      })
    );
  } catch (_) {}
};

const restoreLastData = () => {
  try {
    const raw = localStorage.getItem("weather:lastData");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    currentWeather.value = parsed.currentWeather;
    forecast.value = parsed.forecast || [];
    weatherAlerts.value = parsed.alerts || [];
  } catch (_) {}
};

const handleSearch = async (city) => {
  if (!city || !city.trim()) return;
  lastCity.value = city.trim();

  // Serve from cache if present (valid for 5 minutes)
  const cached = cache.get(lastCity.value);
  if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
    currentWeather.value = cached.currentWeather;
    forecast.value = cached.forecast;
    weatherAlerts.value = cached.alerts;
    return; // no loading state change to keep UI snappy
  }

  isLoading.value = true;
  error.value = null;

  try {
    // Get current weather and forecast
    const [weatherData, forecastData] = await Promise.all([
      weatherService.getCurrentWeather(city),
      weatherService.getForecast(city),
    ]);

    currentWeather.value = weatherData;

    // Process forecast data to get next 3 days
    const dailyForecasts = processForecastData(forecastData);
    forecast.value = dailyForecasts;

    // Try to get weather alerts (optional - may fail if API key doesn't support it)
    try {
      const alerts = await weatherService.getWeatherAlerts(city);
      weatherAlerts.value = alerts;
    } catch (alertError) {
      weatherAlerts.value = [];
    }

    cache.set(lastCity.value, {
      currentWeather: currentWeather.value,
      forecast: forecast.value,
      alerts: weatherAlerts.value,
      ts: Date.now(),
    });
    persistState(lastCity.value);
  } catch (err) {
    error.value = err.message;
    currentWeather.value = null;
    forecast.value = [];
    weatherAlerts.value = [];
    // Try offline restore if network error
    if (err.message === "NETWORK_ERROR") {
      restoreLastData();
    }
  } finally {
    isLoading.value = false;
  }
};

const handleCurrentLocation = async () => {
  isLoading.value = true;
  error.value = null;

  try {
    const weatherData = await weatherService.getCurrentLocationWeather();
    currentWeather.value = weatherData;

    // Get forecast for current location
    const forecastData = await weatherService.getForecast(weatherData.name);
    const dailyForecasts = processForecastData(forecastData);
    forecast.value = dailyForecasts;

    // Try to get weather alerts
    try {
      const alerts = await weatherService.getWeatherAlerts(weatherData.name);
      weatherAlerts.value = alerts;
    } catch (alertError) {
      weatherAlerts.value = [];
    }
  } catch (err) {
    error.value = err.message;
    currentWeather.value = null;
    forecast.value = [];
    weatherAlerts.value = [];
  } finally {
    isLoading.value = false;
  }
};

const processForecastData = (data) => {
  // Group forecast data by day and take one entry per day for next 3 days
  const dailyData = {};

  data.list.forEach((item) => {
    const date = new Date(item.dt * 1000);
    const dateKey = date.toDateString();

    // Only take the first forecast for each day (usually around noon)
    if (!dailyData[dateKey]) {
      dailyData[dateKey] = item;
    }
  });

  return Object.values(dailyData).slice(1, 4); // Skip today, get next 3 days
};

const getErrorMessage = (errorCode) => {
  switch (errorCode) {
    case "CITY_NOT_FOUND":
      return t("errors.cityNotFound");
    case "NETWORK_ERROR":
      return t("errors.networkError");
    case "API_KEY_INVALID":
      return "Invalid API key. Please check your OpenWeatherMap API key.";
    case "LOCATION_ACCESS_DENIED":
      return "Location access denied. Please search for a city manually.";
    case "GEOLOCATION_NOT_SUPPORTED":
      return "Geolocation is not supported by this browser.";
    default:
      return t("errors.generalError");
  }
};

// Load default city on component mount
onMounted(() => {
  if (lastCity.value) {
    // Attempt instant restore while fresh data loads
    restoreLastData();
    handleSearch(lastCity.value);
  }
});
</script>
