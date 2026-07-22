// src/features/home/types.ts

export interface ServiceSubItem {
  id: number;
  name: string;
  priceType: "FIXED" | "CUSTOM";
  isActive: boolean;
}

export interface CategoryRelation {
  id: number;
  name: string;
  iconName: string;
  isActive: boolean;
  services: ServiceSubItem[];
}

export interface ActiveFleetProfile {
  id: number;
  name: string;
  skillCategory: string;
  city: string;
  isWorking: boolean;
  selfieImageUrl: string | null;
}

export interface SeasonalPromo {
  id: number;
  title: string;
  tag: string;
  discount: string;
  image: string;
  serviceName: string;
}