<template>
  <div class="glass p-6" v-if="hourly && hourly.length">
    <div class="flex items-center justify-between mb-4 gap-4">
      <div class="flex items-center gap-3">
        <h3 class="text-lg font-semibold text-white">
          {{ $t ? $t("weather.hourly") || "Hourly" : "Hourly" }}
        </h3>
        <span
          class="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white/70 uppercase tracking-wider"
        >
          {{ windowLabel }}
        </span>
      </div>
      <div class="flex items-center gap-2">
        <div class="text-xs text-white/60" v-if="unitLabel">
          {{ unitLabel }}
        </div>
        <button
          class="nav-btn"
          @click="shiftWindow(-1)"
          :disabled="!canShiftLeft"
          title="Prev hour"
        >
          ◀
        </button>
        <button
          class="nav-btn"
          @click="shiftWindow(1)"
          :disabled="!canShiftRight"
          title="Next hour"
        >
          ▶
        </button>
      </div>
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
  hoursAhead: { type: Number, default: 10 },
  hoursBehind: { type: Number, default: 3 },
  maxBehind: { type: Number, default: 12 },
  maxAhead: { type: Number, default: 36 },
});

// Window offset (positive = move forward in time relative to centered window)
const windowOffset = ref(0);

const shiftWindow = (delta) => {
  windowOffset.value += delta;
  // clamp
  const minOffset = -props.maxBehind + props.hoursBehind; // how far left user can scroll
  const maxOffset = props.maxAhead - props.hoursAhead; // how far right
  if (windowOffset.value < minOffset) windowOffset.value = minOffset;
  if (windowOffset.value > maxOffset) windowOffset.value = maxOffset;
};

const canShiftLeft = computed(
  () => windowOffset.value > -props.maxBehind + props.hoursBehind
);
const canShiftRight = computed(
  () => windowOffset.value < props.maxAhead - props.hoursAhead
);

const windowLabel = computed(() => {
  const total = props.hoursBehind + 1 + props.hoursAhead;
  return total + "H";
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
  if (isRendering) return;
  if (!canvasEl.value || !props.hourly.length) return;
  isRendering = true;
  const { Chart } = await import("chart.js/auto");

  // Determine city-local 'now'
  const nowUtcMs = Date.now();
  const localTzOffsetMs = new Date().getTimezoneOffset() * 60000; // minutes -> ms
  const cityNowMs =
    nowUtcMs + props.timezoneOffset * 1000 + localTzOffsetMs * -1;

  // Nearest current hour index
  let currentIndex = props.hourly.findIndex(
    (h) => h.dt * 1000 >= cityNowMs - 30 * 60 * 1000
  );
  if (currentIndex === -1) currentIndex = 0;

  // Window bounds with user shifting
  let start = Math.max(
    0,
    currentIndex - props.hoursBehind + windowOffset.value
  );
  let end = Math.min(
    props.hourly.length,
    currentIndex + props.hoursAhead + windowOffset.value
  );
  const targetWindowSize = props.hoursBehind + props.hoursAhead + 1;
  if (end - start < targetWindowSize) {
    const needed = targetWindowSize - (end - start);
    start = Math.max(0, start - needed);
  }
  const windowHours = props.hourly.slice(start, end);
  const currentHourIndexInWindow = windowHours.findIndex(
    (h) => h.dt === props.hourly[currentIndex]?.dt
  );

  const labels = windowHours.map((h) => {
    const d = new Date(
      h.dt * 1000 +
        (props.timezoneOffset - new Date().getTimezoneOffset() * 60) * 1000
    );
    try {
      return d.toLocaleTimeString(locale.value === "de" ? "de-DE" : "en-US", {
        hour: "2-digit",
      });
    } catch (_) {
      return d.getHours() + ":00";
    }
  });
  const temps = windowHours.map((h) => Math.round(convertTemp(h.temp)));
  const pops = windowHours.map((h) =>
    h.pop != null ? Math.round(h.pop * 100) : 0
  );

  const ctx = canvasEl.value.getContext("2d");
  const gradient = buildGradient(ctx);

  const nowLinePlugin = {
    id: "nowLine",
    afterDraw(chart) {
      if (currentHourIndexInWindow < 0) return;
      const meta = chart.getDatasetMeta(0);
      const point = meta.data[currentHourIndexInWindow];
      if (!point) return;
      const { ctx } = chart;
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(point.x, chart.chartArea.top);
      ctx.lineTo(point.x, chart.chartArea.bottom);
      ctx.stroke();
      ctx.restore();
    },
  };

  if (!chartInstance) {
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
            yAxisID: "y",
          },
          {
            type: "bar",
            label: t("weather.precip") || "Precip (%)",
            data: pops,
            backgroundColor: "rgba(147,197,253,0.35)",
            borderRadius: 4,
            maxBarThickness: 18,
            yAxisID: "y2",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 3.2,
        interaction: { intersect: false, mode: "index" },
        animation: { duration: 300 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15,23,42,0.85)",
            titleColor: "#fff",
            bodyColor: "#fff",
            callbacks: {
              label: (ctx) => {
                if (ctx.dataset.yAxisID === "y")
                  return `${ctx.parsed.y} ${unitLabel.value}`;
                return `${ctx.parsed.y}%`;
              },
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
          y2: {
            position: "right",
            ticks: {
              color: "#ffffff99",
              callback: (v) => v + "%",
              font: { size: 10 },
            },
            grid: { display: false },
            suggestedMax: 100,
            suggestedMin: 0,
          },
        },
      },
      plugins: [nowLinePlugin],
    });
  } else {
    chartInstance.data.labels = labels;
    chartInstance.data.datasets[0].data = temps;
    chartInstance.data.datasets[1].data = pops;
    chartInstance.data.datasets[0].borderColor = isDark.value
      ? "#60a5fa"
      : "#2563eb";
    chartInstance.data.datasets[0].backgroundColor = buildGradient(
      chartInstance.ctx
    );
    chartInstance.update();
  }
  isRendering = false;
};

onMounted(render);

// Single reactive effect: any dependency change triggers update without stacking multiple watchers
watchEffect(() => {
  // dependencies referenced here so effect triggers: props.hourly, isDark, locale, unitSystem, windowOffset
  void props.hourly.length; // ensure dependency tracking for array length
  void isDark.value;
  void locale.value;
  void unitSystem.value;
  void windowOffset.value;
  if (props.hourly && props.hourly.length) render();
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
