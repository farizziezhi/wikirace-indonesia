"use client";

import type Ably from "ably";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChatCircleDots, X } from "@phosphor-icons/react";

import { avatarColor, initials } from "@/lib/avatar";
import type { ChatMessage, Room } from "@/lib/types";
import { MAX_CHAT_LENGTH } from "@/lib/room";
import { translations } from "@/lib/translations";
import { playChatBeep, playPitRadioClick, speakRadioMessage } from "@/lib/race-audio";
import { getPlayerToken } from "@/lib/client-id";
import { useUiLang } from "@/lib/use-ui-lang";

interface ChatPanelProps {
  room: Room;
  currentClientId: string;
  ablyChannel: Ably.RealtimeChannel;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

/** Maks pesan di buffer lokal (ring buffer). */
const MAX_MESSAGES = 50;
/** Cooldown kirim pesan (ms). */
const SEND_COOLDOWN_MS = 1000;

export default function ChatPanel({
  room,
  currentClientId,
  ablyChannel,
  isExpanded,
  onToggleExpand,
}: ChatPanelProps) {
  const language = useUiLang();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [sendCooldown, setSendCooldown] = useState(false);
  const [prevIsExpanded, setPrevIsExpanded] = useState(isExpanded);

  const quickMessages =
    language === "en"
      ? ["Need help!", "Ready!", "Stuck!", "Almost there!", "Lost!", "Change strategy!"]
      : ["Butuh bantuan!", "Siap!", "Macet!", "Hampir sampai!", "Tersesat!", "Ganti strategi!"];

  // Clear unread count when panel becomes expanded (in render phase).
  if (isExpanded !== prevIsExpanded) {
    setPrevIsExpanded(isExpanded);
    if (isExpanded) {
      setUnreadCount(0);
    }
  }

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll/focus when expanded.
  useEffect(() => {
    if (isExpanded) {
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
        inputRef.current?.focus();
      });
    }
  }, [isExpanded]);

  // Subscribe chat_message dari Ably.
  useEffect(() => {
    function handleMessage(msg: Ably.Message) {
      const data = msg.data as ChatMessage;
      if (!data?.id) return;

      setMessages((prev) => {
        const next = [...prev, data];
        return next.length > MAX_MESSAGES ? next.slice(-MAX_MESSAGES) : next;
      });

      // Play text-to-speech if it's a team radio transmission
      if (data.text.startsWith("📻")) {
        speakRadioMessage(data.text, language);
      } else if (data.clientId !== currentClientId) {
        playChatBeep();
      }

      // Increment unread kalau panel collapsed.
      if (!isExpanded) {
        setUnreadCount((c) => c + 1);
      }
    }

    void ablyChannel.subscribe("chat_message", handleMessage);
    return () => {
      ablyChannel.unsubscribe("chat_message", handleMessage);
    };
  }, [ablyChannel, isExpanded]);

  // Auto-scroll ke bawah kalau user sudah di bawah.
  useEffect(() => {
    if (isExpanded && isAtBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isExpanded]);

  // Track apakah user scroll di bawah.
  function handleScroll() {
    const el = scrollContainerRef.current;
    if (!el) return;
    const threshold = 40;
    isAtBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  }

  // Toggle expand/collapse.
  function toggleExpand() {
    onToggleExpand();
  }

  // Kirim pesan.
  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text || sendCooldown) return;

    setInputText("");
    setSendCooldown(true);

    try {
      await fetch("/api/room/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
          text,
        }),
      });
    } catch {
      // ignore — pesan ephemeral, tidak kritis
    }

    setTimeout(() => setSendCooldown(false), SEND_COOLDOWN_MS);
  }, [inputText, sendCooldown, room.id, currentClientId]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
    if (e.key === "Escape") {
      toggleExpand();
    }
  }

  const canSend = inputText.trim().length > 0 && !sendCooldown;
  const t = translations[language];

  // ------- Collapsed mode -------
  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={toggleExpand}
        className="fixed bottom-4 left-4 z-35 flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-charcoal-text py-2 px-4 text-xs sm:text-sm font-extrabold text-warm-cream shadow-lg transition hover:bg-charcoal-deep cursor-pointer"
        aria-label={language === "en" ? `Open chat${unreadCount > 0 ? `, ${unreadCount} new messages` : ""}` : `Buka obrolan${unreadCount > 0 ? `, ${unreadCount} pesan baru` : ""}`}
      >
        <ChatCircleDots size={16} weight="bold" className="text-lime-accent" />
        <span>{t.chat}</span>
        {unreadCount > 0 && (
          <span
            className="bg-lime-accent text-charcoal-text inline-flex items-center justify-center font-extrabold rounded-full min-w-[18px] h-[18px] px-1.5 text-[11px]"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
    );
  }

  // ------- Expanded mode -------
  return (
    <div
      className="fixed bottom-4 left-4 right-4 mx-auto z-35 flex flex-col rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white shadow-xl sm:left-4 sm:right-auto sm:mx-0 overflow-hidden"
      style={{
        width: "auto",
        maxWidth: 320,
        maxHeight: "min(360px, calc(100dvh - 100px))",
        zIndex: 35,
      }}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-warm-gray bg-warm-cream px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-charcoal-text text-sm">
          <ChatCircleDots size={16} weight="bold" />
          <span>{t.chat}</span>
        </span>
        <button
          type="button"
          onClick={toggleExpand}
          className="flex h-8 w-8 items-center justify-center rounded-full text-charcoal-text/70 hover:bg-light-beige hover:text-charcoal-text transition cursor-pointer"
          aria-label={language === "en" ? "Close chat" : "Tutup obrolan"}
        >
          <X size={15} weight="bold" />
        </button>
      </div>

      {/* Message list */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-label={language === "en" ? "Chat messages" : "Pesan obrolan"}
        className="flex-1 overflow-y-auto px-3 py-2"
        style={{ minHeight: 120 }}
      >
        {messages.length === 0 ? (
          <p
            className="py-4 text-center italic text-charcoal-text/50"
            style={{ fontSize: "13px" }}
          >
            {t.noMessages}
          </p>
        ) : (
          messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              isMe={msg.clientId === currentClientId}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Radio Messages */}
      <div className="quick-chat-container shrink-0 border-t border-warm-gray bg-warm-cream/40 px-2 py-1.5 flex gap-1.5 overflow-x-auto w-full">
        <style jsx={false}>{`
          .quick-chat-container {
            scroll-behavior: smooth;
            -webkit-overflow-scrolling: touch;
          }
          .quick-chat-container::-webkit-scrollbar {
            height: 4px;
          }
          .quick-chat-container::-webkit-scrollbar-track {
            background: rgba(0, 0, 0, 0.05);
            border-radius: 2px;
          }
          .quick-chat-container::-webkit-scrollbar-thumb {
            background: rgba(0, 0, 0, 0.25);
            border-radius: 2px;
          }
          .quick-chat-container::-webkit-scrollbar-thumb:hover {
            background: rgba(0, 0, 0, 0.45);
          }
        `}</style>
        {quickMessages.map((msg) => (
          <button
            key={msg}
            type="button"
            onClick={async () => {
              if (sendCooldown) return;
              playPitRadioClick();
              try {
                await fetch("/api/room/chat", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "X-Player-Token": getPlayerToken(room.id),
                  },
                  body: JSON.stringify({
                    roomId: room.id,
                    clientId: currentClientId,
                    text: msg,
                  }),
                });
              } catch {}
              setSendCooldown(true);
              setTimeout(() => setSendCooldown(false), SEND_COOLDOWN_MS);
            }}
            disabled={sendCooldown}
            className="shrink-0 rounded-full border border-warm-gray bg-pure-white px-3 py-1 text-xs font-bold text-charcoal-text transition hover:bg-light-beige disabled:opacity-40 cursor-pointer"
          >
            {msg}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="shrink-0 border-t border-warm-gray p-2">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value.slice(0, MAX_CHAT_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder={t.typeMessage}
            maxLength={MAX_CHAT_LENGTH}
            className="flex-1 border-none bg-warm-cream text-charcoal-text outline-none"
            style={{
              borderRadius: "var(--radius-input)",
              padding: "8px 12px",
              fontSize: "14px",
              fontFamily: "var(--font-roobert)",
            }}
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!canSend}
            className="bg-lime-accent text-charcoal-text shrink-0 transition disabled:opacity-40"
            style={{
              borderRadius: "var(--radius-button)",
              padding: "8px 14px",
              fontWeight: 700,
              fontSize: "13px",
              cursor: canSend ? "pointer" : "not-allowed",
            }}
          >
            {t.send}
          </button>
        </div>
        {inputText.length > MAX_CHAT_LENGTH * 0.8 && (
          <p
            className="mt-1 text-right text-charcoal-text/50"
            style={{ fontSize: "11px" }}
          >
            {inputText.length}/{MAX_CHAT_LENGTH}
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Sub-components
// ============================================================

function ChatBubble({
  message,
  isMe,
}: {
  message: ChatMessage;
  isMe: boolean;
}) {
  const color = avatarColor(message.username);

  return (
    <div
      className="mb-2 flex items-start gap-2"
      style={{
        flexDirection: isMe ? "row-reverse" : "row",
      }}
    >
      {/* Avatar */}
      <span
        className="flex shrink-0 items-center justify-center font-extrabold uppercase text-pure-white"
        style={{
          width: 28,
          height: 28,
          borderRadius: "9999px",
          background: color,
          fontSize: 10,
        }}
        aria-hidden
      >
        {initials(message.username)}
      </span>

      {/* Bubble */}
      <div
        className="min-w-0"
        style={{
          maxWidth: "75%",
        }}
      >
        <div
          className="font-bold text-charcoal-text"
          style={{
            fontSize: "11px",
            marginBottom: 2,
            textAlign: isMe ? "right" : "left",
          }}
        >
          {message.username}
        </div>
        <div
          className="bg-warm-cream text-charcoal-text"
          style={{
            borderRadius: "var(--radius-input)",
            padding: "6px 10px",
            fontSize: "14px",
            lineHeight: 1.4,
            wordBreak: "break-word",
            border: "1px solid var(--color-warm-gray)",
            textAlign: isMe ? "right" : "left",
          }}
        >
          {message.text}
        </div>
      </div>
    </div>
  );
}
