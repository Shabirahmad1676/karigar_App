// src/components/client/LazyReviewSection.tsx
import React from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import Ionicon from "@react-native-vector-icons/ionicons";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { theme } from "../../theme";

interface ReviewSectionProps {
  rating: number;
  setRating: (rating: number) => void;
  comment: string;
  setComment: (text: string) => void;
  onSubmit: () => void;
  isPending: boolean;
}

export default function LazyReviewSection({
  rating,
  setRating,
  comment,
  setComment,
  onSubmit,
  isPending
}: ReviewSectionProps) {
  return (
    <Card style={styles.reviewFormCard}>
      <Text style={styles.reviewCardTitle}>Rate This Karigar</Text>
      <Text style={styles.reviewCardSubtitle}>Provide feedback to maintain trust profiles.</Text>
      <View style={styles.starRow}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity key={star} onPress={() => setRating(star)}>
            <Ionicon
              name={star <= rating ? "star" : "star-outline"}
              size={32}
              color={star <= rating ? "#EAB308" : "#94A3B8"}
              style={{ marginRight: 6 }}
            />
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        style={styles.reviewInputText}
        placeholder="Leave an optional comment regarding service performance..."
        placeholderTextColor="#94a3b8"
        value={comment}
        onChangeText={setComment}
        multiline
      />
      <Button
        label="Submit Fleet Feedback Review"
        onPress={onSubmit}
        loading={isPending}
        style={{ marginTop: 8 }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  reviewFormCard: { 
    padding: 20, 
    borderColor: theme.colors.primary, 
    borderWidth: 1, 
    backgroundColor: "#FFF", 
    borderRadius: 16, 
    marginBottom: 24 
  },
  reviewCardTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.textPrimary, marginBottom: 4 },
  reviewCardSubtitle: { fontSize: 12, color: theme.colors.textSecondary, lineHeight: 18, marginBottom: 12 },
  starRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  reviewInputText: { 
    width: "100%", 
    height: 64, 
    backgroundColor: "#f8fafc", 
    borderWidth: 1, 
    borderColor: "#cbd5e1", 
    borderRadius: 10, 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    fontSize: 13, 
    color: "#1e293b", 
    textAlignVertical: "top", 
    marginBottom: 12 
  },
});