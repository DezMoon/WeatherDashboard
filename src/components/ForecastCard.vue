<template>
  <div class="glass p-6">
    <h3 class="text-xl font-bold text-white mb-4 text-center">
      {{ $t("forecast.title") }}
    </h3>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div
        v-for="(day, index) in forecastData"
        :key="index"
        class="bg-white/10 rounded-lg p-4 text-center backdrop-blur-sm hover:bg-white/20 transition-all duration-200"
      >
        <!-- Day -->
        <h4 class="font-semibold text-white mb-2">
          {{ getDayName(day.dt) }}
        </h4>

        <!-- Weather Icon -->
        <div class="text-4xl mb-2">
          {{ getWeatherIcon(day.weather[0].icon) }}
        </div>

        <!-- Temperature Range -->
        <div class="space-y-1">
          <p class="text-lg font-bold text-white">
            {{ Math.round(day.main.temp_max) }}{{ $t("units.celsius") }}
          </p>
          <p class="text-sm text-white/70">
            {{ Math.round(day.main.temp_min) }}{{ $t("units.celsius") }}
          </p>
        </div>

        <!-- Weather Description -->
        <p class="text-xs text-white/80 capitalize mt-2">
          {{ day.weather[0].description }}
        </p>

        <!-- Additional Info -->
        <div class="mt-3 space-y-1 text-xs text-white/70">
          <p>💧 {{ day.main.humidity }}%</p>
          <p>💨 {{ Math.round(day.wind.speed * 3.6) }} {{ $t("units.kmh") }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "vue-i18n";
import weatherService from "../services/weatherService";

const { t, locale } = useI18n();

const props = defineProps({
  forecastData: {
    type: Array,
    required: true,
    default: () => [],
  },
});

const getWeatherIcon = (iconCode) => {
  return weatherService.getWeatherIcon(iconCode);
};

const getDayName = (timestamp) => {
  const date = new Date(timestamp * 1000);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  // Check if it's today or tomorrow
  if (date.toDateString() === today.toDateString()) {
    return t("forecast.today");
  } else if (date.toDateString() === tomorrow.toDateString()) {
    return t("forecast.tomorrow");
  }

  // Return day name based on current language
  const options = { weekday: "short" };
  try {
    return date.toLocaleDateString(
      locale.value === "de" ? "de-DE" : "en-US",
      options
    );
  } catch (_) {
    return date.toDateString();
  }
};
</script>
