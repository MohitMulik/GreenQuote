import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { calculateFinancingBreakdown, formatCurrency } from "@greenquote/shared";
import { apiRequest } from "../api/client";
import { QuoteChatBox } from "../components/QuoteChatBox";
import { Banner, Card, Field, PrimaryButton, StatusPill } from "../components/ui";
import { COLORS } from "../theme";

type SubTab = "pipeline" | "new_quote" | "import" | "milestones";

interface PipelineQuote {
  _id: string;
  status: string;
  linkToken?: string;
  homeowner?: { fullName?: string; phone?: string };
  property?: { city?: string; state?: string };
  options?: Array<{ tier: string; title: string; priceMinor: number }>;
}

interface MilestoneRecord {
  _id: string;
  loanId: string;
  status: string;
  amountMinor: number;
  equipmentVerified: boolean;
  rescissionStatus?: string;
}

interface ImportedOption {
  tier: string;
  title: string;
  priceMinor: number;
  lineItems: Array<{ id: string; type: string; label: string; amountMinor: number; confidence: number; flagged: boolean }>;
}

export function InstallerScreen() {
  const [subTab, setSubTab] = useState<SubTab>("pipeline");
  const [quotes, setQuotes] = useState<PipelineQuote[]>([]);
  const [chatQuoteId, setChatQuoteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New Quote Builder state
  const [customerName, setCustomerName] = useState("Ananya Verma");
  const [customerPhone, setCustomerPhone] = useState("+91 98111 22334");
  const [customerEmail, setCustomerEmail] = useState("ananya@example.in");
  const [street, setStreet] = useState("14 MG Road");
  const [city, setCity] = useState("Bengaluru");
  const [stateCode, setStateCode] = useState("KA");
  const [pinCode, setPinCode] = useState("560001");
  const [goodPrice, setGoodPrice] = useState("150000");
  const [betterPrice, setBetterPrice] = useState("220000");
  const [bestPrice, setBestPrice] = useState("380000");
  const [sentLink, setSentLink] = useState<string | null>(null);

  // AI Quote Import state
  const [rawQuoteText, setRawQuoteText] = useState("");
  const [importedOptions, setImportedOptions] = useState<ImportedOption[]>([]);

  // Milestone Submission state
  const [loanIdInput, setLoanIdInput] = useState("");
  const [milestones, setMilestones] = useState<MilestoneRecord[]>([]);
  const [installedModel, setInstalledModel] = useState("Tata Power Solar 3 kW Dual-Glass Bifacial System");
  const [evidenceUrl, setEvidenceUrl] = useState("https://storage.greenquote.in/evidence/netmeter_sync.jpg");

  const loadPipeline = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ pipeline: PipelineQuote[] }>("/v1/quotes/pipeline");
      setQuotes(res.pipeline ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load pipeline.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPipeline();
  }, [loadPipeline]);

  const goodNum = Math.max(10000, parseInt(goodPrice, 10) || 150000);
  const betterNum = Math.max(10000, parseInt(betterPrice, 10) || 220000);
  const bestNum = Math.max(10000, parseInt(bestPrice, 10) || 380000);

  const betterBreakdown = calculateFinancingBreakdown({
    grossPriceMinor: betterNum * 100,
    downPaymentMinor: Math.round(betterNum * 0.1) * 100,
    annualRatePct: 7.0,
    termMonths: 60,
    incentives: [
      {
        id: "surya_ghar_3kw",
        name: "PM Surya Ghar CFA",
        category: "pos_utility_rebate",
        timing: "instant",
        amountMinor: 7800000,
      },
    ],
  });

  async function handleCreateAndSendQuote() {
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    setSentLink(null);
    try {
      const buildOption = (tier: "good" | "better" | "best", title: string, rupees: number, subsidyMinor: number) => {
        const totalMinor = rupees * 100;
        const equipMinor = Math.round(totalMinor * 0.7);
        const labourMinor = Math.round(totalMinor * 0.2);
        const permitMinor = totalMinor - equipMinor - labourMinor;
        return {
          tier,
          title,
          priceMinor: totalMinor,
          lineItems: [
            { type: "equipment", label: `${title} ALMM Hardware`, amountMinor: equipMinor },
            { type: "labour", label: "Turnkey Installation & Mounting", amountMinor: labourMinor },
            { type: "permits", label: "DISCOM Net-Metering & CEIG", amountMinor: permitMinor },
          ],
          incentives: [
            {
              programmeId: `surya_${tier}`,
              name: "PM Surya Ghar Muft Bijli Yojana",
              amountMinor: subsidyMinor,
              paid: "instant",
              conditions: "Residential grid-connected rooftop solar",
            },
          ],
        };
      };

      const created = await apiRequest<{ _id: string; linkToken?: string }>("/v1/quotes", {
        method: "POST",
        body: JSON.stringify({
          currency: "INR",
          homeowner: {
            fullName: customerName.trim(),
            phone: customerPhone.trim(),
            email: customerEmail.trim(),
          },
          property: {
            streetAddress: street.trim(),
            city: city.trim(),
            state: stateCode.trim().toUpperCase().slice(0, 2),
            pinCode: pinCode.trim(),
            existingHeatingFuel: "electric",
          },
          options: [
            buildOption("good", "Good: 2 kW Grid-Tied Solar", goodNum, 6000000),
            buildOption("better", "Better: 3 kW Bifacial Solar", betterNum, 7800000),
            buildOption("best", "Best: 5 kW Solar + Battery", bestNum, 7800000),
          ],
        }),
      });

      const sent = await apiRequest<{ link?: string; token?: string }>(`/v1/quotes/${created._id}/send`, {
        method: "POST",
        body: "{}",
      });
      setSentLink(sent.link || `/quote/${sent.token || created.linkToken || "demo-token"}`);
      setStatusMsg("Quote created and sent to homeowner.");
      await loadPipeline();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create quote.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRunAiImport() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        data?: { homeownerName?: string; options?: ImportedOption[] };
      }>("/v1/ai/parse-quote", {
        method: "POST",
        body: JSON.stringify({
          filename: "mobile_quote_scan.pdf",
          rawText: rawQuoteText.trim() || undefined,
        }),
      });
      setImportedOptions(res.data?.options ?? []);
      if (res.data?.homeownerName) setCustomerName(res.data.homeownerName);
      setStatusMsg("AI parsed quote options. Confirm flagged items and transfer to builder.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse quote.");
    } finally {
      setLoading(false);
    }
  }

  function handleConfirmImportItem(tierIdx: number, itemId: string) {
    setImportedOptions((prev) =>
      prev.map((opt, idx) =>
        idx !== tierIdx
          ? opt
          : {
              ...opt,
              lineItems: opt.lineItems.map((it) =>
                it.id === itemId ? { ...it, flagged: false, confidence: 1 } : it
              ),
            }
      )
    );
  }

  function handleTransferImportedToBuilder() {
    for (const opt of importedOptions) {
      const rupees = String(Math.round(opt.priceMinor / 100));
      if (opt.tier === "good") setGoodPrice(rupees);
      if (opt.tier === "better") setBetterPrice(rupees);
      if (opt.tier === "best") setBestPrice(rupees);
    }
    setSubTab("new_quote");
    setStatusMsg("Imported pricing transferred to Quote Builder.");
  }

  async function handlePickEvidencePhoto(useCamera: boolean) {
    setError(null);
    try {
      const permission = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError("Camera/gallery permission is required to attach installation photos.");
        return;
      }
      const picked = useCamera
        ? await ImagePicker.launchCameraAsync({ quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
      if (!picked.canceled && picked.assets[0]?.uri) {
        setEvidenceUrl(picked.assets[0].uri);
        setStatusMsg("Photo attached to milestone evidence.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open camera or photo library.");
    }
  }

  async function handleLookupMilestones() {
    if (!loanIdInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<MilestoneRecord[] | { milestones: MilestoneRecord[] }>(
        `/v1/milestones/${encodeURIComponent(loanIdInput.trim())}`
      );
      setMilestones(Array.isArray(res) ? res : res.milestones ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load milestones.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitEvidence(milestoneId: string) {
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    try {
      await apiRequest("/v1/milestones/submit-evidence", {
        method: "POST",
        body: JSON.stringify({
          milestoneId,
          installedModelNumber: installedModel.trim(),
          evidenceUrls: [evidenceUrl.trim()],
        }),
      });
      setStatusMsg("Installation evidence submitted for ALMM verification.");
      await handleLookupMilestones();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit evidence.");
    } finally {
      setLoading(false);
    }
  }

  const flaggedImportCount = importedOptions.reduce(
    (sum, opt) => sum + opt.lineItems.filter((it) => it.flagged).length,
    0
  );

  return (
    <View style={styles.screen}>
      <View style={styles.tabStrip}>
        {(
          [
            { id: "pipeline", label: "Pipeline", icon: "list-outline" as const },
            { id: "new_quote", label: "Quote", icon: "add-circle-outline" as const },
            { id: "import", label: "AI Import", icon: "scan-outline" as const },
            { id: "milestones", label: "Proof", icon: "checkmark-done-outline" as const },
          ] as const
        ).map((t) => {
          const active = subTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setSubTab(t.id)}
              style={[styles.tabPill, active && styles.tabPillActive]}
            >
              <Ionicons name={t.icon} size={15} color={active ? COLORS.leafDark : COLORS.inkSoft} />
              <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void loadPipeline()} />}
      >
        {error && <Banner text={error} tone="error" />}
        {statusMsg && <Banner text={statusMsg} tone="success" />}

        {subTab === "pipeline" && (
          <View style={styles.stack}>
            {quotes.length === 0 ? (
              <Card>
                <Text style={styles.emptyText}>No quotes found yet. Pull to refresh or create a quote.</Text>
              </Card>
            ) : (
              quotes.map((q) => {
                const featured = q.options?.[1] ?? q.options?.[0];
                const chatOpen = chatQuoteId === q._id;
                return (
                  <View key={q._id} style={styles.stack}>
                    <Card>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>{q.homeowner?.fullName || "Homeowner"}</Text>
                        <StatusPill
                          label={q.status.toUpperCase()}
                          tone={q.status === "signed" ? "leaf" : "sun"}
                        />
                      </View>
                      <Text style={styles.mutedText}>
                        {q.property?.city || "India"}, {q.property?.state || ""} · {featured?.title || "Solar System"}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={styles.amountText}>
                          {formatCurrency(featured?.priceMinor ?? 0, "INR")}
                        </Text>
                        {q.linkToken && <Text style={styles.monoText}>Token: {q.linkToken}</Text>}
                      </View>
                      <PrimaryButton
                        title={chatOpen ? "Hide Chat" : "Open Homeowner Chat"}
                        variant="secondary"
                        onPress={() => setChatQuoteId(chatOpen ? null : q._id)}
                      />
                    </Card>
                    {chatOpen && <QuoteChatBox quoteId={q._id} title={`Chat · ${q.homeowner?.fullName || "Homeowner"}`} />}
                  </View>
                );
              })
            )}
          </View>
        )}

        {subTab === "new_quote" && (
          <View style={styles.stack}>
            <Card>
              <Text style={styles.cardTitle}>Customer & Site</Text>
              <Field label="Homeowner Name" value={customerName} onChangeText={setCustomerName} />
              <Field label="Phone" value={customerPhone} onChangeText={setCustomerPhone} keyboardType="phone-pad" />
              <Field label="Email" value={customerEmail} onChangeText={setCustomerEmail} autoCapitalize="none" />
              <Field label="Street Address" value={street} onChangeText={setStreet} />
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Field label="City" value={city} onChangeText={setCity} />
                </View>
                <View style={styles.w80}>
                  <Field label="State" value={stateCode} onChangeText={setStateCode} maxLength={2} />
                </View>
                <View style={styles.w100}>
                  <Field label="PIN" value={pinCode} onChangeText={setPinCode} keyboardType="numeric" maxLength={6} />
                </View>
              </View>
            </Card>

            <Card>
              <Text style={styles.cardTitle}>3-Tier Pricing (₹)</Text>
              <Field label="Good (2 kW, ₹60k subsidy)" value={goodPrice} onChangeText={setGoodPrice} keyboardType="numeric" />
              <Field label="Better (3 kW, ₹78k subsidy)" value={betterPrice} onChangeText={setBetterPrice} keyboardType="numeric" />
              <Field label="Best (5 kW + Battery, ₹78k subsidy)" value={bestPrice} onChangeText={setBestPrice} keyboardType="numeric" />

              <View style={styles.emiBox}>
                <Text style={styles.emiLabel}>Better Tier Preview (7.0% · 60 mo · 10% down)</Text>
                <Text style={styles.emiValue}>
                  {formatCurrency(betterBreakdown.monthlyPaymentMinor, "INR")}/month
                </Text>
                <Text style={styles.emiSub}>
                  Net Financed: {formatCurrency(betterBreakdown.amountFinancedMinor, "INR")} after ₹78,000 PM Surya Ghar subsidy
                </Text>
              </View>

              <PrimaryButton
                title="Create & Send Quote"
                onPress={() => void handleCreateAndSendQuote()}
                loading={loading}
              />
              {sentLink && <Banner text={`Share link ready: ${sentLink}`} tone="success" />}
            </Card>
          </View>
        )}

        {subTab === "import" && (
          <View style={styles.stack}>
            <Card>
              <Text style={styles.cardTitle}>AI Quote Import</Text>
              <Text style={styles.mutedText}>
                Paste raw quote text or run our sample solar PDF parser via POST /v1/ai/parse-quote.
              </Text>
              <Field
                label="Quote Text (optional)"
                value={rawQuoteText}
                onChangeText={setRawQuoteText}
                placeholder="Leave blank to load sample Indian rooftop solar quote"
                multiline
              />
              <PrimaryButton
                title="Parse Quote Document"
                onPress={() => void handleRunAiImport()}
                loading={loading}
              />
            </Card>

            {importedOptions.map((opt, tierIdx) => (
              <Card key={opt.tier}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{opt.title}</Text>
                  <Text style={styles.amountText}>{formatCurrency(opt.priceMinor, "INR")}</Text>
                </View>
                {opt.lineItems.map((it) => (
                  <View key={it.id} style={styles.importItem}>
                    <View style={styles.flex1}>
                      <Text style={styles.importLabel}>{it.label}</Text>
                      <Text style={styles.mutedText}>
                        {formatCurrency(it.amountMinor, "INR")} · {Math.round(it.confidence * 100)}% confidence
                      </Text>
                    </View>
                    {it.flagged ? (
                      <Pressable
                        onPress={() => handleConfirmImportItem(tierIdx, it.id)}
                        style={styles.confirmBtn}
                      >
                        <Text style={styles.confirmBtnText}>Confirm</Text>
                      </Pressable>
                    ) : (
                      <StatusPill label="Verified" tone="leaf" />
                    )}
                  </View>
                ))}
              </Card>
            ))}

            {importedOptions.length > 0 && (
              <PrimaryButton
                title={
                  flaggedImportCount > 0
                    ? `Confirm ${flaggedImportCount} Flagged Item(s) First`
                    : "Transfer to Quote Builder"
                }
                disabled={flaggedImportCount > 0}
                onPress={handleTransferImportedToBuilder}
              />
            )}
          </View>
        )}

        {subTab === "milestones" && (
          <View style={styles.stack}>
            <Card>
              <Text style={styles.cardTitle}>Submit Installation Proof</Text>
              <Field
                label="Loan / Offer ID"
                value={loanIdInput}
                onChangeText={setLoanIdInput}
                placeholder="Paste loanId from signed offer"
              />
              <PrimaryButton title="Load Milestones" variant="secondary" onPress={() => void handleLookupMilestones()} />
            </Card>

            {milestones.map((m) => (
              <Card key={m._id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{formatCurrency(m.amountMinor, "INR")}</Text>
                  <StatusPill label={m.status} tone={m.status === "payout_released" ? "leaf" : "sun"} />
                </View>
                <Text style={styles.mutedText}>
                  ALMM Match: {m.equipmentVerified ? "Verified" : "Pending"} · Cooling-off: {m.rescissionStatus ?? "active"}
                </Text>
                <Field label="Installed Equipment Model" value={installedModel} onChangeText={setInstalledModel} />
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <PrimaryButton title="Take Photo" variant="secondary" onPress={() => void handlePickEvidencePhoto(true)} />
                  </View>
                  <View style={styles.flex1}>
                    <PrimaryButton title="Choose Gallery" variant="secondary" onPress={() => void handlePickEvidencePhoto(false)} />
                  </View>
                </View>
                <Field label="Evidence / Net-Meter Photo URI" value={evidenceUrl} onChangeText={setEvidenceUrl} />
                <PrimaryButton
                  title="Submit Completion Evidence"
                  onPress={() => void handleSubmitEvidence(m._id)}
                  loading={loading}
                />
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.mist },
  tabStrip: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  tabPill: {
    flex: 1,
    minHeight: 40,
    flexDirection: "row",
    gap: 4,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.mist,
    paddingHorizontal: 4,
  },
  tabPillActive: { backgroundColor: COLORS.leafLight },
  tabPillText: { fontSize: 12, fontWeight: "600", color: COLORS.inkSoft },
  tabPillTextActive: { color: COLORS.leafDark },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  stack: { gap: 12 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  row: { flexDirection: "row", gap: 8 },
  flex1: { flex: 1 },
  w80: { width: 72 },
  w100: { width: 96 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink, flex: 1 },
  mutedText: { fontSize: 13, color: COLORS.inkSoft },
  emptyText: { fontSize: 14, color: COLORS.inkMuted, textAlign: "center", paddingVertical: 16 },
  amountText: { fontSize: 17, fontWeight: "700", color: COLORS.ink },
  monoText: { fontSize: 12, color: COLORS.inkMuted },
  emiBox: {
    borderRadius: 12,
    backgroundColor: COLORS.ink,
    padding: 14,
    gap: 4,
  },
  emiLabel: { fontSize: 12, color: "#D1D5DB" },
  emiValue: { fontSize: 22, fontWeight: "700", color: COLORS.white },
  emiSub: { fontSize: 12, color: "#A7F3D0" },
  importItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingTop: 8,
  },
  importLabel: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  confirmBtn: {
    borderRadius: 8,
    backgroundColor: COLORS.sun,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  confirmBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.white },
});
