// src/app/(client)/(tabs)/index.tsx
import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, FlatList, Animated, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { theme } from "../../../theme";
import { Card } from "../../../components/ui/Card";
import Icon from "@react-native-vector-icons/ionicons";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { useJobFormStore } from "../../../features/services/postJobStore";
import { Skeleton } from "../../../components/ui/Skeleton";
import { useMarketplaceData } from "../../../features/marketplace/hooks/useMarketplaceData";
import { TechnicianProfileModal } from "../../../components/technician/TechnicianProfileModal";

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  "Plumbing & Piping": "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=400&q=80",
  "Electrical & Smart Home": "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&q=80",
  "AC & HVAC Maintenance": "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&q=80",
  "Carpentry & Assembly": "https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&q=80",
  "Cleaning & Upkeep": "https://images.unsplash.com/photo-1581141872131-84d1d685098a?w=400&q=80",
  "Painting & Refinishing": "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=400&q=80",
  "Gardening & Yard Care": "https://images.unsplash.com/photo-1557429287-b2e26467fc2b?w=400&q=80",
  "Waste & Junk Removal": "https://images.unsplash.com/photo-1616401784845-180882ba9ba8?w=400&q=80",
  default: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=400&q=80",
};

export default function HomeScreen() {
  const router = useRouter();
  const { executeProtectedAction } = useAuthGuard();
  const [searchQuery, setSearchQuery] = useState("");
  const { updateFields } = useJobFormStore();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(25)).current;

  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Consume Modular Hook Interface
  const { 
    categories, isLoadingCategories, errorCategories, 
    nearbyTechs, isLoadingTechs, 
    techProfile, isLoadingProfile 
  } = useMarketplaceData(selectedTechId);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const filteredCategories = categories.filter((category: any) =>
    category.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePostJobPress = () => {
    executeProtectedAction(() => { router.push("/(client)/post-job/details"); });
  };

  const handleTechCardClick = (techId: number) => {
    executeProtectedAction(() => {
      setSelectedTechId(techId);
      setModalVisible(true);
    });
  };

  const handleCategoryPress = (category: any) => {
    executeProtectedAction(() => {
      updateFields({ serviceId: category.id, title: `${category.name} Request` });
      router.push("/(client)/post-job/details");
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>Find a Professional</Text>
            <Text style={styles.subWelcomeText}>Karigar local on-demand service hub</Text>
          </View>
          <TouchableOpacity style={styles.notificationMockBadge} onPress={() => router.push("/(client)/notifications")}>
            <Icon name="notifications-outline" size={22} color={theme.colors.textPrimary} />
            <View style={styles.redDot} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search for plumbers, electricians..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Service Sectors</Text>
          {isLoadingCategories ? (
            <Skeleton width="100%" height={105} />
          ) : (
            <FlatList
              data={filteredCategories}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => handleCategoryPress(item)}>
                  <Card style={styles.categoryCardBox}>
                    <Image source={{ uri: CATEGORY_IMAGE_MAP[item.name] || CATEGORY_IMAGE_MAP.default }} style={styles.categoryCardImage} />
                    <Text style={styles.categoryName}>{item.name}</Text>
                  </Card>
                </TouchableOpacity>
              )}
            />
          )}

          <Text style={styles.sectionTitle}>Popular Near You</Text>
          {isLoadingTechs ? (
            <Skeleton width="100%" height={120} />
          ) : (
            <FlatList
              data={nearbyTechs}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => handleTechCardClick(item.id)}>
                  <Card style={styles.techCardBox}>
                    <Image source={{ uri: item.selfieImageUrl || "https://cdn-icons-png.flaticon.com/512/149/149071.png" }} style={styles.techAvatar} />
                    <Text style={styles.techCardName}>{item.name}</Text>
                  </Card>
                </TouchableOpacity>
              )}
            />
          )}
        </ScrollView>

        <TouchableOpacity style={styles.fab} onPress={handlePostJobPress}>
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>

        {/* Modular Component Injection */}
        <TechnicianProfileModal 
          visible={modalVisible} 
          onClose={() => setModalVisible(false)} 
          isLoading={isLoadingProfile} 
          profile={techProfile} 
          onInvite={() => {
            setModalVisible(false);
            router.replace("/(client)/(tabs)/bookings");
          }} 
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1 },
  header: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  welcomeText: { fontSize: theme.typography.fontSizes.xxl, fontWeight: "700", color: theme.colors.textPrimary },
  subWelcomeText: { fontSize: theme.typography.fontSizes.sm, color: theme.colors.textSecondary },
  notificationMockBadge: { width: 44, height: 44, borderRadius: 12, backgroundColor: theme.colors.surface, justifyContent: "center", alignItems: "center" },
  redDot: { position: "absolute", top: 11, right: 13, width: 8, height: 8, borderRadius: 4, backgroundColor: "#EF4444" },
  searchContainer: { paddingHorizontal: theme.spacing.xl, marginVertical: theme.spacing.md },
  searchInput: { height: 50, backgroundColor: theme.colors.surface, borderRadius: 16, paddingHorizontal: theme.spacing.md },
  scrollContent: { paddingBottom: 100 },
  sectionTitle: { fontSize: theme.typography.fontSizes.lg, fontWeight: "700", marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.md },
  categoryCardBox: { width: 150, marginRight: theme.spacing.md, overflow: "hidden" },
  categoryCardImage: { width: "100%", height: 105 },
  categoryName: { fontSize: 14, fontWeight: "700", padding: 8 },
  techCardBox: { width: 140, marginRight: theme.spacing.md, alignItems: "center", padding: theme.spacing.md },
  techAvatar: { width: 64, height: 64, borderRadius: 32 },
  techCardName: { fontSize: 13, fontWeight: "700", marginTop: 8 },
  fab: { position: "absolute", bottom: 24, right: 24, backgroundColor: theme.colors.primary, width: 56, height: 56, borderRadius: 28, justifyContent: "center", alignItems: "center" },
  fabIcon: { color: theme.colors.surface, fontSize: 24, fontWeight: "700" }
});