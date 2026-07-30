// src/app/(client)/jobs/[id].tsx
import React, { useState, lazy, Suspense } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "../../../theme";
import { Card } from "../../../components/ui/Card";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { BidMatrixList } from "../../../components/client/BidMatrixList";
import { useJobDetails } from "../../../features/jobs/hooks/useJobDetails";
import Ionicon from "@react-native-vector-icons/ionicons";

const LazyReviewSection = lazy(
  () => import("../../../components/client/LazyReviewSection"),
);

export default function ClientJobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const jobId = parseInt(typeof id === "string" ? id : id[0]);

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");

  const {
    job,
    isLoading,
    error,
    acceptBid,
    isAccepting,
    submitReview,
    handleInitiateChat,
  } = useJobDetails(jobId);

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
        <Text style={styles.errorText}>
          Unable to locate this maintenance profile statement.
        </Text>
        <Button
          label="Go Back"
          onPress={() => router.back()}
          style={{ marginTop: 12 }}
        />
      </SafeAreaView>
    );
  }

  const assignedWinningBid = job.bids?.find(
    (bid: any) => bid.amount === job.budget,
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backTouchRow}
        >
          <Ionicon
            name="arrow-back"
            size={20}
            color={theme.colors.textPrimary}
          />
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
          <Text style={styles.meta}>
            <Text style={styles.bold}>Deployment Area:</Text>{" "}
            {job.address || "None Specified"}
          </Text>
          <Text style={styles.meta}>
            <Text style={styles.bold}>Allocated Budget:</Text> Rs.{" "}
            {job.budget.toLocaleString("en-PK")}
          </Text>
        </Card>

        {job.status === "COMPLETED" && (
          <Suspense
            fallback={
              <ActivityIndicator size="small" color={theme.colors.primary} />
            }
          >
            <LazyReviewSection
              rating={rating}
              setRating={setRating}
              comment={comment}
              setComment={setComment}
              onSubmit={() => submitReview({ rating, comment })}
              isPending={false}
            />
          </Suspense>
        )}

        {job.status === "PENDING" && (
          <BidMatrixList
            bids={job.bids || []}
            onAccept={acceptBid}
            isPending={isAccepting}
          />
        )}

        {(job.status === "MATCHED" || job.status === "ARRIVED") &&
          assignedWinningBid && (
            <>
              <Text style={styles.sectionTitle}>
                Assigned Dispatch Specialist
              </Text>
              <Card style={styles.bidCard}>
                <View style={styles.bidInfo}>
                  <Text style={styles.techName}>
                    {assignedWinningBid.technician?.name ||
                      "Dispatched Karigar"}
                  </Text>
                  <Text style={styles.bidPrice}>
                    Final Locked Rate: Rs.{" "}
                    {assignedWinningBid.amount.toLocaleString("en-PK")}
                  </Text>
                </View>
                <Button
                  label="Chat Now"
                  onPress={() => handleInitiateChat(job.title)} // Pass job.title cleanly!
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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingTitleText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
    marginTop: 16,
  },
  scrollContent: { padding: theme.spacing.xl },
  backTouchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 16,
  },
  backTextStr: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textPrimary,
  },
  card: { padding: theme.spacing.lg, marginBottom: 20 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  jobId: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: theme.colors.textPrimary,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.md,
  },
  meta: { fontSize: 14, color: theme.colors.textPrimary, marginBottom: 6 },
  bold: { fontWeight: "600", color: theme.colors.textSecondary },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  bidCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  bidInfo: { flex: 1, gap: 4 },
  techName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  bidPrice: { fontSize: 13, color: theme.colors.textSecondary },
  acceptBtn: { height: 40, paddingHorizontal: 16, borderRadius: 10 },
  errorText: { color: theme.colors.danger, textAlign: "center" },
});
