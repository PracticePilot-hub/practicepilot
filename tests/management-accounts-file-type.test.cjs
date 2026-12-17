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
  assert.equal(rollover.notesCashUsedInOperations, false);
  assert.equal(rollover.hideComparativeFigures, false);
  assert.equal(rollover.sfp, true);
});

test("cash flow stays off by default and is not locked after the user turns it on", () => {
  const created = fileType.managementAccountsPackOptions(
    { cashFlow: true, notesCashUsedInOperations: true, hideComparativeFigures: false, sfp: true },
    { hideComparatives: true },
  );
  assert.equal(created.cashFlow, false);
  assert.equal(created.notesCashUsedInOperations, false);

  const toggledOn = fileType.lockManagementAccountsReportOptions(
    { cashFlow: true, notesCashUsedInOperations: true, hideComparativeFigures: false, sfp: true },
    { hideComparatives: true },
  );
  assert.equal(toggledOn.cashFlow, true);
  assert.equal(toggledOn.notesCashUsedInOperations, true);
  assert.equal(toggledOn.hideComparativeFigures, true);
  assert.equal(toggledOn.sfp, true);

  const withComparatives = fileType.lockManagementAccountsReportOptions(
    { cashFlow: false, notesCashUsedInOperations: true, hideComparativeFigures: false },
    { hideComparatives: false },
  );
  assert.equal(withComparatives.cashFlow, false);
  assert.equal(withComparatives.notesCashUsedInOperations, true);
  assert.equal(withComparatives.hideComparativeFigures, false);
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
    "No tax calculation is saved. The printed computation uses fallback values; complete the supported current/deferred tax reconciliation before finalisation.",
    "Tax current",
    "Tax prior",
    "Tax computation must agree to the tax note. Difference 3.",
    "Tax workpaper review is pending.",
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
    { id: "tax-calculation-missing", title: "Tax calculation missing", message: "No tax calculation is saved. The printed computation uses fallback values; complete the supported current/deferred tax reconciliation before finalisation." },
    { id: "tax-note", title: "Tax computation", message: "Tax computation must agree to the tax note. Difference 3." },
    { id: "export-required-tax", title: "Tax current", message: "Tax current" },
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

test("turning notes off clears PPE, work schedule and note disclosure blockers", () => {
  const blockers = load("app/afs/[engagementId]/print-studio/omitDisabledSectionBlockers.ts");
  const options = {
    notes: false,
    accountingPolicies: true,
    notesPropertyPlantEquipment: true,
    notesIntangibleAssets: true,
    policyBasisPreparation: true,
    sfp: true,
  };
  const issues = [
    { id: "ppe-work-current-0", title: "Furniture and fittings: current year asset movements", message: "Open Notes → Work and reconcile this asset class.", target: "notes-work" },
    { id: "work-movement-notesIntangibleAssets-1-current", title: "Intangible assets: current Work schedule", message: "Unexplained difference.", target: "notes-work" },
    { id: "disclosure-ppe", title: "Property, plant and equipment", message: "Mapped balances exist but no applicable note is selected.", target: "notes" },
    { id: "own-wording-blank-notesPropertyPlantEquipment", title: "Property, plant and equipment: own wording left blank", message: "The preparer chose own wording and left these text areas blank.", target: "note:notesPropertyPlantEquipment" },
    { id: "sfp-balance", title: "Statement of financial position", message: "Current difference 12.", target: "sfp" },
    { id: "export-required-equity", title: "Unclassified equity movement", message: "Unclassified equity movement", target: "sce" },
  ];
  assert.deepEqual(blockers.omitDisabledSectionIssues(options, issues).map((issue) => issue.id), [
    "sfp-balance",
    "export-required-equity",
  ]);
  assert.deepEqual(blockers.omitDisabledSectionMessages(options, [
    "Furniture and fittings PPE movement",
    "Motor vehicles: current PPE cost/depreciation movements require reconciliation",
    "Office equipment: current year asset movements",
    "Intangible assets movement",
    "Leasehold improvements: current movement does not reconcile",
    "Property, plant and equipment: Measurement by class; Depreciation methods and useful lives",
    "Unclassified equity movement",
    "sfpDifference",
  ]), [
    "Unclassified equity movement",
    "sfpDifference",
  ]);
});

test("a turned-off note drops only that note, and policies off drop policy reviews", () => {
  const blockers = load("app/afs/[engagementId]/print-studio/omitDisabledSectionBlockers.ts");
  const notesOn = {
    notes: true,
    accountingPolicies: true,
    notesPropertyPlantEquipment: false,
    notesIntangibleAssets: true,
    policyBasisPreparation: true,
  };
  assert.deepEqual(blockers.omitDisabledSectionIssues(notesOn, [
    { id: "ppe-work-current-1", title: "Motor vehicles: current year asset movements", message: "Reconcile this asset class.", target: "notes-work" },
    { id: "work-movement-notesIntangibleAssets-9-current", title: "Intangible assets: current Work schedule", message: "Difference.", target: "notes-work" },
    { id: "sfp-balance", title: "Statement of financial position", message: "Current difference 1.", target: "sfp" },
  ]).map((issue) => issue.id), [
    "work-movement-notesIntangibleAssets-9-current",
    "sfp-balance",
  ]);
  assert.equal(blockers.includedPpeReviews(notesOn, [{ label: "Furniture and fittings" }]).length, 0);
  assert.deepEqual(blockers.includedMovementReviews({ ...notesOn, notesGoodwill: false }, [
    { sectionKey: "notesIntangibleAssets", label: "Software" },
    { sectionKey: "notesGoodwill", label: "Goodwill" },
  ]).map((row) => row.sectionKey), ["notesIntangibleAssets"]);

  const policiesOff = {
    notes: true,
    accountingPolicies: false,
    notesInventories: true,
    policyBasisPreparation: true,
  };
  assert.deepEqual(blockers.omitDisabledSectionIssues(policiesOff, [
    { id: "policy-framework-policyBasisPreparation", title: "Review saved accounting policy", message: "Basis of preparation and summary of significant accounting policies: the saved policy applies a different framework.", target: "policies" },
    { id: "disclosure-basis", title: "Basis, policies and estimates", message: "No policy in this area is selected.", target: "accounting-policies" },
    { id: "own-wording-blank-notesInventories", title: "Inventories: own wording left blank", message: "Blank.", target: "note:notesInventories" },
    { id: "sfp-balance", title: "Statement of financial position", message: "Current difference 1.", target: "sfp" },
  ]).map((issue) => issue.id), [
    "own-wording-blank-notesInventories",
    "sfp-balance",
  ]);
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

test("turning the statement of changes in equity off drops roll-forward blockers only", () => {
  const blockers = load("app/afs/[engagementId]/print-studio/omitDisabledSectionBlockers.ts");
  const issues = [
    { id: "sfp-balance", title: "Statement of financial position", message: "Assets must agree to equity and liabilities. Current difference 12.", target: "sfp" },
    { id: "sce-equity", title: "Statement of changes in equity", message: "Closing equity must agree to SFP equity. Difference 4.", target: "sce" },
    { id: "export-required-equity", title: "Unclassified equity movement", message: "Unclassified equity movement", target: "sce" },
  ];
  const messages = [
    "Unclassified equity movement",
    "sceEquityDifferenceToSfp",
    "sfpDifference",
    "Closing equity must agree to SFP equity. Difference 4.",
  ];
  const sceOff = { sce: false, sfp: true, soci: true, taxComputation: true, notes: true };
  assert.deepEqual(blockers.omitDisabledSectionIssues(sceOff, issues).map((issue) => issue.id), ["sfp-balance"]);
  assert.deepEqual(blockers.omitDisabledSectionMessages(sceOff, messages), ["sfpDifference"]);

  const sceOn = { sce: true, sfp: true, soci: true, notes: false };
  assert.deepEqual(blockers.omitDisabledSectionIssues(sceOn, issues).map((issue) => issue.id), [
    "sfp-balance",
    "sce-equity",
    "export-required-equity",
  ]);
  assert.deepEqual(blockers.omitDisabledSectionMessages(sceOn, messages), messages);
  assert.deepEqual(blockers.omitDisabledSectionMessages({}, messages), messages);
});

test("turning tax computation off drops the saved-calculation and reconciliation blockers", () => {
  const blockers = load("app/afs/[engagementId]/print-studio/omitDisabledSectionBlockers.ts");
  const longMessage = "No tax calculation is saved. The printed computation uses fallback values; complete the supported current/deferred tax reconciliation before finalisation.";
  const issues = [
    { id: "tax-calculation-missing", title: "Tax calculation missing", message: longMessage, target: "afs-tax" },
    { id: "tax-note", title: "Tax computation", message: "Tax computation must agree to the tax note. Difference 3.", target: "afs-tax" },
    { id: "sfp-balance", title: "Statement of financial position", message: "Current difference 1.", target: "sfp" },
    { id: "note-taxation", title: "Note: Taxation", message: "Note total must agree to mapped balance.", target: "note-taxation" },
  ];
  const messages = [
    longMessage,
    "Tax calculation missing",
    "Tax current",
    "Tax prior",
    "Tax current: supported rate and reconciliation required",
    "Tax workpaper review is pending.",
    "Taxation: Current and deferred tax components; Tax reconciliation",
    "sfpDifference",
  ];
  const taxOff = { taxComputation: false, notes: true, notesTaxation: true, sce: true, sfp: true };
  assert.deepEqual(blockers.omitDisabledSectionIssues(taxOff, issues).map((issue) => issue.id), [
    "sfp-balance",
    "note-taxation",
  ]);
  assert.deepEqual(blockers.omitDisabledSectionMessages(taxOff, messages), [
    "Taxation: Current and deferred tax components; Tax reconciliation",
    "sfpDifference",
  ]);

  const taxOn = { taxComputation: true, notes: true, notesTaxation: true, sce: true };
  assert.equal(blockers.omitDisabledSectionIssues(taxOn, issues).length, issues.length);
  assert.deepEqual(blockers.omitDisabledSectionMessages(taxOn, messages), messages);
});

test("turning cash flow or comprehensive income off drops only those statement blockers", () => {
  const blockers = load("app/afs/[engagementId]/print-studio/omitDisabledSectionBlockers.ts");
  const messages = [
    "Cash flow movement differs from the balance sheet: difference R10.00",
    "Current-year closing cash differs from the balance sheet: difference R1.00",
    "Prior-year direct and indirect cash flows differ: difference R1.00",
    "Review calculated cash movements in Cash Flow Work",
    "Classify Foreign exchange as recyclable or non-recyclable in OCI Work.",
    "Capture the NCI profitCurrent allocation, including an explicit zero, in NCI Work.",
    "sfpDifference",
    "Unclassified equity movement",
  ];
  assert.deepEqual(blockers.omitDisabledSectionMessages({ cashFlow: false, soci: false, sce: true }, messages), [
    "sfpDifference",
    "Unclassified equity movement",
  ]);
  assert.deepEqual(blockers.omitDisabledSectionIssues({ cashFlow: false }, [
    { id: "cash-flow-movement", title: "Cash flow movement", message: "Cash flow movement must agree.", target: "cash-flow" },
    { id: "automatic-cash-review", title: "Review calculated cash movements", message: "Interest, tax or net loan cash movements were calculated from the mapped balances.", target: "cash-flow-work" },
    { id: "sfp-balance", title: "Statement of financial position", message: "Current difference 1.", target: "sfp" },
  ]).map((issue) => issue.id), ["sfp-balance"]);
  assert.equal(blockers.omitDisabledSectionMessages({ cashFlow: true, soci: true, sce: true }, messages).length, messages.length);
});

test("a balanced management accounts pack with the statutory sections off has no export blockers", () => {
  const blockers = load("app/afs/[engagementId]/print-studio/omitDisabledSectionBlockers.ts");
  const ready = load("app/afs/[engagementId]/print-studio/afsExportReadiness.ts").buildExportReadiness;
  const longMessage = "No tax calculation is saved. The printed computation uses fallback values; complete the supported current/deferred tax reconciliation before finalisation.";
  const pack = {
    coverPage: true,
    index: true,
    generalInformation: true,
    sfp: true,
    soci: true,
    detailedIncomeStatement: true,
    sce: false,
    cashFlow: false,
    notes: false,
    accountingPolicies: false,
    directorsResponsibilities: false,
    directorsReport: false,
    compilerReport: false,
    taxComputation: false,
    hideComparativeFigures: true,
  };
  const readiness = ready(
    [
      { id: "tax-calculation-missing", severity: "critical", title: "Tax calculation missing", message: longMessage, target: "afs-tax" },
      { id: "sce-equity", severity: "critical", title: "Statement of changes in equity", message: "Closing equity must agree to SFP equity. Difference 4.", target: "sce" },
      { id: "cash-flow-movement", severity: "critical", title: "Cash flow movement", message: "Cash flow movement must agree to the SFP cash movement.", target: "cash-flow" },
      { id: "related-party-0", severity: "caution", title: "Related parties", message: "Assess key-management compensation and management-entity service fees.", target: "notes" },
    ],
    [
      "Unclassified equity movement",
      "sceEquityDifferenceToSfp",
      "Tax current",
      "Tax prior",
      "Cash flow movement differs from the balance sheet: difference R10.00",
      "sfpDifference",
    ],
    [
      "Tax calculation missing",
      longMessage,
      "Tax current: supported rate and reconciliation required",
      "Tax workpaper review is pending.",
      "Presentation scope is not assessed",
      "Reporting framework is not selected",
      "Record the going-concern assessment outcome; a separate note is required only where the assessment identifies a disclosure requirement.",
      "Assess and record the parent / ultimate controlling party, including where there were no transactions.",
      "Furniture and fittings PPE movement",
      "Property, plant and equipment: Measurement by class",
    ],
  );
  const gate = (fileTypeValue, options) => ({
    flight: blockers.omitDisabledSectionIssues(
      options,
      fileType.omitManagementAccountsFlightDeckIssues(fileTypeValue, readiness.flightDeckIssues),
    ).map((issue) => issue.message),
    arithmetic: blockers.omitDisabledSectionMessages(
      options,
      fileType.omitManagementAccountsBlockers(fileTypeValue, readiness.arithmeticIssues),
    ),
    finalisation: blockers.omitDisabledSectionMessages(
      options,
      fileType.omitManagementAccountsBlockers(fileTypeValue, readiness.finalisationIssues),
    ),
  });

  const opened = gate(fileType.MANAGEMENT_ACCOUNTS, pack);
  assert.equal(opened.flight.join("\n"), "sfpDifference");
  assert.equal(opened.arithmetic.join("\n"), "sfpDifference");
  assert.equal(opened.finalisation.join("\n"), "sfpDifference");

  const annualOn = gate(fileType.ANNUAL_FINANCIAL_STATEMENTS, {
    ...pack,
    sce: true,
    cashFlow: true,
    notes: true,
    notesPropertyPlantEquipment: true,
    accountingPolicies: true,
    taxComputation: true,
    soci: true,
  });
  for (const message of ["Unclassified equity movement", longMessage, "Tax current", "Cash flow movement differs from the balance sheet: difference R10.00"]) {
    assert.equal(annualOn.arithmetic.includes(message) || annualOn.finalisation.includes(message), true, message);
  }
  assert.equal(annualOn.finalisation.includes("Presentation scope is not assessed"), true);
});
