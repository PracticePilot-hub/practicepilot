import { noteSections, accountingPolicySections } from "../components/AfsPolicyNoteDefaults";
import { COVERAGE_TOPICS } from "./afsStandardsCoverage";

/**
 * Notes, policies and statements that are turned off must not keep Export PDF
 * disabled. A balance-sheet difference still blocks. Equity roll-forward
 * blockers stay only while the statement of changes in equity is on. Tax
 * computation blockers stay only while that section is on. Cash-flow blockers
 * stay only while the cash flow statement is on. OCI classification stays
 * only while the statement of comprehensive income is on.
 */

type Options = Record<string, unknown> | null | undefined;

type BlockerLike = {
  id?: string;
  title?: string;
  message?: string;
  target?: string;
};

const MOVEMENT_NOTE_KEYS = [
  "notesInvestmentProperty",
  "notesGoodwill",
  "notesIntangibleAssets",
  "notesBiologicalAssets",
  "notesProvisions",
] as const;

const ENGINE_NOTE_KEYS: Record<string, string> = {
  propertyPlantEquipment: "notesPropertyPlantEquipment",
  rightOfUseAssets: "notesRightOfUseAssets",
  goodwill: "notesGoodwill",
  investmentProperty: "notesInvestmentProperty",
  intangibleAssets: "notesIntangibleAssets",
  biologicalAssets: "notesBiologicalAssets",
  investmentsSubsidiaries: "notesInvestmentsSubsidiaries",
  investmentsAssociates: "notesInvestmentsAssociates",
  investmentsJointVentures: "notesInvestmentsJointVentures",
  otherInvestments: "notesOtherInvestments",
  otherFinancialAssets: "notesOtherFinancialAssets",
  otherNonCurrentAssets: "notesOtherNonCurrentAssets",
  loansReceivable: "notesLoansReceivable",
  inventories: "notesInventories",
  contractAssets: "notesContractAssets",
  tradeReceivables: "notesTradeReceivables",
  taxStatutoryReceivables: "notesTaxStatutoryReceivables",
  currentTaxReceivable: "notesCurrentTaxReceivable",
  cashAndCashEquivalents: "notesCashAndCashEquivalents",
  assetsHeldForSale: "notesAssetsHeldForSale",
  shareCapital: "notesShareCapital",
  retainedIncome: "notesRetainedIncome",
  reserves: "notesReserves",
  nonControllingInterests: "notesNonControllingInterests",
  otherEquity: "notesOtherEquity",
  provisions: "notesProvisions",
  employeeBenefitObligations: "notesEmployeeBenefitObligations",
  deferredIncomeGrants: "notesDeferredIncomeGrants",
  groupRelatedPartyBorrowings: "notesGroupRelatedPartyBorrowings",
  shareholdersLoans: "notesShareholdersLoans",
  borrowings: "notesBorrowings",
  assetFinance: "notesAssetFinance",
  leaseLiabilities: "notesLeaseLiabilities",
  otherFinancialLiabilities: "notesOtherFinancialLiabilities",
  supplierFinance: "notesSupplierFinance",
  deferredTax: "notesDeferredTaxLiability",
  bankOverdraft: "notesBankOverdraft",
  tradePayables: "notesTradePayables",
  contractLiabilities: "notesContractLiabilities",
  dividendPayable: "notesDividendPayable",
  taxStatutoryPayables: "notesTaxStatutoryPayables",
  currentTaxPayable: "notesCurrentTaxPayable",
  liabilitiesHeldForSale: "notesLiabilitiesHeldForSale",
  revenue: "notesRevenue",
  costOfSales: "notesCostOfSales",
  otherOperatingIncome: "notesOtherOperatingIncome",
  investmentIncome: "notesInvestmentIncome",
  operatingExpenses: "notesOperatingExpenses",
  financeCosts: "notesFinanceCosts",
  otherGainsLosses: "notesOtherGainsLosses",
  taxation: "notesTaxation",
  otherComprehensiveIncome: "notesOtherComprehensiveIncome",
  discontinuedOperations: "notesDiscontinuedOperations",
  cashUsedInOperations: "notesCashUsedInOperations",
};

const DISCLOSURE_SECTIONS = [...noteSections, ...accountingPolicySections];

export function sectionOptionIncluded(options: Options, key: string): boolean {
  const current = options || {};
  if (/^notes[A-Z]/.test(key) && current.notes === false) return false;
  if (/^policy[A-Z]/.test(key) && current.accountingPolicies === false) return false;
  return current[key] !== false;
}

function explicitSectionOn(options: Options, key: string): boolean {
  const current = options || {};
  if (/^notes[A-Z]/.test(key) && current.notes === false) return false;
  if (/^policy[A-Z]/.test(key) && current.accountingPolicies === false) return false;
  return current[key] === true;
}

function topicStillIncluded(options: Options, topicId: string): boolean {
  const topic = COVERAGE_TOPICS.find((item) => item.id === topicId);
  if (!topic) {
    const current = options || {};
    return current.notes !== false || current.accountingPolicies !== false;
  }
  const keys = [...topic.notes, ...topic.policies];
  if (!keys.length) return true;
  return keys.some((key) => explicitSectionOn(options, key));
}

function textOf(issue: BlockerLike): string {
  return `${issue.title || ""}\n${issue.message || ""}`;
}

function sectionExplicitlyOff(options: Options, key: string): boolean {
  return (options || {})[key] === false;
}

/** Roll-forward of the equity statement. Not the balance sheet. */
function isSceRollForwardBlocker(issue: BlockerLike): boolean {
  const id = String(issue.id || "");
  const title = String(issue.title || "").trim();
  const message = String(issue.message || "").trim();
  const text = textOf(issue);
  if (id === "sce-equity") return true;
  if (/^sceEquity/i.test(title) || /^sceEquity/i.test(message)) return true;
  if (/unclassified equity movement/i.test(text)) return true;
  if (/closing equity must agree to sfp equity/i.test(text)) return true;
  if (/^statement of changes in equity$/i.test(title) || /^statement of changes in equity$/i.test(message)) return true;
  return false;
}

/** Printed tax computation and the reconciliation it requires. Not a tax note. */
function isTaxComputationBlocker(issue: BlockerLike): boolean {
  const id = String(issue.id || "");
  const title = String(issue.title || "").trim();
  const message = String(issue.message || "").trim();
  const text = textOf(issue);
  if (id === "tax-calculation-missing" || id === "tax-note") return true;
  if (/^tax calculation missing$/i.test(title) || /^tax calculation missing$/i.test(message)) return true;
  if (/no tax calculation is saved/i.test(text)) return true;
  if (/printed computation uses fallback/i.test(text)) return true;
  if (/tax computation must agree/i.test(text)) return true;
  if (/^tax (?:current|prior)(?::|$)/i.test(title) || /^tax (?:current|prior)(?::|$)/i.test(message)) return true;
  if (/supported rate and reconciliation required/i.test(text)) return true;
  if (/\btax workpaper\b/i.test(text) || /tax-control movement/i.test(text)) return true;
  if (/complete the deferred-tax/i.test(text)) return true;
  if (/illustrative tax basis/i.test(text)) return true;
  if (/tax basis, significant judgements/i.test(text)) return true;
  if (/allocated accounting profit must agree/i.test(text)) return true;
  if (/entity-profit to consolidated-profit/i.test(text)) return true;
  if (/select the mapped account for /i.test(text)) return true;
  return false;
}

function isCashFlowStatementBlocker(issue: BlockerLike): boolean {
  const id = String(issue.id || "");
  const title = String(issue.title || "").trim();
  const message = String(issue.message || "").trim();
  const text = textOf(issue);
  if (id.startsWith("cash-flow") || id === "automatic-cash-review") return true;
  if (/^cash flow\b/i.test(title) || /^cash flow\b/i.test(message)) return true;
  if (/^cash(?:Flow|Prior|DirectIndirect)/i.test(title) || /^cash(?:Flow|Prior|DirectIndirect)/i.test(message)) return true;
  if (/closing cash differs/i.test(text) || /direct and indirect cash flows differ/i.test(text)) return true;
  if (/review calculated cash movements/i.test(text) || /cash movements were calculated/i.test(text)) return true;
  return false;
}

function isComprehensiveIncomeBlocker(issue: BlockerLike): boolean {
  const title = String(issue.title || "").trim();
  const message = String(issue.message || "").trim();
  return /^Classify .+ as recyclable or non-recyclable/i.test(title)
    || /^Classify .+ as recyclable or non-recyclable/i.test(message)
    || /^Capture the NCI /i.test(title)
    || /^Capture the NCI /i.test(message);
}

function isPreservedStatementBlocker(issue: BlockerLike): boolean {
  const id = String(issue.id || "");
  const title = String(issue.title || "");
  const message = String(issue.message || "");
  const text = textOf(issue);
  if (id === "sfp-balance" || id.startsWith("sfp-")) return true;
  if (/^sfp(Difference|PriorDifference)$/i.test(title) || /^sfp(Difference|PriorDifference)$/i.test(message)) return true;
  if (/statement of financial position/i.test(title)) return true;
  if (/unclassified equity movement/i.test(text)) return true;
  if (/^Classify .+ as recyclable or non-recyclable/i.test(title) || /^Classify .+ as recyclable or non-recyclable/i.test(message)) return true;
  if (/^Capture the NCI /i.test(title) || /^Capture the NCI /i.test(message)) return true;
  if (/^NCI mapping requires/i.test(title) || /^NCI mapping requires/i.test(message)) return true;
  if (title === "Presentation scope is not assessed" || message === "Presentation scope is not assessed") return true;
  if (title === "Reporting framework is not selected" || message === "Reporting framework is not selected") return true;
  if (id.startsWith("cash-flow") || id === "automatic-cash-review" || id === "tax-note" || id === "tax-calculation-missing") return true;
  if (title === "Tax calculation missing" || message === "Tax calculation missing") return true;
  if (/^Cash flow/i.test(title) || /^Cash flow/i.test(message)) return true;
  if (/^Record the going-concern assessment/i.test(title) || /^Record the going-concern assessment/i.test(message)) return true;
  if (/^Going-concern assessment:/i.test(title) || /^Going-concern assessment:/i.test(message)) return true;
  return false;
}

function isPpeScheduleText(text: string): boolean {
  return /PPE movement$/i.test(text)
    || / PPE$/i.test(text.trim())
    || /PPE cost\/depreciation movements require reconciliation/i.test(text)
    || /(?:current|prior) year asset movements$/i.test(text);
}

function isWorkScheduleText(text: string): boolean {
  if (/unclassified equity movement/i.test(text)) return false;
  if (/cash flow|cash movements/i.test(text)) return false;
  return /Work schedule$/i.test(text)
    || /movement does not reconcile$/i.test(text)
    || / movement$/i.test(text);
}

function workSchedulesSuppressed(options: Options): boolean {
  const current = options || {};
  if (current.notes === false) return true;
  return MOVEMENT_NOTE_KEYS.every((key) => !sectionOptionIncluded(options, key));
}

function movementSectionFromId(id: string): string | undefined {
  const rest = id.slice("work-movement-".length);
  return MOVEMENT_NOTE_KEYS.find((key) => rest.startsWith(`${key}-`));
}

function disabledSectionTitle(options: Options, text: string): boolean {
  const matches = DISCLOSURE_SECTIONS.filter((section) => {
    const title = section.defaultTitle || section.title;
    return text === title || text.startsWith(`${title}:`);
  });
  if (!matches.length) return false;
  return matches.every((section) => !sectionOptionIncluded(options, section.optionKey));
}

export function isSuppressedSectionBlocker(options: Options, issue: BlockerLike): boolean {
  const target = String(issue.target || "");
  if (sectionExplicitlyOff(options, "sce") && (target === "sce" || isSceRollForwardBlocker(issue))) return true;
  if (sectionExplicitlyOff(options, "taxComputation") && (target === "afs-tax" || target === "tax-computation" || isTaxComputationBlocker(issue))) return true;
  if (sectionExplicitlyOff(options, "cashFlow") && (target === "cash-flow" || target === "cash-flow-work" || isCashFlowStatementBlocker(issue))) return true;
  if (sectionExplicitlyOff(options, "soci") && isComprehensiveIncomeBlocker(issue)) return true;
  if (isPreservedStatementBlocker(issue)) return false;
  const current = options || {};
  const id = String(issue.id || "");
  const text = textOf(issue);

  if (id.startsWith("ppe-work-")) return !sectionOptionIncluded(options, "notesPropertyPlantEquipment");
  if (id.startsWith("work-movement-")) {
    const sectionKey = movementSectionFromId(id);
    if (sectionKey) return !sectionOptionIncluded(options, sectionKey);
    return current.notes === false;
  }
  if (id.startsWith("own-wording-blank-")) {
    return !sectionOptionIncluded(options, id.slice("own-wording-blank-".length));
  }
  if (id.startsWith("policy-framework-")) {
    return !sectionOptionIncluded(options, id.slice("policy-framework-".length));
  }
  if (id.startsWith("disclosure-")) return !topicStillIncluded(options, id.slice("disclosure-".length));
  if (id.startsWith("related-party")) return current.notes === false;
  if (id.startsWith("note-")) {
    const optionKey = ENGINE_NOTE_KEYS[id.slice("note-".length)];
    if (!optionKey) return current.notes === false;
    return !sectionOptionIncluded(options, optionKey);
  }
  if (target.startsWith("note:")) return !sectionOptionIncluded(options, target.slice("note:".length));
  if (target.startsWith("policy:")) return !sectionOptionIncluded(options, target.slice("policy:".length));

  if (isPpeScheduleText(text)) return !sectionOptionIncluded(options, "notesPropertyPlantEquipment");
  if (isWorkScheduleText(text) && workSchedulesSuppressed(options)) return true;
  if (/select the note and complete its wording/i.test(text)) {
    return current.notes === false || current.notesGoingConcern === false;
  }
  if (current.notes === false && /related[- ]part|key-management|controlling party/i.test(text)) return true;
  if (disabledSectionTitle(options, String(issue.title || "")) || disabledSectionTitle(options, String(issue.message || ""))) return true;
  return false;
}

export function omitDisabledSectionIssues<T extends BlockerLike>(options: Options, issues: readonly T[]): T[] {
  return issues.filter((issue) => !isSuppressedSectionBlocker(options, issue));
}

export function omitDisabledSectionMessages(options: Options, messages: readonly string[]): string[] {
  return messages.filter((message) => !isSuppressedSectionBlocker(options, { title: message, message }));
}

export function includedPpeReviews<T>(options: Options, rows: readonly T[]): T[] {
  return sectionOptionIncluded(options, "notesPropertyPlantEquipment") ? [...rows] : [];
}

export function includedMovementReviews<T extends { sectionKey?: string }>(options: Options, rows: readonly T[]): T[] {
  return rows.filter((row) => sectionOptionIncluded(options, String(row.sectionKey || "")));
}
