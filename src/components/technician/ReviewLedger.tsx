// src/components/technician/ReviewLedger.tsx
import React from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { Card } from "../ui/Card";
import { theme } from "../../theme";
import Ionicon from "@react-native-vector-icons/ionicons";

interface ReviewItem {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  client: {
    name: string;
  };
}

interface ReviewLedgerProps {
  reviews: ReviewItem[];
}

export function ReviewLedger({ reviews }: ReviewLedgerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Client Feedback & Ratings</Text>
      
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id.toString()}
        scrollEnabled={false} // Disable nested list scrolling inside a parent ScrollView
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyText}>No customer ratings recorded yet on this account ledger.</Text>
          </Card>
        }
        renderItem={({ item }) => (
          <Card style={styles.reviewCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.clientName}>👤 {item.client?.name || "Verified Customer"}</Text>
              <Text style={styles.dateStamp}>
                {new Date(item.createdAt).toLocaleDateString("en-PK")}
              </Text>
            </View>

            {/* Render Rating Stars */}
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Ionicon
                  key={star}
                  name={star <= item.rating ? "star" : "star-outline"}
                  size={14}
                  color="#EAB308"
                  style={{ marginRight: 2 }}
                />
              ))}
            </View>

            {item.comment ? (
              <Text style={styles.commentText}>"{item.comment}"</Text>
            ) : (
              <Text style={styles.noCommentText}>No text description provided.</Text>
            )
            }
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#0f172a", marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.4 },
  emptyCard: { padding: 20, alignItems: "center", borderStyle: "dashed", borderWidth: 1, borderColor: "#cbd5e1" },
  emptyText: { color: "#64748b", fontSize: 13, textAlign: "center" },
  reviewCard: { padding: 16, backgroundColor: "#FFF", marginBottom: 10, borderRadius: 12, borderWidth: 1, borderColor: "#f1f5f9" },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  clientName: { fontSize: 13, fontWeight: "700", color: "#1e293b" },
  dateStamp: { fontSize: 11, color: "#94a3b8" },
  starRow: { flexDirection: "row", marginBottom: 8 },
  commentText: { fontSize: 13, color: "#475569", fontStyle: "italic", lineHeight: 18 },
  noCommentText: { fontSize: 12, color: "#94a3b8", fontStyle: "italic" }
});