import { createApp } from "vue";
import { createI18n } from "vue-i18n";
import App from "./App.vue";
import router from "./router";
import "./style.css";

// Import language files
import en from "./locales/en.json";
import de from "./locales/de.json";

// Restore saved locale (defaults to en)
const storedLocale = localStorage.getItem("weather-app-locale") || "en";

// Create i18n instance
const i18n = createI18n({
  legacy: false,
  locale: storedLocale,
  fallbackLocale: "en",
  messages: { en, de },
});

const app = createApp(App);
app.use(router);
app.use(i18n);
app.mount("#app");
