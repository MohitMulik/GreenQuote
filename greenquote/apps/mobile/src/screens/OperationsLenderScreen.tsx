import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { formatCurrency } from "@greenquote/shared";
import { apiRequest, type UserRole } from "../api/client";
import { Banner, Card, Field, PrimaryButton, StatusPill } from "../components/ui";
import { COLORS } from "../theme";

interface PendingContractor {
  _id: string;
  legalName: string;
  tradeName?: string;
  ownerDetails?: { fullName?: string };
}

interface FlaggedMilestone {
  _id: string;
  loanId: string;
  contractorName?: string;
  amountMinor: number;
}

interface IncentiveProgram {
  _id: string;
  name: string;
  state: string;
  isActive: boolean;
  amountStructure: { valueMinor: number; maxCapMinor?: number };
}

interface AuditEventItem {
  _id: string;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: string;
}

interface LenderPayout {
  id?: string;
  loanId: string;
  homeownerName: string;
  contractorName: string;
  disbursementAmountCents: number;
  coolingOffStatus: "ACTIVE" | "EXPIRED";
  daysRemaining: number;
  status: string;
}

interface RateTier {
  id: string;
  termMonths: number;
  aprPct: number;
  minCibil: number;
  maxLoanAmount: number;
  status: string;
}

interface SettlementBatch {
  batchId: string;
  settlementDate: string;
  totalDisbursedMinor: number;
  loanCount: number;
  clearingHouse: string;
}

export function OperationsLenderScreen({ role }: { role: UserRole }) {
  const isOps = role === "operations";
  const [opsTab, setOpsTab] = useState<"queue" | "analytics" | "subsidies" | "audit">("queue");
  const [lenderTab, setLenderTab] = useState<"payouts" | "rates" | "settlements">("payouts");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Ops state
  const [contractors, setContractors] = useState<PendingContractor[]>([]);
  const [flagged, setFlagged] = useState<FlaggedMilestone[]>([]);
  const [programs, setPrograms] = useState<IncentiveProgram[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventItem[]>([]);
  const [analytics, setAnalytics] = useState<{
    totalVolumeMinor: number;
    totalFundedLoans: number;
    activePipelineCount: number;
    avgAprPct: number;
  } | null>(null);
  const [newSchemeName, setNewSchemeName] = useState("");
  const [newSchemeState, setNewSchemeState] = useState("MH");
  const [newSchemeAmount, setNewSchemeAmount] = useState("25000");

  // Lender state
  const [payouts, setPayouts] = useState<LenderPayout[]>([]);
  const [rateTiers, setRateTiers] = useState<RateTier[]>([]);
  const [batches, setBatches] = useState<SettlementBatch[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isOps) {
        const [queue, inc, audit, anl] = await Promise.all([
          apiRequest<{ pendingContractors: PendingContractor[]; flaggedMilestones: FlaggedMilestone[] }>(
            "/v1/admin/review-queue"
          ),
          apiRequest<{ programs: IncentiveProgram[] }>("/v1/admin/incentives"),
          apiRequest<{ events: AuditEventItem[] }>("/v1/admin/audit-log?limit=20"),
          apiRequest<{
            originations: {
              totalVolumeMinor: number;
              totalFundedLoans: number;
              activePipelineCount: number;
              avgAprPct: number;
            };
          }>("/v1/admin/analytics?timeframe=quarter"),
        ]);
        setContractors(queue.pendingContractors ?? []);
        setFlagged(queue.flaggedMilestones ?? []);
        setPrograms(inc.programs ?? []);
        setAuditEvents(audit.events ?? []);
        setAnalytics(anl.originations ?? null);
      } else {
        const data = await apiRequest<{
          milestones: LenderPayout[];
          rateTiers: RateTier[];
          settlementBatches: SettlementBatch[];
        }>("/v1/lender/dashboard");
        setPayouts(data.milestones ?? []);
        setRateTiers(data.rateTiers ?? []);
        setBatches(data.settlementBatches ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [isOps]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleResolveFlag(id: string, action: "approve" | "clarify") {
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/v1/admin/milestones/${id}/resolve`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setFlagged((prev) => prev.filter((f) => f._id !== id));
      setMsg(action === "approve" ? "Flag cleared." : "Clarification hold recorded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleKyb(id: string, status: "active" | "rejected") {
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/v1/admin/contractors/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      setContractors((prev) => prev.filter((c) => c._id !== id));
      setMsg(`Contractor marked ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "KYB update failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleProgram(prog: IncentiveProgram) {
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/v1/admin/incentives/${prog._id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !prog.isActive }),
      });
      setPrograms((prev) =>
        prev.map((p) => (p._id === prog._id ? { ...p, isActive: !p.isActive } : p))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not toggle subsidy scheme.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateProgram() {
    if (!newSchemeName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const amountMinor = Math.max(0, (parseInt(newSchemeAmount, 10) || 25000) * 100);
      await apiRequest("/v1/admin/incentives", {
        method: "POST",
        body: JSON.stringify({
          name: newSchemeName.trim(),
          state: newSchemeState.trim().toUpperCase(),
          authorityType: "state",
          amountStructure: { type: "fixed", valueMinor: amountMinor, maxCapMinor: amountMinor },
          paymentTiming: "instant",
        }),
      });
      setNewSchemeName("");
      setMsg("Subsidy scheme saved.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create scheme.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFundPayout(item: LenderPayout) {
    if (!item.id) return;
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/v1/lender/milestones/${item.id}/fund`, {
        method: "POST",
        body: "{}",
      });
      setPayouts((prev) => prev.map((p) => (p.loanId === item.loanId ? { ...p, status: "funded" } : p)));
      setMsg(`Payout released for ${item.loanId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not release payout.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.tabStrip}>
        {isOps
          ? (
              [
                { id: "queue", label: "Queue" },
                { id: "analytics", label: "Analytics" },
                { id: "subsidies", label: "Subsidies" },
                { id: "audit", label: "Audit" },
              ] as const
            ).map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setOpsTab(t.id)}
                style={[styles.tabPill, opsTab === t.id && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, opsTab === t.id && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            ))
          : (
              [
                { id: "payouts", label: "Payouts" },
                { id: "rates", label: "Rate Tiers" },
                { id: "settlements", label: "Settlements" },
              ] as const
            ).map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setLenderTab(t.id)}
                style={[styles.tabPill, lenderTab === t.id && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, lenderTab === t.id && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void loadData()} />}
      >
        {error && <Banner text={error} tone="error" />}
        {msg && <Banner text={msg} tone="success" />}

        {isOps && opsTab === "queue" && (
          <>
            <Card>
              <Text style={styles.sectionTitle}>Flagged Equipment Milestones ({flagged.length})</Text>
              {flagged.length === 0 ? (
                <Text style={styles.muted}>No flagged milestones awaiting review.</Text>
              ) : (
                flagged.map((f) => (
                  <View key={f._id} style={styles.itemBox}>
                    <Text style={styles.itemTitle}>
                      Loan {f.loanId} · {formatCurrency(f.amountMinor, "INR")}
                    </Text>
                    <Text style={styles.muted}>Installer: {f.contractorName || "Partner"}</Text>
                    <View style={styles.actionRow}>
                      <View style={styles.flex1}>
                        <PrimaryButton title="Clear Flag" onPress={() => void handleResolveFlag(f._id, "approve")} />
                      </View>
                      <View style={styles.flex1}>
                        <PrimaryButton title="Hold" variant="secondary" onPress={() => void handleResolveFlag(f._id, "clarify")} />
                      </View>
                    </View>
                  </View>
                ))
              )}
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Pending Installer KYB ({contractors.length})</Text>
              {contractors.length === 0 ? (
                <Text style={styles.muted}>No pending installer applications.</Text>
              ) : (
                contractors.map((c) => (
                  <View key={c._id} style={styles.itemBox}>
                    <Text style={styles.itemTitle}>{c.tradeName || c.legalName}</Text>
                    <Text style={styles.muted}>Owner: {c.ownerDetails?.fullName || "Primary"}</Text>
                    <View style={styles.actionRow}>
                      <View style={styles.flex1}>
                        <PrimaryButton title="Approve" onPress={() => void handleKyb(c._id, "active")} />
                      </View>
                      <View style={styles.flex1}>
                        <PrimaryButton title="Reject" variant="danger" onPress={() => void handleKyb(c._id, "rejected")} />
                      </View>
                    </View>
                  </View>
                ))
              )}
            </Card>
          </>
        )}

        {isOps && opsTab === "analytics" && (
          <Card>
            <Text style={styles.sectionTitle}>Platform Analytics (Quarter)</Text>
            <Text style={styles.amount}>
              {formatCurrency(analytics?.totalVolumeMinor ?? 0, "INR")}
            </Text>
            <Text style={styles.muted}>
              Funded Loans: {analytics?.totalFundedLoans ?? 0} · Active Pipeline: {analytics?.activePipelineCount ?? 0}
            </Text>
            <Text style={styles.muted}>Weighted Avg APR: {analytics?.avgAprPct ?? 0}%</Text>
          </Card>
        )}

        {isOps && opsTab === "subsidies" && (
          <>
            <Card>
              <Text style={styles.sectionTitle}>Add Subsidy Scheme</Text>
              <Field label="Scheme Name" value={newSchemeName} onChangeText={setNewSchemeName} placeholder="e.g. Rajasthan Solar Top-up" />
              <Field label="State" value={newSchemeState} onChangeText={setNewSchemeState} />
              <Field label="Max Amount (₹)" value={newSchemeAmount} onChangeText={setNewSchemeAmount} keyboardType="numeric" />
              <PrimaryButton title="Save Scheme" onPress={() => void handleCreateProgram()} loading={loading} />
            </Card>
            {programs.map((p) => (
              <Card key={p._id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{p.name}</Text>
                  <StatusPill label={p.isActive ? "ACTIVE" : "PAUSED"} tone={p.isActive ? "leaf" : "neutral"} />
                </View>
                <Text style={styles.muted}>
                  {p.state} · Up to {formatCurrency(p.amountStructure.maxCapMinor ?? p.amountStructure.valueMinor, "INR")}
                </Text>
                <PrimaryButton
                  title={p.isActive ? "Pause Scheme" : "Resume Scheme"}
                  variant="secondary"
                  onPress={() => void handleToggleProgram(p)}
                />
              </Card>
            ))}
          </>
        )}

        {isOps && opsTab === "audit" && (
          <Card>
            <Text style={styles.sectionTitle}>Immutable Audit Trail ({auditEvents.length})</Text>
            {auditEvents.map((ev) => (
              <View key={ev._id} style={styles.itemBox}>
                <Text style={styles.itemTitle}>{ev.action}</Text>
                <Text style={styles.muted}>
                  {ev.entityType}:{ev.entityId} · {ev.timestamp ? ev.timestamp.slice(0, 19).replace("T", " ") : ""}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {!isOps && lenderTab === "payouts" && (
          <>
            {payouts.length === 0 ? (
              <Card>
                <Text style={styles.muted}>No milestones waiting for disbursement.</Text>
              </Card>
            ) : (
              payouts.map((item) => (
                <Card key={item.loanId}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{item.loanId}</Text>
                    <StatusPill
                      label={item.status === "funded" ? "PAID OUT" : item.coolingOffStatus === "ACTIVE" ? "COOLING-OFF" : "READY"}
                      tone={item.status === "funded" ? "leaf" : item.coolingOffStatus === "ACTIVE" ? "danger" : "sun"}
                    />
                  </View>
                  <Text style={styles.muted}>
                    {item.homeownerName} · {item.contractorName}
                  </Text>
                  <Text style={styles.amount}>{formatCurrency(item.disbursementAmountCents, "INR")}</Text>
                  {item.status !== "funded" && (
                    <PrimaryButton
                      title={item.coolingOffStatus === "ACTIVE" ? `Locked (${item.daysRemaining}d cooling-off)` : "Release Payout"}
                      disabled={item.coolingOffStatus === "ACTIVE"}
                      onPress={() => void handleFundPayout(item)}
                    />
                  )}
                </Card>
              ))
            )}
          </>
        )}

        {!isOps && lenderTab === "rates" && (
          <>
            {rateTiers.map((tier) => (
              <Card key={tier.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{tier.termMonths} Months</Text>
                  <Text style={styles.amount}>{tier.aprPct}% APR</Text>
                </View>
                <Text style={styles.muted}>
                  Min CIBIL: {tier.minCibil}+ · Max Loan: {formatCurrency(tier.maxLoanAmount * 100, "INR")}
                </Text>
                <StatusPill
                  label={tier.status === "pending_peer_approval" ? "WAITING APPROVAL" : "LIVE"}
                  tone={tier.status === "pending_peer_approval" ? "sun" : "leaf"}
                />
              </Card>
            ))}
          </>
        )}

        {!isOps && lenderTab === "settlements" && (
          <>
            {batches.length === 0 ? (
              <Card>
                <Text style={styles.muted}>No settled batches recorded yet.</Text>
              </Card>
            ) : (
              batches.map((b) => (
                <Card key={b.batchId}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{b.batchId}</Text>
                    <StatusPill label="BALANCED" tone="leaf" />
                  </View>
                  <Text style={styles.amount}>{formatCurrency(b.totalDisbursedMinor, "INR")}</Text>
                  <Text style={styles.muted}>
                    {b.loanCount} payouts · {b.clearingHouse} · {b.settlementDate}
                  </Text>
                </Card>
              ))
            )}
          </>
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
    minHeight: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.mist,
  },
  tabPillActive: { backgroundColor: COLORS.leafLight },
  tabText: { fontSize: 12, fontWeight: "600", color: COLORS.inkSoft },
  tabTextActive: { color: COLORS.leafDark },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  itemBox: { borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 10, gap: 8 },
  itemTitle: { fontSize: 15, fontWeight: "700", color: COLORS.ink, flex: 1 },
  muted: { fontSize: 13, color: COLORS.inkSoft },
  amount: { fontSize: 19, fontWeight: "700", color: COLORS.ink },
  actionRow: { flexDirection: "row", gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex1: { flex: 1 },
});
