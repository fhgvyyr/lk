import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  Monitor,
  RefreshCw,
  Send,
  SwitchCamera,
  Volume2,
} from "lucide-react";
import { sendChatMessage } from "../services/api";
import type { HistoryEntry, UserSettings } from "../types/humu";
import { explainDeviceError } from "../utils/diagnostics";

interface CameraScreenProps {
  settings: UserSettings;
  onAddHistory: (entry: HistoryEntry) => void;
  onSpeak: (text: string) => void;
}

export function CameraScreen({
  settings,
  onAddHistory,
  onSpeak,
}: CameraScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("Analyze this image and explain what you see.");
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "এই ব্রাউজারে সরাসরি ক্যামেরা অ্যাক্সেস নেই — নিচের Gallery বাটনে ট্যাপ করে ছবি আপলোড করতে পারবেন।"
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraReady(true);
      } catch (err) {
        setCameraError(explainDeviceError("camera", err));
      }
    },
    [stopCamera]
  );

  const handleScreenCapture = async () => {
    setCameraError(null);
    setApiError(null);
    const md = navigator.mediaDevices as MediaDevices & {
      getDisplayMedia?: (opts: MediaStreamConstraints) => Promise<MediaStream>;
    };
    if (!md?.getDisplayMedia) {
      setApiError(explainDeviceError("screen", new Error("Unsupported")));
      return;
    }
    try {
      const displayStream = await md.getDisplayMedia({ video: true, audio: false });
      const track = displayStream.getVideoTracks()[0];
      const tempVideo = document.createElement("video");
      tempVideo.srcObject = displayStream;
      tempVideo.muted = true;
      await tempVideo.play();
      await new Promise((r) => window.setTimeout(r, 150));

      const canvas = canvasRef.current || document.createElement("canvas");
      canvas.width = tempVideo.videoWidth || 1280;
      canvas.height = tempVideo.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
        setCapturedImage(canvas.toDataURL("image/jpeg", 0.9));
        setAnalysis(null);
        setPrompt("এই স্ক্রিনে কী লেখা আছে বা কী দেখা যাচ্ছে তা বিস্তারিত বুঝিয়ে বলো।");
        stopCamera();
      }
      if (track) track.stop();
      displayStream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      setApiError(explainDeviceError("screen", err));
    }
  };

  useEffect(() => {
    if (!capturedImage) {
      startCamera(facingMode);
    }
    return () => stopCamera();
  }, [capturedImage, facingMode, startCamera, stopCamera]);

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    setCapturedImage(dataUrl);
    setAnalysis(null);
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCapturedImage(reader.result);
        setAnalysis(null);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAnalyze = async () => {
    if (!capturedImage || analyzing) return;
    setAnalyzing(true);
    setApiError(null);
    try {
      const res = await sendChatMessage({
        message: prompt.trim() || "Analyze this image in detail.",
        imageBase64: capturedImage,
        imageMimeType: "image/jpeg",
        userName: settings.userName,
        language: settings.language,
        aiResponseDepth: settings.aiResponseDepth,
      });
      setAnalysis(res.reply);
      onAddHistory({
        id: `${Date.now()}-cam`,
        category: "camera",
        prompt: prompt.trim() || "Camera Vision Analysis",
        response: res.reply,
        imageUrl: capturedImage,
        timestamp: new Date().toISOString(),
      });
      if (settings.autoSpeakReplies) {
        onSpeak(res.reply);
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Image analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="humu-neon-card rounded-2xl overflow-hidden">
        <div className="relative aspect-[4/3] sm:aspect-video bg-[#050312] flex items-center justify-center">
          {!capturedImage ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#07051b]/90">
                  <Camera className="w-10 h-10 text-purple-300 mb-3" />
                  <p className="text-sm text-purple-100 max-w-sm">
                    {cameraError || "Starting device camera..."}
                  </p>
                  <button
                    type="button"
                    onClick={() => uploadRef.current?.click()}
                    className="mt-4 px-4 py-2.5 rounded-xl humu-orb-glow text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>Upload Photo Instead</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <img
              src={capturedImage}
              alt="Captured snapshot"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-black"
            />
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Camera Controls Bar */}
        <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-purple-500/25">
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />

          {!capturedImage ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === "environment" ? "user" : "environment"))
                }
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-purple-950/60 border border-purple-400/35 text-xs font-medium text-purple-100 flex items-center gap-2 hover:border-sky-400/60 cursor-pointer"
              >
                <SwitchCamera className="w-4 h-4" />
                <span>Flip Camera</span>
              </button>

              <button
                type="button"
                onClick={handleCapture}
                disabled={!cameraReady}
                className="min-h-[44px] px-5 py-2 rounded-xl humu-orb-glow text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Take Photo</span>
              </button>

              <button
                type="button"
                onClick={handleScreenCapture}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-purple-950/60 border border-purple-400/35 text-xs font-medium text-sky-100 flex items-center gap-2 hover:border-sky-400/60 cursor-pointer"
              >
                <Monitor className="w-4 h-4" />
                <span>Screen</span>
              </button>

              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-purple-950/60 border border-purple-400/35 text-xs font-medium text-sky-100 flex items-center gap-2 hover:border-sky-400/60 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span>Gallery</span>
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between w-full gap-2">
              <button
                type="button"
                onClick={() => {
                  setCapturedImage(null);
                  setAnalysis(null);
                  setApiError(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-purple-950/60 border border-purple-400/35 text-xs font-medium text-purple-100 flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-purple-950/60 border border-purple-400/35 text-xs font-medium text-sky-100 flex items-center gap-2 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span>Choose Another</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Vision Prompt & Submit */}
      {capturedImage && (
        <div className="humu-neon-card rounded-2xl p-4 space-y-3">
          <label className="block text-xs font-medium text-purple-200">
            Ask HUMU AI about this photo
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              "What is in this photo?",
              "Read & translate any text in this image",
              "Summarize the key details",
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setPrompt(preset)}
                className="px-3 py-1.5 rounded-lg text-xs bg-purple-900/45 border border-purple-400/30 text-purple-100 hover:border-fuchsia-400/60 cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0b0724] border border-purple-400/35 text-sm text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="min-h-[44px] px-5 rounded-xl humu-orb-glow text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{analyzing ? "Analyzing..." : "Analyze"}</span>
            </button>
          </div>
        </div>
      )}

      {apiError && (
        <div className="rounded-xl p-3 bg-rose-500/15 border border-rose-400/40 text-xs sm:text-sm text-rose-200">
          {apiError}
        </div>
      )}

      {analysis && (
        <div className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-sky-200">
              HUMU AI Vision Result
            </h3>
            <button
              type="button"
              onClick={() => onSpeak(analysis)}
              className="px-3 py-1.5 rounded-lg text-xs text-sky-100 bg-sky-500/20 border border-sky-400/40 flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Speak</span>
            </button>
          </div>
          <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
            {analysis}
          </p>
        </div>
      )}
    </div>
  );
}
