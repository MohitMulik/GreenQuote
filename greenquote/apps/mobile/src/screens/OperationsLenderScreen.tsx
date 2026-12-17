import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { formatCurrency } from "@greenquote/shared";
import { apiRequest, type UserRole } from "../api/client";
import { Banner, Card, PrimaryButton, StatusPill } from "../components/ui";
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

export function OperationsLenderScreen({ role }: { role: UserRole }) {
  const isOps = role === "operations";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [contractors, setContractors] = useState<PendingContractor[]>([]);
  const [flagged, setFlagged] = useState<FlaggedMilestone[]>([]);
  const [payouts, setPayouts] = useState<LenderPayout[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isOps) {
        const data = await apiRequest<{
          pendingContractors: PendingContractor[];
          flaggedMilestones: FlaggedMilestone[];
        }>("/v1/admin/review-queue");
        setContractors(data.pendingContractors ?? []);
        setFlagged(data.flaggedMilestones ?? []);
      } else {
        const data = await apiRequest<{ milestones: LenderPayout[] }>("/v1/lender/dashboard");
        setPayouts(data.milestones ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load queue.");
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
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void loadData()} />}
    >
      {error && <Banner text={error} tone="error" />}
      {msg && <Banner text={msg} tone="success" />}

      {isOps ? (
        <>
          <Text style={styles.heading}>Operations Review Queue</Text>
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
      ) : (
        <>
          <Text style={styles.heading}>Lender Payout Queue</Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  heading: { fontSize: 22, fontWeight: "700", color: COLORS.ink },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  itemBox: { borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 10, gap: 8 },
  itemTitle: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  muted: { fontSize: 13, color: COLORS.inkSoft },
  amount: { fontSize: 19, fontWeight: "700", color: COLORS.ink },
  actionRow: { flexDirection: "row", gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex1: { flex: 1 },
});
