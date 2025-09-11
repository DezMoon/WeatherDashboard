<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <!-- API Key Diagnostic Banner -->
    <div
      v-if="apiKeyMissing && !error"
      class="glass p-4 border border-yellow-400/40 text-yellow-200 text-sm"
    >
      <p class="font-semibold mb-1">{{ $t("errors.apiKeyInvalid") }}</p>
      <p>{{ $t("errors.apiKeyHelp") }}</p>
      <ol class="list-decimal list-inside mt-2 space-y-1">
        <li>{{ $t("errors.step1") }}</li>
        <li>{{ $t("errors.step2") }}</li>
        <li>{{ $t("errors.step3") }}</li>
      </ol>
      <p class="mt-2 opacity-80">
        Add ?apiKey=YOUR_KEY to the URL temporarily to debug without rebuilding
        (dev only).
      </p>
    </div>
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
        <div
          v-if="error === 'API_KEY_INVALID'"
          class="mt-3 text-sm text-red-200"
        >
          <p>{{ $t("errors.apiKeyHelp") }}</p>
          <ol class="list-decimal list-inside mt-2 text-left max-w-md mx-auto">
            <li>{{ $t("errors.step1") }}</li>
            <li>{{ $t("errors.step2") }}</li>
            <li>{{ $t("errors.step3") }}</li>
          </ol>
        </div>
      </div>
    </div>

    <!-- Current Weather -->
    <div
      v-if="isLoading && !currentWeather"
      class="glass p-6 animate-pulse space-y-4"
    >
      <div class="h-4 bg-white/20 rounded w-1/3"></div>
      <div class="h-8 bg-white/10 rounded"></div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="h-16 bg-white/10 rounded"></div>
        <div class="h-16 bg-white/10 rounded"></div>
        <div class="h-16 bg-white/10 rounded"></div>
        <div class="h-16 bg-white/10 rounded"></div>
      </div>
    </div>
    <WeatherCard
      v-else-if="currentWeather && !error"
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

    <!-- Hourly Chart -->
    <HourlyChart
      v-if="hourly.hours && hourly.hours.length && !error"
      :hourly="hourly.hours"
      :timezone-offset="hourly.timezoneOffset"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import SearchBar from "../components/SearchBar.vue";
import WeatherCard from "../components/WeatherCard.vue";
import ForecastCard from "../components/ForecastCard.vue";
import EnhancedWeatherCard from "../components/EnhancedWeatherCard.vue";
import HourlyChart from "../components/HourlyChart.vue";
import weatherService from "../services/weatherService";

const { t, locale } = useI18n();

const isLoading = ref(false);
const currentWeather = ref(null);
const forecast = ref([]);
const weatherAlerts = ref([]);
const hourly = ref({ hours: [], timezoneOffset: 0 });
const error = ref(null);
const lastCity = ref(localStorage.getItem("weather:lastCity") || "Berlin");
const apiKeyMissing = ref(
  !import.meta?.env?.VITE_OPENWEATHER_API_KEY &&
    !new URL(window.location.href).searchParams.get("apiKey")
);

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

    // Hourly forecast (non-blocking)
    weatherService
      .getHourlyForecast(city, 48)
      .then((h) => (hourly.value = h))
      .catch(() => (hourly.value = { hours: [], timezoneOffset: 0 }));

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

    weatherService
      .getHourlyForecast(weatherData.name, 48)
      .then((h) => (hourly.value = h))
      .catch(() => (hourly.value = { hours: [], timezoneOffset: 0 }));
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
      return t("errors.apiKeyInvalid");
    case "LOCATION_ACCESS_DENIED":
      return t("errors.locationAccessDenied");
    case "GEOLOCATION_NOT_SUPPORTED":
      return t("errors.geolocationNotSupported");
    case "BAD_REQUEST":
      return t("errors.badRequest");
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

// When language changes, refetch current weather & forecast to get localized description text
watch(
  () => locale.value,
  (newVal, oldVal) => {
    if (newVal !== oldVal && lastCity.value) {
      handleSearch(lastCity.value);
    }
  }
);
</script>
