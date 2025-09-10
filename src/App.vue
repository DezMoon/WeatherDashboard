<template>
  <div id="app" class="min-h-screen">
    <header class="container mx-auto px-4 py-6">
      <div class="flex justify-between items-center glass p-4">
        <h1 class="text-2xl font-bold text-white flex items-center">
          🌍 {{ $t("title") }}
        </h1>

        <!-- Language Toggle -->
        <div class="flex space-x-2">
          <button
            @click="toggleLanguage('en')"
            :class="[
              'px-3 py-1 rounded text-sm font-medium transition-colors',
              $i18n.locale === 'en'
                ? 'bg-white text-blue-600'
                : 'text-white hover:bg-white/20',
            ]"
          >
            EN
          </button>
          <button
            @click="toggleLanguage('de')"
            :class="[
              'px-3 py-1 rounded text-sm font-medium transition-colors',
              $i18n.locale === 'de'
                ? 'bg-white text-blue-600'
                : 'text-white hover:bg-white/20',
            ]"
          >
            DE
          </button>
        </div>
      </div>
    </header>

    <main class="container mx-auto px-4 pb-8">
      <router-view />
    </main>

    <!-- Footer -->
    <footer class="container mx-auto px-4 py-4">
      <div class="text-center text-white/70 text-sm">
        <p>{{ $t("title") }} - Vue.js Demo Project</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { useI18n } from "vue-i18n";

const { locale } = useI18n();

const toggleLanguage = (lang) => {
  locale.value = lang;
  localStorage.setItem("weather-app-locale", lang);
};

// Load saved language preference
const savedLocale = localStorage.getItem("weather-app-locale");
if (savedLocale) {
  locale.value = savedLocale;
}
</script>

<style scoped>
/* Component specific styles can go here if needed */
</style>
