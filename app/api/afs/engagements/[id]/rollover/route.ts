import { NextRequest, NextResponse } from "next/server";

import { createHash } from "crypto";

import { getSupabaseServer } from "../../../lib/supabaseServer";
import {
  isManagementAccounts,
  managementAccountsPackOptions,
  normaliseEngagementFileType,
} from "@/app/afs/engagementFileType";



type RouteContext = {

  params: Promise<{

    id: string;

  }>;

};



type AnyRow = Record<string, any>;



function cleanText(value: unknown) {

  const text = String(value ?? "").trim();

  return text || null;

}



const AFS_METHODOLOGY_VERSION = "afs-2026.08.25.1";



async function buildMethodologySnapshot(

  supabase: any,

  organisationId: string,

) {

  const { data: organisation, error } = await supabase

    .from("organisations")

    .select(

      "id,name,afs_default_workflow_levels,afs_allow_solo,afs_allow_three_level,afs_section_signoff_defaults,afs_white_label_documents",

    )

    .eq("id", organisationId)

    .single();



  if (error || !organisation) {

    throw new Error(

      error?.message || "Could not load the AFS methodology settings for this practice.",

    );

  }



  const capturedAt = new Date().toISOString();



  return {

    version: AFS_METHODOLOGY_VERSION,

    lockedAt: capturedAt,

    snapshot: {

      schemaVersion: 1,

      productMethodologyVersion: AFS_METHODOLOGY_VERSION,

      legacyBackfill: false,

      organisationId: organisation.id,

      organisationName: organisation.name,

      workflow: {

        defaultWorkflowLevels: Number(

          organisation.afs_default_workflow_levels || 2,

        ),

        allowSolo: Boolean(organisation.afs_allow_solo),

        allowThreeLevel: Boolean(organisation.afs_allow_three_level),

        sectionSignoffDefaults:

          organisation.afs_section_signoff_defaults || {},

      },

      documents: {

        whiteLabel: Boolean(organisation.afs_white_label_documents),

      },

      capturedAt,

    },

  };

}



function numberOrZero(value: unknown) {

  const numberValue = Number(value ?? 0);

  return Number.isFinite(numberValue) ? numberValue : 0;

}



function roundMoney(value: number) {

  return Math.round((numberOrZero(value) + Number.EPSILON) * 100) / 100;

}



function trialBalanceFingerprint(lines: AnyRow[]) {

  const stableRows = [...lines]

    .map((line) => ({

      account_code: String(line.account_code || "").trim(),

      mapping_code: String(line.mapping_code || "").trim(),

      final_balance: roundMoney(getFinalBalance(line)),

    }))

    .sort((a, b) =>

      `${a.account_code}|${a.mapping_code}`.localeCompare(

        `${b.account_code}|${b.mapping_code}`,

      ),

    );



  return createHash("sha256")

    .update(JSON.stringify(stableRows))

    .digest("hex");

}



function getDaysInMonth(year: number, monthIndex: number) {

  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

}



function calculateNextYearEnd(value: string) {

  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);



  if (!match) {

    throw new Error("The current financial year end is invalid.");

  }



  const currentYear = Number(match[1]);

  const month = Number(match[2]);

  const day = Number(match[3]);



  const nextYear = currentYear + 1;

  const maximumDay = getDaysInMonth(nextYear, month - 1);

  const nextDay = Math.min(day, maximumDay);



  return [

    String(nextYear).padStart(4, "0"),

    String(month).padStart(2, "0"),

    String(nextDay).padStart(2, "0"),

  ].join("-");

}





function calculatePreviousYearEnd(value: string) {

  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);



  if (!match) {

    throw new Error("The current financial year end is invalid.");

  }



  const currentYear = Number(match[1]);

  const month = Number(match[2]);

  const day = Number(match[3]);



  const previousYear = currentYear - 1;

  const maximumDay = getDaysInMonth(previousYear, month - 1);

  const previousDay = Math.min(day, maximumDay);



  return [

    String(previousYear).padStart(4, "0"),

    String(month).padStart(2, "0"),

    String(previousDay).padStart(2, "0"),

  ].join("-");

}



function yearHeading(value: string) {

  const match = String(value || "").match(/^(\d{4})-/);

  return match?.[1] || "";

}



function stripSystemFields(row: AnyRow) {

  const { id, engagement_id, created_at, updated_at, ...rest } = row;

  return rest;

}



function getFinalBalance(line: AnyRow) {

  const possibleValues = [

    line.final_balance,

    line.current_balance,

    line.current_year_balance,

    line.source_balance,

    line.debit,

  ];



  for (const value of possibleValues) {

    if (value !== null && value !== undefined && value !== "") {

      return numberOrZero(value);

    }

  }



  return 0;

}



function normalise(value: unknown) {

  return String(value ?? "")

    .trim()

    .toLowerCase();

}



function isStatementOfFinancialPositionLine(line: AnyRow) {

  const statement = normalise(line.mapping_statement);

  const mappingSection = normalise(line.mapping_section);

  const mappingPath = normalise(line.mapping_path);

  const leadScheduleNumber = String(

    line.lead_schedule_number || "",

  ).trim();

  const mappingCode = String(line.mapping_code || "").trim();



  return (

    statement.includes("financial position") ||

    statement === "sfp" ||

    mappingSection.includes("asset") ||

    mappingSection.includes("equity") ||

    mappingSection.includes("liabilit") ||

    mappingPath.includes("asset") ||

    mappingPath.includes("equity") ||

    mappingPath.includes("liabilit") ||

    /^(3|4|5|6|8)/.test(leadScheduleNumber) ||

    /^(3|4|5|6|8)/.test(mappingCode)

  );

}



function isRetainedIncomeLine(line: AnyRow) {

  /*

    Mapping-code only. Retained income / accumulated loss is mapping 810

    in the AFS mapping library. Never classify this by account name, label,

    path or description.

  */

  const mappingCode = normalise(line.mapping_code);



  return (

    mappingCode === "810" ||

    mappingCode.startsWith("810.") ||

    mappingCode === "800.810" ||

    mappingCode.startsWith("800.810.")

  );

}



function rolloverEquityAccountName(entityType: unknown) {

  const value = normalise(entityType);



  if (

    value === "non-profit company" ||

    value === "non profit company" ||

    value === "npc"

  ) {

    return "Accumulated funds";

  }



  if (value === "trust" || value.includes("trust")) {

    return "Accumulated funds";

  }



  if (

    value === "cc" ||

    value.includes("close corporation") ||

    value.includes("close-corporation")

  ) {

    return "Accumulated income / (loss)";

  }



  return "Retained income / accumulated loss";

}



function ensureRolloverRetainedIncomeLine(

  sourceTrialBalance: AnyRow[],

  entityType: unknown,

) {

  if ((sourceTrialBalance || []).some(isRetainedIncomeLine)) {

    return sourceTrialBalance;

  }



  /*

    First-year files may have no separate mapping-810 line because the current-year

    result is still held in the P&L accounts.



    Next Flight clears those P&L accounts to zero. The result must therefore be

    transferred into mapping 810 in the new opening TB.



    IMPORTANT:

    Start from a real TB row so every schema-required field (for example

    import_basis) is retained. Account-specific values are then explicitly reset

    below. Classification remains mapping-code-only.

  */

  const template = stripSystemFields(sourceTrialBalance[0] || {});



  return [

    ...sourceTrialBalance,

    {

      ...template,



      account_code: "PP-810-ROLLOVER",

      account_name: rolloverEquityAccountName(entityType),

      account_type: "Equity",



      debit: 0,

      credit: 0,

      opening_balance: 0,

      current_year_balance: 0,

      current_balance: 0,

      final_balance: 0,

      prior_year_balance: 0,

      source_balance: 0,



      manual_adjustment: 0,

      adjustments: 0,

      reclassifications: 0,



      mapping_category: "Retained income / accumulated loss",

      mapping_leaf_id: null,

      mapping_label: "Retained income / accumulated loss",

      mapping_statement: "Statement of Financial Position",

      mapping_section: "Equity",

      mapping_path: "Equity > Retained income / accumulated loss",

      mapping_smart_rule: null,

      mapping_confidence: null,

      mapping_code: "810",

      lead_schedule_number: "810",

      lead_schedule_key: "retained-income",

      note_number: null,

      mapping_saved_at: new Date().toISOString(),

    },

  ];

}





function calculateClosingTransfer(sourceTrialBalance: AnyRow[]) {

  return roundMoney(

    sourceTrialBalance

      .filter((line) => !isStatementOfFinancialPositionLine(line))

      .reduce((sum, line) => sum + getFinalBalance(line), 0),

  );

}



function calculateCarriedBalance(

  sourceLine: AnyRow,

  closingTransfer: number,

) {

  const finalBalance = getFinalBalance(sourceLine);



  if (isRetainedIncomeLine(sourceLine)) {

    return roundMoney(finalBalance + closingTransfer);

  }



  return roundMoney(finalBalance);

}



function buildRolloverTrialBalanceLine(

  sourceLine: AnyRow,

  newEngagementId: string,

  closingTransfer: number,

) {

  const sourceFinalBalance = roundMoney(getFinalBalance(sourceLine));

  const carriedOpeningBalance = calculateCarriedBalance(

    sourceLine,

    closingTransfer,

  );

  const cleanSource = stripSystemFields(sourceLine);

  const isSfp = isStatementOfFinancialPositionLine(sourceLine);



  /*

    PRIOR YEAR must be an exact copy of the source engagement's FINAL TB.

    Never replace the prior-year retained-income amount with the new year's

    carried opening amount. Doing that applies the closing transfer twice to

    the comparative column and makes the rolled-over prior-year TB unbalanced.



    CURRENT YEAR is different:

    - SFP accounts carry forward;

    - income-statement accounts open at zero;

    - retained income receives the closing transfer so the new opening TB

      remains balanced.

  */

  const priorYearBalance = sourceFinalBalance;



  const newCurrentBalance = isSfp ? carriedOpeningBalance : 0;



  return {

    ...cleanSource,



    engagement_id: newEngagementId,



    debit: newCurrentBalance,

    credit: priorYearBalance,



    opening_balance: isSfp ? carriedOpeningBalance : 0,



    current_year_balance: newCurrentBalance,

    current_balance: newCurrentBalance,

    final_balance: newCurrentBalance,

    prior_year_balance: priorYearBalance,



    source_balance: newCurrentBalance,

    manual_adjustment: 0,

    adjustments: 0,

    reclassifications: 0,



    period_1: 0,

    period_2: 0,

    period_3: 0,

    period_4: 0,

    period_5: 0,

    period_6: 0,

    period_7: 0,

    period_8: 0,

    period_9: 0,

    period_10: 0,

    period_11: 0,

    period_12: 0,



    updated_at: new Date().toISOString(),

  };

}



function buildNewEngagement(

  source: AnyRow,

  nextFinancialYearEnd: string,

  fileType: string,

) {

  const row: AnyRow = {

    client_name: source.client_name,

    entity_type: source.entity_type,

    financial_year_end: nextFinancialYearEnd,

    status: "Draft",

    prepared_by: source.prepared_by || null,

    reviewed_by: null,

    notes: source.notes || null,

    organisation_id: source.organisation_id || null,

    firm_client_name: source.firm_client_name || null,

    file_type: fileType,

  };



  const ownershipFields = [

    "owner_user_id",

    "user_id",

    "created_by_user_id",

    "created_by",

    "created_by_id",

  ];



  for (const field of ownershipFields) {

    if (source[field] !== undefined) {

      row[field] = source[field];

    }

  }



  return row;

}



async function refreshExistingTrialBalance(

  supabase: any,

  sourceTrialBalance: AnyRow[],

  targetEngagementId: string,

  entityType: unknown,

) {

  const { data: targetLines, error: targetError } = await supabase

    .from("afs_trial_balance_lines")

    .select("*")

    .eq("engagement_id", targetEngagementId);



  if (targetError) throw targetError;



  const currentTargetLines = targetLines || [];

  const targetByCode = new Map<string, AnyRow>();



  for (const line of currentTargetLines) {

    const code = String(line.account_code || "").trim().toUpperCase();

    if (code) targetByCode.set(code, line);

  }



  const rolloverSourceTrialBalance = ensureRolloverRetainedIncomeLine(





    sourceTrialBalance,





    entityType,





  );







  const sourceFinalTotal = roundMoney(





    rolloverSourceTrialBalance.reduce(





      (sum: number, line: AnyRow) => sum + getFinalBalance(line),





      0,





    ),





  );



  if (Math.abs(sourceFinalTotal) > 0.01) {

    throw new Error(

      `Next Flight refresh stopped: the source final TB is not balanced (${sourceFinalTotal.toFixed(2)}).`,

    );

  }



  const closingTransfer = calculateClosingTransfer(rolloverSourceTrialBalance);

  let updated = 0;

  let inserted = 0;



  for (const sourceLine of rolloverSourceTrialBalance) {

    const code = String(sourceLine.account_code || "")

      .trim()

      .toUpperCase();



    const priorYearBalance = roundMoney(getFinalBalance(sourceLine));

    const openingBalance = isStatementOfFinancialPositionLine(sourceLine)

      ? calculateCarriedBalance(sourceLine, closingTransfer)

      : 0;



    const existingTarget = code ? targetByCode.get(code) : null;



    if (existingTarget?.id) {

      const oldOpeningBalance = numberOrZero(

        existingTarget.opening_balance,

      );



      const openingMovement = isStatementOfFinancialPositionLine(

        sourceLine,

      )

        ? roundMoney(openingBalance - oldOpeningBalance)

        : 0;



      const updatePayload: AnyRow = {

        credit: priorYearBalance,

        prior_year_balance: priorYearBalance,

        opening_balance: openingBalance,

        updated_at: new Date().toISOString(),

      };



      /*

        Refresh only the opening portion of existing SFP accounts.

        Current-year journals, manual adjustments, reclassifications

        and newly captured movements remain untouched.

      */

      if (isRetainedIncomeLine(sourceLine)) {

        updatePayload.debit = openingBalance;

        updatePayload.source_balance = openingBalance;

        updatePayload.current_year_balance = openingBalance;

        updatePayload.current_balance = openingBalance;

        updatePayload.final_balance = roundMoney(

          openingBalance +

            numberOrZero(existingTarget.manual_adjustment) +

            numberOrZero(existingTarget.adjustments) +

            numberOrZero(existingTarget.reclassifications),

        );

      

        /*

          A synthetic rollover 810 line is created from a real TB row so required

          database fields are preserved. Never allow that template row's mapping

          metadata (for example "Current bank account") to survive on the 810 line.

        */

        updatePayload.mapping_category =

          sourceLine.mapping_category || "Retained income / accumulated loss";

        updatePayload.mapping_leaf_id = sourceLine.mapping_leaf_id || null;

        updatePayload.mapping_label =

          sourceLine.mapping_label || "Retained income / accumulated loss";

        updatePayload.mapping_statement =

          sourceLine.mapping_statement || "Statement of Financial Position";

        updatePayload.mapping_section = sourceLine.mapping_section || "Equity";

        updatePayload.mapping_path =

          sourceLine.mapping_path || "Equity > Retained income / accumulated loss";

        updatePayload.mapping_smart_rule = sourceLine.mapping_smart_rule || null;

        updatePayload.mapping_confidence = sourceLine.mapping_confidence || null;

        updatePayload.mapping_code = "810";

        updatePayload.lead_schedule_number = "810";

        updatePayload.lead_schedule_key = "retained-income";

        updatePayload.note_number = null;

        updatePayload.mapping_saved_at = new Date().toISOString();
} else if (openingMovement !== 0) {

        updatePayload.debit = roundMoney(

          numberOrZero(existingTarget.debit) + openingMovement,

        );



        updatePayload.source_balance = roundMoney(

          numberOrZero(existingTarget.source_balance) +

            openingMovement,

        );



        updatePayload.current_year_balance = roundMoney(

          numberOrZero(existingTarget.current_year_balance) +

            openingMovement,

        );



        updatePayload.current_balance = roundMoney(

          numberOrZero(existingTarget.current_balance) +

            openingMovement,

        );



        updatePayload.final_balance = roundMoney(

          numberOrZero(existingTarget.final_balance) +

            openingMovement,

        );

      }



      const { error } = await supabase

        .from("afs_trial_balance_lines")

        .update(updatePayload)

        .eq("id", existingTarget.id);



      if (error) throw error;

      updated += 1;

      continue;

    }



    const newLine = buildRolloverTrialBalanceLine(

      sourceLine,

      targetEngagementId,

      closingTransfer,

    );



    const { error } = await supabase

      .from("afs_trial_balance_lines")

      .insert(newLine);



    if (error) throw error;

    inserted += 1;

  }



  return {

    updated,

    inserted,

    closingTransfer,

  };

}





async function syncRolloverHistory(

  supabase: any,

  sourceEngagementId: string,

  targetEngagementId: string,

  organisationId: string,

  sourceFinancialYearEnd: string,

  sourceTrialBalance: AnyRow[],

) {

  /*

    TB History is part of the accounting engine. Print Studio uses it to

    reconstruct comparative cash-flow movements.



    A Next Flight therefore carries forward all older history and also stores

    the source engagement's FINAL TB as the newest historical snapshot.

  */

  const { data: sourceHistory, error: sourceHistoryError } = await supabase

    .from("afs_trial_balance_history")

    .select("*")

    .eq("engagement_id", sourceEngagementId)

    .order("financial_year_end", { ascending: true })

    .order("account_code", { ascending: true });



  if (sourceHistoryError) throw sourceHistoryError;



  const historyByKey = new Map<string, AnyRow>();



  for (const row of sourceHistory || []) {

    const financialYearEnd = String(row.financial_year_end || "").trim();

    const accountCode = String(row.account_code || "").trim();

    if (!financialYearEnd || !accountCode) continue;



    historyByKey.set(`${financialYearEnd}|${accountCode.toUpperCase()}`, {

      organisation_id: organisationId,

      engagement_id: targetEngagementId,

      source_engagement_id: row.source_engagement_id || sourceEngagementId,

      trial_balance_line_id: null,

      financial_year_end: financialYearEnd,

      account_code: accountCode,

      account_name: cleanText(row.account_name),

      closing_balance: roundMoney(row.closing_balance),

      mapping_code: cleanText(row.mapping_code),

      mapping_label: cleanText(row.mapping_label),

      mapping_statement: cleanText(row.mapping_statement),

      mapping_section: cleanText(row.mapping_section),

      mapping_path: cleanText(row.mapping_path),

      lead_schedule_number: cleanText(row.lead_schedule_number),

      lead_schedule_key: cleanText(row.lead_schedule_key),

      updated_at: new Date().toISOString(),

    });

  }



  /*

    The source engagement's PRIOR column is the opening comparative needed

    to calculate movements in the source year.



    Example for a 2025 Next Flight:

      source file = 2024

      source prior column = 2023

      source final/current column = 2024



    Cash-flow history therefore needs BOTH 2023 and 2024. The active 2025 TB

    already shows 2024 as its comparative, but that alone cannot calculate

    the 2024 working-capital movement. The historical engine needs 2023 -> 2024.

  */

  const sourcePriorFinancialYearEnd =

    calculatePreviousYearEnd(sourceFinancialYearEnd);



  for (const line of sourceTrialBalance) {

    const accountCode = String(line.account_code || "").trim();

    if (!accountCode) continue;



    const priorBalance = roundMoney(

      numberOrZero(

        line.prior_year_balance ??

          line.prior_balance ??

          line.comparative_balance ??

          line.credit,

      ),

    );



    historyByKey.set(

      `${sourcePriorFinancialYearEnd}|${accountCode.toUpperCase()}`,

      {

        organisation_id: organisationId,

        engagement_id: targetEngagementId,

        source_engagement_id: sourceEngagementId,

        trial_balance_line_id: null,

        financial_year_end: sourcePriorFinancialYearEnd,

        account_code: accountCode,

        account_name: cleanText(line.account_name),

        closing_balance: priorBalance,

        mapping_code: cleanText(line.mapping_code),

        mapping_label: cleanText(line.mapping_label),

        mapping_statement: cleanText(line.mapping_statement),

        mapping_section: cleanText(line.mapping_section),

        mapping_path: cleanText(line.mapping_path),

        lead_schedule_number: cleanText(line.lead_schedule_number),

        lead_schedule_key: cleanText(line.lead_schedule_key),

        updated_at: new Date().toISOString(),

      },

    );

  }



  /*

    The source engagement's own FINAL TB is the closing historical snapshot.

    Together with the prior snapshot above this gives the cash-flow engine the

    two consecutive years it requires.

  */

  for (const line of sourceTrialBalance) {

    const accountCode = String(line.account_code || "").trim();

    if (!accountCode) continue;



    historyByKey.set(

      `${sourceFinancialYearEnd}|${accountCode.toUpperCase()}`,

      {

        organisation_id: organisationId,

        engagement_id: targetEngagementId,

        source_engagement_id: sourceEngagementId,

        trial_balance_line_id: null,

        financial_year_end: sourceFinancialYearEnd,

        account_code: accountCode,

        account_name: cleanText(line.account_name),

        closing_balance: roundMoney(getFinalBalance(line)),

        mapping_code: cleanText(line.mapping_code),

        mapping_label: cleanText(line.mapping_label),

        mapping_statement: cleanText(line.mapping_statement),

        mapping_section: cleanText(line.mapping_section),

        mapping_path: cleanText(line.mapping_path),

        lead_schedule_number: cleanText(line.lead_schedule_number),

        lead_schedule_key: cleanText(line.lead_schedule_key),

        updated_at: new Date().toISOString(),

      },

    );

  }



  const rows = Array.from(historyByKey.values());



  const { error: deleteError } = await supabase

    .from("afs_trial_balance_history")

    .delete()

    .eq("engagement_id", targetEngagementId)

    .lte("financial_year_end", sourceFinancialYearEnd);



  if (deleteError) throw deleteError;



  if (rows.length > 0) {

    const { error: insertError } = await supabase

      .from("afs_trial_balance_history")

      .insert(rows);



    if (insertError) throw insertError;

  }



  return rows.length;

}



async function createNewRollover(

  supabase: any,

  sourceEngagement: AnyRow,

  sourceEngagementId: string,

  nextFinancialYearEnd: string,

  sourceFingerprint: string,

  fileType: string,

) {

  let newEngagementId: string | null = null;



  try {

    const organisationId = String(sourceEngagement.organisation_id || "").trim();



    if (!organisationId) {

      throw new Error("The source engagement is not linked to a practice.");

    }



    const methodology = await buildMethodologySnapshot(

      supabase,

      organisationId,

    );



    const { data: newEngagement, error: insertEngagementError } =

      await supabase

        .from("afs_engagements")

        .insert(

          buildNewEngagement(

            sourceEngagement,

            nextFinancialYearEnd,

            fileType,

          ),

        )

        .select("*")

        .single();



    if (insertEngagementError || !newEngagement) {

      throw new Error(

        insertEngagementError?.message ||

          "Failed to create the new AFS engagement.",

      );

    }



    newEngagementId = newEngagement.id;



    const { data: trackedEngagement, error: trackingError } = await supabase

      .from("afs_engagements")

      .update({

        rollover_source_engagement_id: sourceEngagementId,

        rollover_source_fingerprint: sourceFingerprint,

        rollover_source_snapshot_at: new Date().toISOString(),

        afs_methodology_version: methodology.version,

        afs_methodology_snapshot: methodology.snapshot,

        afs_methodology_locked_at: methodology.lockedAt,

        updated_at: new Date().toISOString(),

      })

      .eq("id", newEngagementId)

      .select("*")

      .single();



    if (trackingError) throw trackingError;



    const [

      setupResult,

      peopleResult,

      trialBalanceResult,

      printStudioResult,

    ] = await Promise.all([

      supabase

        .from("afs_client_setup")

        .select("*")

        .eq("engagement_id", sourceEngagementId)

        .maybeSingle(),



      supabase

        .from("afs_client_people")

        .select("*")

        .eq("engagement_id", sourceEngagementId)

        .order("created_at", { ascending: true }),



      supabase

        .from("afs_trial_balance_lines")

        .select("*")

        .eq("engagement_id", sourceEngagementId)

        .order("account_code", { ascending: true }),



      supabase

        .from("afs_print_studio_settings")

        .select("*")

        .eq("engagement_id", sourceEngagementId)

        .maybeSingle(),

    ]);



    if (setupResult.error) throw setupResult.error;

    if (peopleResult.error) throw peopleResult.error;

    if (trialBalanceResult.error) throw trialBalanceResult.error;

    if (printStudioResult.error) throw printStudioResult.error;



    if (setupResult.data) {

      const sourceSetup = stripSystemFields(setupResult.data);



      const setupInsert = {

        ...sourceSetup,

        engagement_id: newEngagementId,

        signature_date: null,

        afs_approval_date: null,

        publish_date: null,

        current_period_heading: yearHeading(nextFinancialYearEnd),

        prior_period_heading: yearHeading(

          sourceEngagement.financial_year_end,

        ),

        updated_at: new Date().toISOString(),

      };



      const { error } = await supabase

        .from("afs_client_setup")

        .insert(setupInsert);



      if (error) throw error;

    }



    const sourcePeople = peopleResult.data || [];



    if (sourcePeople.length > 0) {

      const peopleInsert = sourcePeople.map((person: AnyRow) => ({

        ...stripSystemFields(person),

        engagement_id: newEngagementId,

      }));



      const { error } = await supabase

        .from("afs_client_people")

        .insert(peopleInsert);



      if (error) throw error;

    }



    const sourceTrialBalance = trialBalanceResult.data || [];







    const rolloverSourceTrialBalance = ensureRolloverRetainedIncomeLine(





      sourceTrialBalance,





      sourceEngagement.entity_type,





    );







    const closingTransfer = calculateClosingTransfer(





      rolloverSourceTrialBalance,





    );



    if (sourceTrialBalance.length > 0) {

      const sourceFinalTotal = roundMoney(

        rolloverSourceTrialBalance.reduce(

          (sum: number, line: AnyRow) => sum + getFinalBalance(line),

          0,

        ),

      );



      if (Math.abs(sourceFinalTotal) > 0.01) {

        throw new Error(

          `Next Flight stopped: the source final TB is not balanced (${sourceFinalTotal.toFixed(2)}).`,

        );

      }



      const trialBalanceInsert = rolloverSourceTrialBalance.map((line: AnyRow) =>

        buildRolloverTrialBalanceLine(

          line,

          newEngagementId as string,

          closingTransfer,

        ),

      );



      const rolledCurrentTotal = roundMoney(

        trialBalanceInsert.reduce(

          (sum: number, line: AnyRow) =>

            sum + numberOrZero(line.current_year_balance),

          0,

        ),

      );



      const rolledPriorTotal = roundMoney(

        trialBalanceInsert.reduce(

          (sum: number, line: AnyRow) =>

            sum + numberOrZero(line.prior_year_balance),

          0,

        ),

      );



      if (

        Math.abs(rolledCurrentTotal) > 0.01 ||

        Math.abs(rolledPriorTotal) > 0.01

      ) {

        throw new Error(

          `Next Flight stopped: rollover TB did not balance. ` +

            `Current ${rolledCurrentTotal.toFixed(2)}; prior ${rolledPriorTotal.toFixed(2)}.`,

        );

      }



      const { error } = await supabase

        .from("afs_trial_balance_lines")

        .insert(trialBalanceInsert);



      if (error) throw error;

    }



    const historyRowsCopied = await syncRolloverHistory(

      supabase,

      sourceEngagementId,

      newEngagementId as string,

      organisationId,

      String(sourceEngagement.financial_year_end || ""),

      sourceTrialBalance,

    );



    if (printStudioResult.data || isManagementAccounts(fileType)) {

      const sourceSettings = printStudioResult.data || {};

      const reportOptions = isManagementAccounts(fileType)
        ? managementAccountsPackOptions(sourceSettings.report_options || {}, {
            hideComparatives: false,
          })
        : sourceSettings.report_options || {};



      const settingsInsert = {

        engagement_id: newEngagementId,

        report_options: reportOptions,

        directors_report_texts:

          sourceSettings.directors_report_texts || {},

        accounting_policy_texts:

          sourceSettings.accounting_policy_texts || {},

        note_texts: sourceSettings.note_texts || {},

        /*

          A new Next Flight must start with no fabricated equity movements.

          These values are explicit rather than relying on legacy/default

          Print Studio state.

        */

        statement_overrides: {

          scePriorOtherMovements: 0,

          sceCurrentOtherMovements: 0,

          sceOtherMovements: 0,

        },

        structured_notes_state: {},

        created_at: new Date().toISOString(),

        updated_at: new Date().toISOString(),

      };



      const { error } = await supabase

        .from("afs_print_studio_settings")

        .insert(settingsInsert);



      if (error) throw error;

    }



    return {

      engagement: trackedEngagement || newEngagement,

      copied: {

        clientSetup: Boolean(setupResult.data),

        people: sourcePeople.length,

        trialBalanceLines: sourceTrialBalance.length,

        trialBalanceHistoryRows: historyRowsCopied,

        printStudioSettings: Boolean(printStudioResult.data) || isManagementAccounts(fileType),

        closingTransfer,

      },

    };

  } catch (error) {

    if (newEngagementId) {

      await supabase

        .from("afs_engagements")

        .delete()

        .eq("id", newEngagementId);

    }



    throw error;

  }

}



export async function POST(

  request: NextRequest,

  context: RouteContext,

) {

  try {

    const supabase = getSupabaseServer();

    const { id: sourceEngagementId } = await context.params;



    if (!sourceEngagementId) {

      return NextResponse.json(

        { error: "Missing source engagement id." },

        { status: 400 },

      );

    }



    let body: AnyRow = {};



    try {

      body = await request.json();

    } catch {

      body = {};

    }



    const { data: sourceEngagement, error: engagementError } =

      await supabase

        .from("afs_engagements")

        .select("*")

        .eq("id", sourceEngagementId)

        .single();



    if (engagementError || !sourceEngagement) {

      throw new Error(

        engagementError?.message ||

          "The source AFS engagement could not be found.",

      );

    }



    const sourceStatus = String(sourceEngagement.status || "")

      .trim()

      .toLowerCase();



    const rolloverAllowed =

      sourceStatus === "final" ||

      sourceStatus === "ready for review";



    if (!rolloverAllowed) {

      return NextResponse.json(

        {

          success: false,

          error:

            "Next Flight becomes available once the current flight is Ready for Review or Final.",

        },

        { status: 400 },

      );

    }



    const nextFinancialYearEnd =

      cleanText(body.financialYearEnd) ||

      calculateNextYearEnd(sourceEngagement.financial_year_end);

    const fileType = normaliseEngagementFileType(body.fileType);



    const { data: existingEngagement, error: duplicateError } =

      await supabase

        .from("afs_engagements")

        .select("*")

        .eq("organisation_id", sourceEngagement.organisation_id)

        .eq("client_name", sourceEngagement.client_name)

        .eq("financial_year_end", nextFinancialYearEnd)

        .maybeSingle();



    if (duplicateError) throw duplicateError;



    const { data: sourceTrialBalance, error: sourceTbError } =

      await supabase

        .from("afs_trial_balance_lines")

        .select("*")

        .eq("engagement_id", sourceEngagementId)

        .order("account_code", { ascending: true });



    if (sourceTbError) throw sourceTbError;



    const sourceFingerprint = trialBalanceFingerprint(

      sourceTrialBalance || [],

    );



    if (existingEngagement?.id) {

      const refreshResult = await refreshExistingTrialBalance(

        supabase,

        sourceTrialBalance || [],

        existingEngagement.id,

        sourceEngagement.entity_type,

      );



      const refreshedHistoryRows = await syncRolloverHistory(

        supabase,

        sourceEngagementId,

        existingEngagement.id,

        String(sourceEngagement.organisation_id || ""),

        String(sourceEngagement.financial_year_end || ""),

        sourceTrialBalance || [],

      );



      const engagementUpdate: AnyRow = {

        rollover_source_engagement_id: sourceEngagementId,

        rollover_source_fingerprint: sourceFingerprint,

        rollover_source_snapshot_at: new Date().toISOString(),

        file_type: fileType,

        updated_at: new Date().toISOString(),

      };



      if (

        String(existingEngagement.status || "")

          .trim()

          .toLowerCase() === "final"

      ) {

        engagementUpdate.status = "Reopened";

      }



      const { data: refreshedEngagement, error: refreshError } =

        await supabase

          .from("afs_engagements")

          .update(engagementUpdate)

          .eq("id", existingEngagement.id)

          .select("*")

          .single();



      if (refreshError) throw refreshError;

      if (isManagementAccounts(fileType)) {
        const { data: printSettings, error: printSettingsError } = await supabase
          .from("afs_print_studio_settings")
          .select("id, report_options")
          .eq("engagement_id", existingEngagement.id)
          .maybeSingle();

        if (printSettingsError) throw printSettingsError;

        const reportOptions = managementAccountsPackOptions(
          printSettings?.report_options || {},
          { hideComparatives: false },
        );

        if (printSettings?.id) {
          const { error: settingsUpdateError } = await supabase
            .from("afs_print_studio_settings")
            .update({
              report_options: reportOptions,
              updated_at: new Date().toISOString(),
            })
            .eq("id", printSettings.id);

          if (settingsUpdateError) throw settingsUpdateError;
        } else {
          const { error: settingsInsertError } = await supabase
            .from("afs_print_studio_settings")
            .insert({
              engagement_id: existingEngagement.id,
              report_options: reportOptions,
              directors_report_texts: {},
              accounting_policy_texts: {},
              note_texts: {},
              statement_overrides: {},
              structured_notes_state: {},
            });

          if (settingsInsertError) throw settingsInsertError;
        }
      }



      return NextResponse.json({

        success: true,

        refreshed: true,

        created: false,

        message:

          "Existing Next Flight engagement refreshed successfully.",

        sourceEngagementId,

        engagement: refreshedEngagement,

        nextFinancialYearEnd,

        refresh: {

          ...refreshResult,

          trialBalanceHistoryRows: refreshedHistoryRows,

        },

      });

    }



    const createdResult = await createNewRollover(

      supabase,

      sourceEngagement,

      sourceEngagementId,

      nextFinancialYearEnd,

      sourceFingerprint,

      fileType,

    );



    return NextResponse.json({

      success: true,

      refreshed: false,

      created: true,

      message: "Next Flight engagement created successfully.",

      sourceEngagementId,

      engagement: createdResult.engagement,

      nextFinancialYearEnd,

      copied: createdResult.copied,

    });

  } catch (error: any) {

    console.error("NEXT FLIGHT ROLLOVER ERROR:", error);



    return NextResponse.json(

      {

        success: false,

        error:

          error?.message ||

          "Next Flight rollover failed.",

      },

      { status: 500 },

    );

  }

}