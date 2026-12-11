export type PermissionKey =
  | "microphone"
  | "camera"
  | "screen"
  | "wakeLock"
  | "geolocation"
  | "notifications"
  | "audio"
  | "clipboard"
  | "storage";

export function explainDeviceError(
  context: "microphone" | "camera" | "screen" | "location" | "notifications" | "wakeLock" | "clipboard" | "live" | "weather",
  err: unknown
): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    if (context === "live" || context === "weather") {
      return "ইন্টারনেট সংযোগ বন্ধ আছে — তাই লাইভ সেবা চালু করা যাচ্ছে না। Wi-Fi বা মোবাইল ডেটা চালু করে আবার চেষ্টা করুন।";
    }
  }

  const name =
    err instanceof DOMException || err instanceof Error
      ? err.name
      : "";
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === "string"
      ? err
      : "";

  const isDenied =
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    msg.toLowerCase().includes("permission") ||
    msg.toLowerCase().includes("denied");

  const isMissing =
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError";

  const isBusy =
    name === "NotReadableError" ||
    name === "TrackStartError";

  if (context === "microphone" || context === "live") {
    if (isDenied) {
      return "মাইক্রোফোন পারমিশন বন্ধ/ব্লক করা আছে — তাই আপনার কথা শুনতে পারছি না। Settings > Permissions অথবা ব্রাউজারের অ্যাড্রেস বারের 🔒 আইকন থেকে Microphone Allow করুন।";
    }
    if (isMissing) {
      return "এই ডিভাইসে চালু কোনো মাইক্রোফোন পাওয়া যায়নি — তাই ভয়েস চালু করা যাচ্ছে না। মাইক বা হেডফোন কানেকশন চেক করুন।";
    }
    if (isBusy) {
      return "অন্য একটি অ্যাপ (যেমন ফোন কল বা রেকর্ডার) এই মুহূর্তে মাইক্রোফোন ব্যবহার করছে — তাই মাইক চালু করা যাচ্ছে না। ওই অ্যাপটি বন্ধ করে আবার চেষ্টা করুন।";
    }
  }

  if (context === "camera") {
    if (isDenied) {
      return "ক্যামেরা পারমিশন নেই/ব্লক করা আছে — তাই ক্যামেরা চালু করতে পারছি না। Settings > Permissions অথবা 🔒 আইকন থেকে Camera Allow করুন, অথবা নিচে Gallery দিয়ে ছবি দিন।";
    }
    if (isMissing) {
      return "এই ডিভাইসে সচল কোনো ক্যামেরা পাওয়া যায়নি — তাই ছবি তোলা যাচ্ছে না। চাইলে Gallery থেকে ছবি আপলোড করতে পারেন।";
    }
    if (isBusy) {
      return "অন্য একটি অ্যাপ ক্যামেরা ব্যবহার করছে — তাই এখানে ক্যামেরা খোলা যাচ্ছে না।";
    }
  }

  if (context === "screen") {
    if (name === "AbortError") {
      return "আপনি স্ক্রিন শেয়ার সিলেকশন বাতিল করেছেন — আবার 'স্ক্রিন চালু করুন' বাটনে চাপ দিয়ে স্ক্রিন বেছে নিন।";
    }
    if (isDenied) {
      return "স্ক্রিন পারমিশন দেওয়া হয়নি বা ব্রাউজার থেকে ব্লক করা আছে — তাই স্ক্রিন দেখা সম্ভব হচ্ছে না। অনুমতি দিয়ে আবার চেষ্টা করুন।";
    }
    return "এই মোবাইল ব্রাউজার বা ওয়েবভিউ সরাসরি Screen Capture সাপোর্ট করছে না — তবে আপনি স্ক্রিনশট তুলে Camera / Chat-এ দিলে আমি পুরো স্ক্রিন পড়ে সাহায্য করতে পারব।";
  }

  if (context === "location" || context === "weather") {
    if (isDenied || (typeof err === "object" && err !== null && "code" in err && (err as { code?: number }).code === 1)) {
      return "লোকেশন (GPS) পারমিশন বন্ধ আছে — তাই আপনার সঠিক এলাকার আবহাওয়া জানা যাচ্ছে না। Settings > Permissions থেকে Location চালু করুন অথবা নিচে শহরের নাম লিখে দিন।";
    }
    if (typeof err === "object" && err !== null && "code" in err && (err as { code?: number }).code === 2) {
      return "ডিভাইসের GPS সিগন্যাল পাওয়া যাচ্ছে না — ফোনের Location সুইচ চালু করে আবার চেষ্টা করুন।";
    }
    if (typeof err === "object" && err !== null && "code" in err && (err as { code?: number }).code === 3) {
      return "লোকেশন খুঁজতে সময় বেশি লাগছে — খোলা জায়গায় গিয়ে আবার আপডেট করুন অথবা ম্যানুয়ালি শহর বেছে নিন।";
    }
  }

  if (context === "notifications") {
    return "নোটিফিকেশন পারমিশন ব্রাউজারে ব্লক করা আছে — তাই অ্যালার্ম বা রিমাইন্ডার অ্যালার্ট দেখানো যাচ্ছে না। 🔒 আইকন থেকে Notifications Allow করুন।";
  }

  if (context === "wakeLock") {
    return "ব্যাটারি সেভার মোড বা ব্রাউজার সীমাবদ্ধতার কারণে স্ক্রিন সবসময় অন রাখা (Wake Lock) চালু করা যায়নি।";
  }

  if (context === "clipboard") {
    return "ব্রাউজার থেকে Clipboard কপি-পেস্ট পারমিশন ব্লক করা আছে — অ্যাড্রেস বারের 🔒 আইকন থেকে Clipboard Allow করুন।";
  }

  return msg || "এই ফিচারটি চালু করতে প্রয়োজনীয় পারমিশন বা ব্রাউজার সাপোর্ট পাওয়া যায়নি।";
}
