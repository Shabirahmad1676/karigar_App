import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "../../../theme";
import { Input } from "../../../components/ui/Input";
import { Button } from "../../../components/ui/Button";
import { useJobFormStore } from "../../../features/services/postJobStore";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DetailsStep() {
  const router = useRouter();
  const { executeProtectedAction } = useAuthGuard();
  const { formData, updateFields } = useJobFormStore();
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    executeProtectedAction(() => {
      console.log("Client permissions verified successfully");
    });
  }, []);

  const handleNext = () => {
    // 🌟 REMOVED: formData.budget verification criteria stripped out
    if (!formData.title || !formData.description || !formData.serviceId) {
      setErrorMsg("Please populate all parameters prior to advancing step workflows.");
      return;
    }
    setErrorMsg("");
    router.push("/(client)/post-job/location");
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={styles.stepIndicator}>Step 1 of 4</Text>
        <Text style={styles.title}>Project Scope Context</Text>

        <Input
          label="Job Title"
          placeholder="e.g. Broken master bathroom valve leak"
          value={formData.title}
          onChangeText={(text) => updateFields({ title: text })}
        />

        <Input
          label="Detailed Problem Statement Description"
          placeholder="Describe exactly what needs fixing..."
          value={formData.description}
          onChangeText={(text) => updateFields({ description: text })}
          multiline
          numberOfLines={4}
          style={{ height: 100, paddingTop: 10 }}
        />

        {/* 🌟 FINANCIAL INPUT BOX STRIPPED FROM THIS VIEW */}

        {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}
        <Button label="Continue to Location Coordinates" onPress={handleNext} style={styles.navButton} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing.xl },
  stepIndicator: { fontSize: 12, fontWeight: "bold", color: theme.colors.primary, letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: "bold", color: theme.colors.textPrimary, marginBottom: theme.spacing.xl, marginTop: theme.spacing.xs },
  error: { color: theme.colors.danger, marginBottom: theme.spacing.md, fontSize: 13 },
  navButton: { marginTop: theme.spacing.md },
});