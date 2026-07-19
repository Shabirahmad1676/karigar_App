// src/app/(client)/jobs/[id].tsx
import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "../../../theme";
import { Card } from "../../../components/ui/Card";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { apiClient } from "../../../lib/apiClient";
import { socket } from "../../../lib/socketClient";
import { Linking } from "react-native";
import Ionicon from "@react-native-vector-icons/ionicons";
import { useSuccessStore } from "../../../features/ui/successStore";
import { useLoadingStore } from "../../../features/ui/loadingStore";

const LazyReviewSection = lazy(() => import("../../../components/client/LazyReviewSection"));

interface BidProposal {
  id: number;
  amount: number;
  technicianId: number;
  technician?: {
    name: string;
    phone: string;
    isWorking: boolean;
  };
}

interface JobDetails {
  id: number;
  title: string;
  description: string;
  budget: number;
  status:
    | "PENDING"
    | "POSTED"
    | "MATCHED"
    | "ARRIVED"
    | "COMPLETED"
    | "CANCELLED";
  address: string | null;
  imageUrl: string | null;
  bids?: BidProposal[];
  reviews?: {
    id: number;
    rating: number;
    comment: string;
  }[];
}

export default function ClientJobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const jobId = parseInt(typeof id === "string" ? id : id[0]);
  const triggerSuccess = useSuccessStore((state) => state.triggerSuccess);
  const startLoading = useLoadingStore((state) => state.startLoading);
  const stopLoading = useLoadingStore((state) => state.stopLoading);

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");

  const {
    data: job,
    isLoading,
    error,
    refetch,
  } = useQuery<JobDetails>({
    queryKey: ["jobDetails", jobId],
    queryFn: async () => {
      const response = await apiClient.get(`/jobs/${jobId}`);
      return response.data;
    },
    enabled: !!jobId,
  });

  useEffect(() => {
    if (!jobId) return;
    socket.on("bid_accepted", () => {
      queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
      refetch();
    });
    socket.on("new_bid", () => {
      queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
      refetch();
    });
    socket.on(
      "job_status_changed",
      (data: { jobId: number; status: string }) => {
        if (data.jobId === jobId) {
          queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
          queryClient.invalidateQueries({ queryKey: ["myBookings"] });
          refetch();
          Alert.alert(
            "Status Update",
            `Your assignment status tracker changed to: ${data.status}`
          );
        }
      },
    );
    return () => {
      socket.off("bid_accepted");
      socket.off("new_bid");
      socket.off("job_status_changed");
    };
  }, [jobId]);

  const handleInitiateChat = (techPhone: string, techName: string) => {
    const cleanPhone = techPhone.replace(/[^0-9]/g, "");
    const textMessage = `Salam ${techName}! I accepted your bid on Karigar for Job Request #${jobId}. Let me know when you can arrive at my address.`;
    const whatsappUrl = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(textMessage)}`;
    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(whatsappUrl);
        } else {
          return Linking.openURL(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(textMessage)}`);
        }
      })
      .catch(() =>
        Alert.alert("Connection Broken", "Unable to establish direct communication line channels.")
      );
  };

  const acceptBidMutation = useMutation({
    mutationFn: async (bidId: number) => {
      startLoading({
        message: "Finalizing Dispatch Agreement",
        subMessage: "Locking contract terms and securing the selected operator dispatch profile...",
      });
      return await apiClient.post(`/jobs/bids/${jobId}/accept/${bidId}`);
    },
    onSuccess: (data, variables) => {
      stopLoading();
      queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });

      const winningBid = job?.bids?.find((b) => b.id === variables);
      const techPhone = winningBid?.technician?.phone || "";
      const techName = winningBid?.technician?.name || "Specialist";
      triggerSuccess({
        title: "Specialist Dispatch Hired!",
        description: "Your assignment is finalized. You can now chat directly with your technician via WhatsApp.",
        buttonLabel: "Open Secure Chat",
        onAction: () => handleInitiateChat(techPhone, techName),
      });
    },
    onError: (err: any) => {
      stopLoading();
      Alert.alert("Transaction Failed", err.response?.data?.message || "Internal server failure.");
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async () => {
      startLoading({
        message: "Submitting Marketplace Review",
        subMessage: "Recording your service rating parameters onto the platform trust ledger...",
      });
      return await apiClient.post(`/jobs/${jobId}/review`, { rating, comment });
    },
    onSuccess: () => {
      stopLoading();
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
      triggerSuccess({
        title: "Feedback Submitted!",
        description: "Your technician review feedback has been safely locked onto the fleet network ledger.",
        buttonLabel: "Dismiss",
      });
    },
    onError: (err: any) => {
      stopLoading();
      Alert.alert("Review Blocked", err.response?.data?.error || "Unable to submit rating.");
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingTitleText}>Loading Service Details...</Text>
      </SafeAreaView>
    );
  }

  if (error || !job) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>Unable to locate this maintenance profile statement.</Text>
        <Button label="Go Back" onPress={() => router.back()} style={{ marginTop: 12 }} />
      </SafeAreaView>
    );
  }

  // Isolation check: Extract the single winning proposal item matching our locked database job budget
  const assignedWinningBid = job.bids?.find((bid) => bid.amount === job.budget);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backTouchRow}>
          <Ionicon name="arrow-back" size={20} color={theme.colors.textPrimary} />
          <Text style={styles.backTextStr}>Back to Bookings Ledger</Text>
        </TouchableOpacity>

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.jobId}>Job Request #{job.id}</Text>
            <Badge status={job.status} />
          </View>
          <Text style={styles.title}>{job.title}</Text>
          <Text style={styles.description}>{job.description}</Text>
          <View style={styles.divider} />
          <Text style={styles.meta}><Text style={styles.bold}>Deployment Area:</Text> {job.address || "None Specified"}</Text>
          <Text style={styles.meta}><Text style={styles.bold}>Allocated Budget:</Text> Rs. {job.budget.toLocaleString("en-PK")}</Text>
        </Card>

        {job.status === "COMPLETED" && (
          <Suspense fallback={<ActivityIndicator size="small" color={theme.colors.primary} />}>
            <LazyReviewSection
              rating={rating}
              setRating={setRating}
              comment={comment}
              setComment={setComment}
              onSubmit={() => submitReviewMutation.mutate()}
              isPending={submitReviewMutation.isPending}
            />
          </Suspense>
        )}

        {job.status === "COMPLETED" &&
          job.reviews?.map((rev: any) => (
            <Card key={rev.id} style={{ marginVertical: 12, backgroundColor: "#F8FAFC" }}>
              <Text style={{ fontSize: 12, fontWeight: "bold", color: theme.colors.primary }}>LOCKED ON PLATFORM LEDGER</Text>
              <View style={{ flexDirection: "row", marginVertical: 6 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Ionicon key={s} name={s <= rev.rating ? "star" : "star-outline"} size={16} color="#EAB308" />
                ))}
              </View>
              <Text style={{ fontSize: 14, color: theme.colors.textPrimary, fontStyle: "italic" }}>"{rev.comment}"</Text>
            </Card>
          ))}

        {job.status === "PENDING" && (
          <>
            <Text style={styles.sectionTitle}>Responding Fleet Bid Matrix</Text>
            {!job.bids || job.bids.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Text style={styles.emptyText}>Waiting for local specialist operators to evaluate your listing...</Text>
              </Card>
            ) : (
              job.bids.map((bid) => (
                <Card key={bid.id} style={styles.bidCard}>
                  <View style={styles.bidInfo}>
                    <View style={styles.techTitleLine}>
                      <Text style={styles.techName}>{bid.technician?.name || `Technician #${bid.technicianId}`}</Text>
                    </View>
                    <Text style={styles.bidPrice}>Quoted Rate: <Text style={styles.successText}>Rs. {bid.amount.toLocaleString("en-PK")}</Text></Text>
                  </View>
                  <Button label="Accept Hire" onPress={() => acceptBidMutation.mutate(bid.id)} loading={acceptBidMutation.isPending} style={styles.acceptBtn} />
                </Card>
              ))
            )}
          </>
        )}

        {/* FIXED VIEW CONDITIONAL: Only renders the one distinct operator hired for this job */}
        {(job.status === "MATCHED" || job.status === "ARRIVED") && assignedWinningBid && (
          <>
            <Text style={styles.sectionTitle}>Assigned Dispatch Specialist</Text>
            <Card style={styles.bidCard}>
              <View style={styles.bidInfo}>
                <Text style={styles.techName}>{assignedWinningBid.technician?.name || "Dispatched Karigar"}</Text>
                <Text style={styles.bidPrice}>Final Locked Rate: Rs. {assignedWinningBid.amount.toLocaleString("en-PK")}</Text>
              </View>
              <Button
                label="Chat Now"
                onPress={() => handleInitiateChat(assignedWinningBid.technician?.phone || "", assignedWinningBid.technician?.name || "Specialist")}
                style={[styles.acceptBtn, { backgroundColor: "#25D366" }]}
              />
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  loadingTitleText: { fontSize: 16, fontWeight: "700", color: "#0f172a", marginTop: 16 },
  scrollContent: { padding: theme.spacing.xl },
  backTouchRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16, alignSelf: "flex-start" },
  backTextStr: { fontSize: 14, fontWeight: "600", color: theme.colors.textPrimary },
  card: { padding: theme.spacing.lg, marginBottom: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  jobId: { fontSize: 12, fontWeight: "700", color: theme.colors.textSecondary, textTransform: "uppercase" },
  title: { fontSize: 20, fontWeight: "700", color: theme.colors.textPrimary, marginBottom: 8 },
  description: { fontSize: 15, color: theme.colors.textSecondary, lineHeight: 22, marginBottom: 12 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: theme.spacing.md },
  meta: { fontSize: 14, color: theme.colors.textPrimary, marginBottom: 6 },
  bold: { fontWeight: "600", color: theme.colors.textSecondary },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: theme.colors.textSecondary, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 },
  emptyCard: { padding: 20, alignItems: "center" },
  emptyText: { color: theme.colors.textSecondary, fontSize: 13, textAlign: "center" },
  bidCard: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  bidInfo: { flex: 1, gap: 4 },
  techTitleLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  techName: { fontSize: 14, fontWeight: "700", color: theme.colors.textPrimary },
  bidPrice: { fontSize: 13, color: theme.colors.textSecondary },
  successText: { color: theme.colors.success, fontWeight: "700" },
  acceptBtn: { height: 40, paddingHorizontal: 16, borderRadius: 10 },
  errorText: { color: theme.colors.danger, textAlign: "center" }
});