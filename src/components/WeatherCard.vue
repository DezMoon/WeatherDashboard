<template>
  <div class="glass p-6">
    <div
      v-if="narrative"
      class="mb-4 text-center text-white/80 text-sm italic fade-in"
    >
      {{ narrative }}
    </div>
    <div class="text-center mb-6">
      <!-- Location -->
      <h2 class="text-2xl font-bold text-white mb-2">
        {{ weatherData.name }}, {{ weatherData.sys.country }}
      </h2>

      <!-- Weather Icon and Description -->
      <div class="flex items-center justify-center space-x-4 mb-4">
        <span class="weather-icon">
          {{ getWeatherIcon(weatherData.weather[0].icon) }}
        </span>
        <div class="text-left">
          <p class="text-3xl font-bold text-white">
            {{ displayTemp(weatherData.main.temp) }}{{ tempUnitSymbol }}
          </p>
          <p class="text-white/80 capitalize">
            {{ weatherData.weather[0].description }}
          </p>
        </div>
      </div>
    </div>

    <!-- Weather Details Grid -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <!-- Feels Like -->
      <div class="text-center p-3 bg-white/10 rounded-lg backdrop-blur-sm">
        <p class="text-white/70 text-sm">{{ $t("weather.feelsLike") }}</p>
        <p class="text-white font-semibold text-lg">
          {{ displayTemp(weatherData.main.feels_like) }}{{ tempUnitSymbol }}
        </p>
      </div>

      <!-- Humidity -->
      <div class="text-center p-3 bg-white/10 rounded-lg backdrop-blur-sm">
        <p class="text-white/70 text-sm">{{ $t("weather.humidity") }}</p>
        <p class="text-white font-semibold text-lg">
          {{ weatherData.main.humidity }}%
        </p>
      </div>

      <!-- Wind Speed -->
      <div class="text-center p-3 bg-white/10 rounded-lg backdrop-blur-sm">
        <p class="text-white/70 text-sm">{{ $t("weather.windSpeed") }}</p>
        <p class="text-white font-semibold text-lg">
          {{ displayWind(weatherData.wind.speed) }} {{ windUnitLabel }}
        </p>
      </div>

      <!-- Pressure -->
      <div class="text-center p-3 bg-white/10 rounded-lg backdrop-blur-sm">
        <p class="text-white/70 text-sm">{{ $t("weather.pressure") }}</p>
        <p class="text-white font-semibold text-lg">
          {{ weatherData.main.pressure }} {{ $t("units.hpa") }}
        </p>
      </div>
    </div>

    <!-- Additional Info -->
    <div class="mt-4 grid grid-cols-2 gap-4" v-if="weatherData.visibility">
      <div class="text-center p-3 bg-white/5 rounded-lg">
        <p class="text-white/70 text-sm">{{ $t("weather.visibility") }}</p>
        <p class="text-white font-semibold">
          {{ Math.round(weatherData.visibility / 1000) }} {{ $t("units.km") }}
        </p>
      </div>

      <div class="text-center p-3 bg-white/5 rounded-lg">
        <p class="text-white/70 text-sm">{{ $t("weather.windDirection") }}</p>
        <p class="text-white font-semibold">
          {{ getWindDirection(weatherData.wind.deg) }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import weatherService from "../services/weatherService";
import { getWeatherNarrative } from "../services/aiService";
import { watch, ref, onMounted, onBeforeUnmount, computed } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  weatherData: {
    type: Object,
    required: true,
  },
});

const { locale, t } = useI18n();
const narrative = ref("");
const unitSystem = ref(localStorage.getItem("weather:units") || "metric");

const updateUnits = (e) => {
  unitSystem.value =
    e?.detail || localStorage.getItem("weather:units") || "metric";
};

onMounted(() => {
  window.addEventListener("weather:units-updated", updateUnits);
});

onBeforeUnmount(() => {
  window.removeEventListener("weather:units-updated", updateUnits);
});

const buildNarrative = () => {
  narrative.value = getWeatherNarrative(props.weatherData, locale.value);
};

watch(
  () => [props.weatherData, locale.value],
  () => buildNarrative(),
  { immediate: true }
);

const getWeatherIcon = (iconCode) => {
  return weatherService.getWeatherIcon(iconCode);
};

const getWindDirection = (degrees) => {
  const directions = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index];
};

const tempUnitSymbol = computed(() =>
  unitSystem.value === "metric" ? "°C" : "°F"
);

const displayTemp = (celsiusValue) => {
  if (unitSystem.value === "metric") return Math.round(celsiusValue);
  return Math.round((celsiusValue * 9) / 5 + 32);
};

const displayWind = (msValue) => {
  if (unitSystem.value === "metric") {
    return Math.round(msValue * 3.6); // km/h
  }
  // mph
  return Math.round(msValue * 2.237);
};

const windUnitLabel = computed(() =>
  unitSystem.value === "metric" ? t("units.kmh") : t("units.mph")
);
</script>
