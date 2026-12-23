<script setup lang="ts">
/** JournalDialog — 月記編輯：心情、事件標籤、一句話（最多 500 字） */
import { computed, ref, watch } from "vue";
import Dialog from "primevue/dialog";
import Button from "primevue/button";
import { useToast } from "primevue/usetoast";
import { useAssetManagerStore } from "../../stores";
import { JOURNAL_MOODS, JOURNAL_TAGS } from "../../game/engine";
import type { JournalMood, JournalTag } from "../../services/gameApi";

const props = defineProps<{ visible: boolean; month: string }>();
const emit = defineEmits<{ "update:visible": [value: boolean] }>();
const store = useAssetManagerStore();
const toast = useToast();

const mood = ref<JournalMood>("normal");
const tags = ref<JournalTag[]>([]);
const note = ref("");
const saving = ref(false);
const existing = computed(() => store.journalByMonth.get(props.month) ?? null);

watch(() => [props.visible, props.month] as const, ([visible]) => {
  if (!visible) return;
  mood.value = existing.value?.mood ?? "normal";
  tags.value = [...(existing.value?.tags ?? [])];
  note.value = existing.value?.note ?? "";
}, { immediate: true });

function toggleTag(tag: JournalTag) {
  tags.value = tags.value.includes(tag) ? tags.value.filter((t) => t !== tag) : [...tags.value, tag];
}

async function save() {
  saving.value = true;
  const result = await store.saveMonthJournal(props.month, { mood: mood.value, tags: tags.value, note: note.value.trim() });
  saving.value = false;
  toast.add({ severity: result.type, summary: result.type === "success" ? `📔 ${result.message}` : result.message, life: 2500 });
  if (result.type === "success") emit("update:visible", false);
}

async function remove() {
  if (!window.confirm(`確定刪除 ${props.month} 的月記？`)) return;
  saving.value = true;
  const result = await store.removeMonthJournal(props.month);
  saving.value = false;
  toast.add({ severity: result.type, summary: result.message, life: 2500 });
  if (result.type === "success") emit("update:visible", false);
}
</script>

<template>
  <Dialog :visible="visible" modal :draggable="false" :header="`📔 ${month} 月記`" style="width: min(520px, 94vw)" @update:visible="emit('update:visible', $event)">
    <div class="journal-form">
      <fieldset>
        <legend>這個月的心情</legend>
        <div class="mood-row" role="radiogroup" aria-label="心情">
          <button v-for="m in JOURNAL_MOODS" :key="m.value" type="button" role="radio" class="mood" :class="{ active: mood === m.value }" :aria-checked="mood === m.value" @click="mood = m.value">
            <span aria-hidden="true">{{ m.emoji }}</span>{{ m.label }}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>發生了什麼事？<small>（可複選，影響小招的反應）</small></legend>
        <div class="tag-row">
          <button v-for="t in JOURNAL_TAGS" :key="t.value" type="button" class="tag" :class="{ active: tags.includes(t.value) }" :aria-pressed="tags.includes(t.value)" @click="toggleTag(t.value)">
            {{ t.emoji }} {{ t.label }}
          </button>
        </div>
      </fieldset>
      <label class="note-field">
        <span>一句話記下這個月 <small>{{ note.length }} / 500</small></span>
        <textarea v-model="note" maxlength="500" rows="4" placeholder="例如：去日本玩了五天，花比較多但很值得！" />
      </label>
    </div>
    <template #footer>
      <Button v-if="existing" label="刪除" icon="pi pi-trash" severity="danger" text :disabled="saving" @click="remove" />
      <Button label="取消" severity="secondary" :disabled="saving" @click="emit('update:visible', false)" />
      <Button label="儲存月記" icon="pi pi-check" :loading="saving" @click="save" />
    </template>
  </Dialog>
</template>

<style scoped>
.journal-form { display: flex; flex-direction: column; gap: 16px; }
fieldset { border: 0; margin: 0; padding: 0; }
legend, .note-field > span { display: flex; justify-content: space-between; width: 100%; font-weight: 800; font-size: 14px; margin-bottom: 8px; }
legend small, .note-field small { color: var(--text-sub); font-weight: 600; }
.mood-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.mood { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 2px; border: 2px solid var(--line-strong); border-radius: 14px; background: var(--surface-elev); color: var(--text-main); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; transition: transform .15s; }
.mood span { font-size: 24px; }
.mood:hover { transform: translateY(-2px); }
.mood.active { border-color: var(--ink); background: var(--butter); color: #4a3b35; box-shadow: 0 2px 0 var(--ink); }
.tag-row { display: flex; flex-wrap: wrap; gap: 6px; }
.tag { padding: 6px 12px; border: 2px solid var(--line-strong); border-radius: 999px; background: var(--surface-elev); color: var(--text-main); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.tag.active { border-color: var(--ink); background: var(--mint-soft); box-shadow: 0 2px 0 var(--ink); }
.note-field { display: block; }
textarea { width: 100%; padding: 10px 12px; border: var(--outline); border-radius: 14px; background: var(--surface-elev); color: var(--text-main); font: inherit; font-size: 15px; resize: vertical; }
textarea:focus { outline: 3px solid var(--primary-ring); }
</style>
