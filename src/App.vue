<script setup lang="ts">
import { computed, ref, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import Toast from "primevue/toast";
import ConfirmDialog from "primevue/confirmdialog";
import Popover from "primevue/popover";
import { useAuth } from "./composables/useAuth";
import MascotCat from "./components/game/MascotCat.vue";
import XpBar from "./components/game/XpBar.vue";
import { useAchievementSync, useGameState } from "./game/useGameState";
import { useBackupExport } from "./composables/useBackupExport";

const router = useRouter();
const route = useRoute();
const { user, initAuth, logout } = useAuth();
onMounted(initAuth);
const showNav = computed(() => route.meta.requiresAuth === true);
const displayName = computed(() => user.value?.displayName || user.value?.email || "我的工作台");
const profileMenu = ref();
const isDark = ref(document.documentElement.getAttribute("data-theme") === "dark");
function toggleTheme() {
  isDark.value = !isDark.value;
  document.documentElement.setAttribute("data-theme", isDark.value ? "dark" : "light");
}
async function handleLogout() {
  profileMenu.value?.hide();
  await logout();
  await router.push("/login");
}
const { state: game, catName } = useGameState();
// 徽章達成 → 寫入後端並通知（全域只掛一次）
useAchievementSync();
const { exporting, exportBackup } = useBackupExport();
async function handleExport() {
  profileMenu.value?.hide();
  await exportBackup();
}
// 遊戲化名稱，aria-label 保留原功能名稱
const navItems = [
  { path: "/dashboard", emoji: "🏠", label: "小窩", full: "小窩・資產總覽" },
  { path: "/records", emoji: "🥫", label: "罐罐倉庫", full: "罐罐倉庫・每月記錄" },
  { path: "/investments", emoji: "🌿", label: "貓薄荷田", full: "貓薄荷田・投資組合" },
  { path: "/leaderboard", emoji: "🏆", label: "運動會", full: "貓咪運動會・排行榜" },
  { path: "/achievements", emoji: "🎖️", label: "徽章", full: "成就徽章牆" },
];
</script>

<template>
  <div class="app-shell">
    <Toast position="bottom-right" :pt="{ root: { class: 'app-toast' } }" />
    <ConfirmDialog />
    <template v-if="showNav">
      <header class="app-topbar">
        <div class="app-topbar__inner">
          <RouterLink to="/dashboard" class="app-brand" aria-label="Money Record 資產總覽">
            <span class="app-brand__mark"><MascotCat :mood="game.mood" :stage="game.level.stage" :size="40" :animated="false" /></span>
            <span>Money<span class="app-brand__secondary"> Record</span></span>
          </RouterLink>
          <nav class="app-navigation" aria-label="主要選單">
            <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" :class="{ active: route.path === item.path }" :aria-label="item.full" :title="item.full">
              <span class="nav-emoji" aria-hidden="true">{{ item.emoji }}</span><span class="nav-label">{{ item.label }}</span>
            </RouterLink>
          </nav>
          <div class="app-user-actions">
            <RouterLink to="/achievements" class="level-chip" :aria-label="`${catName} 等級 ${game.level.level}，經驗值 ${game.xp}`">
              <span class="level-chip__lv">Lv.{{ game.level.level }}</span>
              <XpBar :progress="game.level.progress" compact class="level-chip__bar" />
            </RouterLink>
            <button class="icon-control" :aria-label="isDark ? '切換淺色模式' : '切換深色模式'" @click="toggleTheme"><i :class="isDark ? 'pi pi-sun' : 'pi pi-moon'" /></button>
            <button class="profile-control" aria-label="開啟使用者選單" @click="profileMenu.toggle($event)">
              <img v-if="user?.photoURL" :src="user.photoURL" :alt="displayName" referrerpolicy="no-referrer" />
              <span v-else class="profile-initial">{{ displayName.charAt(0) }}</span>
              <span class="profile-name">{{ displayName }}</span><i class="pi pi-angle-down" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <Popover ref="profileMenu">
        <div class="profile-menu">
          <strong>{{ displayName }}</strong><span class="muted-label">{{ user?.email }}</span>
          <button @click="toggleTheme"><i :class="isDark ? 'pi pi-sun' : 'pi pi-moon'" />{{ isDark ? '淺色模式' : '深色模式' }}</button>
          <button :disabled="exporting" @click="handleExport"><i :class="exporting ? 'pi pi-spin pi-spinner' : 'pi pi-file-excel'" />Excel 備份</button>
          <button @click="handleLogout"><i class="pi pi-sign-out" />登出</button>
        </div>
      </Popover>
    </template>
    <main><RouterView /></main>
  </div>
</template>

<style>
.level-chip { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px 6px 6px; border: var(--outline); border-radius: 999px; background: var(--surface-elev); text-decoration: none; color: var(--text-main); box-shadow: 0 2px 0 var(--ink); }
.level-chip__lv { padding: 2px 8px; border-radius: 999px; background: var(--primary); color: #fff; font-weight: 900; font-size: 13px; }
.level-chip__bar { width: 70px; }
@media (max-width: 640px) { .level-chip { padding: 4px 8px 4px 4px; } .level-chip__bar { width: 40px; } }
</style>
