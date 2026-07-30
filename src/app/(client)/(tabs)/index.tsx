// src/app/(client)/(tabs)/index.tsx
import React, { useState, useEffect, useRef } from "react";
import {View,Text,StyleSheet,ScrollView,TextInput,TouchableOpacity,FlatList,Animated,Image,} from "react-native";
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
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../../lib/apiClient";

// Modular UI Sub-Components
import { FilterChips } from "../../../components/client/FilterChips";
import { HowItWorksModal } from "../../../components/client/HowItWorksModal";
import { TechnicianCarousel } from "../../../components/client/TechnicianCarousel";
import { socket } from "../../../lib/socketClient";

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

// const QUICK_FILTERS = ["All", "⚡ Urgent", "🔧 Plumbing", "⚡ Electrical", "❄️ AC Repair", "🧹 Cleaning"];

const SEASONAL_PROMOS = [
  {
    id: 1,
    title: "Summer AC Master Servicing",
    tag: "POPULAR THIS SEASON",
    discount: "Full Gas Check + Cleaning",
    image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&q=80",
  },
  {
    id: 2,
    title: "Monsoon Roof & Pipe Proofing",
    tag: "HIGH DEMAND",
    discount: "Leak Protection Guarantee",
    image: "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=600&q=80",
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { executeProtectedAction } = useAuthGuard();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const { updateFields } = useJobFormStore();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const fabPulse = useRef(new Animated.Value(1)).current;
  const queryClient = useQueryClient();

  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const { data: activeJob } = useQuery({
    queryKey: ["clientActiveJob"],
    queryFn: async () => {
      const response = await apiClient.get("/jobs/my");
      return response.data?.find((j: any) => j.status === "MATCHED" || j.status === "ARRIVED") || null;
    },
  });

  const {
    categories,
    isLoadingCategories,
    nearbyTechs,
    isLoadingTechs,
    techProfile,
    isLoadingProfile,
  } = useMarketplaceData(selectedTechId);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(fabPulse, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(fabPulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  
useEffect(() => {
  const handleStatusUpdate = () => {
    // Refresh nearby technicians list & active job banner instantly
    queryClient.invalidateQueries({ queryKey: ["nearbyTechnicians"] });
    queryClient.invalidateQueries({ queryKey: ["clientActiveJob"] });
  };

  socket.on("job_status_changed", handleStatusUpdate);
  socket.on("technician_status_changed", handleStatusUpdate);

  return () => {
    socket.off("job_status_changed", handleStatusUpdate);
    socket.off("technician_status_changed", handleStatusUpdate);
  };
}, []);

  const filteredCategories = categories.filter((category: any) => {
    const matchesSearch = category.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      selectedFilter === "All" ||
      selectedFilter.includes("Urgent") ||
      category.name.toLowerCase().includes(selectedFilter.replace(/[^a-zA-Z]/g, "").toLowerCase());
    return matchesSearch && matchesFilter;
  });

  const handlePostJobPress = (defaultTitle?: string) => {
    executeProtectedAction(() => {
      if (defaultTitle) updateFields({ title: defaultTitle });
      router.push("/(client)/post-job/details");
    });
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
        
        {/* Navigation Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.welcomeText}>Find a Professional</Text>
            <View style={styles.locationPill}>
              <Icon name="location-sharp" size={12} color={theme.colors.primary} />
              <Text style={styles.subWelcomeText}>Mardan Operational Area</Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity style={styles.headerIconButton} onPress={() => setShowHowItWorks(true)}>
              <Icon name="help-circle-outline" size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.headerIconButton} onPress={() => router.push("/(client)/notifications")}>
              <Icon name="notifications-outline" size={20} color={theme.colors.textPrimary} />
              <View style={styles.redDot} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Input Box */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Icon name="search-outline" size={20} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search plumber, electrician, AC repair..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")} style={styles.clearSearchBtn}>
                <Icon name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Filter Chips Component */}
        {/* <View style={{ marginBottom: 8 }}>
          <FilterChips
            filters={QUICK_FILTERS}
            selectedFilter={selectedFilter}
            onSelectFilter={setSelectedFilter}
          />
        </View> */}

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          {/* Active Dispatch Tracker */}
          {activeJob && (
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.liveDispatchBanner}
              onPress={() => router.push({ pathname: "/(client)/jobs/[id]", params: { id: activeJob.id } })}
            >
              <View style={styles.pulseDotWrapper}><View style={styles.pulseCore} /></View>
              <View style={styles.liveDispatchTextGroup}>
                <Text style={styles.liveDispatchTag}>ACTIVE DISPATCH IN PROGRESS</Text>
                <Text style={styles.liveDispatchTitle} numberOfLines={1}>{activeJob.title}</Text>
                <Text style={styles.liveDispatchSub}>
                  {activeJob.status === "ARRIVED" ? "📍 Karigar has arrived at location" : "🛠️ Specialist on dispatch route"}
                </Text>
              </View>
              <Icon name="chevron-forward" size={18} color="#0F172A" />
            </TouchableOpacity>
          )}

          {/* Emergency 24/7 Action Tile */}
          <View style={styles.emergencyRowWrapper}>
            <TouchableOpacity 
              style={styles.emergencyBtn}
              activeOpacity={0.85}
              onPress={() => handlePostJobPress("URGENT: Immediate Technical Repair Needed")}
            >
              <View style={styles.emergencyIconCircle}>
                <Icon name="flash-sharp" size={16} color="#DC2626" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.emergencyTitle}>Emergency 24/7 Fix?</Text>
                <Text style={styles.emergencySub}>Skip bidding & trigger an instant priority request</Text>
              </View>
              <Icon name="arrow-forward-circle" size={24} color="#DC2626" />
            </TouchableOpacity>
          </View>

         

          {/* Categories Grid */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Service Sectors</Text>
              <Text style={styles.sectionSubtitle}>Select a craft sector to post your requirement</Text>
            </View>
          </View>

          {isLoadingCategories ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalListPadding}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={{ marginRight: 14 }}>
                  <Skeleton width={156} height={180} borderRadius={20} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <FlatList
              data={filteredCategories}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.horizontalListPadding}
              renderItem={({ item }) => (
                <TouchableOpacity activeOpacity={0.88} onPress={() => handleCategoryPress(item)} style={{ marginRight: 14 }}>
                  <Card noPadding style={styles.categoryCardBox}>
                    <Image source={{ uri: CATEGORY_IMAGE_MAP[item.name] || CATEGORY_IMAGE_MAP.default }} style={styles.categoryCardImage} />
                    <View style={styles.categoryGradientOverlay} />
                    <View style={styles.categoryCardFooter}>
                      <Text style={styles.categoryName} numberOfLines={1}>{item.name}</Text>
                      <View style={styles.specialtyBadge}>
                        <Text style={styles.specialtyBadgeText}>{item.services?.length || 0} Specialties</Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              )}
            />
          )}

          {/* Nearby Technicians Carousel */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Verified Fleet Specialists</Text>
              <Text style={styles.sectionSubtitle}>Top-rated experts ready in your operational zone</Text>
            </View>
          </View>

 

{/*  Modularized Component Call */}
<TechnicianCarousel
  isLoading={isLoadingTechs}
  technicians={nearbyTechs}
  onTechPress={handleTechCardClick}
/>

        </ScrollView>

        {/* Floating Action Button */}
        <Animated.View style={[styles.fabContainer, { transform: [{ scale: fabPulse }] }]}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => handlePostJobPress()}>
            <View style={styles.fabGradient}>
              <Icon name="add" size={22} color="#FFF" />
              <Text style={styles.fabText}>Post a Job</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Modal Interfaces */}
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

        <HowItWorksModal
          visible={showHowItWorks}
          onClose={() => setShowHowItWorks(false)}
        />

      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitleGroup: { gap: 2 },
  welcomeText: { fontSize: 22, fontWeight: "800", color: "#0F172A", letterSpacing: -0.5 },
  locationPill: { flexDirection: "row", alignItems: "center", gap: 4 },
  subWelcomeText: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  headerIconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  redDot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  searchContainer: { paddingHorizontal: 20, marginTop: 10, marginBottom: 8 },
  searchInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    height: 50,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: "500", color: "#0F172A" },
  clearSearchBtn: { padding: 4 },
  scrollContent: { paddingBottom: 100 },

  liveDispatchBanner: {
    marginHorizontal: 20,
    marginTop: 6,
    marginBottom: 12,
    padding: 14,
    backgroundColor: "#EFF6FF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pulseDotWrapper: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#93C5FD",
    justifyContent: "center",
    alignItems: "center",
  },
  pulseCore: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#2563EB" },
  liveDispatchTextGroup: { flex: 1 },
  liveDispatchTag: { fontSize: 10, fontWeight: "800", color: "#2563EB", letterSpacing: 0.5 },
  liveDispatchTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A", marginTop: 2 },
  liveDispatchSub: { fontSize: 11, color: "#475569", marginTop: 1 },

  emergencyRowWrapper: { paddingHorizontal: 20, marginBottom: 12 },
  emergencyBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: 10,
  },
  emergencyIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
  },
  emergencyTitle: { fontSize: 13, fontWeight: "800", color: "#991B1B" },
  emergencySub: { fontSize: 11, color: "#7F1D1D" },

  promoCardWrapper: { marginRight: 14 },
  promoCard: {
    width: 240,
    height: 120,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#0F172A",
  },
  promoImage: { width: "100%", height: "100%", position: "absolute", opacity: 0.75 },
  promoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15, 23, 42, 0.4)" },
  promoContent: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 12, gap: 2 },
  promoTag: { fontSize: 9, fontWeight: "800", color: "#38BDF8", letterSpacing: 0.5 },
  promoTitle: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  promoDiscount: { fontSize: 11, fontWeight: "600", color: "#E2E8F0" },

  sectionHeader: {
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A", letterSpacing: -0.3 },
  sectionSubtitle: { fontSize: 12, color: "#64748B", marginTop: 1 },
  horizontalListPadding: { paddingLeft: 20, paddingRight: 8, paddingVertical: 4 },

  categoryCardBox: {
    width: 156,
    height: 180,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(226, 232, 240, 0.8)",
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#0F172A",
  },
  categoryCardImage: { width: "100%", height: "100%", position: "absolute", opacity: 0.82 },
  categoryGradientOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15, 23, 42, 0.45)" },
  categoryCardFooter: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 12, gap: 4 },
  categoryName: { fontSize: 14, fontWeight: "700", color: "#FFFFFF" },
  specialtyBadge: { alignSelf: "flex-start", backgroundColor: "rgba(255, 255, 255, 0.25)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  specialtyBadgeText: { fontSize: 10, fontWeight: "700", color: "#FFFFFF" },

  techCardBox: { width: 148, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", alignItems: "center", gap: 6 },
  avatarWrapper: { position: "relative", marginBottom: 2 },
  techAvatar: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: "#F1F5F9" },
  statusDot: { position: "absolute", bottom: 2, right: 2, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: "#FFFFFF" },
  techCardName: { fontSize: 14, fontWeight: "700", color: "#0F172A", textAlign: "center" },
  skillPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  skillPillText: { fontSize: 10, fontWeight: "700" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  ratingText: { fontSize: 11, fontWeight: "600", color: "#64748B" },

  tickerWrapper: { paddingHorizontal: 20, marginTop: 16 },
  tickerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    gap: 8,
  },
  tickerIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
  },
  tickerText: { fontSize: 11, color: "#065F46", flex: 1 },

  trustStripWrapper: { paddingHorizontal: 20, marginTop: 16 },
  trustCard: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  trustItem: { alignItems: "center", gap: 4 },
  trustText: { fontSize: 11, fontWeight: "700", color: "#334155" },
  trustDivider: { width: 1, height: 24, backgroundColor: "#E2E8F0" },

  fabContainer: {
    position: "absolute",
    bottom: 24,
    right: 20,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  fabGradient: {
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 26,
    backgroundColor: theme.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fabText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});