import type { PlanTier } from "@/types";

export const FREE_MONTHLY_CREDITS = 500;

export const CREDIT_RATES = {
  pushRecipient: 1,
  emailRecipient: 2,
  pushAndEmailRecipient: 3,
} as const;

export interface CreditPack {
  id: string;
  name: string;
  priceInr: number;
  credits: number;
  popular?: boolean;
}

export const CREDIT_PACKS: CreditPack[] = [
  { id: "pack_49", name: "Starter Pack", priceInr: 49, credits: 450 },
  { id: "pack_99", name: "Basic Pack", priceInr: 99, credits: 1000 },
  { id: "pack_249", name: "Creator Pack", priceInr: 249, credits: 2600, popular: true },
  { id: "pack_499", name: "Growth Pack", priceInr: 499, credits: 5500 },
  { id: "pack_999", name: "Scale Pack", priceInr: 999, credits: 11500 },
  { id: "pack_2499", name: "Agency Pack", priceInr: 2499, credits: 30000 },
];

export function getCreditPackById(packId: string): CreditPack | undefined {
  return CREDIT_PACKS.find((pack) => pack.id === packId);
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMonthlyInr: number;
  priceLabel: string;
  maxWebsites: number;
  maxActiveSubscribers: number;
  maxMonthlyNotifications: number;
  description: string;
  availableInMvp: boolean;
}

export const PLAN_CATALOG: Record<PlanTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyInr: 0,
    priceLabel: "₹0/month",
    maxWebsites: 3,
    maxActiveSubscribers: 5000,
    maxMonthlyNotifications: 10000,
    description: `${FREE_MONTHLY_CREDITS} free credits renewed on the 1st of every month.`,
    availableInMvp: true,
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthlyInr: 299,
    priceLabel: "₹299/month",
    maxWebsites: 3,
    maxActiveSubscribers: 5000,
    maxMonthlyNotifications: 50000,
    description: "For growing blogs, SaaS apps, and small storefronts.",
    availableInMvp: false,
  },
  growth: {
    id: "growth",
    name: "Growth",
    priceMonthlyInr: 799,
    priceLabel: "₹799/month",
    maxWebsites: 10,
    maxActiveSubscribers: 25000,
    maxMonthlyNotifications: 250000,
    description: "For publishers and multi-site teams scaling subscriber engagement.",
    availableInMvp: false,
  },
  business: {
    id: "business",
    name: "Business",
    priceMonthlyInr: 1999,
    priceLabel: "₹1,999/month",
    maxWebsites: 25,
    maxActiveSubscribers: 100000,
    maxMonthlyNotifications: 1000000,
    description: "High-volume sending and multi-project management for agencies.",
    availableInMvp: false,
  },
};

export function getAllPlans(): PlanDefinition[] {
  return [
    PLAN_CATALOG.free,
    PLAN_CATALOG.starter,
    PLAN_CATALOG.growth,
    PLAN_CATALOG.business,
  ];
}
