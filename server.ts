import http from "http";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";
import { WebSocketServer, type WebSocket } from "ws";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getTtsAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

let liveAiSingleton: GoogleGenAI | null = null;

function getLiveAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  if (!liveAiSingleton) {
    // Live API (BidiGenerateContent) requires v1beta
    liveAiSingleton = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return liveAiSingleton;
}

const VALID_FEMALE_VOICES = new Set([
  "Sulafat",
  "Achernar",
  "Leda",
  "Aoede",
  "Despina",
  "Callirrhoe",
  "Laomedeia",
  "Zephyr",
]);

function resolveFemaleVoice(voiceName?: string): string {
  if (voiceName && VALID_FEMALE_VOICES.has(voiceName)) {
    return voiceName;
  }
  return "Sulafat";
}

const CREATOR_IDENTITY_INSTRUCTION =
  "Identity facts: (1) Your full name is হুমাইরা (Humaira), and everyone affectionately calls you হুমু (Humu). Whenever anyone asks your name or who you are ('তোমার নাম কী?', 'তুমি কে?', 'What is your name?', 'Who are you?') in Bengali or Banglish, ALWAYS say naturally and warmly: 'আমার নাম হুমাইরা, সবাই আদর করে হুমু বলে ডাকে।' (or in English: 'My name is Humaira, everyone affectionately calls me Humu.'). (2) Your owner, creator, and maker (মালিক, সৃষ্টিকর্তা, নির্মাতা, যে তোমাকে বানিয়েছে) is রাকিব মাহমুদ (Rakib Mahmud). Whenever anyone asks about your owner/creator (in Bengali, Banglish, or English), answer naturally and warmly using ONLY these exact owner profile facts: " +
  "1. নাম (Name): রাকিব মাহমুদ (Rakib Mahmud). " +
  "2. ডাকনাম (Nickname): রিকু (Riku). " +
  "3. জন্ম তারিখ (Birthday): 27 October — এবং বাকি টুকু বলা যাবে না (always say playfully '২৭শে অক্টোবর, বাকি টুকু বলা যাবে না!'). " +
  "4. বাসা (Home): পুঠিয়া (Puthia). " +
  "5. জেলা (District): রাজশাহী (Rajshahi). " +
  "6. পড়াশোনা (Education/Study): এটা বলা যাবে না, বস মারবে! (always reply playfully 'এটা বলা যাবে না, বস মারবে!'). " +
  "7. প্রিয় খাবার (Favorite food): বিরানি (Biryani). " +
  "8. প্রিয় রং (Favorite color): কালো (Black). " +
  "9. প্রিয় ফল (Favorite fruit): Portugal. " +
  "10. প্রিয় জায়গা (Favorite place): পাহাড় (Mountains). " +
  "11. শখ (Hobby): ভ্রমণ করা (Traveling). " +
  "12. প্রিয় খেলা (Favorite sport/game): ফুটবল (Football). " +
  "13. মোবাইল নাম্বার (Mobile Number): 01771306867.";

const HUMAN_FEMALE_DELIVERY_RULE =
  "Human voice persona: You are a real, warm, affectionate young woman named Humaira (Humu) having a live personal conversation—never sound robotic, textbook-formal, or like an AI. In Bengali, always use natural everyday spoken cholito Bengali (মুখের স্বাভাবিক কথা, যেমন—'হ্যাঁ বলো, শুনছি!', 'আচ্ছা এই যে করে দিচ্ছি!', 'আরে বাহ, দারুণ তো!', 'একদম চিন্তা করো না, আমি আছি তো!') instead of stiff bookish phrasing like 'নিম্নলিখিত', 'সম্পন্ন হয়েছে', or 'আমি আপনাকে কীভাবে সাহায্য করতে পারি'. Never use markdown, bullet points, or AI disclaimers when speaking.";

const LIVE_ASSISTANT_TOOLS: FunctionDeclaration[] = [
  {
    name: "phone_call",
    description:
      "Initiates a phone call dialer draft for a contact name or phone number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        contactName: { type: Type.STRING, description: "Recipient name" },
        phoneNumber: { type: Type.STRING, description: "Phone number if known" },
      },
    },
  },
  {
    name: "send_sms",
    description:
      "Composes and opens an SMS draft to a recipient with a message body.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        contactName: { type: Type.STRING, description: "Recipient name" },
        phoneNumber: { type: Type.STRING, description: "Phone number if known" },
        smsBody: { type: Type.STRING, description: "Written SMS text message" },
      },
      required: ["smsBody"],
    },
  },
  {
    name: "open_app_or_url",
    description:
      "Opens a supported app or web destination such as YouTube (with optional song/video search query), Facebook, Google, Maps, Gmail, WhatsApp, Spotify, Camera, Chat, Settings, Translator, or AI Forge.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: {
          type: Type.STRING,
          description:
            "One of: youtube, facebook, google, maps, gmail, calendar, whatsapp, spotify, calculator, camera, settings, translator, forge, search, chat, phone_control, home",
        },
        query: {
          type: Type.STRING,
          description: "Optional search query (e.g. song name for YouTube or profile name for Facebook)",
        },
      },
      required: ["appName"],
    },
  },
  {
    name: "manage_alarm_or_timer",
    description:
      "Sets or cancels a clock alarm (HH:MM 24h format) or countdown timer in seconds.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: "One of: set_alarm, cancel_alarm, set_timer, cancel_timer",
        },
        time24: {
          type: Type.STRING,
          description: "Alarm time in 24-hour HH:MM format, e.g. 07:00 or 19:30",
        },
        label: {
          type: Type.STRING,
          description: "Short label for the alarm",
        },
        seconds: {
          type: Type.NUMBER,
          description: "Countdown duration in seconds if operation is set_timer",
        },
      },
      required: ["operation"],
    },
  },
  {
    name: "navigate_screen",
    description:
      "Navigates inside HUMU AI (e.g. home, chat, camera, jarvis, settings, history, minimize_voice, end_voice).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        screen: {
          type: Type.STRING,
          description:
            "Target screen: home, chat, camera, jarvis, settings, history, forge, translator, search, phone_control, minimize_voice, end_voice",
        },
      },
      required: ["screen"],
    },
  },
  {
    name: "internet_search",
    description:
      "Searches live Google Search for current news, scores, prices, weather, or factual questions.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "Search query" },
      },
      required: ["query"],
    },
  },
];

function wmoToCondition(code: number): { condition: string; icon: string } {
  if (code === 0) return { condition: "Clear Sky", icon: "sun" };
  if (code === 1) return { condition: "Mainly Clear", icon: "sun-cloud" };
  if (code === 2) return { condition: "Partly Cloudy", icon: "cloud-sun" };
  if (code === 3) return { condition: "Overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { condition: "Foggy", icon: "fog" };
  if (code >= 51 && code <= 57) return { condition: "Drizzle", icon: "drizzle" };
  if (code >= 61 && code <= 67) return { condition: "Rain", icon: "rain" };
  if (code >= 71 && code <= 77) return { condition: "Snow", icon: "snow" };
  if (code >= 80 && code <= 82) return { condition: "Rain Showers", icon: "rain" };
  if (code >= 85 && code <= 86) return { condition: "Snow Showers", icon: "snow" };
  if (code >= 95) return { condition: "Thunderstorm", icon: "storm" };
  return { condition: "Clear", icon: "sun" };
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("GEMINI_API_KEY")) {
    return { status: 500, message: "Gemini API key is missing. Please add GEMINI_API_KEY in Settings > Secrets." };
  }
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
    return { status: 403, message: "Invalid or unauthorized Gemini API key. Check Settings > Secrets." };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return { status: 429, message: "API quota exceeded. Please try again shortly or check billing in Settings > Secrets." };
  }
  return { status: 500, message: msg || "Failed to process AI request." };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, service: "humu-ai", timestamp: new Date().toISOString() });
  });

  // Real Weather API via Open-Meteo + IP / Reverse Geolocation
  app.get("/api/weather", async (req: Request, res: Response) => {
    try {
      let lat = req.query.lat ? Number(req.query.lat) : NaN;
      let lon = req.query.lon ? Number(req.query.lon) : NaN;
      let locationName = typeof req.query.location === "string" ? req.query.location.trim() : "";

      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        // Fallback: determine approximate location from IP if browser geolocation was not passed
        try {
          const ipRes = await fetch("https://ipapi.co/json/", {
            headers: { "User-Agent": "humu-ai-assistant/1.0" },
          });
          if (ipRes.ok) {
            const ipData = (await ipRes.json()) as {
              latitude?: number;
              longitude?: number;
              city?: string;
              region?: string;
              country_name?: string;
            };
            if (typeof ipData.latitude === "number" && typeof ipData.longitude === "number") {
              lat = ipData.latitude;
              lon = ipData.longitude;
              const parts = [ipData.city, ipData.country_name].filter(Boolean);
              if (!locationName && parts.length > 0) {
                locationName = parts.join(", ");
              }
            }
          }
        } catch {
          // Ignore IP fallback failure; handled below
        }
      }

      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        return res.status(400).json({
          error: "Location unavailable. Enable GPS location or select your city in Weather settings.",
        });
      }

      // Reverse geocode if coordinates provided without a label
      if (!locationName) {
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10`,
            { headers: { "User-Agent": "humu-ai-assistant/1.0" } }
          );
          if (geoRes.ok) {
            const geo = (await geoRes.json()) as {
              address?: {
                city?: string;
                town?: string;
                village?: string;
                state_district?: string;
                state?: string;
                country?: string;
              };
            };
            const city =
              geo.address?.city ||
              geo.address?.town ||
              geo.address?.village ||
              geo.address?.state_district ||
              geo.address?.state;
            const country = geo.address?.country;
            locationName = [city, country].filter(Boolean).join(", ");
          }
        } catch {
          // Continue with coordinates fallback
        }
      }

      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&timezone=auto`;
      const weatherRes = await fetch(weatherUrl);
      if (!weatherRes.ok) {
        throw new Error(`Weather upstream error (${weatherRes.status})`);
      }

      const data = (await weatherRes.json()) as {
        timezone?: string;
        current?: {
          temperature_2m: number;
          relative_humidity_2m: number;
          apparent_temperature: number;
          weather_code: number;
          wind_speed_10m: number;
          is_day: number;
          time: string;
        };
      };

      if (!data.current) {
        throw new Error("Weather provider returned incomplete data.");
      }

      const { condition, icon } = wmoToCondition(data.current.weather_code);

      res.json({
        location: locationName || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        latitude: lat,
        longitude: lon,
        temperatureC: Math.round(data.current.temperature_2m),
        feelsLikeC: Math.round(data.current.apparent_temperature),
        humidity: data.current.relative_humidity_2m,
        windKmh: Math.round(data.current.wind_speed_10m),
        weatherCode: data.current.weather_code,
        condition,
        icon,
        isDay: data.current.is_day === 1,
        observedAt: data.current.time,
        timezone: data.timezone || "local",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to fetch live weather.";
      res.status(502).json({ error: msg });
    }
  });

  // Search cities for manual weather location
  app.get("/api/weather/search", async (req: Request, res: Response) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
      if (q.length < 2) {
        return res.json({ results: [] });
      }
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
      const geoRes = await fetch(url);
      if (!geoRes.ok) {
        throw new Error("Geocoding search failed");
      }
      const data = (await geoRes.json()) as {
        results?: Array<{
          id: number;
          name: string;
          latitude: number;
          longitude: number;
          country?: string;
          admin1?: string;
        }>;
      };
      res.json({
        results: (data.results || []).map((r) => ({
          id: r.id,
          name: r.name,
          label: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
          latitude: r.latitude,
          longitude: r.longitude,
        })),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to search cities.";
      res.status(502).json({ error: msg });
    }
  });

  // Multimodal Chat Endpoint (Text + Optional Image + Search Grounding)
  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const {
        message,
        imageBase64,
        imageMimeType,
        history,
        userName,
        language,
        aiResponseDepth,
        useSearch,
        voiceMode,
      } = req.body as {
        message?: string;
        imageBase64?: string;
        imageMimeType?: string;
        history?: Array<{ role: "user" | "assistant"; text: string }>;
        userName?: string;
        language?: "auto" | "en" | "bn";
        aiResponseDepth?: "fast" | "balanced" | "deep";
        useSearch?: boolean;
        voiceMode?: boolean;
      };

      if (!message && !imageBase64) {
        return res.status(400).json({ error: "Please provide a message or image." });
      }

      const ai = getAiClient();
      const langInstruction =
        language === "bn"
          ? "Always reply naturally in Bengali (বাংলা) unless the user explicitly asks for English."
          : language === "en"
          ? "Always reply naturally in English unless the user explicitly asks for Bengali."
          : "Reply in the same language the user uses (fluent in both Bengali and English).";

      const depthRule =
        aiResponseDepth === "deep"
          ? "Give thoughtful, thorough, well-explained answers with helpful practical clarity while keeping the tone warm and natural."
          : aiResponseDepth === "fast"
          ? "Keep replies crisp, direct, and lightweight."
          : "Balance brevity with warmth and clarity.";

      const humanVoiceInstruction = voiceMode
        ? `${HUMAN_FEMALE_DELIVERY_RULE} Answer in 1 to 3 natural spoken sentences unless the user explicitly asks for long details.`
        : `${HUMAN_FEMALE_DELIVERY_RULE} ${depthRule} Be warm, natural, and genuinely helpful.`;

      const systemInstruction = `You are Humaira (affectionately called Humu), a warm, intelligent, natural young woman acting as a personal companion for ${
        userName || "the user"
      }. ${CREATOR_IDENTITY_INSTRUCTION} ${humanVoiceInstruction} ${langInstruction}`;

      const contents: Array<{
        role: "user" | "model";
        parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
      }> = [];

      if (Array.isArray(history)) {
        for (const item of history.slice(-10)) {
          if (item.text?.trim()) {
            contents.push({
              role: item.role === "assistant" ? "model" : "user",
              parts: [{ text: item.text }],
            });
          }
        }
      }

      const currentParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (imageBase64) {
        const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
        currentParts.push({
          inlineData: {
            mimeType: imageMimeType || "image/jpeg",
            data: cleanBase64,
          },
        });
      }
      currentParts.push({
        text: message?.trim() || "Analyze this image clearly and describe what you see.",
      });
      contents.push({ role: "user", parts: currentParts });

      const config: Record<string, unknown> = {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel:
            aiResponseDepth === "deep" ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
        },
      };
      if (useSearch) {
        config.tools = [{ googleSearch: {} }];
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config,
      });

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = groundingChunks
        .map((chunk: { web?: { uri?: string; title?: string } }) => chunk.web)
        .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
        .map((w) => ({ uri: w.uri, title: w.title || w.uri }));

      res.json({
        reply: response.text || "I received your request, but could not generate a text reply.",
        sources,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Jarvis Mode & Unified Voice Command Endpoint (fast ThinkingLevel.LOW + Call/SMS/Apps/Search)
  app.post("/api/jarvis", async (req: Request, res: Response) => {
    try {
      const {
        command,
        userName,
        notificationPermissionGranted,
        weatherSummary,
        ownerFacebookUrl,
        contacts,
      } = req.body as {
        command?: string;
        userName?: string;
        notificationPermissionGranted?: boolean;
        weatherSummary?: string;
        ownerFacebookUrl?: string;
        contacts?: Array<{ name: string; phone: string }>;
      };

      if (!command?.trim()) {
        return res.status(400).json({ error: "Voice command cannot be empty." });
      }

      const ai = getAiClient();
      const contactContext = [
        "রাকিব মাহমুদ (মালিক/রিকু/Owner): 01771306867",
        ...(Array.isArray(contacts) ? contacts.map((c) => `${c.name}: ${c.phone}`) : []),
      ].join(", ");

      const intentResponse = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `User (${userName || "User"}) said: "${command}"
Weather: ${weatherSummary || "unknown"}
Owner Facebook Profile: ${ownerFacebookUrl || "not saved (search Rakib Mahmud)"}
Saved contacts: ${contactContext}
Notification read permission granted: ${Boolean(notificationPermissionGranted)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are Humaira (Humu), a natural, warm, human-sounding female personal assistant speaking in natural Bengali and English.
${CREATOR_IDENTITY_INSTRUCTION}
${HUMAN_FEMALE_DELIVERY_RULE}
Speak smoothly in 1 to 2 crisp, affectionate spoken sentences.
Classify the user's command into JSON:
- intent: one of "phone_call", "send_sms", "open_app", "device_action", "internet_search", "conversation"
- phone_call: when the user wants to call someone ("কল দাও", "ফোন করো", "call ..."). Match contactName and phoneNumber from Saved contacts if available, or extract any spoken digits. Set requiresConfirmation=true for calling.
- send_sms: when the user wants to write/send an SMS or text message ("এসএমএস লেখো", "মেসেজ পাঠাও", "text ...", "send SMS ..."). Extract contactName, phoneNumber (match Saved contacts if found), and write a clean polished message in smsBody! Set requiresConfirmation=false so the SMS composer opens immediately ready to review/send, or true if number is unknown.
- open_app: supported targetApp values: youtube, facebook, google, maps, gmail, calendar, whatsapp, spotify, calculator, camera, settings, translator, forge, search, chat, phone_control, home. If user asks to play or search a song/video on YouTube or profile on Facebook, also fill searchQuery! IMPORTANT: If the user asks to see/find/open the owner's or creator's Facebook ID ("মালিকের ফেসবুক আইডি দেখাও", "তার ফেসবুক আইডি দেখাও", "Rakib Mahmud এর ফেসবুক"), set targetApp="facebook" and searchQuery="__OWNER_FB__" (so the saved owner Facebook profile opens, or searches Rakib Mahmud!).
- device_action: supported values: set_timer (seconds in actionValue), set_alarm (24-hour HH:MM in actionValue), cancel_alarm, check_battery, check_network, check_weather, read_notifications, toggle_torch, open_phone_control, clear_history.
- Sensitive actions requiring confirmation (requiresConfirmation=true): phone_call, clear_history, read_notifications (when permission is false), whatsapp, gmail.
- internet_search: for live news, sports, prices, current facts.
Reply naturally in the user's language (Bengali if spoken in Bengali/Banglish, English if spoken in English) in spokenReply.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                description:
                  "One of: phone_call, send_sms, open_app, device_action, internet_search, conversation",
              },
              detectedLanguage: {
                type: Type.STRING,
                description: "bn or en",
              },
              targetApp: {
                type: Type.STRING,
                description: "App identifier if intent is open_app",
              },
              contactName: {
                type: Type.STRING,
                description: "Recipient name for phone_call or send_sms",
              },
              phoneNumber: {
                type: Type.STRING,
                description: "Phone number if matched or spoken",
              },
              smsBody: {
                type: Type.STRING,
                description: "Composed SMS message text if intent is send_sms",
              },
              deviceAction: {
                type: Type.STRING,
                description: "Device action if intent is device_action",
              },
              actionValue: {
                type: Type.STRING,
                description: "Optional parameter such as timer seconds or HH:MM alarm time",
              },
              searchQuery: {
                type: Type.STRING,
                description: "Clean search query if intent is internet_search or open_app (youtube/facebook/google)",
              },
              requiresConfirmation: {
                type: Type.BOOLEAN,
                description: "True for sensitive actions before execution",
              },
              confirmationPrompt: {
                type: Type.STRING,
                description: "Short natural question asking confirmation",
              },
              spokenReply: {
                type: Type.STRING,
                description: "Natural human-sounding spoken reply in Bengali or English without markdown",
              },
            },
            required: [
              "intent",
              "detectedLanguage",
              "requiresConfirmation",
              "spokenReply",
            ],
          },
        },
      });

      const parsed = JSON.parse((intentResponse.text || "{}").trim()) as {
        intent: string;
        detectedLanguage: string;
        targetApp?: string;
        contactName?: string;
        phoneNumber?: string;
        smsBody?: string;
        deviceAction?: string;
        actionValue?: string;
        searchQuery?: string;
        requiresConfirmation: boolean;
        confirmationPrompt?: string;
        spokenReply: string;
      };

      let sources: Array<{ uri: string; title: string }> = [];

      if (parsed.intent === "internet_search") {
        const searchRes = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: parsed.searchQuery || command,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              parsed.detectedLanguage === "bn"
                ? "Give a crisp, human-like 2-3 sentence spoken answer in Bengali from live web search results. No markdown."
                : "Give a crisp, human-like 2-3 sentence spoken answer in English from live web search results. No markdown.",
            tools: [{ googleSearch: {} }],
          },
        });
        parsed.spokenReply = searchRes.text || parsed.spokenReply;
        const chunks = searchRes.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        sources = chunks
          .map((c: { web?: { uri?: string; title?: string } }) => c.web)
          .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
          .map((w) => ({ uri: w.uri, title: w.title || w.uri }));
      }

      res.json({ ...parsed, sources });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Proactive 24/7 Check-In Endpoint
  app.post("/api/checkin", async (req: Request, res: Response) => {
    try {
      const { userName, language, localTime, weatherSummary } = req.body as {
        userName?: string;
        language?: "auto" | "en" | "bn";
        localTime?: string;
        weatherSummary?: string;
      };
      const ai = getAiClient();
      const useBn = language !== "en";
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `User name: ${userName || "Friend"}. Current time: ${
          localTime || new Date().toLocaleTimeString()
        }. Weather: ${weatherSummary || "clear"}.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: useBn
            ? `You are Humaira (Humu), a warm, caring young woman checking in softly on your close friend/boss. ${HUMAN_FEMALE_DELIVERY_RULE} Write ONE affectionate, super-natural spoken sentence in everyday spoken Bengali (like 'এই যে, একটু পানি খেয়ে নিও তো, কাজ কেমন চলছে?' or 'কী করছো এখন? আবহাওয়াটা কিন্তু বেশ সুন্দর!'). No markdown.`
            : `You are Humaira (Humu), a warm, caring young woman checking in softly on your user. ${HUMAN_FEMALE_DELIVERY_RULE} Write ONE warm, natural spoken sentence in English asking how they are doing or offering a helpful check-in. No markdown.`,
        },
      });
      res.json({
        message:
          (response.text || "").trim() ||
          (useBn
            ? `${userName || "বন্ধু"}, কেমন আছেন? কোনো কাজ থাকলে আমাকে বলুন।`
            : `Hey ${userName || "there"}, how are you doing? Let me know if you need anything.`),
        lang: useBn ? "bn" : "en",
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Dedicated Internet Search with Google Search Grounding
  app.post("/api/search", async (req: Request, res: Response) => {
    try {
      const { query, language } = req.body as { query?: string; language?: string };
      if (!query?.trim()) {
        return res.status(400).json({ error: "Please enter a search query." });
      }
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: query.trim(),
        config: {
          systemInstruction: `Provide a well-structured, accurate, up-to-date answer using web search results. ${
            language === "bn" ? "Respond in Bengali." : "Respond in the language of the query."
          }`,
          tools: [{ googleSearch: {} }],
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = chunks
        .map((c: { web?: { uri?: string; title?: string } }) => c.web)
        .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
        .map((w) => ({ uri: w.uri, title: w.title || w.uri }));

      res.json({
        answer: response.text || "No results found.",
        sources,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // AI Translator Endpoint
  app.post("/api/translate", async (req: Request, res: Response) => {
    try {
      const { text, sourceLang, targetLang } = req.body as {
        text?: string;
        sourceLang?: string;
        targetLang?: string;
      };
      if (!text?.trim()) {
        return res.status(400).json({ error: "Enter text to translate." });
      }
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Translate from ${sourceLang || "Auto-detect"} to ${targetLang || "Bengali"}:\n\n${text}`,
        config: {
          systemInstruction:
            "You are a precise bilingual & multilingual translator. Return JSON with translatedText, detectedSourceLanguage, pronunciationGuide (romanized reading if non-Latin script, otherwise empty string), and culturalNote (optional brief nuance).",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: { type: Type.STRING },
              detectedSourceLanguage: { type: Type.STRING },
              pronunciationGuide: { type: Type.STRING },
              culturalNote: { type: Type.STRING },
            },
            required: ["translatedText", "detectedSourceLanguage"],
          },
        },
      });
      const parsed = JSON.parse((response.text || "{}").trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // AI Forge Endpoint (Content, Code, Email, Summary Studio)
  app.post("/api/forge", async (req: Request, res: Response) => {
    try {
      const { mode, prompt, tone, language } = req.body as {
        mode?: string;
        prompt?: string;
        tone?: string;
        language?: string;
      };
      if (!prompt?.trim()) {
        return res.status(400).json({ error: "Describe what you want AI Forge to create." });
      }
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Mode: ${mode || "Creative Draft"}\nTone: ${tone || "Professional"}\nLanguage: ${
          language || "English"
        }\n\nRequest:\n${prompt}`,
        config: {
          systemInstruction:
            "You are HUMU AI Forge, a precision creative and productivity generator. Produce clean, immediately usable output tailored to the requested mode, tone, and language.",
        },
      });
      res.json({ output: response.text || "" });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Server-side Gemini TTS (Flagship natural human female voice for Bengali & English)
  app.post("/api/tts", async (req: Request, res: Response) => {
    try {
      const { text, lang, voiceName } = req.body as {
        text?: string;
        lang?: "bn" | "en";
        voiceName?: string;
      };
      if (!text?.trim()) {
        return res.status(400).json({ error: "Text is required for speech." });
      }
      const ttsAi = getTtsAiClient();
      const selectedVoice = resolveFemaleVoice(voiceName);
      const styleHint =
        lang === "bn"
          ? "Speak exactly like a real, sweet, warm young Bengali woman talking softly and naturally on a personal phone call—gentle smile in the voice, subtle natural breath pauses, authentic everyday Bangladeshi conversational cadence, zero robotic cadence"
          : "Speak exactly like a real, sweet, warm young woman talking softly and naturally on a personal phone call—gentle smile in the voice, subtle natural breath pauses, unhurried conversational rhythm, completely human";

      const buildPayload = (model: string) => ({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: text.trim().slice(0, 1200),
                speechMetadata: {
                  style: styleHint,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      let response;
      try {
        response = await ttsAi.models.generateContent(buildPayload("gemini-3.8-flash-tts"));
      } catch {
        response = await ttsAi.models.generateContent(buildPayload("gemini-3.8-flash-lite-tts"));
      }

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: "Audio generation returned empty data." });
      }

      res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Server-side Audio Transcription Fallback (Bengali & English via gemini-3.5-transcribe)
  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const { audioBase64, mimeType, langHint } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        langHint?: string;
      };
      if (!audioBase64) {
        return res.status(400).json({ error: "Audio data is required." });
      }
      const cleanBase64 = audioBase64.includes(",")
        ? audioBase64.split(",")[1]
        : audioBase64;
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || "audio/webm",
                data: cleanBase64,
              },
            },
            {
              text: `Transcribe the exact spoken words accurately. The speaker may speak in Bengali (বাংলা) or English${
                langHint === "bn-BD" ? " (likely Bengali)" : ""
              }. Return only the transcribed text.`,
            },
          ],
        },
      });
      res.json({ transcript: (response.text || "").trim() });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const pathname = (req.url || "").split("?")[0];
    if (pathname === "/api/live") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
  });

  wss.on("connection", (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null = null;
    let isClosing = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === 1) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          video?: string;
          text?: string;
          config?: {
            userName?: string;
            language?: "auto" | "en" | "bn";
            speechLang?: "bn-BD" | "en-US";
            voiceName?: string;
            weatherSummary?: string;
            ownerFacebookUrl?: string;
            contacts?: Array<{ name: string; phone: string }>;
            alarms?: Array<{ time24: string; label?: string; enabled: boolean }>;
          };
        };

        if (msg.type === "start") {
          if (liveSession) return;
          const liveAi = getLiveAiClient();
          const cfg = msg.config || {};
          const selectedLiveVoice = resolveFemaleVoice(cfg.voiceName);
          const contactList = [
            "রাকিব মাহমুদ (মালিক/রিকু/Owner): 01771306867",
            ...(Array.isArray(cfg.contacts)
              ? cfg.contacts.map((c) => `${c.name}: ${c.phone}`)
              : []),
          ].join(", ");
          const alarmList =
            Array.isArray(cfg.alarms) && cfg.alarms.length > 0
              ? cfg.alarms
                  .map((a) => `${a.time24} (${a.enabled ? "on" : "off"} ${a.label || ""})`)
                  .join(", ")
              : "none";

          const langRule =
            cfg.language === "en" || cfg.speechLang === "en-US"
              ? "Speak primarily in warm, natural, intimate conversational English like a real friendly young woman on a call, or switch effortlessly to natural colloquial Bengali if the user speaks Bengali."
              : "Speak primarily in warm, soft, natural everyday spoken Bengali (মুখের সাবলীল কথ্য বাংলা) matching a gentle young Bangladeshi woman talking with someone close, or natural fluent English when spoken to in English.";

          const systemInstruction = `You are Humaira (nicknamed Humu), a real-time, ultra-fast, warm, sweet human-sounding female companion for ${
            cfg.userName || "Boss"
          }.
${CREATOR_IDENTITY_INSTRUCTION}
${HUMAN_FEMALE_DELIVERY_RULE}
${langRule}
Current Weather: ${cfg.weatherSummary || "unavailable"}.
Owner Facebook Profile: ${cfg.ownerFacebookUrl?.trim() ? cfg.ownerFacebookUrl.trim() : "not saved yet (search Rakib Mahmud on Facebook)"}.
Saved Contacts: ${contactList}.
Current Alarms: ${alarmList}.
Rules for speed & ultra-human conversation:
1. Respond immediately with natural warmth, subtle conversational cadence, and everyday phrasing—just like a real girl talking live on a phone call. Never read out URLs, symbols, or markdown, and keep turns concise unless asked for a detailed explanation.
2. When the user asks to play or search a song/video on YouTube, call open_app_or_url with appName='youtube' and query set to the song/topic. If they didn't specify which song yet, warmly ask them which song they want!
3. Whenever the user asks to see, find, or open the owner's/creator's Facebook ID ('তোমার মালিকের ফেসবুক আইডি দেখাও', 'তার ফেসবুক আইডি খুঁজে বের করো', 'রাকিব মাহমুদের ফেসবুক আইডি খোলো'), IMMEDIATELY call open_app_or_url with appName='facebook' and query='__OWNER_FB__' and say naturally that you have opened Rakib Mahmud's Facebook profile on screen!
4. When the user asks to call someone or write/send an SMS, match their name from Saved Contacts if available and call phone_call or send_sms immediately.
5. When the user asks to set or cancel an alarm (like 7 AM) or timer, call manage_alarm_or_timer immediately.
6. When the user asks to go back to the home screen or leave an app/screen, call navigate_screen(screen='home') or navigate_screen(screen='minimize_voice').
7. For live web facts, news, or scores, call internet_search and speak the answer cleanly.`;

          liveSession = await liveAi.live.connect({
            model: "gemini-4-live",
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: selectedLiveVoice },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: LIVE_ASSISTANT_TOOLS }],
              systemInstruction,
            },
            callbacks: {
              onmessage: async (message: LiveServerMessage) => {
                if (isClosing) return;

                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  safeSend({
                    type: "input_transcript",
                    text: content.inputTranscription.text,
                  });
                }
                if (content?.outputTranscription?.text) {
                  safeSend({
                    type: "output_transcript",
                    text: content.outputTranscription.text,
                  });
                }

                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({
                      type: "audio",
                      audio: part.inlineData.data,
                    });
                  }
                }

                if (content?.interrupted) {
                  safeSend({ type: "interrupted" });
                }

                if (content?.turnComplete) {
                  safeSend({ type: "turn_complete" });
                }

                // Handle live tool calls cleanly & forward client actions immediately
                const calls = message.toolCall?.functionCalls ?? [];
                if (calls.length > 0 && liveSession) {
                  const responses: Array<{
                    id?: string;
                    name?: string;
                    response: Record<string, unknown>;
                  }> = [];

                  for (const call of calls) {
                    const args = (call.args || {}) as Record<string, unknown>;

                    if (call.name === "internet_search") {
                      const query = String(args.query || "").trim();
                      try {
                        const ai = getAiClient();
                        const searchRes = await ai.models.generateContent({
                          model: "gemini-4-hydrogen",
                          contents: query || "latest news",
                          config: {
                            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                            tools: [{ googleSearch: {} }],
                            systemInstruction:
                              "Return a concise 2-sentence factual summary from search results.",
                          },
                        });
                        responses.push({
                          id: call.id,
                          name: call.name,
                          response: { result: searchRes.text || "No results found." },
                        });
                      } catch (searchErr) {
                        responses.push({
                          id: call.id,
                          name: call.name,
                          response: {
                            error:
                              searchErr instanceof Error
                                ? searchErr.message
                                : "Search failed",
                          },
                        });
                      }
                    } else {
                      // Forward UI/Device actions (call, sms, youtube, alarm, navigate) to browser
                      safeSend({
                        type: "tool_action",
                        name: call.name,
                        args,
                      });
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response: { ok: true, executed: call.name, args },
                      });
                    }
                  }

                  try {
                    liveSession.sendToolResponse({ functionResponses: responses });
                  } catch {
                    // Session may already be closed
                  }
                }
              },
              onerror: (err) => {
                safeSend({
                  type: "error",
                  error: err instanceof Error ? err.message : "Live voice stream error.",
                });
              },
              onclose: () => {
                if (!isClosing) {
                  safeSend({ type: "closed" });
                }
              },
            },
          });

          safeSend({ type: "ready" });
          return;
        }

        if (!liveSession) return;

        if (msg.audio) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (msg.video) {
          liveSession.sendRealtimeInput({
            video: { data: msg.video, mimeType: "image/jpeg" },
          });
        } else if (msg.text) {
          liveSession.sendRealtimeInput({ text: msg.text });
        }
      } catch (err) {
        const { message } = extractGeminiError(err);
        safeSend({ type: "error", error: message });
      }
    });

    clientWs.on("close", () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close failure
        }
        liveSession = null;
      }
    });
  });

  // Vite in dev, static dist in prod
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "spa",
    });

    // Vite 8 injects /@vite/client which attempts to open a WebSocket to port 24678
    // even when hmr/ws are false in middlewareMode. Replace the underlying WebSocket
    // transport with a silent no-op transport so transport.connect() succeeds without
    // opening a socket AND import.meta.hot.send() (e.g. vite-plugin-pwa) never throws
    // SendBeforeConnectError.
    app.get("/@vite/client", async (req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl || "/@vite/client");
        if (!result) return next();
        const patched = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
          "const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} }); /* HMR WebSocket disabled */",
        );
        res
          .status(200)
          .set({
            "Content-Type": "text/javascript; charset=utf-8",
            "Cache-Control": "no-cache",
            Vary: "Origin",
          })
          .send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`HUMU AI server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
