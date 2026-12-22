import { useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { apiRequest, getApiBaseUrl, setAccessToken, setApiBaseUrl, type SessionUser } from "../api/client";
import { Banner, Card, Field, PrimaryButton } from "../components/ui";
import { COLORS } from "../theme";

const DEMO_ACCOUNTS = [
  { label: "Installer", email: "sanjay@apexhvac.com" },
  { label: "Advisor", email: "rahul@apexhvac.com" },
  { label: "Lender", email: "lender@sbi.co.in" },
  { label: "Operations", email: "ayesha@greenquote.io" },
];

export function LoginScreen({
  onAuthenticated,
  onOpenHomeownerQuote,
  onOpenOnboarding,
}: {
  onAuthenticated: (user: SessionUser) => void;
  onOpenHomeownerQuote: (token: string) => void;
  onOpenOnboarding: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [quoteToken, setQuoteToken] = useState("demo-token");
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setError(null);
    setBusy(true);
    try {
      setApiBaseUrl(serverUrl);
      if (mfaToken) {
        const res = await apiRequest<{ user: SessionUser; accessToken?: string }>("/v1/auth/mfa/verify", {
          method: "POST",
          body: JSON.stringify({ mfaToken, code: mfaCode }),
        });
        if (res.accessToken) setAccessToken(res.accessToken);
        onAuthenticated(res.user);
        return;
      }

      const res = await apiRequest<{
        mfaRequired?: boolean;
        mfaToken?: string;
        user?: SessionUser;
        accessToken?: string;
      }>("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (res.mfaRequired && res.mfaToken) {
        setMfaToken(res.mfaToken);
        return;
      }
      if (res.accessToken) setAccessToken(res.accessToken);
      if (res.user) {
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <Text style={styles.brand}>GreenQuote Mobile</Text>
        <Text style={styles.subtitle}>
          Embedded solar quotes, PM Surya Ghar subsidies, and instant bank EMI offers.
        </Text>
      </View>

      {error && <Banner text={error} tone="error" />}

      <Card>
        <Text style={styles.sectionTitle}>Partner Sign In</Text>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@company.in"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
        />
        {mfaToken && (
          <Field
            label="Authenticator 6-digit code"
            value={mfaCode}
            onChangeText={setMfaCode}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="123456"
          />
        )}
        <PrimaryButton
          title={mfaToken ? "Verify 2FA Code" : "Sign In"}
          onPress={() => void handleLogin()}
          loading={busy}
        />

        <Text style={styles.helperLabel}>One-tap demo accounts (Password123!):</Text>
        <View style={styles.chipRow}>
          {DEMO_ACCOUNTS.map((acc) => (
            <Pressable
              key={acc.email}
              onPress={() => {
                setEmail(acc.email);
                setPassword("Password123!");
                setMfaToken(null);
                setError(null);
              }}
              style={styles.chip}
            >
              <Text style={styles.chipText}>{acc.label}</Text>
            </Pressable>
          ))}
        </View>
        <PrimaryButton
          title="Register as Partner Installer"
          variant="secondary"
          onPress={onOpenOnboarding}
        />
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Homeowner Quote Access</Text>
        <Text style={styles.mutedText}>
          Received a GreenQuote link? Open your solar proposal, verify by OTP, and compare lender offers.
        </Text>
        <Field
          label="Quote Token"
          value={quoteToken}
          onChangeText={setQuoteToken}
          autoCapitalize="none"
          placeholder="demo-token"
        />
        <PrimaryButton
          title="Open Homeowner Quote"
          variant="secondary"
          onPress={() => {
            setApiBaseUrl(serverUrl);
            onOpenHomeownerQuote(quoteToken.trim() || "demo-token");
          }}
        />
      </Card>

      <Pressable onPress={() => setShowServerConfig((v) => !v)} style={styles.serverToggle}>
        <Text style={styles.serverToggleText}>
          {showServerConfig ? "Hide API Server Settings" : `API Server: ${serverUrl}`}
        </Text>
      </Pressable>

      {showServerConfig && (
        <Card>
          <Field
            label="GreenQuote API Base URL"
            value={serverUrl}
            onChangeText={(val) => {
              setServerUrl(val);
              setApiBaseUrl(val);
            }}
            autoCapitalize="none"
            placeholder="http://10.0.2.2:3000"
          />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  hero: {
    paddingTop: 8,
    gap: 4,
  },
  brand: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.ink,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkSoft,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.ink,
  },
  mutedText: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.inkSoft,
  },
  helperLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkMuted,
    marginTop: 4,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.mist,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.ink,
  },
  serverToggle: {
    alignItems: "center",
    paddingVertical: 8,
  },
  serverToggleText: {
    fontSize: 12,
    color: COLORS.inkMuted,
  },
});
