import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  ActivityIndicator, 
  Alert, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  RefreshControl // 1. IMPORT RefreshControl
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { theme } from "../../theme";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { apiClient } from "../../lib/apiClient";
import { useRouter } from "expo-router";
import Ionicon from "@react-native-vector-icons/ionicons";
import { socket } from "../../lib/socketClient"; 
import { useSuccessStore } from "../../features/ui/successStore";
import { useLoadingStore } from "../../features/ui/loadingStore";
import { Skeleton } from "../../components/ui/Skeleton";

interface AvailableJob {
  id: number;
  title: string;
  description: string;
  budget: number;
  address: string | null;
  status: "PENDING" | "MATCHED" | "ARRIVED" | "COMPLETED";
  createdAt: string;
  service: {
    id: number;
    name: string;
    category: { name: string };
  };
}

export default function TechnicianDashboard() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [bidAmount, setBidAmount] = useState<{ [key: number]: string }>({});
  const triggerSuccess = useSuccessStore((state) => state.triggerSuccess);
  const startLoading = useLoadingStore((state) => state.startLoading);
  const stopLoading = useLoadingStore((state) => state.stopLoading);

  const { data: activeJob, refetch: refetchActiveJob, isRefetching: isRefetchingActive } = useQuery<AvailableJob | null>({
    queryKey: ["techActiveJob"],
    queryFn: async () => {
      const response = await apiClient.get("/jobs/my");
      const runningJob = response.data.find((j: any) => j.status === "MATCHED" || j.status === "ARRIVED");
      return runningJob || null;
    }
  });

  const { data: jobs, isLoading, error, refetch: refetchAvailableJobs, isRefetching: isRefetchingAvailable } = useQuery<AvailableJob[]>({
    queryKey: ["availableJobs"],
    queryFn: async () => {
      const response = await apiClient.get("/jobs/available"); 
      return response.data;
    },
    enabled: !activeJob 
  });

  // Combined Refresh Handler
  const handleRefresh = async () => {
    await Promise.all([
      refetchActiveJob(),
      refetchAvailableJobs()
    ]);
  };

  const isRefreshing = isRefetchingActive || isRefetchingAvailable;

  useEffect(() => {
    socket.on("new_job_available", () => {
      queryClient.invalidateQueries({ queryKey: ["availableJobs"] });
    });
    socket.on("bid_accepted", () => {
      queryClient.invalidateQueries({ queryKey: ["availableJobs"] });
      queryClient.invalidateQueries({ queryKey: ["techActiveJob"] });
      refetchActiveJob();
    });
    return () => {
      socket.off("new_job_available");
      socket.off("bid_accepted");
    };
  }, []);

  const placeBidMutation = useMutation({
    mutationFn: async ({ jobId, amount }: { jobId: number; amount: number }) => {
      startLoading({
        message: "Transmitting Proposal Bid",
        subMessage: "Broadcasting your custom pricing quote to the client register matrix...",
      });
      return await apiClient.post(`/technicians/bids/${jobId}`, { amount });
    },
    onMutate: async (newBid) => {
      await queryClient.cancelQueries({ queryKey: ["availableJobs"] });
      const previousJobs = queryClient.getQueryData<AvailableJob[]>(["availableJobs"]);
      if (previousJobs) {
        queryClient.setQueryData(
          ["availableJobs"],
          previousJobs.filter((job) => job.id !== newBid.jobId)
        );
      }
      return { previousJobs };
    },
    onSuccess: (data, variables) => {
      stopLoading();
      triggerSuccess({
        title: "Proposal Safely Transmitted",
        description: "Your customized pricing quote has been securely sent to the client's inbox.",
        buttonLabel: "Return to Board Feed",
      });
      setBidAmount(prev => {
        const copy = { ...prev };
        delete copy[variables.jobId];
        return copy;
      });
      queryClient.invalidateQueries({ queryKey: ["technicianJobHistory"] });
    },
    onError: (err: any, variables, context) => {
      stopLoading();
      if (context?.previousJobs) {
        queryClient.setQueryData(["availableJobs"], context.previousJobs);
      }
      const serverErrorMessage = err.response?.data?.error || err.response?.data?.message || "Unable to complete request.";
      Alert.alert("Bidding Restricted", serverErrorMessage);
    },
  });

  const handleBidSubmit = (jobId: number) => {
    const amount = parseInt(bidAmount[jobId] || "");
    if (!amount || amount <= 0) {
      Alert.alert("Invalid Rate", "Please input a valid target amount in PKR.");
      return;
    }
    placeBidMutation.mutate({ jobId, amount });
  };

  const trackArrival = async () => {
    if (!activeJob) return;
    startLoading({
      message: "Registering Arrival Coordinates",
      subMessage: "Broadcasting your current status tracker metrics to the customer...",
    });
    try {
      await apiClient.post(`/technicians/jobs/${activeJob.id}/arrive`);
      stopLoading();
      Alert.alert("Arrival Logged", "The client has been notified that you have arrived.");
      refetchActiveJob();
    } catch (err: any) {
      stopLoading();
      Alert.alert("Sync Failure", err.response?.data?.message || "Network error.");
    }
  };

  const trackCompletion = async () => {
    if (!activeJob) return;
    startLoading({
      message: "Finalizing Job Payout Records",
      subMessage: "Updating database ledgers and closing current marketplace booking ticket...",
    });
    try {
      await apiClient.post(`/technicians/jobs/${activeJob.id}/complete`);
      stopLoading();
      Alert.alert("Success!", "Job completed. Your account is now open for new listings.");
      queryClient.invalidateQueries({ queryKey: ["technicianJobHistory"] });
      queryClient.invalidateQueries({ queryKey: ["availableJobs"] });
      refetchActiveJob();
    } catch (err: any) {
      stopLoading();
      Alert.alert("Sync Failure", err.response?.data?.message || "Network error.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRowContainer}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{activeJob ? "Active Dispatch" : "Karigar Board"}</Text>
          <Text style={styles.subtitle}>
            {activeJob ? "Your current on-site assignment details" : "Live unassigned marketplace requests"}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.notificationBellBtn}
          onPress={() => router.push("/(technician)/notifications")}
          activeOpacity={0.7}
        >
          <Ionicon name="notifications-outline" size={24} color="#0f172a" />
          <View style={styles.activeDotBadge} />
        </TouchableOpacity>
      </View>

      {activeJob ? (
        <ScrollView 
          contentContainerStyle={styles.activeJobContainer}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.primary]}
            />
          }
        >
          <Card style={styles.dispatchJobCard}>
            <View style={styles.dispatchHeader}>
              <View style={styles.pulseDot} />
              <Text style={styles.dispatchTitle}>IN-PROGRESS DISPATCH WORK</Text>
            </View>
            <Text style={styles.jobTitleText}>{activeJob.title}</Text>
            <Text style={styles.jobAddressText}>📍 {activeJob.address || "Mardan Sector"}</Text>
            <Text style={styles.jobPayText}>Payout Target: <Text style={styles.greenText}>Rs. {activeJob.budget}</Text></Text>
            <View style={styles.miniDivider} />
            {activeJob.status === "MATCHED" ? (
              <Button label="📍 Log Arrival At Client Address" onPress={trackArrival} style={styles.arriveBtn} />
            ) : (
              <Button label="✅ Mark Job As Completed Successfully" onPress={trackCompletion} style={styles.completeBtn} />
            )}
          </Card>
        </ScrollView>
      ) : isLoading ? (
        <ScrollView 
          style={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.primary]}
            />
          }
        >
          {[1, 2, 3].map((key) => (
            <Card key={key} style={{ padding: 20, marginBottom: 16, backgroundColor: '#FFF', borderRadius: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                <Skeleton width={80} height={16} />
                <Skeleton width={60} height={16} />
              </View>
              <Skeleton width="90%" height={22} style={{ marginBottom: 8 }} />
              <Skeleton width="100%" height={40} style={{ marginBottom: 12 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton width={70} height={20} />
                <Skeleton width={120} height={36} borderRadius={10} />
              </View>
            </Card>
          ))}
        </ScrollView>
      ) : jobs && jobs.length === 0 ? (
        <ScrollView
          contentContainerStyle={{ flex: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.primary]}
            />
          }
        >
          <View style={styles.centeredContainer}>
            <Text style={styles.errorTitle}>Marketplace is Quiet</Text>
            <Text style={styles.errorSubtitle}>All incoming bookings have been assigned. Pull down to refresh.</Text>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.jobCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.categoryTag}>{item.service?.category?.name || "General"}</Text>
                <Text style={styles.jobIdBadge}>#JOB-{item.id}</Text>
              </View>
              <Text style={styles.jobTitle}>{item.title}</Text>
              <Text style={styles.desc} numberOfLines={3}>{item.description}</Text>
              <Text style={styles.locationText}>📍 {item.address || "Mardan Operational Area"}</Text>
              <View style={styles.divider} />
              <View style={styles.actionWrapper}>
                <Text style={styles.budgetAmount}>Rs. {item.budget.toLocaleString("en-PK")}</Text>
                <View style={styles.inputInteractiveRow}>
                  <TextInput
                    style={styles.premiumInput}
                    placeholder="Offer (Rs.)"
                    value={bidAmount[item.id] || ""}
                    onChangeText={(text) => setBidAmount({ ...bidAmount, [item.id]: text })}
                    keyboardType="numeric"
                  />
                  <TouchableOpacity style={styles.premiumSendBtn} onPress={() => handleBidSubmit(item.id)}>
                    <Text style={styles.sendBtnText}>Bid</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  headerRowContainer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, backgroundColor: "#FFF", borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  headerLeft: { flex: 1 },
  notificationBellBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#f1f5f9", justifyContent: "center", alignItems: "center", position: "relative", marginLeft: 12 },
  activeDotBadge: { position: "absolute", top: 12, right: 13, width: 8, height: 8, borderRadius: 4, backgroundColor: "#EF4444", borderWidth: 1, borderColor: "#FFF" },
  title: { fontSize: 24, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 13, color: "#64748b", marginTop: 2 },
  activeJobContainer: { padding: 16 },
  dispatchJobCard: { padding: 20, borderColor: "#cbd5e1", borderLeftWidth: 5, borderLeftColor: theme.colors.primary, backgroundColor: "#FFF", borderRadius: 16 },
  dispatchHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#EF4444" },
  dispatchTitle: { fontSize: 11, fontWeight: "800", color: "#EF4444", letterSpacing: 0.8 },
  jobTitleText: { fontSize: 18, fontWeight: "700", color: "#0f172a", marginBottom: 6 },
  jobAddressText: { fontSize: 14, fontWeight: "500", color: "#475569", marginBottom: 6 },
  jobPayText: { fontSize: 14, color: "#64748b" },
  greenText: { fontWeight: "800", color: "#10b981" },
  miniDivider: { height: 1, backgroundColor: "#f1f5f9", marginVertical: 16 },
  arriveBtn: { height: 48, backgroundColor: theme.colors.primary, borderRadius: 10 },
  completeBtn: { height: 48, backgroundColor: "#10b981", borderRadius: 10 },
  centeredContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 40 },
  errorTitle: { fontSize: 18, fontWeight: "700", color: "#1e293b", marginBottom: 6 },
  errorSubtitle: { fontSize: 14, color: "#64748b", textAlign: "center" },
  list: { padding: 16 },
  jobCard: { backgroundColor: "#FFF", borderRadius: 16, padding: 20, marginBottom: 16 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  categoryTag: { fontSize: 11, fontWeight: "800", color: theme.colors.primary, textTransform: "uppercase" },
  jobIdBadge: { fontSize: 11, fontFamily: "monospace", color: "#94a3b8" },
  jobTitle: { fontSize: 18, fontWeight: "700", color: "#0f172a", marginBottom: 6 },
  desc: { fontSize: 14, color: "#475569", marginBottom: 12 },
  locationText: { fontSize: 13, color: "#64748b", fontWeight: "500" },
  divider: { height: 1, backgroundColor: "#f1f5f9", marginVertical: 16 },
  actionWrapper: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  budgetAmount: { fontSize: 16, fontWeight: "800", color: "#10b981" },
  inputInteractiveRow: { flexDirection: "row", flex: 1, maxWidth: "65%", gap: 8 },
  premiumInput: { flex: 1, height: 44, backgroundColor: "#f8fafc", borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 10, paddingHorizontal: 12 },
  premiumSendBtn: { height: 44, backgroundColor: theme.colors.primary, paddingHorizontal: 16, borderRadius: 10, justifyContent: "center" },
  sendBtnText: { color: "#FFF", fontWeight: "700" }
});