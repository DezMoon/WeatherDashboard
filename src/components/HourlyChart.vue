<template>
  <div class="glass p-6" v-if="hourly && hourly.length">
    <h3 class="text-lg font-semibold text-white mb-4">Hourly</h3>
    <canvas ref="canvasEl" height="120"></canvas>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from "vue";

const props = defineProps({
  hourly: { type: Array, default: () => [] },
});

const canvasEl = ref(null);
let chartInstance = null;

const render = async () => {
  if (!canvasEl.value || !props.hourly.length) return;
  // Lazy import Chart.js to reduce initial bundle
  const { Chart } = await import("chart.js/auto");
  const labels = props.hourly
    .slice(0, 12)
    .map((h) => new Date(h.dt * 1000).getHours() + ":00");
  const temps = props.hourly.slice(0, 12).map((h) => h.temp);
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(canvasEl.value.getContext("2d"), {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Temp °C",
          data: temps,
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59,130,246,0.15)",
          tension: 0.35,
          fill: true,
          pointRadius: 2,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#fff" } },
        y: { ticks: { color: "#fff" } },
      },
    },
  });
};

onMounted(render);
watch(() => props.hourly, render);
</script>

<style scoped></style>
