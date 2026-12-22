const assert = require("node:assert/strict");
const { load } = require("../afs/load.cjs");

const { buildDeedHtml } = load("app/trusts/_deed.ts");
const {
  deedRestrictionSettings,
  DEFAULT_GENERATIONAL_LIMIT,
  DEFAULT_EXCLUDE_SPOUSES_AND_PARTNERS,
} = load("app/trusts/_deed-settings.ts");

function party(overrides) {
  return {
    id: overrides.id,
    trust_id: "trust-1",
    organisation_id: "org-1",
    party_kind: "individual",
    first_names: overrides.full_name,
    surname: "",
    full_name: overrides.full_name,
    id_number: overrides.id_number || "8001015009087",
    registration_number: null,
    email: null,
    mobile: null,
    occupation: null,
    address_line1: "1 Main Road",
    address_line2: null,
    city: "Cape Town",
    province: "Western Cape",
    postal_code: "8001",
    representative_name: null,
    representative_first_names: null,
    representative_surname: null,
    representative_id_number: null,
    appointment_date: null,
    phone: null,
    postal_line1: null,
    postal_line2: null,
    postal_city: null,
    postal_province: null,
    postal_postal_code: null,
    accreditation_body: null,
    accreditation_number: null,
    trust_administration_experience: null,
    j417_related_to_beneficiary_or_trustee: null,
    j417_all_beneficiaries_related: null,
    j417_direct_control: null,
    j417_convicted_dishonesty: null,
    j417_insolvent: null,
    j417_removed_as_trustee: null,
    j417_incapacitated: null,
    j417_understands_trust_law: null,
    j417_aware_fiduciary_duties: null,
    j417_accepts_civil_criminal_exposure: null,
    j417_accepts_master_removal: null,
    j417_yes_reason: null,
    j417_no_reason: null,
    role_founder: false,
    role_trustee: false,
    role_independent_trustee: false,
    role_beneficiary: false,
    role_representative: false,
    role_accountant: false,
    is_income_beneficiary: false,
    is_capital_beneficiary: false,
    include_descendants: true,
    income_right_type: "discretionary",
    capital_right_type: "discretionary",
    beneficiary_named_date: null,
    has_received_benefits: false,
    is_minor: false,
    guardian_name: null,
    guardian_id_number: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function trust(overrides = {}) {
  return {
    id: "trust-1",
    organisation_id: "org-1",
    name: "Sample Family Trust",
    trust_type: "Inter Vivos Family Trust",
    masters_office: "Cape Town",
    status: "Draft",
    registration_number: null,
    registration_date: null,
    tax_number: null,
    initial_donation: 100,
    donation_form: null,
    initial_donation_received: true,
    tax_residency_country: null,
    it3t_trust_type: null,
    tax_return_trust_type: null,
    urn_number: null,
    is_trading_trust: false,
    deed_revision: 1,
    is_family_business_trust: true,
    probable_trust_duration: null,
    j401_doc_application_form: null,
    j401_doc_trust_deed: null,
    j401_doc_proof_of_payment: null,
    j401_doc_acceptance_of_trusteeship: null,
    j401_doc_trustee_identification: null,
    j401_doc_trustee_representative_identification: null,
    j401_doc_beneficiaries_declaration: null,
    j401_doc_beneficiary_identification: null,
    j401_doc_guardian_identification: null,
    j401_doc_bond_security_exemption: null,
    j401_doc_accountant_undertaking: null,
    j401_doc_court_order: null,
    document_signatory_count: 1,
    bank_signatory_count: 1,
    mandatory_signatory_party_id: null,
    fallback_beneficiary_rule: "testate_intestate",
    final_distribution_age: 25,
    deed_settings_confirmed: true,
    deed_settings_confirmed_at: "2026-01-01T00:00:00.000Z",
    bank_account_status: "to_open_after_registration",
    bank_name: null,
    bank_branch_name: null,
    bank_branch_code: null,
    bank_account_number: null,
    physical_line1: "1 Main Road",
    physical_line2: null,
    physical_city: "Cape Town",
    physical_province: "Western Cape",
    physical_postal_code: "8001",
    postal_line1: "1 Main Road",
    postal_line2: null,
    postal_city: "Cape Town",
    postal_province: "Western Cape",
    postal_postal_code: "8001",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const parties = [
  party({
    id: "founder",
    full_name: "Ann Founder",
    role_founder: true,
    role_trustee: true,
    role_beneficiary: true,
    is_income_beneficiary: true,
    is_capital_beneficiary: true,
  }),
  party({
    id: "trustee",
    full_name: "Ben Trustee",
    id_number: "8001015009088",
    role_trustee: true,
    role_beneficiary: true,
    is_income_beneficiary: true,
    is_capital_beneficiary: true,
  }),
  party({
    id: "independent",
    full_name: "Cara Independent",
    id_number: "8001015009089",
    role_independent_trustee: true,
  }),
];

const DEFAULT_MARKERS = [
  "ANN FOUNDER, identity number 8001015009087, and their Descendants;",
  "BEN TRUSTEE, aforementioned, and their Descendants;",
  "failing the existence of any members of the classes set out in the sub-clauses supra, only in that event, the heir or heirs (testate and/or intestate as determined by the Trustees, having regard to the respective financial circumstances of such heirs in such proportions as the Trustees in their sole, absolute and unfettered discretion determine) of ANN FOUNDER AND BEN TRUSTEE, aforementioned;",
  "any further trust established for the benefit of any of the aforementioned; and",
  "to allow any Beneficiary and/or Spouse, parent, Descendant,  and/or guardian, (if such a Beneficiary is still a Minor) of such Beneficiary, and/or the Founder and/or their Spouse, to occupy or use any Trust Property",
  "for the benefit of such Beneficiary, their Spouse, their parents, or their Descendants for their benefit and Welfare",
  "the enjoyment by the Beneficiary or their Spouse, or other Person",
  "to substitute any of their Descendants or another Company, Close Corporation or trust connected to such Descendants",
];

assert.equal(DEFAULT_GENERATIONAL_LIMIT, "all_descendants");
assert.equal(DEFAULT_EXCLUDE_SPOUSES_AND_PARTNERS, false);
const emptyDefaults = deedRestrictionSettings({});
assert.equal(emptyDefaults.beneficiary_generational_limit, "all_descendants");
assert.equal(emptyDefaults.exclude_spouses_and_partners, false);
const nullDefaults = deedRestrictionSettings({
  beneficiary_generational_limit: null,
  exclude_spouses_and_partners: null,
});
assert.equal(nullDefaults.beneficiary_generational_limit, "all_descendants");
assert.equal(nullDefaults.exclude_spouses_and_partners, false);

const missingSettingsHtml = buildDeedHtml(trust(), parties);
const explicitDefaultHtml = buildDeedHtml(
  trust({
    beneficiary_generational_limit: "all_descendants",
    exclude_spouses_and_partners: false,
  }),
  parties
);
assert.equal(missingSettingsHtml, explicitDefaultHtml);
for (const marker of DEFAULT_MARKERS) {
  assert(missingSettingsHtml.includes(marker), `Default deed missing: ${marker}`);
}
assert(!missingSettingsHtml.includes("no spouse, former spouse, civil union partner or life partner"));
console.log("PASS default settings leave generated deed output unchanged.");

const namedOnlyHtml = buildDeedHtml(
  trust({ beneficiary_generational_limit: "named_only" }),
  parties
);
assert(namedOnlyHtml.includes("ANN FOUNDER, identity number 8001015009087;"));
assert(namedOnlyHtml.includes("BEN TRUSTEE, aforementioned;"));
assert(!namedOnlyHtml.includes("and their Descendants;"));
assert(!namedOnlyHtml.includes("and their children (whether already born or born hereafter"));
assert(namedOnlyHtml.includes("Beneficiaries under this Trust Deed are limited to the named Beneficiaries"));
assert(namedOnlyHtml.includes("such of the named Beneficiaries as remain, and no other heir or heirs"));
assert(namedOnlyHtml.includes("any further trust established solely for the benefit of the named Beneficiaries"));
assert(!namedOnlyHtml.includes("named Beneficiaries only"));
console.log("PASS named beneficiaries only restricts beneficiary wording.");

const childrenHtml = buildDeedHtml(
  trust({ beneficiary_generational_limit: "children_of_named" }),
  parties
);
assert(
  childrenHtml.includes(
    "ANN FOUNDER, identity number 8001015009087, and their children (whether already born or born hereafter, including legally adopted children);"
  )
);
assert(
  childrenHtml.includes(
    "BEN TRUSTEE, aforementioned, and their children (whether already born or born hereafter, including legally adopted children);"
  )
);
assert(!childrenHtml.includes("and their Descendants;"));
assert(childrenHtml.includes("shall exclude further generations beyond those children"));
assert(childrenHtml.includes("such of the heir or heirs as are named Beneficiaries or children of named Beneficiaries"));
console.log("PASS children of named beneficiaries produces the expected wording.");

const allDescendantsHtml = buildDeedHtml(
  trust({ beneficiary_generational_limit: "all_descendants" }),
  parties
);
assert.equal(allDescendantsHtml, explicitDefaultHtml);
console.log("PASS all descendants preserves existing wording.");

const excludeHtml = buildDeedHtml(
  trust({ exclude_spouses_and_partners: true }),
  parties
);
const exclusion =
  "no spouse, former spouse, civil union partner or life partner of any Beneficiary shall qualify as a Beneficiary of the Trust, whether by virtue of marriage, succession or otherwise";
assert(excludeHtml.includes(`provided that ${exclusion}`));
assert(excludeHtml.includes("no such person shall qualify as a Capital Beneficiary"));
assert(excludeHtml.includes("no such person shall qualify as an Income Beneficiary"));
assert(
  excludeHtml.includes(
    "no spouse, former spouse, civil union partner or life partner of any Beneficiary or of any such heir shall qualify as a Beneficiary by virtue of testate or intestate succession"
  )
);
assert(
  excludeHtml.includes(
    "to allow any Beneficiary and/or parent, Descendant, and/or guardian"
  )
);
assert(!excludeHtml.includes("and/or the Founder and/or their Spouse"));
assert(!excludeHtml.includes("their Spouse, their parents, or their Descendants"));
assert(!excludeHtml.includes("the enjoyment by the Beneficiary or their Spouse"));
assert(
  excludeHtml.includes(
    "never for the benefit of a spouse, former spouse, civil union partner or life partner"
  )
);
assert(
  excludeHtml.includes(
    "Any such trust may benefit only the Beneficiaries described in this Trust Deed, including Descendants where this Trust Deed so provides. No spouse, former spouse, civil union partner or life partner"
  )
);
console.log(
  "PASS exclude spouses and partners updates beneficiary definitions and conflicting clauses."
);

const combinedHtml = buildDeedHtml(
  trust({
    beneficiary_generational_limit: "named_only",
    exclude_spouses_and_partners: true,
  }),
  parties
);
assert(combinedHtml.includes("ANN FOUNDER, identity number 8001015009087;"));
assert(combinedHtml.includes(`provided that ${exclusion}`));
assert(combinedHtml.includes("failing any such qualifying Beneficiary, the Trustees shall apply the remaining Trust Property for such charitable"));
assert(!combinedHtml.includes("Spouse, parent, Descendant"));
console.log("PASS combined restrictions keep named-only wording and spouse exclusion.");
