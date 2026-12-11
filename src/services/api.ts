import type { ChatMessage, ChatSource, JarvisResponse, WeatherData } from "../types/humu";

export async function fetchLiveWeather(params?: {
  lat?: number;
  lon?: number;
  location?: string;
}): Promise<WeatherData> {
  const qs = new URLSearchParams();
  if (typeof params?.lat === "number" && typeof params?.lon === "number") {
    qs.set("lat", String(params.lat));
    qs.set("lon", String(params.lon));
  }
  if (params?.location) {
    qs.set("location", params.location);
  }
  const res = await fetch(`/api/weather?${qs.toString()}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to load live weather.");
  }
  return data as WeatherData;
}

export async function searchWeatherCities(query: string): Promise<
  Array<{ id: number; name: string; label: string; latitude: number; longitude: number }>
> {
  const res = await fetch(`/api/weather/search?q=${encodeURIComponent(query)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "City search failed.");
  }
  return data.results || [];
}

export async function sendChatMessage(payload: {
  message: string;
  imageBase64?: string;
  imageMimeType?: string;
  history?: ChatMessage[];
  userName?: string;
  language?: "auto" | "en" | "bn";
  aiResponseDepth?: "fast" | "balanced" | "deep";
  useSearch?: boolean;
  voiceMode?: boolean;
}): Promise<{ reply: string; sources: ChatSource[] }> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      history: payload.history?.map((m) => ({ role: m.role, text: m.text })),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to contact HUMU AI.");
  }
  return data;
}

export async function sendJarvisCommand(payload: {
  command: string;
  userName?: string;
  notificationPermissionGranted?: boolean;
  weatherSummary?: string;
  ownerFacebookUrl?: string;
  contacts?: Array<{ name: string; phone: string }>;
}): Promise<JarvisResponse> {
  const res = await fetch("/api/jarvis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Jarvis command processing failed.");
  }
  return data as JarvisResponse;
}

export async function fetchProactiveCheckIn(payload: {
  userName?: string;
  language?: "auto" | "en" | "bn";
  localTime?: string;
  weatherSummary?: string;
}): Promise<{ message: string; lang: "bn" | "en" }> {
  const res = await fetch("/api/checkin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Check-in failed.");
  }
  return data;
}

export async function searchInternet(payload: {
  query: string;
  language?: string;
}): Promise<{ answer: string; sources: ChatSource[] }> {
  const res = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Internet search failed.");
  }
  return data;
}

export async function translateText(payload: {
  text: string;
  sourceLang: string;
  targetLang: string;
}): Promise<{
  translatedText: string;
  detectedSourceLanguage: string;
  pronunciationGuide?: string;
  culturalNote?: string;
}> {
  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Translation failed.");
  }
  return data;
}

export async function generateForgeOutput(payload: {
  mode: string;
  prompt: string;
  tone: string;
  language: string;
}): Promise<{ output: string }> {
  const res = await fetch("/api/forge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "AI Forge generation failed.");
  }
  return data;
}

export async function generateSpeechAudio(payload: {
  text: string;
  lang?: "bn" | "en";
  voiceName?: string;
}): Promise<{ audioBase64: string; mimeType: string }> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Speech generation failed.");
  }
  return data;
}

export async function transcribeAudio(payload: {
  audioBase64: string;
  mimeType: string;
  langHint?: string;
}): Promise<{ transcript: string }> {
  const res = await fetch("/api/transcribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Audio transcription failed.");
  }
  return data;
}
