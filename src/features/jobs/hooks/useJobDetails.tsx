// src/features/jobs/hooks/useJobDetails.ts
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, Linking } from "react-native";
import { apiClient } from "../../../lib/apiClient";
import { socket } from "../../../lib/socketClient";
import { useSuccessStore } from "../../../features/ui/successStore";
import { useLoadingStore } from "../../../features/ui/loadingStore";
import { useRouter } from "expo-router";
import { useAuth } from "../../auth/store";

export function useJobDetails(jobId: number) {
  const queryClient = useQueryClient();
  const triggerSuccess = useSuccessStore((state) => state.triggerSuccess);
  const startLoading = useLoadingStore((state) => state.startLoading);
  const stopLoading = useLoadingStore((state) => state.stopLoading);
  const router = useRouter();
  const { user, token } = useAuth();

  const jobQuery = useQuery({
    queryKey: ["jobDetails", jobId],
    queryFn: async () => (await apiClient.get(`/jobs/${jobId}`)).data,
    enabled: !!jobId,
  });

  useEffect(() => {
    if (!jobId) return;

    const handleRefresh = () => {
      queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
      jobQuery.refetch();
    };

    const handleStatusChange = (data: { jobId: number; status: string }) => {
      if (data.jobId === jobId) {
        queryClient.invalidateQueries({ queryKey: ["jobDetails", jobId] });
        queryClient.invalidateQueries({ queryKey: ["myBookings"] });
        jobQuery.refetch();
        Alert.alert("Status Update", `Your assignment status tracker changed to: ${data.status}`);
      }
    };

    socket.on("bid_accepted", handleRefresh);
    socket.on("new_bid", handleRefresh);
    socket.on("job_status_changed", handleStatusChange);

    return () => {
      socket.off("bid_accepted", handleRefresh);
      socket.off("new_bid", handleRefresh);
      socket.off("job_status_changed", handleStatusChange);
    };
  }, [jobId]);

  const handleInitiateChat = (jobTitle?: string) => {
    if (!user || !token) return;

    router.push({
      pathname: "/(client)/chat/[jobId]",
      params: {
        jobId: jobId.toString(),
        currentUserId: user.id.toString(),
        token: token,
        jobTitle: jobTitle || `Job #${jobId}`,
      },
    });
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

      const winningBid = jobQuery.data?.bids?.find((b: any) => b.id === variables);
      triggerSuccess({
        title: "Specialist Dispatch Hired!",
        description: "Your assignment is finalized. You can now chat directly with your technician via WhatsApp.",
        buttonLabel: "Open Secure Chat",
        onAction: () => handleInitiateChat(winningBid?.technician?.phone || ""),
      });
    },
    onError: (err: any) => {
      stopLoading();
      Alert.alert("Transaction Failed", err.response?.data?.message || "Internal server failure.");
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async (payload: { rating: number; comment: string }) => {
      startLoading({
        message: "Submitting Marketplace Review",
        subMessage: "Recording your service rating parameters onto the platform trust ledger...",
      });
      return await apiClient.post(`/jobs/${jobId}/review`, payload);
    },
    onSuccess: () => {
      stopLoading();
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

  return {
    job: jobQuery.data,
    isLoading: jobQuery.isLoading,
    error: jobQuery.error,
    acceptBid: acceptBidMutation.mutate,
    isAccepting: acceptBidMutation.isPending,
    submitReview: submitReviewMutation.mutate,
    isSubmittingReview: submitReviewMutation.isPending,
    handleInitiateChat,
  };
}