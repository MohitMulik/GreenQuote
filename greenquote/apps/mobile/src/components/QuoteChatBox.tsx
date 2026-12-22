import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { apiRequest } from "../api/client";
import { Banner, Card, Field, PrimaryButton, StatusPill } from "./ui";
import { COLORS } from "../theme";

export interface QuoteMessage {
  id: string;
  senderRole: "homeowner" | "contractor" | "operations";
  senderName: string;
  body: string;
  createdAt: string;
}

export function QuoteChatBox({ quoteId, title = "Quote Chat" }: { quoteId: string; title?: string }) {
  const [messages, setMessages] = useState<QuoteMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const res = await apiRequest<{ messages: QuoteMessage[] }>(
        `/v1/quotes/${encodeURIComponent(quoteId)}/messages`
      );
      setMessages(res.messages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load messages.");
    }
  }, [quoteId]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  async function handleSend() {
    if (!draft.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ messages: QuoteMessage[] }>(
        `/v1/quotes/${encodeURIComponent(quoteId)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body: draft.trim() }),
        }
      );
      setMessages(res.messages ?? []);
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <StatusPill label={`${messages.length} msgs`} tone="neutral" />
      </View>

      {error && <Banner text={error} tone="error" />}

      {messages.length === 0 ? (
        <Text style={styles.empty}>No messages yet. Ask a question about equipment, subsidy, or installation.</Text>
      ) : (
        <View style={styles.list}>
          {messages.map((m) => (
            <View
              key={m.id}
              style={[styles.bubble, m.senderRole === "homeowner" ? styles.bubbleHomeowner : styles.bubbleStaff]}
            >
              <Text style={styles.sender}>
                {m.senderName} · {m.senderRole}
              </Text>
              <Text style={styles.body}>{m.body}</Text>
            </View>
          ))}
        </View>
      )}

      <Field
        label="Message"
        value={draft}
        onChangeText={setDraft}
        placeholder="Type a message..."
      />
      <PrimaryButton title="Send Message" onPress={() => void handleSend()} loading={busy} />
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  empty: { fontSize: 13, color: COLORS.inkMuted },
  list: { gap: 8 },
  bubble: { borderRadius: 12, padding: 10, gap: 2 },
  bubbleHomeowner: { backgroundColor: COLORS.leafLight },
  bubbleStaff: { backgroundColor: COLORS.mist, borderWidth: 1, borderColor: COLORS.line },
  sender: { fontSize: 11, fontWeight: "700", color: COLORS.inkMuted },
  body: { fontSize: 14, color: COLORS.ink },
});
