import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type Charity = Tables<"charities">;
export type Subscription = Tables<"subscriptions">;
export type Score = Tables<"scores">;
export type Draw = Tables<"draws">;
export type Winner = Tables<"winners">;
export type WinnerProof = Tables<"winner_proofs">;
export type UserRole = Tables<"user_roles">;

export type SubscriptionStatus = "active" | "inactive" | "lapsed" | "cancelled";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type PayoutStatus = "pending" | "paid";
export type MatchType = "3-match" | "4-match" | "5-match";
export type DrawStatus = "pending" | "completed" | "published";
export type DrawMode = "random" | "weighted";
export type AppRole = "admin" | "user";
