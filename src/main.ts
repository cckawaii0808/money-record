import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import { router } from "./router";
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura";
import { definePreset } from "@primevue/themes";
import ToastService from "primevue/toastservice";
import ConfirmationService from "primevue/confirmationservice";

// Tailwind CSS v4 + PrimeUI plugin（優先載入）
import "./styles/tailwind.css";
// PrimeVue icons
import "primeicons/primeicons.css";
// 應用程式 CSS 變數與全域樣式
import "./styles/variables.css";
import "./styles/global.css";


// 招財喵主題：蜜桃橘主色 + 大圓角
const CutePreset = definePreset(Aura, {
  primitive: {
    borderRadius: { none: "0", xs: "6px", sm: "10px", md: "14px", lg: "18px", xl: "24px" },
  },
  semantic: {
    primary: {
      50: "#fff6ef", 100: "#ffe9d8", 200: "#ffd0ad", 300: "#ffb27c", 400: "#f8964f",
      500: "#f0803c", 600: "#dd6a26", 700: "#b8531c", 800: "#93431b", 900: "#773919", 950: "#401b0a",
    },
  },
});

const app = createApp(App);
const pinia = createPinia();

app
  .use(pinia)
  .use(router)
  .use(PrimeVue, {
    theme: {
      preset: CutePreset,
      options: {
        // 根據 data-theme 屬性切換深色/淺色模式
        darkModeSelector: '[data-theme="dark"]',
        cssLayer: false
      }
    }
  })
  .use(ToastService)
  .use(ConfirmationService)

app.mount("#app");
