import React, { useEffect, useRef } from "react";
import { Modal, View, Text, StyleSheet, Animated } from "react-native";
import { useLoadingStore } from "../../features/ui/loadingStore";
import { theme } from "../../theme";

export function GlobalLoadingOverlay() {
  const { isActive, config } = useLoadingStore();
  const pulseAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (isActive) {
      // 🌟 Infinite looping pulse animation for the visual state indicator
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.6,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(0.6);
    }
  }, [isActive]);

  return (
    <Modal visible={isActive} transparent animationType="fade">
      <View style={styles.overlayContainer}>
        <View style={styles.blurCard}>
          {/* Custom Modern Visual State Indicator */}
          <View style={styles.indicatorContainer}>
            <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }], opacity: pulseAnim }]} />
            <View style={styles.coreDot} />
          </View>

          <Text style={styles.messageText}>{config.message}</Text>
          {config.subMessage ? <Text style={styles.subMessageText}>{config.subMessage}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)", // Darker overlay for better focus and readability
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  blurCard: {
    width: "100%",
    maxWidth: 300,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  indicatorContainer: {
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  pulseRing: {
    position: "absolute",
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: theme.colors.primaryMuted,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  coreDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
  },
  messageText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 6,
  },
  subMessageText: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
  },
});