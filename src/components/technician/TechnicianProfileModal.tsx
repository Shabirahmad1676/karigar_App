// src/components/technician/TechnicianProfileModal.tsx
import React from 'react';
import { Modal, View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import Icon from "@react-native-vector-icons/ionicons";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Avatar } from "../ui/Avatar";
import { ReviewLedger } from "./ReviewLedger";
import { theme } from "../../theme";

interface TechnicianProfileModalProps {
  visible: boolean;
  onClose: () => void;
  isLoading: boolean;
  profile: any;
  onInvite: () => void;
}

export function TechnicianProfileModal({ visible, onClose, isLoading, profile, onInvite }: TechnicianProfileModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContentSheet}>
          <View style={styles.modalHeaderRow}>
            <Text style={styles.modalTitle}>Specialist Profile</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close-circle" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {isLoading || !profile ? (
            <View style={styles.modalCenterLoader}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              <View style={styles.profileIdentityRow}>
                <Avatar size={64} sourceUrl={profile.selfieImageUrl} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.techProfileName}>{profile.name}</Text>
                  <View style={styles.verifiedRow}>
                    <Icon name="checkmark-circle" size={14} color={theme.colors.success} />
                    <Text style={styles.verifiedTextStr}>VERIFIED PLATFORM OPERATOR</Text>
                  </View>
                </View>
              </View>

              <Card style={styles.specificationsCard}>
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Expertise Sector</Text>
                  <Text style={styles.specValue}>{profile.skillCategory}</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Active Subnet Zone</Text>
                  <Text style={styles.specValue}>{profile.city}</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Current State</Text>
                  <Text style={[styles.specValue, { color: profile.isWorking ? "#EF4444" : theme.colors.success, fontWeight: "700" }]}>
                    {profile.isWorking ? "Dispatched / On Site" : "Available for Bookings"}
                  </Text>
                </View>
              </Card>

              <View style={{ marginTop: 12 }}>
                <ReviewLedger reviews={profile.reviewsReceived || []} />
              </View>

              <Button label="Invite to Submit Proposal Quote" onPress={onInvite} style={styles.inviteActionButton} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

// Reuse the corresponding styles from your style block down here
const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.5)", justifyContent: "flex-end" },
  modalContentSheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%" },
  modalHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  modalCenterLoader: { paddingVertical: 60, justifyContent: "center", alignItems: "center" },
  profileIdentityRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20 },
  techProfileName: { fontSize: 20, fontWeight: "700", color: "#0F172A", marginBottom: 2 },
  verifiedRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedTextStr: { fontSize: 10, fontWeight: "700", color: "#16A34A", letterSpacing: 0.3 },
  specificationsCard: { padding: 16, borderRadius: 14, backgroundColor: "#F8FAFC", gap: 12, marginBottom: 8 },
  specRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  specLabel: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  specValue: { fontSize: 13, fontWeight: "600", color: "#0F172A" },
  inviteActionButton: { marginTop: 24, width: "100%", height: 50, borderRadius: 12 }
});