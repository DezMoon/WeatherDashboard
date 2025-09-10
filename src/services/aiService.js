// Placeholder AI service abstraction.
// Later you can integrate OpenAI, Azure OpenAI, or other LLM providers.
// keep functions async and return deterministic fallback for now.

export async function getWeatherNarrative(data, locale = "en") {
  if (!data) return "";
  // Simple heuristic narrative until real AI integration.
  const temp = Math.round(data.main?.temp ?? data.temp ?? 0);
  const desc = data.weather?.[0]?.description || "weather";
  const wind = Math.round((data.wind?.speed || data.wind_speed || 0) * 3.6);
  const humidity = data.main?.humidity ?? data.humidity;
  const baseEn = `Currently ${temp}°C with ${desc}. Wind ${wind} km/h, humidity ${humidity}%.`;
  const baseDe = `Aktuell ${temp}°C und ${desc}. Wind ${wind} km/h, Luftfeuchtigkeit ${humidity}%.`;
  return locale === "de" ? baseDe : baseEn;
}
