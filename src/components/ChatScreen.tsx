import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  Globe,
  ImagePlus,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { sendChatMessage } from "../services/api";
import type { ChatMessage, HistoryEntry, UserSettings } from "../types/humu";

interface ChatScreenProps {
  messages: ChatMessage[];
  setMessages: (val: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  onAddHistory: (entry: HistoryEntry) => void;
  settings: UserSettings;
  isListening: boolean;
  interimTranscript: string;
  onStartVoiceInput: (cb: (text: string) => void) => void;
  onStopVoiceInput: () => void;
  onSpeak: (text: string) => void;
  onOpenCamera: () => void;
}

export function ChatScreen({
  messages,
  setMessages,
  onAddHistory,
  settings,
  isListening,
  interimTranscript,
  onStartVoiceInput,
  onStopVoiceInput,
  onSpeak,
  onOpenCamera,
}: ChatScreenProps) {
  const [input, setInput] = useState("");
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    mimeType: string;
  } | null>(null);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedImage({
          dataUrl: reader.result,
          mimeType: file.type || "image/jpeg",
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text && !attachedImage) return;
    if (loading) return;

    setError(null);
    const currentImage = attachedImage;
    setInput("");
    setAttachedImage(null);

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: "user",
      text: text || "Analyze this image.",
      imageUrl: currentImage?.dataUrl,
      timestamp: new Date().toISOString(),
      mode: "chat",
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await sendChatMessage({
        message: userMsg.text,
        imageBase64: currentImage?.dataUrl,
        imageMimeType: currentImage?.mimeType,
        history: messages,
        userName: settings.userName,
        language: settings.language,
        aiResponseDepth: settings.aiResponseDepth,
        useSearch: useWebSearch,
      });

      const assistantMsg: ChatMessage = {
        id: `${Date.now()}-a`,
        role: "assistant",
        text: res.reply,
        sources: res.sources,
        timestamp: new Date().toISOString(),
        mode: "chat",
      };

      setMessages((prev) => [...prev, assistantMsg]);
      onAddHistory({
        id: assistantMsg.id,
        category: "chat",
        prompt: userMsg.text,
        response: res.reply,
        timestamp: assistantMsg.timestamp,
        imageUrl: currentImage?.dataUrl,
        sources: res.sources,
      });

      if (settings.autoSpeakReplies) {
        onSpeak(res.reply);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get response.");
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceMic = () => {
    if (isListening) {
      onStopVoiceInput();
      return;
    }
    onStartVoiceInput((spoken) => {
      if (spoken.trim()) {
        handleSend(spoken.trim());
      }
    });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-3 pb-24 flex flex-col min-h-[calc(100dvh-5rem)]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-purple-500/20">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUseWebSearch((v) => !v)}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
              useWebSearch
                ? "bg-sky-500/25 border-sky-400/70 text-sky-100"
                : "bg-purple-950/40 border-purple-500/30 text-purple-200 hover:border-purple-400/60"
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{useWebSearch ? "Web Search On" : "Web Search Off"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCamera}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 bg-purple-950/40 border border-purple-500/30 text-purple-200 hover:border-fuchsia-400/60 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Camera Vision</span>
          </button>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 text-rose-200 bg-rose-500/10 border border-rose-400/30 hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Messages List */}
      <div className="flex-1 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="humu-neon-card rounded-2xl p-6 text-center my-6">
            <h2 className="font-display text-lg font-bold text-white">
              Chat with HUMU AI
            </h2>
            <p className="mt-1.5 text-sm text-purple-200/80 max-w-md mx-auto">
              Ask questions in English or Bengali, attach photos for visual analysis, or tap the microphone to dictate.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {[
                "Summarize today's tech headlines",
                "বাংলায় একটি সুন্দর অনুপ্রেরণামূলক বার্তা লিখো",
                "Help me plan a productive day",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSend(suggestion)}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium bg-purple-900/45 border border-purple-400/35 text-purple-100 hover:border-fuchsia-400/70 transition-colors cursor-pointer"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl p-3.5 sm:p-4 ${
                  msg.role === "user"
                    ? "bg-gradient-to-br from-purple-600/80 to-blue-600/80 border border-fuchsia-300/40 text-white shadow-[0_0_20px_rgba(168,85,247,0.22)]"
                    : "humu-neon-card text-slate-100"
                }`}
              >
                {msg.imageUrl && (
                  <img
                    src={msg.imageUrl}
                    alt="Uploaded attachment"
                    referrerPolicy="no-referrer"
                    className="mb-2.5 max-h-60 rounded-xl object-cover border border-white/15"
                  />
                )}
                <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                  {msg.text}
                </p>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-purple-400/20 space-y-1">
                    <p className="text-[11px] font-medium text-sky-300">Sources</p>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.slice(0, 4).map((src, idx) => (
                        <a
                          key={idx}
                          href={src.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-purple-200 hover:text-white underline truncate max-w-[220px]"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{src.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {msg.role === "assistant" && (
                  <div className="mt-2.5 flex items-center gap-2 pt-2 border-t border-purple-400/15">
                    <button
                      type="button"
                      onClick={() => onSpeak(msg.text)}
                      aria-label="Speak response"
                      className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs text-sky-200 hover:text-white hover:bg-sky-500/20 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Speak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      aria-label="Copy response"
                      className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs text-purple-200 hover:text-white hover:bg-purple-500/20 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="humu-neon-card rounded-2xl px-4 py-3 text-sm text-purple-200">
              HUMU AI is thinking...
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl p-3 bg-rose-500/15 border border-rose-400/40 text-xs sm:text-sm text-rose-200">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div className="sticky bottom-18 z-20 pt-2">
        {attachedImage && (
          <div className="mb-2 inline-flex items-center gap-2 p-2 rounded-xl humu-neon-card">
            <img
              src={attachedImage.dataUrl}
              alt="Selected preview"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-lg object-cover"
            />
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached image"
              className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-200 flex items-center justify-center hover:bg-rose-500/35 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {interimTranscript && (
          <p className="mb-1.5 text-xs text-sky-300 italic px-1">
            Listening: {interimTranscript}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="humu-neon-card rounded-2xl p-2 flex items-center gap-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImagePick}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach image"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-purple-200 hover:text-white hover:bg-purple-500/25 transition-colors cursor-pointer"
          >
            <ImagePlus className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message HUMU AI..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder:text-purple-300/50 focus:outline-none px-1"
          />

          <button
            type="button"
            onClick={handleVoiceMic}
            aria-label={isListening ? "Stop voice input" : "Start voice input"}
            className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              isListening
                ? "bg-sky-500/35 text-sky-100 border border-sky-400"
                : "text-sky-200 hover:text-white hover:bg-sky-500/20"
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="submit"
            disabled={loading || (!input.trim() && !attachedImage)}
            aria-label="Send message"
            className="min-w-[44px] min-h-[44px] rounded-xl humu-orb-glow text-white flex items-center justify-center disabled:opacity-45 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
