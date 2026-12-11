import { useCallback, useEffect, useRef, useState } from "react";
import { generateSpeechAudio, transcribeAudio } from "../services/api";
import type { UserSettings } from "../types/humu";
import { explainDeviceError } from "../utils/diagnostics";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function useSpeechAssistant(settings: UserSettings) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micUnavailable, setMicUnavailable] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(16).fill(0.15));
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const meterCtxRef = useRef<AudioContext | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const onFinalTranscriptRef = useRef<((text: string) => void) | null>(null);
  const continuousModeRef = useRef(false);
  const latestTranscriptRef = useRef("");
  const submittedForTurnRef = useRef(false);
  const usingRecorderRef = useRef(false);
  const activeLangRef = useRef<string>("bn-BD");

  useEffect(() => {
    const loadVoices = () => {
      if ("speechSynthesis" in window) {
        const raw = window.speechSynthesis.getVoices();
        const seen = new Set<string>();
        const unique = raw.filter((v) => {
          const id = `${v.name}__${v.lang}`;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
        setAvailableVoices(unique);
      }
    };
    loadVoices();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  // CRITICAL FOR ANDROID/MOBILE: Unlock Web Audio playback synchronously inside user tap!
  const unlockPlaybackAudio = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!playbackCtxRef.current || playbackCtxRef.current.state === "closed") {
        playbackCtxRef.current = new AudioCtx();
      }
      const ctx = playbackCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => undefined);
      }
      // Play silent 1-sample buffer to permanently unlock audio output on this gesture
      const silentBuffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silentBuffer;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore unlock errors
    }
  }, []);

  const stopWaveVisuals = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (meterCtxRef.current) {
      meterCtxRef.current.close().catch(() => undefined);
      meterCtxRef.current = null;
    }
    setAudioLevels(Array(16).fill(0.15));
  }, []);

  const startPassiveListeningWaves = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    let phase = 0;
    const tick = () => {
      phase += 0.14;
      const bars: number[] = [];
      for (let i = 0; i < 16; i++) {
        const wave = 0.35 + 0.45 * Math.abs(Math.sin(phase + i * 0.45));
        bars.push(wave);
      }
      setAudioLevels(bars);
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const startRecorderMeter = useCallback(
    (stream: MediaStream) => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx();
        meterCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          const bars: number[] = [];
          for (let i = 0; i < 16; i++) {
            const val = dataArray[i % dataArray.length] / 255;
            bars.push(Math.max(0.18, Math.min(1, val * 1.45)));
          }
          setAudioLevels(bars);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        startPassiveListeningWaves();
      }
    },
    [startPassiveListeningWaves]
  );

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // Ignore already stopped
      }
      activeSourceRef.current = null;
    }
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    continuousModeRef.current = false;

    if (usingRecorderRef.current && mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    stopWaveVisuals();
    setIsListening(false);
  }, [stopWaveVisuals]);

  // Human-like voice playback: unlocked AudioContext + Gemini TTS (Bengali & English) with SpeechSynthesis fallback
  const speak = useCallback(
    async (
      text: string,
      langHint?: "en" | "bn",
      onDone?: () => void,
      voiceOverride?: string
    ) => {
      if (!text.trim()) {
        onDone?.();
        return;
      }

      unlockPlaybackAudio();
      stopSpeaking();

      const cleanText = text
        .replace(/[*_`#>-]/g, " ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\s+/g, " ")
        .trim();

      const containsBengali = /[\u0980-\u09FF]/.test(cleanText);
      const targetLang: "bn" | "en" =
        langHint === "bn" || containsBengali || settings.language === "bn"
          ? "bn"
          : "en";

      // Use Gemini natural human female voice whenever default voice is active or previewing
      const useGeminiHumanVoice = Boolean(voiceOverride) || !settings.selectedVoiceName;

      if (useGeminiHumanVoice) {
        try {
          setIsSpeaking(true);
          const { audioBase64, mimeType } = await generateSpeechAudio({
            text: cleanText,
            lang: targetLang,
            voiceName: voiceOverride || settings.humuVoiceId || "Sulafat",
          });

          const ctx = playbackCtxRef.current;
          if (ctx && ctx.state !== "closed") {
            if (ctx.state === "suspended") {
              await ctx.resume();
            }
            const arrayBuf = base64ToArrayBuffer(audioBase64);
            const audioBuffer = await ctx.decodeAudioData(arrayBuf);
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.playbackRate.value = settings.voiceRate || 1;
            source.connect(ctx.destination);
            activeSourceRef.current = source;
            source.onended = () => {
              if (activeSourceRef.current === source) {
                activeSourceRef.current = null;
              }
              setIsSpeaking(false);
              onDone?.();
            };
            source.start(0);
            return;
          }

          // Fallback to HTML5 Audio element
          const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
          audio.playbackRate = settings.voiceRate || 1;
          activeAudioRef.current = audio;
          audio.onended = () => {
            activeAudioRef.current = null;
            setIsSpeaking(false);
            onDone?.();
          };
          audio.onerror = () => {
            activeAudioRef.current = null;
            setIsSpeaking(false);
            onDone?.();
          };
          await audio.play();
          return;
        } catch {
          setIsSpeaking(false);
          // Fall through to browser speechSynthesis
        }
      }

      if (!("speechSynthesis" in window)) {
        onDone?.();
        return;
      }

      const voices = window.speechSynthesis.getVoices();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const customVoice = settings.selectedVoiceName
        ? voices.find((v) => v.name === settings.selectedVoiceName)
        : undefined;

      if (targetLang === "bn") {
        const bnVoice = voices.find((v) => v.lang.toLowerCase().startsWith("bn"));
        if (bnVoice) utterance.voice = bnVoice;
        utterance.lang = bnVoice?.lang || "bn-BD";
      } else if (customVoice) {
        utterance.voice = customVoice;
        utterance.lang = customVoice.lang;
      } else {
        const enVoice =
          voices.find(
            (v) => v.lang.startsWith("en") && v.name.toLowerCase().includes("female")
          ) ||
          voices.find((v) => v.lang.startsWith("en-US")) ||
          voices.find((v) => v.lang.startsWith("en"));
        if (enVoice) utterance.voice = enVoice;
        utterance.lang = enVoice?.lang || "en-US";
      }

      utterance.rate = settings.voiceRate || 1;
      utterance.pitch = settings.voicePitch || 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        onDone?.();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        onDone?.();
      };

      window.speechSynthesis.speak(utterance);
    },
    [
      settings.humuVoiceId,
      settings.language,
      settings.selectedVoiceName,
      settings.voicePitch,
      settings.voiceRate,
      stopSpeaking,
      unlockPlaybackAudio,
    ]
  );

  // MediaRecorder + Gemini Transcription fallback
  const startAudioRecordingFallback = useCallback(
    async (langHint: string) => {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        setMicUnavailable(true);
        setMicError(
          "এই ব্রাউজারে সরাসরি মাইক্রোফোন রেকর্ডিং সাপোর্ট করছে না—দয়া করে আধুনিক Chrome/Edge ব্যবহার করুন বা লিখে জিজ্ঞেস করুন।"
        );
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        recordedChunksRef.current = [];
        usingRecorderRef.current = true;

        const preferredMime = MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";

        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = async () => {
          usingRecorderRef.current = false;
          setIsListening(false);
          stopWaveVisuals();

          const mime = recorder.mimeType || "audio/webm";
          const blob = new Blob(recordedChunksRef.current, { type: mime });
          recordedChunksRef.current = [];
          if (blob.size < 400) {
            setMicError("কোনো কথা শোনা যায়নি। আবার চেষ্টা করুন।");
            return;
          }

          try {
            setInterimTranscript("কথা বোঝা হচ্ছে...");
            const base64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ""));
              reader.onerror = () => reject(new Error("Audio read failed"));
              reader.readAsDataURL(blob);
            });
            const { transcript } = await transcribeAudio({
              audioBase64: base64,
              mimeType: mime,
              langHint,
            });
            setInterimTranscript("");
            if (transcript.trim()) {
              onFinalTranscriptRef.current?.(transcript.trim());
            } else {
              setMicError("কথা স্পষ্টভাবে শোনা যায়নি। আবার বলুন।");
            }
          } catch (err) {
            setInterimTranscript("");
            setMicError(
              err instanceof Error ? err.message : "Transcription failed."
            );
          }
        };

        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
        setMicUnavailable(false);
        setMicError(null);
        startRecorderMeter(stream);
        return true;
      } catch (err) {
        usingRecorderRef.current = false;
        setMicUnavailable(true);
        setMicError(explainDeviceError("microphone", err));
        stopWaveVisuals();
        return false;
      }
    },
    [startRecorderMeter, stopWaveVisuals]
  );

  const startListening = useCallback(
    async (
      onFinalTranscript: (transcript: string) => void,
      options?: { continuous?: boolean; langOverride?: string }
    ) => {
      // Unlock audio output synchronously during user tap so async TTS reply plays aloud!
      unlockPlaybackAudio();
      stopSpeaking();

      setMicUnavailable(false);
      setMicError(null);
      setInterimTranscript("");
      latestTranscriptRef.current = "";
      submittedForTurnRef.current = false;
      onFinalTranscriptRef.current = onFinalTranscript;
      continuousModeRef.current = Boolean(options?.continuous);

      const resolvedLang =
        options?.langOverride ||
        (settings.language === "bn"
          ? "bn-BD"
          : settings.language === "en"
          ? "en-US"
          : settings.speechLang || "bn-BD");
      activeLangRef.current = resolvedLang;

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        return startAudioRecordingFallback(resolvedLang);
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }

      usingRecorderRef.current = false;
      const recognition = new Ctor();
      recognition.continuous = Boolean(options?.continuous);
      recognition.interimResults = true;
      recognition.lang = resolvedLang;

      recognition.onstart = () => {
        setIsListening(true);
        startPassiveListeningWaves();
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || "";
          if (result.isFinal) {
            finalText += text + " ";
          } else {
            interim += text;
          }
        }
        const combined = (finalText || interim).trim();
        if (combined) {
          latestTranscriptRef.current = combined;
        }
        setInterimTranscript(interim.trim() || finalText.trim());

        if (finalText.trim()) {
          const cleaned = finalText.trim();
          submittedForTurnRef.current = true;
          latestTranscriptRef.current = "";
          setInterimTranscript("");
          if (!continuousModeRef.current) {
            recognitionRef.current = null;
            try {
              recognition.stop();
            } catch {
              // Ignore
            }
            stopWaveVisuals();
            setIsListening(false);
          }
          onFinalTranscriptRef.current?.(cleaned);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setMicUnavailable(true);
          setMicError(
            "মাইক্রোফোন পারমিশন বন্ধ/ব্লক করা আছে—তাই কথা শুনতে পারছি না। Settings > Permissions অথবা অ্যাড্রেস বারের 🔒 আইকন থেকে Microphone Allow করুন।"
          );
          stopListening();
        } else if (event.error === "network" || event.error === "audio-capture") {
          recognitionRef.current = null;
          try {
            recognition.abort();
          } catch {
            // Ignore
          }
          stopWaveVisuals();
          setIsListening(false);
          startAudioRecordingFallback(activeLangRef.current);
        } else if (event.error === "no-speech") {
          if (!continuousModeRef.current) {
            setMicError("কোনো কথা শোনা যায়নি—মাইক্রোফোন বাটনে ট্যাপ করে স্পষ্টভাবে আবার বলুন।");
            stopListening();
          }
        } else if (event.error !== "aborted") {
          setMicError(
            `মাইক্রোফোন সমস্যা (${event.error}): কথা শোনা সম্ভব হচ্ছে না। সেটিংস থেকে মাইক্রোফোন পারমিশন চেক করুন।`
          );
          stopListening();
        }
      };

      recognition.onend = () => {
        if (!submittedForTurnRef.current && latestTranscriptRef.current.trim()) {
          const pending = latestTranscriptRef.current.trim();
          submittedForTurnRef.current = true;
          latestTranscriptRef.current = "";
          setInterimTranscript("");
          stopWaveVisuals();
          setIsListening(false);
          onFinalTranscriptRef.current?.(pending);
          if (!continuousModeRef.current) return;
        }

        if (continuousModeRef.current && recognitionRef.current === recognition) {
          submittedForTurnRef.current = false;
          latestTranscriptRef.current = "";
          try {
            recognition.start();
            return;
          } catch {
            // Fall through to stop
          }
        }
        stopWaveVisuals();
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        return true;
      } catch {
        return startAudioRecordingFallback(resolvedLang);
      }
    },
    [
      settings.language,
      settings.speechLang,
      startAudioRecordingFallback,
      startPassiveListeningWaves,
      stopListening,
      stopSpeaking,
      stopWaveVisuals,
      unlockPlaybackAudio,
    ]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
      if (playbackCtxRef.current && playbackCtxRef.current.state !== "closed") {
        playbackCtxRef.current.close().catch(() => undefined);
      }
    };
  }, [stopListening, stopSpeaking]);

  return {
    isListening,
    isSpeaking,
    micUnavailable,
    micError,
    interimTranscript,
    audioLevels,
    availableVoices,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    unlockPlaybackAudio,
    clearMicError: () => {
      setMicError(null);
      setMicUnavailable(false);
    },
  };
}
