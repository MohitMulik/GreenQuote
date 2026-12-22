"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Loader2, MessageSquare, Send } from "lucide-react";
import { apiFetch, readApiError } from "@/lib/api";

export interface QuoteChatMessage {
  id: string;
  senderRole: "homeowner" | "contractor" | "operations";
  senderName: string;
  body: string;
  createdAt: string;
}

export function QuoteChatPanel({
  quoteId,
  title = "Messages with your installer",
  placeholder = "Ask about panel specs, subsidy or installation timeline…",
}: {
  quoteId: string;
  title?: string;
  placeholder?: string;
}) {
  const [messages, setMessages] = useState<QuoteChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/v1/quotes/${encodeURIComponent(quoteId)}/messages`);
      if (!res.ok) {
        setError(await readApiError(res, "Could not load messages."));
        return;
      }
      const data = (await res.json()) as { messages?: QuoteChatMessage[] };
      setMessages(data.messages ?? []);
    } catch {
      setError("Could not reach the messaging service.");
    } finally {
      setLoading(false);
    }
  }, [quoteId]);

  useEffect(() => {
    void fetchMessages();
  }, [fetchMessages]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await apiFetch(`/v1/quotes/${encodeURIComponent(quoteId)}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: draft.trim() }),
      });
      if (!res.ok) {
        setError(await readApiError(res, "Could not send message."));
        return;
      }
      const data = (await res.json()) as { messages?: QuoteChatMessage[] };
      setMessages(data.messages ?? []);
      setDraft("");
    } catch {
      setError("Could not reach the messaging service.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink sm:text-lg">
          <MessageSquare className="h-4 w-4 text-leaf" aria-hidden />
          {title}
        </h2>
        <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold text-ink-muted tabular">
          {messages.length}
        </span>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto pr-1">
        {loading ? (
          <p className="flex items-center gap-2 py-4 text-xs text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Loading messages…
          </p>
        ) : messages.length === 0 ? (
          <p className="rounded-xl bg-mist px-3 py-4 text-center text-xs text-ink-muted">
            No messages yet. Start a conversation below.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-3.5 py-2.5 text-sm ${
                m.senderRole === "homeowner"
                  ? "bg-leaf-light/70 text-ink"
                  : "border border-line bg-mist text-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink-muted">
                <span>
                  {m.senderName} ({m.senderRole})
                </span>
                <span className="tabular">
                  {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                </span>
              </div>
              <p className="mt-1 break-words text-sm text-ink">{m.body}</p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          maxLength={1000}
          className="min-h-11 flex-1 rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-leaf px-4 text-sm font-semibold text-white transition-colors hover:bg-leaf-dark disabled:opacity-50"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </section>
  );
}
