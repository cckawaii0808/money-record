import { onBeforeUnmount, ref, watch, type Ref } from "vue";

/** 偏好減少動態時直接顯示結果 */
function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 數字滾動動畫：來源值變化時，從目前顯示值以 easeOutCubic 過渡到新值。
 * 首次出現從 0 開始滾動。
 */
export function useCountUp(source: Ref<number | undefined | null>, duration = 900) {
  const display = ref(0);
  let frame = 0;

  function animate(to: number) {
    cancelAnimationFrame(frame);
    if (prefersReducedMotion()) {
      display.value = to;
      return;
    }
    const from = display.value;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      display.value = from + (to - from) * eased;
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  watch(source, (value) => animate(value ?? 0), { immediate: true });
  onBeforeUnmount(() => cancelAnimationFrame(frame));

  return display;
}
