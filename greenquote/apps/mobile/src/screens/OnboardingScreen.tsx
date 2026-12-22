import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { apiRequest } from "../api/client";
import { Banner, Card, Field, PrimaryButton, StatusPill } from "../components/ui";
import { COLORS } from "../theme";

export function OnboardingScreen({ onBack }: { onBack: () => void }) {
  const [legalName, setLegalName] = useState("SunVolt Green Energy Pvt. Ltd.");
  const [tradeName, setTradeName] = useState("SunVolt Solar");
  const [gstin, setGstin] = useState("07AAACG1829M1ZF");
  const [street, setStreet] = useState("B-42, Sector 62");
  const [city, setCity] = useState("Noida");
  const [stateCode, setStateCode] = useState("UP");
  const [pinCode, setPinCode] = useState("201309");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+91 98110 54321");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    contractorId: string;
    qrCodeDataUrl?: string;
  } | null>(null);

  async function handleRegister() {
    setError(null);
    if (!agreed) {
      setError("Please accept the partner agreement and same-price rule.");
      return;
    }
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError("Enter owner full name, email, and a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ contractorId: string; qrCodeDataUrl?: string }>("/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          legalName: legalName.trim(),
          tradeName: tradeName.trim() || undefined,
          gstin: gstin.trim().toUpperCase(),
          businessAddress: {
            street: street.trim(),
            city: city.trim(),
            state: stateCode.trim().toUpperCase().slice(0, 2),
            pinCode: pinCode.trim(),
          },
          owner: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
          },
          platformAgreement: {
            version: "2026-v1",
            accepted: true,
          },
        }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit registration.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <Text style={styles.title}>Partner Onboarding</Text>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </View>

      {error && <Banner text={error} tone="error" />}

      {result ? (
        <Card>
          <StatusPill label="SUBMITTED FOR KYB" tone="leaf" />
          <Text style={styles.sectionTitle}>Application Submitted</Text>
          <Text style={styles.muted}>
            Partner ID: {result.contractorId}. Operations reviews GSTIN & MNRE empanelment within 4 business hours.
          </Text>
          {result.qrCodeDataUrl && (
            <View style={styles.qrBox}>
              <Text style={styles.qrLabel}>Scan to configure 2FA Authenticator</Text>
              <Image source={{ uri: result.qrCodeDataUrl }} style={styles.qrImg} />
            </View>
          )}
          <PrimaryButton title="Sign In" onPress={onBack} />
        </Card>
      ) : (
        <>
          <Card>
            <Text style={styles.sectionTitle}>Business Details</Text>
            <Field label="Legal Business Name" value={legalName} onChangeText={setLegalName} />
            <Field label="Trade Name" value={tradeName} onChangeText={setTradeName} />
            <Field label="GSTIN" value={gstin} onChangeText={setGstin} autoCapitalize="characters" maxLength={15} />
            <Field label="Street Address" value={street} onChangeText={setStreet} />
            <View style={styles.row}>
              <View style={styles.flex1}>
                <Field label="City" value={city} onChangeText={setCity} />
              </View>
              <View style={styles.w72}>
                <Field label="State" value={stateCode} onChangeText={setStateCode} maxLength={2} />
              </View>
              <View style={styles.w96}>
                <Field label="PIN" value={pinCode} onChangeText={setPinCode} keyboardType="numeric" maxLength={6} />
              </View>
            </View>
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Authorised Owner Account</Text>
            <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="e.g. Ananya Deshmukh" />
            <Field label="Work Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Mobile Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Field label="Password (min 8 chars)" value={password} onChangeText={setPassword} secureTextEntry />

            <Pressable onPress={() => setAgreed((v) => !v)} style={styles.checkRow}>
              <View style={[styles.checkbox, agreed && styles.checkboxOn]} />
              <Text style={styles.checkLabel}>
                I accept the GreenQuote partner agreement, cash/finance same-price parity rule, and KYB verification.
              </Text>
            </Pressable>

            <PrimaryButton title="Submit Application" onPress={() => void handleRegister()} loading={busy} />
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "700", color: COLORS.ink },
  backBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white },
  backText: { fontSize: 13, fontWeight: "600", color: COLORS.inkSoft },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  muted: { fontSize: 13, lineHeight: 19, color: COLORS.inkSoft },
  row: { flexDirection: "row", gap: 8 },
  flex1: { flex: 1 },
  w72: { width: 70 },
  w96: { width: 92 },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 4 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: COLORS.leaf, marginTop: 2 },
  checkboxOn: { backgroundColor: COLORS.leaf },
  checkLabel: { flex: 1, fontSize: 13, lineHeight: 18, color: COLORS.inkSoft },
  qrBox: { alignItems: "center", gap: 8, paddingVertical: 8 },
  qrLabel: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  qrImg: { width: 160, height: 160 },
});
