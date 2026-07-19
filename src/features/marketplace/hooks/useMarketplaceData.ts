// src/features/marketplace/hooks/useMarketplaceData.ts
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { apiClient } from "../../../lib/apiClient";

const FALLBACK_LAT = 34.1989;
const FALLBACK_LNG = 72.0497;

export function useMarketplaceData(selectedTechId: number | null) {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    async function acquireDeviceLocation() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const location = await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Timeout")), 4000))
          ]);
          if (location) {
            setCoords({ latitude: location.coords.latitude, longitude: location.coords.longitude });
            return;
          }
        }
        setCoords({ latitude: FALLBACK_LAT, longitude: FALLBACK_LNG });
      } catch (e) {
        setCoords({ latitude: FALLBACK_LAT, longitude: FALLBACK_LNG });
      }
    }
    acquireDeviceLocation();
  }, []);

  const categoriesQuery = useQuery({
    queryKey: ["marketplaceCategories"],
    queryFn: async () => (await apiClient.get("/services")).data,
  });

  const nearbyTechsQuery = useQuery({
    queryKey: ["nearbyTechnicians", coords?.latitude, coords?.longitude],
    queryFn: async () => {
      const targetLat = coords?.latitude || FALLBACK_LAT;
      const targetLng = coords?.longitude || FALLBACK_LNG;
      return (await apiClient.get(`/technicians/nearby?lat=${targetLat}&lng=${targetLng}&radiusKm=30`)).data;
    }
  });

  const techProfileQuery = useQuery({
    queryKey: ["technicianProfileDetails", selectedTechId],
    queryFn: async () => {
      if (!selectedTechId) return null;
      return (await apiClient.get(`/technicians/profile/${selectedTechId}`)).data;
    },
    enabled: !!selectedTechId,
  });

  return {
    categories: categoriesQuery.data || [],
    isLoadingCategories: categoriesQuery.isLoading,
    errorCategories: categoriesQuery.error,
    nearbyTechs: nearbyTechsQuery.data || [],
    isLoadingTechs: nearbyTechsQuery.isLoading,
    techProfile: techProfileQuery.data,
    isLoadingProfile: techProfileQuery.isLoading,
  };
}