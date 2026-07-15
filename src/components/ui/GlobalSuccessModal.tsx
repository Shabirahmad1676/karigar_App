import React, { useEffect, useRef } from "react";
import { Modal, View, Text, StyleSheet, Pressable, Animated } from "react-native";
import { useSuccessStore } from "../../features/ui/successStore";
import { theme } from "../../theme";
import Ionicon from "@react-native-vector-icons/ionicons";

export function GlobalSuccessModal() {
  const { isVisible, config, dismissSuccess } = useSuccessStore();
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      // 🌟 Smooth spring scale dynamic entry physics
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.8);
      opacityAnim.setValue(0);
    }
  }, [isVisible]);

  const handleActionPress = () => {
    dismissSuccess();
    if (config.onAction) {
      config.onAction();
    }
  };

  return (
    <Modal visible={isVisible} transparent animationType="none">
      <View style={styles.modalOverlay}>
        <Animated.View
          style={[
            styles.successCard,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.iconCircle}>
            <Ionicon name="checkmark-circle" size={56} color="#10B981" />
          </View>
          
          <Text style={styles.successTitle}>{config.title}</Text>
          <Text style={styles.successDesc}>{config.description}</Text>

          <Pressable 
            style={({ pressed }) => [styles.modalBtn, pressed && styles.btnPressed]} 
            onPress={handleActionPress}
          >
            <Text style={styles.modalBtnText}>{config.buttonLabel}</Text>
            <Ionicon name="arrow-forward" size={16} color="#FFF" />
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)", // Premium muted backdrop overlay color
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  successCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  modalBtn: {
    width: "100%",
    height: 50,
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  btnPressed: {
    opacity: 0.85,
  },
  modalBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});