/**
 * PracticePilot file type shared by Next Flight rollover and a fresh engagement.
 * Annual financial statements stay the default. Management accounts use the same
 * workflow without the statutory AFS pack, cash flow statement, or prior-year gates.
 */

export const ANNUAL_FINANCIAL_STATEMENTS = "Annual Financial Statements";
export const MANAGEMENT_ACCOUNTS = "Management Accounts";

export type EngagementFileType =
  | typeof ANNUAL_FINANCIAL_STATEMENTS
  | typeof MANAGEMENT_ACCOUNTS;

export type SectionApplicability =
  | "required"
  | "conditional"
  | "not_applicable"
  | "optional";

export function normaliseEngagementFileType(value: unknown): EngagementFileType {
  const text = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (text === "management accounts" || text === "management") {
    return MANAGEMENT_ACCOUNTS;
  }

  return ANNUAL_FINANCIAL_STATEMENTS;
}

export function isManagementAccounts(value: unknown): boolean {
  return normaliseEngagementFileType(value) === MANAGEMENT_ACCOUNTS;
}

export function engagementHasPriorYearFigures(input: {
  lines?: readonly { prior_year_balance?: number | null }[] | null;
  rolloverSourceEngagementId?: unknown;
}): boolean {
  if (String(input.rolloverSourceEngagementId || "").trim()) return true;

  return (input.lines || []).some(
    (line) => Math.abs(Number(line.prior_year_balance || 0)) > 0.005,
  );
}

/**
 * Sections that are statutory AFS outputs. Seeded off for a management-accounts
 * pack. Cash flow stays off even if a later save turns the other sections back on.
 */
export const MANAGEMENT_ACCOUNTS_PACK_DEFAULTS = {
  cashFlow: false,
  notesCashUsedInOperations: false,
  directorsResponsibilities: false,
  directorsReport: false,
  compilerReport: false,
  taxComputation: false,
} as const;

export function managementAccountsPackOptions<T extends Record<string, unknown>>(
  options: T,
  config: { hideComparatives: boolean },
): T {
  return {
    ...options,
    ...MANAGEMENT_ACCOUNTS_PACK_DEFAULTS,
    ...(config.hideComparatives ? { hideComparativeFigures: true } : {}),
  };
}

/** Cash-flow statement and a missing comparative column cannot be switched back on. */
export function lockManagementAccountsReportOptions<T extends Record<string, unknown>>(
  options: T,
  config: { hideComparatives: boolean },
): T {
  return {
    ...options,
    cashFlow: false,
    notesCashUsedInOperations: false,
    ...(config.hideComparatives ? { hideComparativeFigures: true } : {}),
  };
}

export function managementAccountsSectionApplicability(
  sectionKey: string,
  applicability: string,
  fileType: unknown,
): SectionApplicability {
  const current = (
    applicability === "required" ||
    applicability === "conditional" ||
    applicability === "not_applicable" ||
    applicability === "optional"
      ? applicability
      : "optional"
  ) as SectionApplicability;

  if (!isManagementAccounts(fileType)) return current;

  if (
    (sectionKey === "tax-calculator" || sectionKey === "minutes") &&
    current === "required"
  ) {
    return "optional";
  }

  return current;
}

export function rowsForEngagementFileType<T extends { side?: string }>(
  rows: readonly T[],
  fileType: unknown,
): T[] {
  if (!isManagementAccounts(fileType)) return [...rows];
  return rows.filter((row) => row.side !== "prior");
}

const LIFTED_BLOCKER =
  /cash flow|cash movements|closing cash|cashFlow|cashPrior|cashDirectIndirect|sfpPriorDifference|prior[- ]year|:\s*prior\b|^Comparative:|comparative opening|profitPrior|ociPrior|Tax calculation missing|supported rate and reconciliation required|Presentation scope is not assessed|Reporting framework is not selected|going[- ]concern|related[- ]part|key-management|controlling party|parent \/ ultimate|mapped borrowing is marked|linked TB account is missing|selected account belongs entirely|manual balance may duplicate|complete related-party population|terms, security, guarantees|Classify legacy Current\/Prior|both periods|Review calculated cash movements|Appendix A transition|comparative information and any required retrospective/i;

export function isManagementAccountsLiftedBlocker(message: unknown): boolean {
  return LIFTED_BLOCKER.test(String(message || ""));
}

export function omitManagementAccountsBlockers(
  fileType: unknown,
  messages: readonly string[],
): string[] {
  if (!isManagementAccounts(fileType)) return [...messages];
  return messages.filter((message) => !isManagementAccountsLiftedBlocker(message));
}

type FlightDeckLike = {
  id: string;
  title: string;
  message: string;
  severity?: string;
  target?: string;
  targetLabel?: string;
};

function isPriorPeriodFlightDeckIssue(issue: FlightDeckLike): boolean {
  return (
    /-prior$/.test(issue.id) ||
    /ppe-work-prior-/.test(issue.id) ||
    /prior year/i.test(issue.title) ||
    /:\s*prior\b/i.test(issue.title) ||
    /comparative opening is not supplied/i.test(issue.message)
  );
}

export function omitManagementAccountsFlightDeckIssues<T extends FlightDeckLike>(
  fileType: unknown,
  issues: readonly T[],
): T[] {
  if (!isManagementAccounts(fileType)) return [...issues];

  return issues.filter((issue) => {
    if (
      /^(cash-flow|automatic-cash|tax-calculation-missing|related-party)/.test(
        issue.id,
      )
    ) {
      return false;
    }

    if (issue.id === "disclosure-cash") return false;
    if (isPriorPeriodFlightDeckIssue(issue)) return false;
    if (isManagementAccountsLiftedBlocker(issue.title)) return false;
    if (isManagementAccountsLiftedBlocker(issue.message)) return false;
    return true;
  });
}
