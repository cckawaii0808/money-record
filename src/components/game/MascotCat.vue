<script setup lang="ts">
/**
 * MascotCat — 招財貓「小招」
 * mood：happy / normal / sad / sleepy 決定表情
 * stage：1 小奶貓 → 2 見習（花斑）→ 3 招財貓（金幣）→ 4 大王（皇冠）
 */
import { computed } from "vue";
import type { CatMood, CatStage } from "../../game/engine";

const props = withDefaults(defineProps<{ mood?: CatMood; stage?: CatStage; size?: number; animated?: boolean }>(), {
  mood: "normal", stage: 1, size: 120, animated: true,
});
const ink = "var(--ink)";
const label = computed(() => ({ happy: "開心的貓咪", normal: "貓咪", sad: "有點難過的貓咪", sleepy: "睡著的貓咪" }[props.mood]));
</script>

<template>
  <svg class="mascot" :class="[`mood-${mood}`, { animated }]" :width="size" :height="size" viewBox="0 0 120 120" role="img" :aria-label="label">
    <!-- 影子 -->
    <ellipse cx="60" cy="112" rx="30" ry="5" fill="var(--ink)" opacity=".12" />
    <g class="cat-body">
      <!-- 尾巴 -->
      <path class="cat-tail" d="M86 96 C104 94 106 76 96 70" fill="none" :stroke="ink" stroke-width="9" stroke-linecap="round" />
      <path class="cat-tail" d="M86 96 C104 94 106 76 96 70" fill="none" stroke="#fffaf3" stroke-width="5" stroke-linecap="round" />
      <!-- 身體 -->
      <path d="M34 108 C30 86 38 72 60 72 C82 72 90 86 86 108 Z" fill="#fffaf3" :stroke="ink" stroke-width="3" stroke-linejoin="round" />
      <ellipse v-if="stage >= 2" cx="74" cy="92" rx="9" ry="7" fill="#f6a96b" />
      <!-- 左手（放下，抱金幣） -->
      <ellipse cx="46" cy="100" rx="8" ry="6" fill="#fffaf3" :stroke="ink" stroke-width="3" />
      <g v-if="stage >= 3">
        <ellipse cx="60" cy="96" rx="12" ry="9" fill="var(--butter)" :stroke="ink" stroke-width="3" />
        <text x="60" y="100" text-anchor="middle" font-size="10" font-weight="900" :fill="ink">招</text>
      </g>
      <!-- 項圈與鈴鐺 -->
      <path d="M40 76 Q60 84 80 76" fill="none" stroke="#e8505b" stroke-width="5" stroke-linecap="round" />
      <circle cx="60" cy="83" r="5" fill="var(--butter)" :stroke="ink" stroke-width="2.5" />
      <!-- 右手（招手） -->
      <g class="cat-paw">
        <path d="M82 80 C90 74 92 62 90 56" fill="none" :stroke="ink" stroke-width="13" stroke-linecap="round" />
        <path d="M82 80 C90 74 92 62 90 56" fill="none" stroke="#fffaf3" stroke-width="8" stroke-linecap="round" />
        <circle cx="90" cy="54" r="8" fill="#fffaf3" :stroke="ink" stroke-width="3" />
        <circle cx="90" cy="55" r="2.5" fill="var(--rose)" />
      </g>
    </g>

    <g class="cat-head">
      <!-- 耳朵 -->
      <path d="M30 40 L32 12 L52 26 Z" fill="#fffaf3" :stroke="ink" stroke-width="3" stroke-linejoin="round" />
      <path d="M35 33 L36 19 L46 27 Z" fill="var(--rose)" />
      <path d="M90 40 L88 12 L68 26 Z" fill="#fffaf3" :stroke="ink" stroke-width="3" stroke-linejoin="round" />
      <path d="M85 33 L84 19 L74 27 Z" fill="var(--rose)" />
      <!-- 頭 -->
      <ellipse cx="60" cy="48" rx="34" ry="28" fill="#fffaf3" :stroke="ink" stroke-width="3" />
      <!-- 花斑 -->
      <path v-if="stage >= 2" d="M36 30 C42 22 54 22 56 30 C52 36 42 38 36 30 Z" fill="#f6a96b" />
      <path v-if="stage >= 2" d="M74 24 C82 24 88 30 88 36 C82 36 76 32 74 24 Z" fill="#4a3b35" opacity=".85" />

      <!-- 皇冠 -->
      <g v-if="stage >= 4" class="cat-crown">
        <path d="M46 20 L48 6 L55 14 L60 4 L65 14 L72 6 L74 20 Z" fill="var(--butter)" :stroke="ink" stroke-width="2.5" stroke-linejoin="round" />
        <circle cx="60" cy="14" r="2" fill="#e8505b" />
      </g>

      <!-- 眼睛 -->
      <g class="cat-eyes">
        <template v-if="mood === 'happy'">
          <path d="M40 48 Q46 40 52 48" fill="none" :stroke="ink" stroke-width="3.5" stroke-linecap="round" />
          <path d="M68 48 Q74 40 80 48" fill="none" :stroke="ink" stroke-width="3.5" stroke-linecap="round" />
        </template>
        <template v-else-if="mood === 'sleepy'">
          <path d="M40 47 Q46 52 52 47" fill="none" :stroke="ink" stroke-width="3.5" stroke-linecap="round" />
          <path d="M68 47 Q74 52 80 47" fill="none" :stroke="ink" stroke-width="3.5" stroke-linecap="round" />
        </template>
        <template v-else>
          <g class="cat-blink">
            <ellipse cx="46" cy="46" rx="5" ry="6" :fill="ink" />
            <ellipse cx="74" cy="46" rx="5" ry="6" :fill="ink" />
            <circle cx="48" cy="43.5" r="1.8" fill="#fff" />
            <circle cx="76" cy="43.5" r="1.8" fill="#fff" />
          </g>
          <template v-if="mood === 'sad'">
            <path d="M39 36 L50 39" :stroke="ink" stroke-width="2.5" stroke-linecap="round" />
            <path d="M81 36 L70 39" :stroke="ink" stroke-width="2.5" stroke-linecap="round" />
            <path class="cat-tear" d="M41 53 Q38 59 41 61 Q44 59 41 53 Z" fill="var(--sky)" :stroke="ink" stroke-width="1.2" />
          </template>
        </template>
      </g>
      <!-- 腮紅 -->
      <ellipse cx="36" cy="57" rx="6" ry="3.5" fill="var(--rose)" opacity=".7" />
      <ellipse cx="84" cy="57" rx="6" ry="3.5" fill="var(--rose)" opacity=".7" />
      <!-- 鼻子與嘴 -->
      <path d="M57 52 L63 52 L60 55 Z" fill="var(--rose)" :stroke="ink" stroke-width="1.5" stroke-linejoin="round" />
      <path v-if="mood === 'sad'" d="M54 62 Q60 57 66 62" fill="none" :stroke="ink" stroke-width="2.5" stroke-linecap="round" />
      <path v-else-if="mood === 'happy'" d="M53 57 Q56 66 60 58 Q64 66 67 57" fill="var(--rose)" :stroke="ink" stroke-width="2.5" stroke-linejoin="round" />
      <path v-else d="M53 57 Q56 62 60 57 Q64 62 67 57" fill="none" :stroke="ink" stroke-width="2.5" stroke-linecap="round" />
      <!-- 鬍鬚 -->
      <g :stroke="ink" stroke-width="1.8" stroke-linecap="round" opacity=".7">
        <path d="M22 52 L33 54" /><path d="M22 60 L33 58" />
        <path d="M98 52 L87 54" /><path d="M98 60 L87 58" />
      </g>
    </g>

    <!-- 睡覺 ZZZ -->
    <g v-if="mood === 'sleepy'" class="cat-zzz" :fill="ink" font-weight="900">
      <text x="92" y="22" font-size="12">z</text>
      <text x="100" y="12" font-size="9">z</text>
    </g>
    <!-- 開心星星 -->
    <g v-if="mood === 'happy'" class="cat-sparkle" fill="var(--butter)" :stroke="ink" stroke-width="1.5">
      <path d="M14 20 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" />
      <path d="M104 30 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" />
    </g>
  </svg>
</template>

<style scoped>
.mascot { overflow: visible; display: block; }
.animated .cat-body, .animated .cat-head { animation: cat-bob 2.6s ease-in-out infinite; transform-origin: 60px 110px; }
.animated .cat-head { animation-delay: .08s; }
.animated .cat-paw { animation: cat-wave 1.4s ease-in-out infinite; transform-origin: 82px 80px; transform-box: view-box; }
.animated .cat-tail { animation: cat-tail 2s ease-in-out infinite; transform-origin: 86px 96px; transform-box: view-box; }
.animated .cat-blink { animation: cat-blink 4.5s infinite; transform-origin: 60px 46px; transform-box: view-box; }
.animated .cat-zzz { animation: cat-zzz 2.4s ease-in-out infinite; }
.animated .cat-sparkle { animation: cat-sparkle 1.6s ease-in-out infinite; transform-origin: 60px 30px; transform-box: view-box; }
.animated .cat-tear { animation: cat-tear 2s ease-in infinite; }
.mood-sleepy.animated .cat-paw { animation: none; }
.mood-sleepy.animated .cat-body, .mood-sleepy.animated .cat-head { animation-duration: 4s; }
.mood-happy.animated .cat-body, .mood-happy.animated .cat-head { animation: cat-hop 1s ease-in-out infinite; }
@keyframes cat-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px) scaleY(1.01); } }
@keyframes cat-hop { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-6px); } 60% { transform: translateY(-6px); } }
@keyframes cat-wave { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-18deg); } }
@keyframes cat-tail { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(10deg); } }
@keyframes cat-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
@keyframes cat-zzz { 0% { opacity: 0; transform: translate(0, 4px); } 50% { opacity: 1; } 100% { opacity: 0; transform: translate(4px, -6px); } }
@keyframes cat-sparkle { 0%, 100% { opacity: .4; transform: scale(.9); } 50% { opacity: 1; transform: scale(1.1); } }
@keyframes cat-tear { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(8px); opacity: 0; } }
</style>
