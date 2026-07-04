// src/app/(client)/notifications.tsx
import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient } from "../../lib/apiClient";
import { socket } from "../../lib/socketClient";
import { theme } from "../../theme";
import Icon from "@react-native-vector-icons/ionicons";

export default function NotificationsScreen() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAlertHistory = async () => {
    try {
      const res = await apiClient.get("/notifications");
      setAlerts(res.data);
    } catch (err) {
      console.error("Failed to sync system notification ledger rows:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAlertHistory();
  };

  useEffect(() => {
    fetchAlertHistory();

    // Catch live socket streams on the client interface layer
    socket.on("new_notification", (newAlert) => {
      setAlerts((prev) => [newAlert, ...prev]);
    });

    return () => {
      socket.off("new_notification");
    };
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>System Alerts</Text>
        <Text style={styles.subtitle}>Real-time tracking notifications feed</Text>
      </View>

      {loading ? (
        <View style={styles.centeredView}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[theme.colors.primary]} />
          }
          // COMPONENT INJECTION: Structured Empty State Blueprint Architecture
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.iconWrapper}>
                <Icon name="notifications-off-outline" size={38} color={theme.colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Your Feed is Quiet</Text>
              <Text style={styles.emptySubtitle}>
                Live bids sent by specialists, technician arrival logs, and job status tracking checkpoints will generate activity markers here.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.alertCard}>
              <View style={styles.bulletCircle}>
                <Icon name="bookmark" size={14} color={theme.colors.primary} />
              </View>
              <View style={styles.textWrap}>
                <Text style={styles.alertTitle}>{item.title}</Text>
                <Text style={styles.alertMsg}>{item.message}</Text>
                <Text style={styles.dateStamp}>
                  {new Date(item.createdAt).toLocaleDateString("en-PK", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  headerRow: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: { 
    fontSize: theme.typography.fontSizes.xxl, 
    fontWeight: "700", 
    color: theme.colors.textPrimary 
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  listContainer: {
    padding: theme.spacing.xl,
    flexGrow: 1,
  },
  centeredView: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center" 
  },
  alertCard: { 
    flexDirection: "row", 
    backgroundColor: theme.colors.surface, 
    padding: theme.spacing.lg, 
    borderRadius: 14, 
    marginBottom: theme.spacing.md, 
    alignItems: "flex-start", 
    gap: 12, 
    borderWidth: 1, 
    borderColor: theme.colors.border,
    shadowColor: theme.colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 1,
  },
  bulletCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primaryMuted,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  textWrap: { 
    flex: 1 
  },
  alertTitle: { 
    fontSize: theme.typography.fontSizes.md, 
    fontWeight: "700", 
    color: theme.colors.textPrimary 
  },
  alertMsg: { 
    fontSize: theme.typography.fontSizes.sm, 
    color: theme.colors.textSecondary, 
    lineHeight: 20, 
    marginTop: 2 
  },
  dateStamp: {
    fontSize: 10,
    fontWeight: "600",
    color: "#a1a1aa",
    marginTop: 8,
    textTransform: "uppercase",
  },
  // Empty State Layout Styles Block
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.xxl,
    marginTop: 60,
  },
  iconWrapper: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: theme.colors.primaryMuted,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: theme.spacing.xl,
  },
  emptyTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: "700",
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
});