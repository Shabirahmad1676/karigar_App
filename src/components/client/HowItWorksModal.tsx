// src/components/client/HowItWorksModal.tsx
import React from "react";
import { View, Text, TouchableOpacity, Modal, StyleSheet } from "react-native";
import Icon from "@react-native-vector-icons/ionicons";
import { theme } from "../../theme";

interface HowItWorksModalProps {
  visible: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ visible, onClose }: HowItWorksModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>How Karigar Works 🛠️</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}><Text style={styles.stepText}>1</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>Post Your Requirement</Text>
              <Text style={styles.stepDesc}>Describe the issue and set an optional PKR budget target.</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}><Text style={styles.stepText}>2</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>Receive Bids from Specialists</Text>
              <Text style={styles.stepDesc}>Nearby verified operators submit custom pricing quotes in real time.</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}><Text style={styles.stepText}>3</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>Accept & Chat Direct</Text>
              <Text style={styles.stepDesc}>Accept the winning bid and open a direct WhatsApp chat instantly.</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.modalGotItBtn} onPress={onClose}>
            <Text style={styles.modalGotItText}>Got It, Let's Begin!</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 20,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  stepRow: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E0F2FE",
    justifyContent: "center",
    alignItems: "center",
  },
  stepText: { fontSize: 13, fontWeight: "800", color: "#0284C7" },
  stepTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  stepDesc: { fontSize: 12, color: "#64748B", marginTop: 2, lineHeight: 18 },
  modalGotItBtn: {
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  modalGotItText: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
});