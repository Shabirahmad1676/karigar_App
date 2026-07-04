import React, { useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { theme } from "../../theme";
import { Card } from "../../components/ui/Card";
import { apiClient } from "../../lib/apiClient";
import { useAuth } from "../../features/auth/store";
import Ionicon from "@react-native-vector-icons/ionicons";

interface HistoricalJob {
  id: number;
  title: string;
  budget: number;
  address: string | null;
  status: "PENDING" | "MATCHED" | "ARRIVED" | "COMPLETED" | "CANCELLED";
  updatedAt: string;
}

type HistoryTab = "EARNINGS" | "ARCHIVE";

export default function TechnicianHistoryScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<HistoryTab>("EARNINGS");

  // Fetch the full historical log from the modified endpoint
  const { data: jobsLog, isLoading, error, refetch, isRefetching } = useQuery<HistoricalJob[]>({
    queryKey: ["technicianJobHistory"],
    queryFn: async () => {
      const response = await apiClient.get("/jobs/my");
      return response.data;
    },
  });

  // 1. EARNINGS FILTER: Jobs successfully finished by this specific logged-in technician
  const earningsData = jobsLog?.filter((j) => j.status === "COMPLETED") || [];

  // 2. ARCHIVE FILTER: Jobs they bid on, but the client hired someone else or cancelled the post
  const archiveData = jobsLog?.filter((j) => 
    j.status === "MATCHED" || j.status === "ARRIVED" || j.status === "CANCELLED"
  ) || [];

  // Calculate gross payout metrics for completed tasks
  const totalEarnings = earningsData.reduce((sum, job) => sum + job.budget, 0);

  return (
    <SafeAreaView style={styles.container}>
      {/* Segmented Top Control Bar */}
      <View style={styles.tabSegmentContainer}>
        <TouchableOpacity 
          style={[styles.segmentTab, activeTab === "EARNINGS" && styles.segmentTabActive]}
          onPress={() => setActiveTab("EARNINGS")}
          activeOpacity={0.8}
        >
          <Text style={[styles.segmentLabel, activeTab === "EARNINGS" && styles.segmentLabelActive]}>
            💰 Payout Earnings
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.segmentTab, activeTab === "ARCHIVE" && styles.segmentTabActive]}
          onPress={() => setActiveTab("ARCHIVE")}
          activeOpacity={0.8}
        >
          <Text style={[styles.segmentLabel, activeTab === "ARCHIVE" && styles.segmentLabelActive]}>
            📦 Archived Bids
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <Text style={styles.errorText}>Unable to synchronize history ledger items.</Text>
      ) : (
        <FlatList
          data={activeTab === "EARNINGS" ? earningsData : archiveData}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshing={isRefetching}
          onRefresh={refetch}
          ListHeaderComponent={
            activeTab === "EARNINGS" ? (
              /* Gross Financial Summary Header */
              <Card style={styles.earningsSummaryCard}>
                <Text style={styles.summaryLabel}>TOTAL WORK COMPLETED</Text>
                <Text style={styles.summaryValue}>Rs. {totalEarnings.toLocaleString("en-PK")}</Text>
                <View style={styles.summarySubRow}>
                  <Ionicon name="ribbon-outline" size={16} color={theme.colors.primary} />
                  <Text style={styles.summarySubText}>{earningsData.length} Successful Payouts</Text>
                </View>
              </Card>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicon 
                name={activeTab === "EARNINGS" ? "wallet-outline" : "archive-outline"} 
                size={48} 
                color="#94a3b8" 
              />
              <Text style={styles.emptyTitle}>
                {activeTab === "EARNINGS" ? "No Earnings Recorded Yet" : "Proposals Archive Clean"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {activeTab === "EARNINGS" 
                  ? "Completed client jobs and payouts will generate wallet entries here."
                  : "Closed job requests where another worker was chosen will appear here."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Card style={styles.historyCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.jobId}>JOB #{item.id}</Text>
                <View style={[
                  styles.statusBadge, 
                  { backgroundColor: item.status === "COMPLETED" ? "#DCFCE7" : "#F1F5F9" }
                ]}>
                  <Text style={[
                    styles.statusText, 
                    { color: item.status === "COMPLETED" ? "#15803D" : "#64748B" }
                  ]}>
                    {item.status === "COMPLETED" ? "Paid Out" : "Closed / Other Selected"}
                  </Text>
                </View>
              </View>

              <Text style={styles.jobTitle}>{item.title}</Text>
              <Text style={styles.jobAddress} numberOfLines={1}>📍 {item.address || "Operational Zone"}</Text>
              
              <View style={styles.divider} />

              <View style={styles.payoutRow}>
                <Text style={styles.dateLabel}>
                  Updated: {new Date(item.updatedAt).toLocaleDateString("en-PK", { day: 'numeric', month: 'short' })}
                </Text>
                <Text style={[
                  styles.payoutValue, 
                  activeTab === "ARCHIVE" && { color: "#64748B" }
                ]}>
                  {activeTab === "EARNINGS" ? `+ Rs. ${item.budget}` : "Archived Offer"}
                </Text>
              </View>
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  tabSegmentContainer: { flexDirection: "row", backgroundColor: "#FFFFFF", padding: 6, marginHorizontal: 16, marginTop: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  segmentTab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  segmentTabActive: { backgroundColor: theme.colors.primaryMuted },
  segmentLabel: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  segmentLabelActive: { color: theme.colors.primary, fontWeight: "700" },
  earningsSummaryCard: { marginBottom: 16, padding: 20, backgroundColor: theme.colors.primaryMuted, borderColor: "transparent", borderRadius: 16 },
  summaryLabel: { fontSize: 10, fontWeight: "800", color: theme.colors.primary, letterSpacing: 0.8, marginBottom: 4 },
  summaryValue: { fontSize: 28, fontWeight: "800", color: theme.colors.primary, marginBottom: 6 },
  summarySubRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  summarySubText: { fontSize: 13, fontWeight: "600", color: theme.colors.textPrimary },
  listContainer: { padding: 16, paddingBottom: 40 },
  historyCard: { backgroundColor: "#FFF", borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  cardHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  jobId: { fontSize: 11, fontFamily: "monospace", fontWeight: "700", color: "#94a3b8" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  jobTitle: { fontSize: 15, fontWeight: "700", color: "#1F2937", marginBottom: 4 },
  jobAddress: { fontSize: 12, color: "#64748B", marginBottom: 12 },
  divider: { height: 1, backgroundColor: "#F1F5F9", marginBottom: 12 },
  payoutRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dateLabel: { fontSize: 12, color: "#9CA3AF", fontWeight: "500" },
  payoutValue: { fontSize: 15, fontWeight: "700", color: "#10B981" },
  errorText: { color: theme.colors.danger, textAlign: "center", marginTop: 20 },
  emptyContainer: { justifyContent: "center", alignItems: "center", paddingHorizontal: 40, marginTop: 40 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#1E293B", marginTop: 12, marginBottom: 4 },
  emptySubtitle: { fontSize: 13, color: "#64748B", textAlign: "center", lineHeight: 18 }
});