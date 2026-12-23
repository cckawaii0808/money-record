<script setup lang="ts">
/** PageHeader — 可愛風頁首：表情符號徽章 + 遊戲化標題 + 原功能名稱副標 */
defineProps<{ title: string; subtitle?: string; emoji?: string; isDesktop?: boolean; slotName?: string }>();
</script>

<template>
  <header class="page-intro workspace-header">
    <div class="workspace-header__copy">
      <span v-if="emoji" class="header-emoji" aria-hidden="true">{{ emoji }}</span>
      <div><h1>{{ title }}</h1><p v-if="subtitle" class="muted-label">{{ subtitle }}</p></div>
    </div>
    <div class="workspace-header__controls"><slot /><slot name="extra" /></div>
  </header>
</template>

<style scoped>
.workspace-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
.workspace-header__copy { display: flex; align-items: center; gap: 12px; min-width: 0; }
.header-emoji { width: 52px; height: 52px; flex-shrink: 0; display: grid; place-items: center; font-size: 28px; background: var(--butter); border: var(--outline); border-radius: 18px; box-shadow: var(--shadow-hard-sm); transform: rotate(-4deg); transition: transform .3s cubic-bezier(.34,1.56,.64,1); }
.workspace-header__copy:hover .header-emoji { transform: rotate(6deg) scale(1.06); }
.workspace-header__copy h1 { font-size: 28px; font-weight: 900; letter-spacing: .01em; }
.workspace-header__copy p { margin: 2px 0 0; font-size: 13px; font-weight: 700; }
.workspace-header__controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
@media (max-width: 640px) {
  .header-emoji { width: 44px; height: 44px; font-size: 24px; border-radius: 14px; }
  .workspace-header__copy h1 { font-size: 23px; }
  .workspace-header__controls { width: 100%; justify-content: space-between; }
}
</style>
