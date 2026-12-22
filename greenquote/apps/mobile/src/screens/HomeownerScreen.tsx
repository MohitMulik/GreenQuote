import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { calculateFinancingBreakdown, formatCurrency } from "@greenquote/shared";
import { apiRequest, setAccessToken } from "../api/client";
import { QuoteChatBox } from "../components/QuoteChatBox";
import { Banner, Card, Field, PrimaryButton, StatusPill } from "../components/ui";
import { COLORS } from "../theme";

interface PublicQuote {
  _id: string;
  currency: "INR" | "USD";
  homeowner: { fullName: string; phone: string; email?: string };
  property: { streetAddress: string; city: string; state: string; zipCode?: string };
  options: Array<{
    tier: "good" | "better" | "best";
    title: string;
    priceMinor: number;
    incentives?: Array<{ name: string; amountMinor: number; paid: "instant" | "after_installation" }>;
  }>;
}

interface LenderOffer {
  _id: string;
  lenderName: string;
  aprPct: number;
  termMonths: number;
  monthlyPaymentMinor: number;
  amountFinancedMinor: number;
  totalCostOfCreditMinor: number;
  status: string;
}

interface HomeownerMilestone {
  _id: string;
  status: string;
  rescissionStatus?: string;
}

export function HomeownerScreen({
  initialToken,
  onBack,
}: {
  initialToken: string;
  onBack: () => void;
}) {
  const [tokenInput, setTokenInput] = useState(initialToken || "demo-token");
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [masked, setMasked] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [selectedTier, setSelectedTier] = useState<"good" | "better" | "best">("better");
  const [downPaymentRupees, setDownPaymentRupees] = useState("20000");

  // Prequalification state
  const [dob, setDob] = useState("1984-07-16");
  const [annualIncomeRupees, setAnnualIncomeRupees] = useState("1200000");
  const [housingRupees, setHousingRupees] = useState("25000");
  const [pan, setPan] = useState("ABCDE1234F");
  const [consentAgreed, setConsentAgreed] = useState(false);
  const [offers, setOffers] = useState<LenderOffer[]>([]);

  // E-sign & milestone state
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [signatureName, setSignatureName] = useState("");
  const [kfsAgreed, setKfsAgreed] = useState(false);
  const [signedLoanId, setSignedLoanId] = useState<string | null>(null);
  const [milestone, setMilestone] = useState<HomeownerMilestone | null>(null);
  const [rescindReason, setRescindReason] = useState("Changed my mind during 3-day cooling-off");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const loadQuote = useCallback(async (tok: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<PublicQuote & { isVerified?: boolean; requiresVerification?: boolean }>(
        `/v1/quotes/public/${encodeURIComponent(tok)}`
      );
      setQuote(res);
      setMasked(res.requiresVerification === true || res.isVerified === false);
      if (res.options?.[0] && !res.options.some((o) => o.tier === selectedTier)) {
        setSelectedTier(res.options[0].tier);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load quote.");
    } finally {
      setBusy(false);
    }
  }, [selectedTier]);

  useEffect(() => {
    void loadQuote(tokenInput);
  }, [loadQuote, tokenInput]);

  async function loadSignedMilestone(loanId: string) {
    try {
      const res = await apiRequest<HomeownerMilestone[]>(`/v1/milestones/${encodeURIComponent(loanId)}`);
      if (Array.isArray(res) && res[0]) {
        setMilestone(res[0]);
      }
    } catch {
      // Optional milestone fetch
    }
  }

  async function handleRequestOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ sent: boolean; testOtp?: string; demoOtp?: string }>(
        "/v1/auth/homeowner/request-otp",
        {
          method: "POST",
          body: JSON.stringify({ quoteToken: tokenInput.trim(), channel: "sms" }),
        }
      );
      setOtpSent(true);
      const otpHint = res.testOtp || res.demoOtp;
      if (otpHint) {
        setDemoOtpHint(otpHint);
        setOtpCode(otpHint);
      }
      setInfo("Verification OTP requested.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ verified: boolean; accessToken?: string }>("/v1/auth/homeowner/verify-otp", {
        method: "POST",
        body: JSON.stringify({ quoteToken: tokenInput.trim(), code: otpCode.trim() }),
      });
      if (res.accessToken) setAccessToken(res.accessToken);
      setMasked(false);
      setInfo("Phone verified! Full quote details unlocked.");
      await loadQuote(tokenInput.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckOffers() {
    if (!quote || !consentAgreed) {
      setError("Please check the soft credit check consent box first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const downMinor = Math.max(0, (parseInt(downPaymentRupees, 10) || 0) * 100);
      const res = await apiRequest<{ offers: LenderOffer[] }>("/v1/prequalifications", {
        method: "POST",
        headers: { "Idempotency-Key": `mob_${quote._id}_${Date.now()}` },
        body: JSON.stringify({
          quoteId: quote._id,
          selectedTier,
          downPaymentMinor: downMinor,
          applicant: {
            dateOfBirth: dob.trim(),
            annualIncomeMinor: Math.max(100000, (parseInt(annualIncomeRupees, 10) || 1200000) * 100),
            housingPaymentMinor: Math.max(0, (parseInt(housingRupees, 10) || 0) * 100),
            panNumber: pan.trim().toUpperCase(),
          },
          consent: {
            softPullAgreed: true,
            tcpaAgreed: true,
            consentVersion: "2026-v1",
          },
        }),
      });
      setOffers(res.offers ?? []);
      setInfo(`${res.offers?.length ?? 0} lender offers received (sorted by lowest total cost).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prequalification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOffer() {
    if (!selectedOfferId || !kfsAgreed || signatureName.trim().length < 2) {
      setError("Select an offer, review the KFS disclosure, and enter your full legal signature.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const encodedSig = `data:text/plain;base64,${signatureName.trim()}_signed_${Date.now()}`;
      const res = await apiRequest<{ loanId?: string }>("/v1/esign/submit", {
        method: "POST",
        body: JSON.stringify({
          offerId: selectedOfferId,
          signatureDataUrl: encodedSig.padEnd(28, "="),
          esignConsentAgreed: true,
          tilaAcknowledged: true,
        }),
      });
      const finalLoanId = res.loanId || selectedOfferId;
      setSignedLoanId(finalLoanId);
      setInfo("Agreement signed! 3-day RBI cooling-off period has started.");
      await loadSignedMilestone(finalLoanId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "E-sign failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmInstall() {
    if (!milestone) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/v1/milestones/confirm-homeowner", {
        method: "POST",
        body: JSON.stringify({ milestoneId: milestone._id, confirmed: true }),
      });
      setInfo("Installation confirmed! Lender payout can release once cooling-off ends.");
      if (signedLoanId) await loadSignedMilestone(signedLoanId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm installation yet.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRescindLoan() {
    if (!milestone) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/v1/milestones/rescind", {
        method: "POST",
        body: JSON.stringify({
          milestoneId: milestone._id,
          reason: rescindReason.trim() || "Cancelled during cooling-off period",
          acknowledgement: true,
        }),
      });
      setInfo("Loan cancelled under the RBI 3-day cooling-off directive.");
      if (signedLoanId) await loadSignedMilestone(signedLoanId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rescind loan.");
    } finally {
      setBusy(false);
    }
  }

  const activeOpt = quote?.options.find((o) => o.tier === selectedTier) ?? quote?.options[0];
  const downMinor = Math.max(0, (parseInt(downPaymentRupees, 10) || 0) * 100);
  const breakdown = activeOpt
    ? calculateFinancingBreakdown({
        grossPriceMinor: activeOpt.priceMinor,
        downPaymentMinor: downMinor,
        annualRatePct: 7.0,
        termMonths: 60,
        incentives: (activeOpt.incentives ?? []).map((inc, idx) => ({
          id: `inc_${idx}`,
          name: inc.name,
          category: "pos_utility_rebate",
          timing: inc.paid,
          amountMinor: inc.amountMinor,
        })),
      })
    : null;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <Text style={styles.title}>Homeowner Portal</Text>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Switch Account</Text>
        </Pressable>
      </View>

      {error && <Banner text={error} tone="error" />}
      {info && <Banner text={info} tone="success" />}

      <Card>
        <Field label="Quote Token" value={tokenInput} onChangeText={setTokenInput} autoCapitalize="none" />
        <PrimaryButton title="Reload Quote" variant="secondary" onPress={() => void loadQuote(tokenInput.trim())} loading={busy} />
      </Card>

      {quote && (
        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{quote.homeowner.fullName}</Text>
            <StatusPill label={masked ? "OTP Required" : "Verified"} tone={masked ? "sun" : "leaf"} />
          </View>
          <Text style={styles.mutedText}>
            {quote.property.streetAddress}, {quote.property.city} {quote.property.state} · {quote.homeowner.phone}
          </Text>

          {masked && (
            <View style={styles.otpBox}>
              {!otpSent ? (
                <PrimaryButton title="Send 6-Digit Verification OTP" onPress={() => void handleRequestOtp()} loading={busy} />
              ) : (
                <>
                  {demoOtpHint && <Banner text={`Demo OTP: ${demoOtpHint}`} tone="info" />}
                  <Field label="Enter 6-Digit OTP" value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" maxLength={6} />
                  <PrimaryButton title="Verify & Unlock Quote" onPress={() => void handleVerifyOtp()} loading={busy} />
                </>
              )}
            </View>
          )}
        </Card>
      )}

      {quote && activeOpt && breakdown && (
        <Card>
          <Text style={styles.cardTitle}>Choose System Tier</Text>
          <View style={styles.tierRow}>
            {quote.options.map((opt) => {
              const active = opt.tier === selectedTier;
              return (
                <Pressable
                  key={opt.tier}
                  onPress={() => setSelectedTier(opt.tier)}
                  style={[styles.tierChip, active && styles.tierChipActive]}
                >
                  <Text style={[styles.tierChipText, active && styles.tierChipTextActive]}>
                    {opt.tier.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.optTitle}>{activeOpt.title}</Text>
          <Text style={styles.mutedText}>
            System Price: {formatCurrency(activeOpt.priceMinor, "INR")} · Instant Subsidy: −
            {formatCurrency(breakdown.posRebatesMinor, "INR")}
          </Text>
          <Field
            label="Optional Down Payment (₹)"
            value={downPaymentRupees}
            onChangeText={setDownPaymentRupees}
            keyboardType="numeric"
          />
          <View style={styles.emiSummary}>
            <Text style={styles.emiLabel}>Net Financed Amount</Text>
            <Text style={styles.emiValue}>{formatCurrency(breakdown.amountFinancedMinor, "INR")}</Text>
            <Text style={styles.emiSub}>
              Estimated EMI: {formatCurrency(breakdown.monthlyPaymentMinor, "INR")}/mo (60 mo @ 7.0%)
            </Text>
          </View>
        </Card>
      )}

      {quote && !masked && (
        <QuoteChatBox quoteId={quote._id} title="Message Your Solar Installer" />
      )}

      {quote && !masked && !signedLoanId && (
        <Card>
          <Text style={styles.cardTitle}>Check Bank Offers (Soft Pull)</Text>
          <Field label="Date of Birth (YYYY-MM-DD)" value={dob} onChangeText={setDob} />
          <Field label="Annual Income (₹)" value={annualIncomeRupees} onChangeText={setAnnualIncomeRupees} keyboardType="numeric" />
          <Field label="Monthly Rent / EMI (₹)" value={housingRupees} onChangeText={setHousingRupees} keyboardType="numeric" />
          <Field label="PAN Number" value={pan} onChangeText={setPan} autoCapitalize="characters" maxLength={10} />

          <Pressable
            onPress={() => setConsentAgreed((v) => !v)}
            style={styles.checkboxRow}
          >
            <View style={[styles.checkbox, consentAgreed && styles.checkboxChecked]} />
            <Text style={styles.checkboxLabel}>
              I consent to a soft CIBIL/credit bureau inquiry with zero impact on my credit score.
            </Text>
          </Pressable>

          <PrimaryButton title="Get Personalized Offers" onPress={() => void handleCheckOffers()} loading={busy} />
        </Card>
      )}

      {offers.length > 0 && !signedLoanId && (
        <Card>
          <Text style={styles.cardTitle}>Lender Offers (Sorted by Lowest Total Cost)</Text>
          {offers.map((offer) => {
            const selected = selectedOfferId === offer._id;
            return (
              <Pressable
                key={offer._id}
                onPress={() => setSelectedOfferId(offer._id)}
                style={[styles.offerCard, selected && styles.offerCardSelected]}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.offerLender}>{offer.lenderName}</Text>
                  <Text style={styles.offerEmi}>{formatCurrency(offer.monthlyPaymentMinor, "INR")}/mo</Text>
                </View>
                <Text style={styles.mutedText}>
                  {offer.aprPct}% APR · {offer.termMonths} months · Total Cost{" "}
                  {formatCurrency(offer.totalCostOfCreditMinor, "INR")}
                </Text>
              </Pressable>
            );
          })}

          {selectedOfferId && (
            <View style={styles.signBox}>
              <Pressable onPress={() => setKfsAgreed((v) => !v)} style={styles.checkboxRow}>
                <View style={[styles.checkbox, kfsAgreed && styles.checkboxChecked]} />
                <Text style={styles.checkboxLabel}>
                  I acknowledge the RBI Key Fact Statement (KFS), zero foreclosure penalty, 3-day cooling-off right, and IT Act e-sign consent.
                </Text>
              </Pressable>
              <Field
                label="Type Full Name as Digital Signature"
                value={signatureName}
                onChangeText={setSignatureName}
                placeholder={quote?.homeowner.fullName || "Your full name"}
              />
              <PrimaryButton title="E-Sign Loan Agreement" onPress={() => void handleSignOffer()} loading={busy} />
            </View>
          )}
        </Card>
      )}

      {signedLoanId && (
        <Card>
          <StatusPill
            label={milestone?.rescissionStatus === "rescinded" ? "LOAN CANCELLED" : "AGREEMENT SIGNED"}
            tone={milestone?.rescissionStatus === "rescinded" ? "danger" : "leaf"}
          />
          <Text style={styles.cardTitle}>Loan ID: {signedLoanId}</Text>
          <Text style={styles.mutedText}>
            Your RBI 3-day cooling-off period is active. Funds release only after installation and your completion confirmation.
          </Text>
          {milestone && milestone.rescissionStatus !== "rescinded" && (
            <View style={styles.signBox}>
              <PrimaryButton
                title="Confirm Installation Complete"
                onPress={() => void handleConfirmInstall()}
                loading={busy}
              />
              <Field
                label="Cancellation Reason (3-Day Cooling-Off)"
                value={rescindReason}
                onChangeText={setRescindReason}
              />
              <PrimaryButton
                title="Cancel Loan (Cooling-Off Rescission)"
                variant="danger"
                onPress={() => void handleRescindLoan()}
                loading={busy}
              />
            </View>
          )}
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 24, fontWeight: "700", color: COLORS.ink },
  backBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white },
  backBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.inkSoft },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  mutedText: { fontSize: 13, lineHeight: 19, color: COLORS.inkSoft },
  otpBox: { gap: 10, paddingTop: 6 },
  tierRow: { flexDirection: "row", gap: 8 },
  tierChip: { flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: COLORS.line, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.mist },
  tierChipActive: { backgroundColor: COLORS.leafLight, borderColor: COLORS.leaf },
  tierChipText: { fontSize: 13, fontWeight: "700", color: COLORS.inkSoft },
  tierChipTextActive: { color: COLORS.leafDark },
  optTitle: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  emiSummary: { backgroundColor: COLORS.ink, borderRadius: 12, padding: 14, gap: 4 },
  emiLabel: { fontSize: 12, color: "#D1D5DB" },
  emiValue: { fontSize: 22, fontWeight: "700", color: COLORS.white },
  emiSub: { fontSize: 12, color: "#A7F3D0" },
  checkboxRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 4 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: COLORS.leaf, marginTop: 2 },
  checkboxChecked: { backgroundColor: COLORS.leaf },
  checkboxLabel: { flex: 1, fontSize: 13, lineHeight: 18, color: COLORS.inkSoft },
  offerCard: { borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, padding: 12, gap: 4, backgroundColor: COLORS.mist },
  offerCardSelected: { borderColor: COLORS.leaf, backgroundColor: COLORS.leafLight },
  offerLender: { fontSize: 14, fontWeight: "700", color: COLORS.ink, flex: 1 },
  offerEmi: { fontSize: 15, fontWeight: "700", color: COLORS.leafDark },
  signBox: { gap: 10, paddingTop: 8 },
});
