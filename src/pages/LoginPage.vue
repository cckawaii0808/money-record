<script setup lang="ts">
/**
 * LoginPage — 登入頁面
 * 使用原生 scoped CSS 確保樣式在生產環境正確套用，避免 Tailwind arbitrary values 可能的問題
 */
import { ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useAuth } from "../composables/useAuth";
import MascotCat from "../components/game/MascotCat.vue";

const router = useRouter();
const { loginWithGoogle, user } = useAuth();
const loading = ref(false);
const errorMsg = ref("");

watch(user, (newUser) => {
  if (newUser) router.push("/dashboard");
});

async function handleLogin() {
  /* 防止重複點擊 */
  if (loading.value) return;
  loading.value = true;
  errorMsg.value = "";
  try {
    await loginWithGoogle();
  } catch (error: any) {
    errorMsg.value = "登入失敗：" + (error.message ?? "請稍後再試");
    loading.value = false;
  }
}
</script>

<template>
  <main class="login-bg">
    <section class="workspace-panel login-card" aria-labelledby="login-heading">
      <!-- 招財貓吉祥物 -->
      <div class="login-cat"><MascotCat mood="happy" :stage="3" :size="150" /></div>
      <p class="login-eyebrow">🐾 一起養一隻會存錢的貓</p>
      <h1 id="login-heading" class="login-title">招財喵記帳</h1>
      <p class="login-subtitle">每個月把帳戶餘額餵給小招，<br />存糧越多，牠就長得越大！</p>
      <div class="login-features" aria-label="功能">
        <span><b aria-hidden="true">🥫</b>每月餵食</span>
        <span><b aria-hidden="true">🌿</b>投資種田</span>
        <span><b aria-hidden="true">🎖️</b>成就徽章</span>
      </div>
      <!-- 錯誤訊息提示框 -->
      <div v-if="errorMsg" class="login-error" role="alert">
        {{ errorMsg }}
      </div>

      <!-- Google 登入按鈕 -->
      <button
        class="login-btn"
        type="button"
        aria-label="使用 Google 帳號登入招財喵記帳"
        :aria-busy="loading"
        :class="{ 'login-btn--loading': loading }"
        :disabled="loading"
        @click="handleLogin"
      >
        <!-- Google Logo SVG -->
        <svg
          v-if="!loading"
          viewBox="0 0 48 48"
          width="20"
          height="20"
          class="login-btn-icon"
          aria-hidden="true"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        <!-- 載入中旋轉圖示 -->
        <i v-else class="pi pi-spin pi-spinner login-btn-icon" aria-hidden="true" />
        <span aria-live="polite">{{ loading ? '登入中…' : '使用 Google 帳號登入' }}</span>
      </button>

      <!-- 版權 -->
      <p class="login-footer">© {{ new Date().getFullYear() }} 招財喵記帳 · MoneyRecord</p>
    </section>
  </main>
</template>

<style scoped>
.login-bg { min-height: 100dvh; display: flex; align-items: center; justify-content: center; padding: 20px; background: radial-gradient(circle at 20% 15%, var(--peach-soft), transparent 40%), radial-gradient(circle at 85% 80%, var(--mint-soft), transparent 45%), var(--app-bg-pattern), var(--app-bg); }
.login-card { width: 100%; max-width: 420px; margin-top: 70px; padding: 28px 32px 24px; text-align: center; position: relative; }
.login-cat { display: flex; justify-content: center; margin: -86px 0 4px; }
.login-cat :deep(svg) { filter: drop-shadow(0 4px 0 rgba(0,0,0,.08)); }
.login-eyebrow { margin: 0 0 6px; font-size: 13px; font-weight: 800; color: var(--primary); }
.login-title { margin: 0 0 8px; font-size: 32px; font-weight: 900; color: var(--text-main); }
.login-subtitle { margin: 0 0 18px; font-size: 15px; font-weight: 700; color: var(--text-sub); line-height: 1.7; }
.login-features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 22px; font-size: 12px; font-weight: 800; }
.login-features span { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 4px; border: 2px solid var(--ink); border-radius: 16px; background: var(--butter-soft); }
.login-features span:nth-child(2) { background: var(--mint-soft); }
.login-features span:nth-child(3) { background: var(--lilac-soft); }
.login-features b { font-size: 24px; }
.login-error { background: var(--rose-soft); border: 2px solid var(--negative); border-radius: 14px; padding: 10px 14px; font-size: 13px; font-weight: 700; color: var(--negative); margin-bottom: 16px; text-align: left; }
.login-btn { width: 100%; height: 52px; display: flex; align-items: center; justify-content: center; gap: 10px; background: var(--surface-elev); color: var(--text-main); border: var(--outline); border-radius: 999px; font-size: 16px; font-weight: 900; font-family: inherit; cursor: pointer; box-shadow: var(--shadow-hard); transition: transform .1s, box-shadow .1s, background .2s; }
.login-btn:hover:not(:disabled) { background: var(--butter-soft); }
.login-btn:active:not(:disabled) { transform: translateY(4px); box-shadow: none; }
.login-btn:focus-visible { outline: 3px solid var(--primary); outline-offset: 3px; }
.login-btn--loading, .login-btn:disabled { opacity: .7; cursor: not-allowed; }
.login-btn-icon { flex-shrink: 0; }
.login-footer { margin: 20px 0 0; font-size: 12px; color: var(--text-sub); }
@media (max-width: 400px) { .login-card { padding: 24px 18px 20px; } .login-title { font-size: 28px; } }
</style>
