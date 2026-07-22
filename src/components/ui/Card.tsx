import React from "react";
import { View, StyleSheet, ViewProps } from "react-native";
import { theme } from "../../theme";

interface CardProps extends ViewProps {
  noPadding?: boolean; //  Added flag to handle image layouts cleanly
}

export const Card: React.FC<CardProps> = ({ children, style, noPadding, ...props }) => {
  return (
    <View style={[styles.card, noPadding && styles.noPadding, style]} {...props}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20, // Clean 20px edge finish
    padding: theme.spacing.lg,
    shadowColor: theme.colors.cardShadow || "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, // Softened shadow value
    shadowRadius: 12,
    elevation: 2,
  },
  noPadding: {
    padding: 0, //  Strips internal margins to let images touch the borders
  }
});
