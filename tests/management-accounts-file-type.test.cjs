const assert = require("node:assert/strict");
const test = require("node:test");
const { load } = require("./highveld-comprehensive/load.cjs");

const fileType = load("app/afs/engagementFileType.ts");

test("fresh engagement file type matches the rollover labels and default", () => {
  assert.equal(fileType.normaliseEngagementFileType(undefined), fileType.ANNUAL_FINANCIAL_STATEMENTS);
  assert.equal(fileType.normaliseEngagementFileType("Annual Financial Statements"), fileType.ANNUAL_FINANCIAL_STATEMENTS);
  assert.equal(fileType.normaliseEngagementFileType("Management Accounts"), fileType.MANAGEMENT_ACCOUNTS);
  assert.equal(fileType.normaliseEngagementFileType("management_accounts"), fileType.MANAGEMENT_ACCOUNTS);
  assert.equal(fileType.isManagementAccounts("Management Accounts"), true);
  assert.equal(fileType.isManagementAccounts("Annual Financial Statements"), false);
});

test("a brand-new management accounts file has one current period", () => {
  assert.equal(
    fileType.engagementHasPriorYearFigures({
      lines: [{ prior_year_balance: 0 }, { prior_year_balance: null }],
      rolloverSourceEngagementId: null,
    }),
    false,
  );
  assert.equal(
    fileType.engagementHasPriorYearFigures({
      lines: [{ prior_year_balance: 0 }],
      rolloverSourceEngagementId: "source-engagement",
    }),
    true,
  );
});

test("management accounts pack turns off the cash flow statement and statutory AFS sections", () => {
  const fresh = fileType.managementAccountsPackOptions(
    { cashFlow: true, directorsReport: true, compilerReport: true, taxComputation: true, sfp: true },
    { hideComparatives: true },
  );
  assert.equal(fresh.cashFlow, false);
  assert.equal(fresh.notesCashUsedInOperations, false);
  assert.equal(fresh.directorsReport, false);
  assert.equal(fresh.compilerReport, false);
  assert.equal(fresh.taxComputation, false);
  assert.equal(fresh.hideComparativeFigures, true);
  assert.equal(fresh.sfp, true);

  const rollover = fileType.managementAccountsPackOptions(
    { cashFlow: true, hideComparativeFigures: false, sfp: true },
    { hideComparatives: false },
  );
  assert.equal(rollover.cashFlow, false);
  assert.equal(rollover.hideComparativeFigures, false);
  assert.equal(rollover.sfp, true);
});

test("tax and minutes are not required to finalise management accounts", () => {
  assert.equal(
    fileType.managementAccountsSectionApplicability("tax-calculator", "required", fileType.MANAGEMENT_ACCOUNTS),
    "optional",
  );
  assert.equal(
    fileType.managementAccountsSectionApplicability("minutes", "required", fileType.MANAGEMENT_ACCOUNTS),
    "optional",
  );
  assert.equal(
    fileType.managementAccountsSectionApplicability("trial-balance", "required", fileType.MANAGEMENT_ACCOUNTS),
    "required",
  );
  assert.equal(
    fileType.managementAccountsSectionApplicability("tax-calculator", "required", fileType.ANNUAL_FINANCIAL_STATEMENTS),
    "required",
  );
});

test("cash flow, prior-year and statutory gates are lifted only for management accounts", () => {
  const messages = [
    "Cash flow movement differs from the balance sheet: difference R10.00",
    "Cash flow: prior-year opening cash has not been supplied",
    "sfpPriorDifference",
    "sfpDifference",
    "Vehicles: prior PPE cost/depreciation movements require reconciliation",
    "Vehicles: current PPE cost/depreciation movements require reconciliation",
    "Tax calculation missing",
    "Tax current: supported rate and reconciliation required",
    "Presentation scope is not assessed",
    "Reporting framework is not selected",
    "Record the going-concern assessment outcome; a separate note is required only where the assessment identifies a disclosure requirement.",
    "Assess and record the parent / ultimate controlling party, including where there were no transactions.",
    "Assess key-management compensation and management-entity service fees.",
    "Enter supported key-management amounts for both periods (including an explicit zero when applicable).",
    "Confirm the complete related-party population, including parties without separate TB accounts and transactions at no charge.",
    "Review calculated cash movements in Cash Flow Work",
    "Unclassified equity movement",
  ];

  assert.deepEqual(fileType.omitManagementAccountsBlockers(fileType.MANAGEMENT_ACCOUNTS, messages), [
    "sfpDifference",
    "Vehicles: current PPE cost/depreciation movements require reconciliation",
    "Unclassified equity movement",
  ]);
  const unchanged = fileType.omitManagementAccountsBlockers(
    fileType.ANNUAL_FINANCIAL_STATEMENTS,
    messages,
  );
  assert.equal(unchanged.join("\n"), messages.join("\n"));
  assert.equal(fileType.isManagementAccountsLiftedBlocker("sfpDifference"), false);
});

test("flight deck drops cash flow and prior-year cards without dropping the current balance sheet", () => {
  const issues = [
    { id: "sfp-balance", title: "Statement of financial position", message: "Current difference 12." },
    { id: "cash-flow-movement", title: "Cash flow movement", message: "Cash flow movement must agree." },
    { id: "cash-flow-prior-closing", title: "Cash flow prior closing cash", message: "Prior cash." },
    { id: "tax-calculation-missing", title: "Tax calculation missing", message: "No tax calculation is saved." },
    { id: "ppe-work-prior-0", title: "Vehicles: prior year asset movements", message: "Opening missing." },
    { id: "ppe-work-current-0", title: "Vehicles: current year asset movements", message: "Unexplained cost movement." },
    { id: "work-movement-notes-1-prior", title: "Land: prior Work schedule", message: "Comparative opening is not supplied; zero is not assumed." },
    { id: "related-party-0", title: "Related parties", message: "Assess key-management compensation." },
    { id: "disclosure-cash", title: "Cash and cash flows", message: "Reconcile cash flow closing cash." },
  ];

  const kept = fileType.omitManagementAccountsFlightDeckIssues(fileType.MANAGEMENT_ACCOUNTS, issues).map((issue) => issue.id);
  assert.deepEqual(kept, ["sfp-balance", "ppe-work-current-0"]);
  assert.equal(
    fileType.omitManagementAccountsFlightDeckIssues(fileType.ANNUAL_FINANCIAL_STATEMENTS, issues).length,
    issues.length,
  );
});

test("prior-year work rows stay in an annual financial statements review", () => {
  const rows = [
    { side: "current", label: "Vehicles" },
    { side: "prior", label: "Vehicles" },
  ];
  assert.equal(fileType.rowsForEngagementFileType(rows, fileType.ANNUAL_FINANCIAL_STATEMENTS).length, 2);
  assert.deepEqual(
    fileType.rowsForEngagementFileType(rows, fileType.MANAGEMENT_ACCOUNTS).map((row) => row.side),
    ["current"],
  );
});
