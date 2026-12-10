import { useState } from "react";
import { Check, Copy, MessageSquare, Phone, X } from "lucide-react";
import type { SavedContact } from "../types/humu";

export interface PendingActionDraft {
  type: "phone_call" | "send_sms";
  contactName: string;
  phoneNumber: string;
  smsBody: string;
}

interface ActionDispatchModalProps {
  draft: PendingActionDraft | null;
  contacts: SavedContact[];
  onClose: () => void;
}

export function ActionDispatchModal({
  draft,
  contacts,
  onClose,
}: ActionDispatchModalProps) {
  const [phone, setPhone] = useState(draft?.phoneNumber || "");
  const [body, setBody] = useState(draft?.smsBody || "");
  const [copied, setCopied] = useState(false);

  if (!draft) return null;

  const cleanPhone = phone.replace(/[^\d+]/g, "");
  const isCall = draft.type === "phone_call";
  const smsHref = `sms:${encodeURIComponent(cleanPhone)}?body=${encodeURIComponent(body)}`;
  const telHref = `tel:${encodeURIComponent(cleanPhone)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md humu-neon-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl humu-orb-glow flex items-center justify-center text-white">
              {isCall ? (
                <Phone className="w-5 h-5" />
              ) : (
                <MessageSquare className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                {isCall ? "Phone Call Ready" : "SMS Composer"}
              </h3>
              <p className="text-xs text-purple-200/80">
                {draft.contactName
                  ? `Recipient: ${draft.contactName}`
                  : "Enter or select a contact number"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-purple-200 hover:text-white hover:bg-purple-500/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Saved Contact Quick Picker */}
        {contacts.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {contacts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPhone(c.phone)}
                className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                  phone === c.phone
                    ? "bg-purple-600/50 border-fuchsia-400 text-white"
                    : "bg-[#08051c] border-purple-400/30 text-purple-200"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        <div>
          <label className="block text-xs text-purple-200 mb-1">
            Phone Number
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +8801712345678"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/40 text-sm text-white font-mono-num focus:outline-none focus:border-sky-400"
          />
        </div>

        {!isCall && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-purple-200">SMS Message</label>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(body);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="text-xs text-sky-300 flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#08051c] border border-purple-400/40 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>
        )}

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-[#08051c] border border-purple-400/35 text-xs font-semibold text-purple-200 cursor-pointer"
          >
            Cancel
          </button>

          {isCall ? (
            <a
              href={cleanPhone ? telHref : undefined}
              onClick={(e) => {
                if (!cleanPhone) e.preventDefault();
                else onClose();
              }}
              className={`flex-1 min-h-[44px] rounded-xl humu-orb-glow text-white text-xs font-bold flex items-center justify-center gap-2 ${
                !cleanPhone ? "opacity-45 pointer-events-none" : ""
              }`}
            >
              <Phone className="w-4 h-4" />
              <span>Open Dialer & Call</span>
            </a>
          ) : (
            <a
              href={smsHref}
              onClick={() => onClose()}
              className="flex-1 min-h-[44px] rounded-xl humu-orb-glow text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Open SMS App</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
