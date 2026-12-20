export const MEMBERSHIP_KINDS = ["visits", "unlimited"] as const;
export type MembershipKind = (typeof MEMBERSHIP_KINDS)[number];

export const MEMBERSHIP_STATUSES = ["active", "frozen", "upcoming", "spent", "expired"] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

/** why a visit was not charged to any membership */
export const UNCHARGED_REASONS = ["none", "frozen", "spent", "expired", "upcoming"] as const;
export type UnchargedReason = (typeof UNCHARGED_REASONS)[number];
