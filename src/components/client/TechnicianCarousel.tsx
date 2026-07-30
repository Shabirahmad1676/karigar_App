// src/components/client/TechnicianCarousel.tsx

import React from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from "react-native";
import Icon from "@react-native-vector-icons/ionicons";
import { Card } from "../ui/Card";
import { Skeleton } from "../ui/Skeleton";

interface ActiveFleetProfile {
  id: number;
  name: string;
  skillCategory: string;
  city: string;
  isWorking: boolean;
  selfieImageUrl: string | null;
}

interface TechnicianCarouselProps {
  isLoading: boolean;
  technicians: ActiveFleetProfile[];
  onTechPress: (techId: number) => void;
}

export function TechnicianCarousel({
  isLoading,
  technicians,
  onTechPress,
}: TechnicianCarouselProps) {
  if (isLoading) {
    return (
      <View style={styles.horizontalListPadding}>
        <FlatList
          horizontal
          data={[1, 2, 3]}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(i) => i.toString()}
          renderItem={() => (
            <View style={{ marginRight: 14 }}>
              <Skeleton width={148} height={190} borderRadius={20} />
            </View>
          )}
        />
      </View>
    );
  }

  // ✅ ADDED EMPTY STATE WHEN NO TECHNICIANS ARE FOUND
  if (!technicians || technicians.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Card style={styles.emptyCard}>
          <Icon name="people-outline" size={32} color="#94A3B8" />
          <Text style={styles.emptyTitle}>No Specialists Nearby</Text>
          <Text style={styles.emptySubtitle}>
            No active technicians were located in this zone. Post a job to invite technicians from neighboring sectors.
          </Text>
        </Card>
      </View>
    );
  }

  return (
    <FlatList
      data={technicians}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item) => item.id.toString()}
      contentContainerStyle={styles.horizontalListPadding}
      renderItem={({ item }) => (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => onTechPress(item.id)}
          style={{ marginRight: 14 }}
        >
          <Card style={styles.techCardBox}>
            <View style={styles.avatarWrapper}>
              <Image
                source={{
                  uri:
                    item.selfieImageUrl ||
                    "https://cdn-icons-png.flaticon.com/512/149/149071.png",
                }}
                style={styles.techAvatar}
              />
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: item.isWorking ? "#F59E0B" : "#10B981" },
                ]}
              />
            </View>
            <Text style={styles.techCardName} numberOfLines={1}>
              {item.name}
            </Text>
            <View
              style={[
                styles.skillPill,
                { backgroundColor: item.isWorking ? "#FEF3C7" : "#E0F2FE" },
              ]}
            >
              <Text
                style={[
                  styles.skillPillText,
                  { color: item.isWorking ? "#D97706" : "#0284C7" },
                ]}
              >
                {item.isWorking ? "On Job" : item.skillCategory || "Technician"}
              </Text>
            </View>
            <View style={styles.ratingRow}>
              <Icon name="location-outline" size={12} color="#64748B" />
              <Text style={styles.ratingText}>{item.city || "Mardan"}</Text>
            </View>
          </Card>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  horizontalListPadding: { paddingLeft: 20, paddingRight: 8, paddingVertical: 4 },
  emptyContainer: { paddingHorizontal: 20, paddingVertical: 8 },
  emptyCard: {
    padding: 20,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: "#334155" },
  emptySubtitle: { fontSize: 12, color: "#64748B", textAlign: "center", lineHeight: 18 },
  techCardBox: {
    width: 148,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    gap: 6,
  },
  avatarWrapper: { position: "relative", marginBottom: 2 },
  techAvatar: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: "#F1F5F9" },
  statusDot: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  techCardName: { fontSize: 14, fontWeight: "700", color: "#0F172A", textAlign: "center" },
  skillPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  skillPillText: { fontSize: 10, fontWeight: "700" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  ratingText: { fontSize: 11, fontWeight: "600", color: "#64748B" },
});