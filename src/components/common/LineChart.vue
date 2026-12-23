<script setup lang="ts">
/** Chart.js 包裝：支援 line / bar 與自訂 plugin（不放入響應式代理） */
import { onMounted, onBeforeUnmount, ref, watch } from "vue";
import Chart from "chart.js/auto";
import type { ChartData, ChartOptions, ChartType, Plugin } from "chart.js";

const props = defineProps<{
  type?: "line" | "bar";
  data: ChartData<any>;
  options: ChartOptions<any>;
  plugins?: Plugin<any>[];
  canvasProps?: Record<string, unknown>;
  label?: string;
}>();
const canvas = ref<HTMLCanvasElement | null>(null);
let chart: Chart<ChartType> | undefined;
function renderChart() {
  if (!canvas.value) return;
  chart?.destroy();
  chart = new Chart(canvas.value, { type: props.type ?? "line", data: props.data, options: { ...props.options, animation: false }, plugins: props.plugins ?? [] });
}
onMounted(renderChart);
watch([() => props.data, () => props.options, () => props.type], renderChart, { flush: "post" });
onBeforeUnmount(() => { chart?.destroy(); chart = undefined; });
</script>

<template>
  <div class="line-chart"><canvas ref="canvas" role="img" :aria-label="label ?? '資產水位折線圖'" v-bind="canvasProps" /></div>
</template>

<style scoped>
.line-chart { position: relative; min-width: 0; height: 100%; width: 100%; }
</style>
