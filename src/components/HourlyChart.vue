<template>
  <div class="glass p-6" v-if="hourly && hourly.length">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-white">
        {{ $t ? $t("weather.hourly") || "Hourly" : "Hourly" }}
      </h3>
      <div class="text-xs text-white/60" v-if="unitLabel">{{ unitLabel }}</div>
    </div>
    <div class="chart-wrapper">
      <canvas ref="canvasEl"></canvas>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watchEffect, computed, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";

// Optional: gracefully handle absence if i18n not provided
let t = (k) => k;
let locale = ref("en");
try {
  const i18n = useI18n();
  t = i18n.t;
  locale = i18n.locale;
} catch (_) {}

const props = defineProps({
  hourly: { type: Array, default: () => [] },
  timezoneOffset: { type: Number, default: 0 }, // seconds offset from UTC
  // hoursAhead & hoursBehind to control window size (can be tuned later)
  hoursAhead: { type: Number, default: 10 },
  hoursBehind: { type: Number, default: 3 },
});

const canvasEl = ref(null);
let chartInstance = null;
let isRendering = false; // guard against recursive resize/update loops

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
const isDark = ref(
  document.documentElement.classList.contains("dark") || prefersDark.matches
);
prefersDark.addEventListener("change", (e) => {
  if (!document.documentElement.classList.contains("dark")) {
    isDark.value = e.matches;
  }
});

// Observe html class changes (theme toggle) but debounce to avoid rapid rerenders
let classObsTimeout;
const observeClass = new MutationObserver(() => {
  clearTimeout(classObsTimeout);
  classObsTimeout = setTimeout(() => {
    isDark.value =
      document.documentElement.classList.contains("dark") ||
      prefersDark.matches;
  }, 50);
});
observeClass.observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["class"],
});

const unitSystem = ref(localStorage.getItem("weather:units") || "metric");
const unitLabel = computed(() => (unitSystem.value === "metric" ? "°C" : "°F"));
const convertTemp = (c) =>
  unitSystem.value === "metric" ? c : (c * 9) / 5 + 32;

const updateUnits = (e) => {
  unitSystem.value =
    e?.detail || localStorage.getItem("weather:units") || "metric";
  render();
};
window.addEventListener("weather:units-updated", updateUnits);

const buildGradient = (ctx) => {
  const gradient = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
  if (isDark.value) {
    gradient.addColorStop(0, "rgba(59,130,246,0.45)");
    gradient.addColorStop(1, "rgba(59,130,246,0.05)");
  } else {
    gradient.addColorStop(0, "rgba(59,130,246,0.35)");
    gradient.addColorStop(1, "rgba(59,130,246,0.02)");
  }
  return gradient;
};

const render = async () => {
  if (isRendering) return; // prevent re-entry if Chart triggers a resize mid-build
  if (!canvasEl.value || !props.hourly.length) return;
  isRendering = true;
  const { Chart } = await import("chart.js/auto");
  // Determine current target local time in the city's timezone.
  const nowUtcMs = Date.now();
  const cityNowMs = nowUtcMs + props.timezoneOffset * 1000 - new Date().getTimezoneOffset() * 60000; // adjust from local to city time

  // Find the index of the first hour >= city current hour
  let currentIndex = props.hourly.findIndex(
    (h) => h.dt * 1000 >= cityNowMs - 30 * 60 * 1000 // allow half-hour tolerance
  );
  if (currentIndex === -1) currentIndex = 0;

  const start = Math.max(0, currentIndex - props.hoursBehind);
  const end = Math.min(props.hourly.length, currentIndex + props.hoursAhead);
  const windowHours = props.hourly.slice(start, end);

  const labels = windowHours.map((h) => {
    const d = new Date(h.dt * 1000 + (props.timezoneOffset - (new Date().getTimezoneOffset() * 60)) * 1000);
    try {
      return d.toLocaleTimeString(locale.value === "de" ? "de-DE" : "en-US", {
        hour: "2-digit",
      });
    } catch (_) {
      return d.getHours() + ":00";
    }
  });
  const temps = windowHours.map((h) => Math.round(convertTemp(h.temp)));
  if (!chartInstance) {
    const ctx = canvasEl.value.getContext("2d");
    const gradient = buildGradient(ctx);
  chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: t("weather.temperature") || "Temperature",
            data: temps,
            borderColor: isDark.value ? "#60a5fa" : "#2563eb",
            backgroundColor: gradient,
            tension: 0.35,
            fill: true,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: isDark.value ? "#93c5fd" : "#3b82f6",
            pointBorderWidth: 1,
            pointBorderColor: "#fff",
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 3.2, // width / height ratio
        interaction: { intersect: false, mode: "index" },
        animation: { duration: 300 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15,23,42,0.85)",
            titleColor: "#fff",
            bodyColor: "#fff",
            callbacks: {
              label: (ctx) => `${ctx.parsed.y} ${unitLabel.value}`,
            },
          },
        },
        scales: {
          x: {
            ticks: { color: "#ffffffcc", font: { size: 11 } },
            grid: {
              color: isDark.value
                ? "rgba(255,255,255,0.06)"
                : "rgba(0,0,0,0.06)",
            },
          },
          y: {
            ticks: { color: "#ffffffcc", font: { size: 11 } },
            grid: {
              color: isDark.value
                ? "rgba(255,255,255,0.08)"
                : "rgba(0,0,0,0.08)",
            },
          },
        },
      },
    });
  } else {
    // Update existing chart (avoid destroy-create cycle that may cause resize loops)
  chartInstance.data.labels = labels;
  chartInstance.data.datasets[0].data = temps;
    chartInstance.data.datasets[0].borderColor = isDark.value
      ? "#60a5fa"
      : "#2563eb";
    const ctx = chartInstance.ctx;
    chartInstance.data.datasets[0].backgroundColor = buildGradient(ctx);
    chartInstance.update();
  }
  isRendering = false;
};

onMounted(render);

// Single reactive effect: any dependency change triggers update without stacking multiple watchers
watchEffect(() => {
  // dependencies used: props.hourly, isDark.value, locale.value, unitSystem.value
  if (props.hourly && props.hourly.length) {
    render();
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("weather:units-updated", updateUnits);
  observeClass.disconnect();
  if (chartInstance) chartInstance.destroy();
});
</script>

<style scoped>
/* Stabilize chart size: fixed-height wrapper to break resize feedback loop */
.glass {
  position: relative;
}
.chart-wrapper {
  height: 220px;
  position: relative;
  overflow-x: auto;
  overflow-y: hidden;
  /* Provide extra width to encourage scroll when many hours */
  scrollbar-width: thin;
}
canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}
</style>
