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
import weatherService from "../services/weatherService";

const { t } = useI18n();

const isLoading = ref(false);
const currentWeather = ref(null);
const forecast = ref([]);
const error = ref(null);

const handleSearch = async (city) => {
  if (!city.trim()) return;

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
  } catch (err) {
    error.value = err.message;
    currentWeather.value = null;
    forecast.value = [];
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
  } catch (err) {
    error.value = err.message;
    currentWeather.value = null;
    forecast.value = [];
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
  handleSearch("Berlin");
});
</script>
