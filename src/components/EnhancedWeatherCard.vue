<template>
  <div class="glass p-6 mt-6">
    <h3 class="text-xl font-bold text-white mb-4 text-center">
      {{ $t("weather.enhancedWeatherDetails") }}
    </h3>

    <div
      v-if="loading"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      aria-busy="true"
    >
      <div
        v-for="n in 4"
        :key="n"
        class="bg-white/10 rounded-lg p-4 backdrop-blur-sm space-y-3 animate-pulse"
      >
        <SkeletonBlock base-class="h-5 w-5 mx-auto rounded" />
        <SkeletonBlock base-class="h-3 w-20 mx-auto" />
        <SkeletonBlock base-class="h-4 w-12 mx-auto" />
        <SkeletonBlock base-class="h-3 w-16 mx-auto" />
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- UV Index -->
      <div
        v-if="weatherData.uvi !== undefined"
        class="bg-white/10 rounded-lg p-4 backdrop-blur-sm"
      >
        <div class="text-center">
          <div class="text-2xl mb-2">☀️</div>
          <p class="text-white/70 text-sm mb-1">{{ $t("weather.uvIndex") }}</p>
          <p class="text-white font-bold text-lg">
            {{ Math.round(weatherData.uvi) }}
          </p>
          <p
            :class="[
              getUVDescription(weatherData.uvi).color,
              'text-xs font-medium',
            ]"
          >
            {{
              $t(
                `uvIndex.${getUVDescription(weatherData.uvi)
                  .level.toLowerCase()
                  .replace(" ", "")}`
              )
            }}
          </p>
        </div>
      </div>

      <!-- Dew Point -->
      <div
        v-if="weatherData.dew_point !== undefined"
        class="bg-white/10 rounded-lg p-4 backdrop-blur-sm"
      >
        <div class="text-center">
          <div class="text-2xl mb-2">💧</div>
          <p class="text-white/70 text-sm mb-1">{{ $t("weather.dewPoint") }}</p>
          <p class="text-white font-bold text-lg">
            {{ Math.round(weatherData.dew_point) }}{{ $t("units.celsius") }}
          </p>
        </div>
      </div>

      <!-- Cloud Cover -->
      <div
        v-if="weatherData.clouds !== undefined"
        class="bg-white/10 rounded-lg p-4 backdrop-blur-sm"
      >
        <div class="text-center">
          <div class="text-2xl mb-2">☁️</div>
          <p class="text-white/70 text-sm mb-1">
            {{ $t("weather.cloudCover") }}
          </p>
          <p class="text-white font-bold text-lg">
            {{ weatherData.clouds.all || weatherData.clouds }}%
          </p>
        </div>
      </div>

      <!-- Wind Gust -->
      <div
        v-if="weatherData.wind_gust !== undefined"
        class="bg-white/10 rounded-lg p-4 backdrop-blur-sm"
      >
        <div class="text-center">
          <div class="text-2xl mb-2">💨</div>
          <p class="text-white/70 text-sm mb-1">{{ $t("weather.windGust") }}</p>
          <p class="text-white font-bold text-lg">
            {{ Math.round(weatherData.wind_gust * 3.6) }} {{ $t("units.kmh") }}
          </p>
        </div>
      </div>
    </div>

    <!-- Sunrise/Sunset -->
    <div class="mt-4 grid grid-cols-2 gap-4">
      <div
        v-if="weatherData.sunrise"
        class="bg-white/5 rounded-lg p-4 text-center"
      >
        <div class="text-2xl mb-2">🌅</div>
        <p class="text-white/70 text-sm mb-1">{{ $t("weather.sunrise") }}</p>
        <p class="text-white font-semibold">
          {{ formatTime(weatherData.sunrise) }}
        </p>
      </div>

      <div
        v-if="weatherData.sunset"
        class="bg-white/5 rounded-lg p-4 text-center"
      >
        <div class="text-2xl mb-2">🌇</div>
        <p class="text-white/70 text-sm mb-1">{{ $t("weather.sunset") }}</p>
        <p class="text-white font-semibold">
          {{ formatTime(weatherData.sunset) }}
        </p>
      </div>
    </div>

    <!-- Weather Alerts (if any) -->
    <div v-if="alerts && alerts.length > 0" class="mt-4">
      <h4 class="text-lg font-semibold text-white mb-3 flex items-center">
        ⚠️ {{ $t("weather.weatherAlerts") }}
      </h4>
      <div class="space-y-2">
        <div
          v-for="(alert, index) in alerts"
          :key="index"
          class="bg-red-500/20 border border-red-400/30 rounded-lg p-3"
        >
          <h5 class="font-semibold text-red-200 mb-1">{{ alert.event }}</h5>
          <p class="text-red-100/80 text-sm">{{ alert.description }}</p>
          <p class="text-red-100/60 text-xs mt-2">
            From: {{ formatDateTime(alert.start) }} - To:
            {{ formatDateTime(alert.end) }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "vue-i18n";
import weatherService from "../services/weatherService";
import { computed } from "vue";
import SkeletonBlock from "./SkeletonBlock.vue";

const { t, locale } = useI18n();

const props = defineProps({
  weatherData: {
    type: Object,
    required: true,
  },
  alerts: {
    type: Array,
    default: () => [],
  },
});

const getUVDescription = (uvIndex) =>
  weatherService.getUVIndexDescription(uvIndex);

const loading = computed(
  () => !props.weatherData || Object.keys(props.weatherData).length === 0
);

const formatTime = (timestamp) => {
  const d = new Date(timestamp * 1000);
  const loc = locale.value === "de" ? "de-DE" : "en-US";
  try {
    return d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
  } catch (_) {
    return (
      d.getHours().toString().padStart(2, "0") +
      ":" +
      d.getMinutes().toString().padStart(2, "0")
    );
  }
};

const formatDateTime = (timestamp) => {
  const d = new Date(timestamp * 1000);
  const loc = locale.value === "de" ? "de-DE" : "en-US";
  try {
    return d.toLocaleString(loc, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (_) {
    return d.toISOString();
  }
};
</script>
