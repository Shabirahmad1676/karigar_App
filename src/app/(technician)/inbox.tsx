import React from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import Ionicon from "@react-native-vector-icons/ionicons";
import { apiClient } from "../../lib/apiClient";
import { useAuth } from "../../features/auth/store";
import { theme } from "../../theme";

interface InboxMessage {
  id: number;
  roomId: number;
  text: string;
  senderId: number;
  createdAt: string;
  isRead: boolean;
}

interface ChatInboxItem {
  id: number;
  jobId: number;
  jobTitle: string;
  clientId: number;
  technicianIds: number[];
  lastMessage: InboxMessage | null;
  updatedAt: string;
}

export default function TechnicianInboxScreen() {
  const router = useRouter();
  const { user, token } = useAuth();

  const { data = [], isLoading, refetch, isRefetching } = useQuery<ChatInboxItem[]>({
    queryKey: ["technicianInbox"],
    queryFn: async () => {
      const response = await apiClient.get("/chat/my");
      return response.data;
    },
    enabled: !!user && !!token,
  });

  const openChat = (item: ChatInboxItem) => {
    if (!user || !token) return;

    router.push({
      pathname: "/(technician)/chat/[jobId]",
      params: {
        jobId: item.jobId.toString(),
        currentUserId: user.id.toString(),
        token,
        jobTitle: item.jobTitle,
      },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Messages Inbox</Text>
        <Text style={styles.subtitle}>Open client conversations for the jobs you’re assigned to</Text>
      </View>

      {isLoading ? (
        <View style={styles.centeredView}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshing={isRefetching}
          onRefresh={() => refetch()}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.iconWrapper}>
                <Ionicon name="mail-outline" size={32} color={theme.colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySubtitle}>
                Once a client starts a chat for one of your jobs, it will appear here.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.chatCard} onPress={() => openChat(item)} activeOpacity={0.8}>
              <View style={styles.chatIcon}>
                <Ionicon name="chatbubble-ellipses-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.chatContent}>
                <View style={styles.chatRow}>
                  <Text style={styles.chatTitle}>{item.jobTitle}</Text>
                  <Text style={styles.chatTime}>
                    {item.lastMessage ? new Date(item.lastMessage.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                  </Text>
                </View>
                <Text style={styles.chatPreview}>
                  {item.lastMessage?.text || "Start the conversation with the client"}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerRow: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: { fontSize: theme.typography.fontSizes.xxl, fontWeight: "700", color: theme.colors.textPrimary },
  subtitle: { fontSize: theme.typography.fontSizes.xs, color: theme.colors.textSecondary, marginTop: 2 },
  centeredView: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContainer: { padding: theme.spacing.lg, flexGrow: 1 },
  chatCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: 14,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primaryMuted,
    marginRight: theme.spacing.md,
  },
  chatContent: { flex: 1 },
  chatRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chatTitle: { fontSize: theme.typography.fontSizes.md, fontWeight: "700", color: theme.colors.textPrimary, flex: 1 },
  chatTime: { fontSize: 11, color: theme.colors.textSecondary, marginLeft: theme.spacing.sm },
  chatPreview: { marginTop: 6, fontSize: theme.typography.fontSizes.sm, color: theme.colors.textSecondary, lineHeight: 20 },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: theme.spacing.xxl, marginTop: 60 },
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.primaryMuted,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: { fontSize: theme.typography.fontSizes.lg, fontWeight: "700", color: theme.colors.textPrimary, marginBottom: theme.spacing.sm, textAlign: "center" },
  emptySubtitle: { fontSize: theme.typography.fontSizes.sm, color: theme.colors.textSecondary, textAlign: "center", lineHeight: 22 },
});
