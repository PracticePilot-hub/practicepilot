export const GENERATIONAL_LIMITS = [
  "named_only",
  "children_of_named",
  "all_descendants",
] as const;

export type GenerationalLimit = (typeof GENERATIONAL_LIMITS)[number];

export const DEFAULT_GENERATIONAL_LIMIT: GenerationalLimit = "all_descendants";
export const DEFAULT_EXCLUDE_SPOUSES_AND_PARTNERS = false;

export type DeedRestrictionSettings = {
  beneficiary_generational_limit: GenerationalLimit;
  exclude_spouses_and_partners: boolean;
};

export const GENERATIONAL_LIMIT_OPTIONS: {
  value: GenerationalLimit;
  label: string;
  description: string;
}[] = [
  {
    value: "named_only",
    label: "Named beneficiaries only",
    description:
      "Only the named beneficiaries qualify. The per-beneficiary Descendants checkbox is ignored.",
  },
  {
    value: "children_of_named",
    label: "Children of named beneficiaries",
    description:
      "Named beneficiaries plus their own children, including legally adopted children. Further generations are excluded.",
  },
  {
    value: "all_descendants",
    label: "All descendants",
    description:
      "Preserves the current deed wording. Descendants are included only where the per-beneficiary Descendants checkbox is selected.",
  },
];

export function isGenerationalLimit(value: unknown): value is GenerationalLimit {
  return GENERATIONAL_LIMITS.includes(value as GenerationalLimit);
}

export function deedRestrictionSettings(trust: {
  beneficiary_generational_limit?: string | null;
  exclude_spouses_and_partners?: boolean | null;
}): DeedRestrictionSettings {
  return {
    beneficiary_generational_limit: isGenerationalLimit(
      trust.beneficiary_generational_limit
    )
      ? trust.beneficiary_generational_limit
      : DEFAULT_GENERATIONAL_LIMIT,
    exclude_spouses_and_partners: Boolean(trust.exclude_spouses_and_partners),
  };
}

export function restrictionsAreDefault(settings: DeedRestrictionSettings) {
  return (
    settings.beneficiary_generational_limit === DEFAULT_GENERATIONAL_LIMIT &&
    settings.exclude_spouses_and_partners === DEFAULT_EXCLUDE_SPOUSES_AND_PARTNERS
  );
}

export function descendantsCheckboxApplies(limit: GenerationalLimit) {
  return limit !== "named_only";
}

export function descendantsCheckboxLabel(limit: GenerationalLimit) {
  if (limit === "named_only") return "Descendants excluded by deed settings";
  if (limit === "children_of_named") return "Include children";
  return "Descendants";
}

export function isMissingRestrictionColumnError(error: { message?: string } | null) {
  const message = String(error?.message || "").toLowerCase();
  return (
    message.includes("beneficiary_generational_limit") ||
    message.includes("exclude_spouses_and_partners")
  );
}
