// src/components/client/BidMatrixList.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { theme } from "../../theme";

interface BidMatrixListProps {
  bids: any[];
  onAccept: (bidId: number) => void;
  isPending: boolean;
}

export function BidMatrixList({ bids, onAccept, isPending }: BidMatrixListProps) {
  return (
    <>
      <Text style={styles.sectionTitle}>Responding Fleet Bid Matrix</Text>
      {bids.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyText}>Waiting for local specialist operators to evaluate your listing...</Text>
        </Card>
      ) : (
        bids.map((bid) => (
          <Card key={bid.id} style={styles.bidCard}>
            <View style={styles.bidInfo}>
              <Text style={styles.techName}>{bid.technician?.name || `Technician #${bid.technicianId}`}</Text>
              <Text style={styles.bidPrice}>Quoted Rate: <Text style={styles.successText}>Rs. {bid.amount.toLocaleString("en-PK")}</Text></Text>
            </View>
            <Button label="Accept Hire" onPress={() => onAccept(bid.id)} loading={isPending} style={styles.acceptBtn} />
          </Card>
        ))
      )}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 14, fontWeight: "700", color: theme.colors.textSecondary, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 },
  emptyCard: { padding: 20, alignItems: "center" },
  emptyText: { color: theme.colors.textSecondary, fontSize: 13, textAlign: "center" },
  bidCard: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  bidInfo: { flex: 1, gap: 4 },
  techName: { fontSize: 14, fontWeight: "700", color: theme.colors.textPrimary },
  bidPrice: { fontSize: 13, color: theme.colors.textSecondary },
  successText: { color: theme.colors.success, fontWeight: "700" },
  acceptBtn: { height: 40, paddingHorizontal: 16, borderRadius: 10 }
});