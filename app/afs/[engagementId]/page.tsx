"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import ClientSetupPanel from "./ClientSetupPanel";
import TrialBalancePanel from "./TrialBalancePanel";
import MappingPanelNew from "./MappingPanel";
import LeadSchedulesPanel from "./LeadSchedulesPanel";
import type { LeadScheduleKey } from "./afsLeadScheduleCatalog";
import AdjustingJournalsPanel from "./AdjustingJournalsPanel";
import FinancialStatementsPanel from "./FinancialStatementsPanel";
import TaxCalculatorPanel from "./TaxCalculatorPanel";
import YearEndDocumentsPanel from "./YearEndDocumentsPanel";
import SubordinationAgreementEditor from "./components/SubordinationAgreementEditor";
import AfsSectionSignoffBar from "./components/AfsSectionSignoffBar";
import AfsReviewPointsPanel from "./components/AfsReviewPointsPanel";
import AfsFlightSettingsPanel from "./components/AfsFlightSettingsPanel";
import AfsFlightControlOverview from "./components/AfsFlightControlOverview";
import { isManagementAccounts } from "../engagementFileType";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

type SubordinationSelection = {
  id?: string;
  trial_balance_line_id?: string | null;
  account_code?: string | null;
  account_name?: string | null;
  creditor_name?: string | null;
  relationship?: string | null;
  balance_current?: number | null;
  balance_prior?: number | null;
  include_in_agreement?: boolean;
  interest_terms?: string | null;
  repayment_terms?: string | null;
  security_terms?: string | null;
  subordination_terms?: string | null;
  company_signatory_person_id?: string | null;
  company_signatory_name?: string | null;
  company_signatory_capacity?: string | null;
  agreement_status?: string | null;
};

type AFSEngagement = {
  id: string;
  client_name: string;
  entity_type: string | null;
  financial_year_end: string;
  status: string;
  prepared_by: string | null;
  reviewed_by: string | null;
  notes: string | null;
  file_type?: string | null;
  rollover_source_engagement_id?: string | null;
};

type TrialBalanceLine = {
  id?: string;
  account_code: string | null;
  account_name: string;
  description?: string | null;
  account_type: string | null;
  debit: number;
  credit: number;
  opening_balance?: number | null;
  current_year_balance?: number | null;
  prior_year_balance?: number | null;
  import_basis?: string | null;
  amount_layout?: string | null;
  mapping_category: string | null;
  note_number: string | null;
  mapping_leaf_id?: string | null;
  mapping_label?: string | null;
  mapping_statement?: string | null;
  mapping_section?: string | null;
  mapping_path?: string | null;
  mapping_smart_rule?: string | null;
  mapping_confidence?: string | null;
  mapping_code?: string | null;
  lead_schedule_number?: string | null;
  lead_schedule_key?: string | null;
};


type ClientSetupData = Record<string, any> & {
  registered_name?: string | null;
  registration_number?: string | null;
  entity_type?: string | null;
  financial_year_end?: string | null;
  trading_name?: string | null;
  country?: string | null;
  currency?: string | null;
  currency_symbol?: string | null;
  legal_framework?: string | null;
  nature_of_business?: string | null;
  basis_of_preparation?: string | null;
  type_of_engagement?: string | null;
  report_required?: string | null;
  practitioner_name?: string | null;
  practitioner_designation?: string | null;
  practice_name?: string | null;
  place_of_signature?: string | null;
  current_period_heading?: string | null;
  prior_period_heading?: string | null;
};

type ClientPerson = Record<string, any> & {
  id: string;
  person_type: string;
  full_name: string;
};

type SectionKey =
  | "flight-settings"
  | "client-setup"
  | "trial-balance"
  | "mapping"
  | "lead-schedules"
  | "adjusting-journals"
  | "tax-calculator"
  | "financial-statements"
  | "minutes"
  | "compilation-report"
  | "xbrl"
  | "finalisation"
  | "export-print"
  | "review";

type LeadScheduleItem = {
  key: LeadScheduleKey;
  number: string;
  title: string;
};

type LeadScheduleGroup = {
  key: string;
  number: string;
  title: string;
  schedules: LeadScheduleItem[];
};

type LeadScheduleStatement = {
  key: string;
  title: string;
  groups: LeadScheduleGroup[];
};

type LeadScheduleSubPage =
  | "lead-schedule"
  | "supporting-working-paper"
  | "review-notes";

const sections: { key: SectionKey; number: string; title: string; description: string }[] = [
  {
    key: "review",
    number: "01",
    title: "Flight Control",
    description: "Preparation, review points, sign-offs and file readiness.",
  },
  {
    key: "client-setup",
    number: "02",
    title: "Client Setup",
    description: "Entity details, year end and engagement information.",
  },
  {
    key: "trial-balance",
    number: "03",
    title: "Trial Balance",
    description: "Import and review the trial balance.",
  },
  {
    key: "adjusting-journals",
    number: "04",
    title: "Adjusting Journals",
    description: "Post AFS adjusting journals and review journal effects.",
  },
  {
    key: "mapping",
    number: "05",
    title: "Mapping",
    description: "Map accounts to AFS sections and notes.",
  },
  {
    key: "lead-schedules",
    number: "06",
    title: "Lead Schedules",
    description: "Prepare lead schedules and linked working papers.",
  },
  {
    key: "tax-calculator",
    number: "07",
    title: "Tax Calculator",
    description: "Prepare the current tax computation and select the applicable tax regime.",
  },
  {
    key: "financial-statements",
    number: "08",
    title: "Financial Statements",
    description: "AFS report, compilation report, tax computation and statement output.",
  },
  {
    key: "minutes",
    number: "09",
    title: "Year-end Documents",
    description: "AFS approval documents, minutes, loan certificates and supporting resolutions.",
  },
  {
    key: "export-print",
    number: "10",
    title: "Working File Pack",
    description: "Print or export the final TB, journals and working-paper schedules.",
  },
  {
    key: "finalisation",
    number: "11",
    title: "Finalisation",
    description: "Final checks, sign-off and lock file.",
  },
];

const leadScheduleStatements: LeadScheduleStatement[] = [
  {
    key: "sfp",
    title: "SFP",
    groups: [
      {
        key: "sfp-non-current-assets",
        number: "300",
        title: "Non-current assets",
        schedules: [
          { key: "ppe", number: "305", title: "Property, plant and equipment" },
          { key: "right-of-use-assets", number: "306", title: "Right-of-use assets" },
          { key: "investment-property", number: "310", title: "Investment property" },
          { key: "intangibles", number: "320", title: "Intangible assets" },
          { key: "goodwill", number: "321", title: "Goodwill" },
          { key: "investments-subsidiaries", number: "326", title: "Investments in subsidiaries" },
          { key: "investments-associates", number: "327", title: "Investments in associates" },
          { key: "investments-joint-ventures", number: "328", title: "Investments in joint ventures" },
          { key: "loans-receivable", number: "340", title: "Long-term loans receivable" },
          { key: "deferred-tax-asset", number: "395", title: "Deferred tax asset" },
          { key: "other-non-current-assets", number: "390", title: "Other non-current assets" },
        ],
      },
      {
        key: "sfp-current-assets",
        number: "400",
        title: "Current assets",
        schedules: [
          { key: "inventory", number: "405", title: "Inventories" },
          { key: "cash", number: "420", title: "Cash and cash equivalents" },
          { key: "receivables", number: "430", title: "Trade and other receivables" },
          { key: "construction-contracts-receivable", number: "432", title: "Construction contracts and receivables" },
          { key: "directors-employee-loans", number: "449", title: "Loans to directors, managers and employees" },
          { key: "tax-controls", number: "490", title: "Tax / VAT / PAYE controls" },
          { key: "current-tax-receivable", number: "495", title: "Current tax receivable" },
          { key: "assets-held-for-sale", number: "499", title: "Assets held for sale" },
        ],
      },
      {
        key: "sfp-equity",
        number: "800",
        title: "Equity",
        schedules: [
          { key: "share-capital", number: "805", title: "Share capital / contributions" },
          { key: "retained-income", number: "810", title: "Retained income" },
          { key: "reserves", number: "820", title: "Reserves" },
        ],
      },
      {
        key: "sfp-non-current-liabilities",
        number: "500",
        title: "Non-current liabilities",
        schedules: [
          { key: "provisions", number: "515", title: "Long-term provisions" },
          { key: "deferred-income", number: "531", title: "Deferred income" },
          { key: "loans-group-companies-payable", number: "547", title: "Loans from group companies" },
          { key: "loans-stakeholders-payable", number: "548", title: "Loans from shareholders / directors / members" },
          { key: "financial-liabilities", number: "550", title: "Financial liabilities" },
          { key: "borrowings", number: "551", title: "Borrowings" },
          { key: "lease-liabilities", number: "555", title: "Lease liabilities" },
          { key: "other-non-current-liabilities", number: "590", title: "Other non-current liabilities" },
          { key: "deferred-tax-liability", number: "595", title: "Deferred tax liability" },
        ],
      },
      {
        key: "sfp-current-liabilities",
        number: "600",
        title: "Current liabilities",
        schedules: [
          { key: "bank-overdraft", number: "620", title: "Bank overdraft and credit facilities" },
          { key: "payables", number: "630", title: "Trade and other payables" },
          { key: "provisions", number: "660", title: "Current provisions" },
          { key: "dividend-payable", number: "688", title: "Dividend payable" },
          { key: "tax-controls", number: "690", title: "Tax and statutory payables" },
          { key: "current-tax-payable", number: "695", title: "Current tax payable" },
          { key: "liabilities-held-for-sale", number: "699", title: "Liabilities held for sale" },
        ],
      },
    ],
  },
  {
    key: "pl",
    title: "SOCI",
    groups: [
      {
        key: "pl-revenue-income",
        number: "700",
        title: "Revenue and income",
        schedules: [
          { key: "revenue", number: "700", title: "Revenue" },
          { key: "operating-income", number: "730", title: "Other operating income" },
          { key: "investment-income", number: "770", title: "Investment income" },
          { key: "non-operating-income", number: "785", title: "Non-operating income" },
        ],
      },
      {
        key: "pl-expenses",
        number: "720",
        title: "Expenses",
        schedules: [
          { key: "cost-of-sales", number: "720", title: "Cost of sales" },
          { key: "operating-expenses", number: "750", title: "Operating expenses" },
          { key: "non-operating-expenses", number: "781", title: "Non-operating expenses" },
        ],
      },
      {
        key: "pl-finance-tax",
        number: "775",
        title: "Finance and taxation",
        schedules: [
          { key: "finance-costs", number: "775", title: "Finance costs" },
          { key: "taxation", number: "795", title: "Taxation" },
        ],
      },
      {
        key: "pl-other-performance",
        number: "780",
        title: "Other performance",
        schedules: [
          { key: "non-operating-gains-losses", number: "780", title: "Non-operating gains / losses" },
          { key: "other-comprehensive-income", number: "797", title: "Other comprehensive income" },
          { key: "discontinued-operations", number: "799", title: "Discontinued operations" },
        ],
      },
    ],
  },
  {
    key: "other",
    title: "Other",
    groups: [
      {
        key: "other-disclosures",
        number: "850",
        title: "Other disclosures",
        schedules: [
          { key: "related-parties", number: "850", title: "Related parties" },
          { key: "commitments-contingencies", number: "857", title: "Commitments and contingencies" },
          { key: "cash-flow", number: "880", title: "Statement of cash flows" },
          { key: "other-disclosures", number: "891", title: "Other disclosures" },
        ],
      },
    ],
  },
];

function formatSectionTitle(section: { number: string; title: string }) {
  return `${section.number} · ${section.title}`;
}

export default function AFSEngagementPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const engagementId = String(params.engagementId || "");
  const isAfsPdfMode = searchParams.get("afsPdf") === "1";

  const [loading, setLoading] = useState(true);

  const [savingFinalisation, setSavingFinalisation] = useState(false);
  const [finalisationReadiness, setFinalisationReadiness] = useState<any>(null);
  const [loadingFinalisationReadiness, setLoadingFinalisationReadiness] = useState(false);
const [reopenReason, setReopenReason] = useState("");

  const [subordinationSelections, setSubordinationSelections] = useState<
    Record<string, SubordinationSelection>
  >({});
  const [savingSubordinationId, setSavingSubordinationId] = useState<string | null>(
    null
  );
  const [engagement, setEngagement] = useState<AFSEngagement | null>(null);
  const [clientSetup, setClientSetup] = useState<ClientSetupData | null>(null);
  const [clientPeople, setClientPeople] = useState<ClientPerson[]>([]);
  const [trialBalanceLines, setTrialBalanceLines] = useState<TrialBalanceLine[]>([]);
  const [activeSection, setActiveSection] = useState<SectionKey>(() => searchParams.has("qbo") || searchParams.get("section") === "trial-balance" ? "trial-balance" : "review");
  const [activeLeadSchedule, setActiveLeadSchedule] = useState<LeadScheduleKey | null>(null);
  const [activeLeadSubPage, setActiveLeadSubPage] =
    useState<LeadScheduleSubPage>("lead-schedule");
  const [openLeadStatements, setOpenLeadStatements] = useState<Record<string, boolean>>({});
  const [openLeadGroups, setOpenLeadGroups] = useState<Record<string, boolean>>({});


  async function loadSubordinationSelections() {
    if (!engagement?.id) return;

    try {
      const res = await fetch(
        `/api/afs/engagements/${engagement.id}/subordination-selections`,
        { cache: "no-store" }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load subordination selections.");
      }

      const next: Record<string, SubordinationSelection> = {};

      (data.selections || []).forEach((selection: SubordinationSelection) => {
        const key = String(
          selection.trial_balance_line_id ||
            selection.account_code ||
            selection.account_name ||
            selection.id ||
            ""
        );

        if (key) {
          next[key] = selection;
        }
      });

      setSubordinationSelections(next);
    } catch (error) {
      console.error("SUBORDINATION SELECTION LOAD ERROR:", error);
    }
  }

  function updateSubordinationSelection(
    key: string,
    patch: Partial<SubordinationSelection>
  ) {
    if (
      ["final", "archived"].includes(
        String(engagement?.status || "")
          .trim()
          .toLowerCase()
      )
    ) {
      return;
    }

    setSubordinationSelections((current) => ({
      ...current,
      [key]: {
        ...(current[key] || {}),
        ...patch,
      },
    }));
  }

  async function saveSubordinationSelection(line: any, index: number) {
    if (!engagement?.id) return;

    if (
      ["final", "archived"].includes(
        String(engagement.status || "")
          .trim()
          .toLowerCase()
      )
    ) {
      alert(
        String(engagement.status || "").trim().toLowerCase() === "archived"
          ? "This flight is Archived and permanently read only."
          : "This flight is Final and cannot be changed. Reopen it before making changes."
      );
      return;
    }

    const key = subordinationLineId(line, index);
    const current = subordinationSelections[key] || {};

    setSavingSubordinationId(key);

    try {
      const payload = {
        trialBalanceLineId: line.id || line.trial_balance_line_id || null,
        accountCode: subordinationAccountCode(line),
        accountName: subordinationAccountName(line),
        creditorName:
          current.creditor_name || subordinationAccountName(line) || null,
        relationship:
          current.relationship || "Shareholder / director / member loan",
        balanceCurrent: subordinationCurrentBalance(line),
        balancePrior: subordinationPriorBalance(line),
        includeInAgreement: Boolean(current.include_in_agreement),
        interestTerms: current.interest_terms || "",
        repaymentTerms: current.repayment_terms || "",
        securityTerms: current.security_terms || "",
        subordinationTerms: current.subordination_terms || "",
        companySignatoryPersonId:
          current.company_signatory_person_id || null,
        companySignatoryName:
          current.company_signatory_name || null,
        companySignatoryCapacity:
          current.company_signatory_capacity || null,
        agreementStatus: current.agreement_status || "Draft",
      };

      const res = await fetch(
        `/api/afs/engagements/${engagement.id}/subordination-selections`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save subordination selection.");
      }

      setSubordinationSelections((currentSelections) => ({
        ...currentSelections,
        [key]: data.selection || currentSelections[key],
      }));
    } catch (error: any) {
      alert(error?.message || "Failed to save subordination selection.");
    } finally {
      setSavingSubordinationId(null);
    }
  }

  async function loadEngagement() {
    setLoading(true);

    try {
      const res = await fetch(`/api/afs/engagements/${engagementId}`, {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load AFS engagement.");
      }

      setEngagement(data.engagement);
      setTrialBalanceLines(data.trialBalanceLines || []);

      const setupRes = await fetch(
        `/api/afs/engagements/${engagementId}/client-setup`,
        { cache: "no-store" }
      );

      const setupData = await setupRes.json();

      if (setupRes.ok) {
        setClientSetup(setupData.setup || null);
        setClientPeople(setupData.people || []);

        if (setupData.engagement) {
          setEngagement(setupData.engagement);
        }
      }
    } catch (error: any) {
      alert(error.message || "Failed to load AFS engagement.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (engagementId) {
      loadEngagement();
    }
  }, [engagementId]);

  useEffect(() => {
    if (isAfsPdfMode) {
      window.open(`/afs/${String(engagementId)}/print-studio`, "_blank", "noopener,noreferrer");
    }
  }, [isAfsPdfMode]);

  function toggleLeadStatement(statementKey: string) {
    setOpenLeadStatements((current) => ({
      ...current,
      [statementKey]: !current[statementKey],
    }));
  }

  function toggleLeadGroup(groupKey: string) {
    setOpenLeadGroups((current) => ({
      ...current,
      [groupKey]: !current[groupKey],
    }));
  }

  function openSection(sectionKey: SectionKey) {
    if (sectionKey === "flight-settings") sectionKey = "review";
    if (sectionKey === "financial-statements") {
      window.open(
        `/afs/${String(engagementId)}/print-studio`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    setActiveSection(sectionKey);

    if (sectionKey === "lead-schedules") {
      setActiveLeadSchedule(null);
      setActiveLeadSubPage("lead-schedule");
    }
  }

  function openLeadSchedule(scheduleKey: LeadScheduleKey, subPage: LeadScheduleSubPage) {
    setActiveSection("lead-schedules");
    setActiveLeadSchedule(scheduleKey);
    setActiveLeadSubPage(subPage);
  }

  async function finalisationAuthHeaders(): Promise<Record<string, string>> {
    if (!supabase) return {};

    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token || "";

    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async function loadFinalisationReadiness() {
    if (!engagement?.id) return;

    setLoadingFinalisationReadiness(true);

    try {
      const response = await fetch(
        `/api/afs/engagements/${engagement.id}/flight-control`,
        {
          cache: "no-store",
          headers: await finalisationAuthHeaders(),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load finalisation readiness.");
      }

      setFinalisationReadiness(data);
    } catch (error: any) {
      setFinalisationReadiness({
        summary: { readyForFinalisation: false },
        error: error?.message || "Could not load finalisation readiness.",
      });
    } finally {
      setLoadingFinalisationReadiness(false);
    }
  }

  async function signOffFlight() {
  if (!engagement?.id) return;

  const confirmed = confirm(
    `Sign off the AFS flight for ${displayClientName}?\n\nThis will mark the engagement as Final.`
  );

  if (!confirmed) return;

  setSavingFinalisation(true);

  try {
    const response = await fetch(
      `/api/afs/engagements/${engagement.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "sign-off",
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      if (data.code === "AFS_NOT_READY_FOR_FINALISATION") {
        const blockers = Array.isArray(data.blockers) ? data.blockers : [];
        const blockerText = blockers.length
          ? `\n\n${blockers.map((item: string) => `• ${item}`).join("\n")}`
          : "";

        throw new Error(
          `${data.error || "This AFS flight is not ready for finalisation."}${blockerText}`,
        );
      }

      throw new Error(data.error || "Failed to sign off the flight.");
    }

    setEngagement(data.engagement);
    alert("Flight signed off successfully.");
  } catch (error: any) {
    alert(error.message || "Failed to sign off the flight.");
  } finally {
    setSavingFinalisation(false);
  }
}

async function reopenFlight() {
  if (!engagement?.id) return;

  const reason = reopenReason.trim();

  if (!reason) {
    alert("Please enter a reason for reopening the flight.");
    return;
  }

  const confirmed = confirm(
    `Reopen the signed-off AFS flight for ${displayClientName}?`
  );

  if (!confirmed) return;

  setSavingFinalisation(true);

  try {
    const response = await fetch(
      `/api/afs/engagements/${engagement.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "reopen",
          reason,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to reopen the flight.");
    }

    setEngagement(data.engagement);
    setReopenReason("");
    alert("Flight reopened successfully.");
  } catch (error: any) {
    alert(error.message || "Failed to reopen the flight.");
  } finally {
    setSavingFinalisation(false);
  }
}

  function handleClientSetupSaved(payload: {
    setup: any;
    engagement?: {
      id?: string;
      client_name?: string | null;
      entity_type?: string | null;
      financial_year_end?: string | null;
      status?: string | null;
      prepared_by?: string | null;
      reviewed_by?: string | null;
      notes?: string | null;
    } | null;
    people?: any[];
  }) {
    setClientSetup(payload.setup || null);

    if (payload.people) {
      setClientPeople(payload.people);
    }

    if (payload.engagement) {
      setEngagement((current) => {
        if (!current) return current;

        return {
          ...current,
          client_name:
            payload.engagement?.client_name || current.client_name || "",
          entity_type:
            payload.engagement?.entity_type || current.entity_type || null,
          financial_year_end:
            payload.engagement?.financial_year_end ||
            current.financial_year_end ||
            "",
          status: payload.engagement?.status || current.status || "Draft",
          prepared_by:
            payload.engagement?.prepared_by || current.prepared_by || null,
          reviewed_by:
            payload.engagement?.reviewed_by || current.reviewed_by || null,
          notes: payload.engagement?.notes || current.notes || null,
        };
      });
    }
  }

 useEffect(() => {
    loadSubordinationSelections();
  }, [engagement?.id]);

  useEffect(() => {
    if (activeSection !== "finalisation" || !engagement?.id) return;
    void loadFinalisationReadiness();
  }, [activeSection, engagement?.id, engagement?.status]);

  if (loading) {
    return <main style={styles.page}>Loading AFS engagement...</main>;
  }

  if (!engagement) {
    return (
      <main style={styles.page}>
        <button style={styles.secondaryButton} onClick={() => router.push("/afs")}>
          ← Back to AFS
        </button>
        <p>AFS engagement not found.</p>
      </main>
    );
  }

  const selectedSection = sections.find((section) => section.key === activeSection);
  const displayClientName = clientSetup?.registered_name || engagement.client_name;
  const displayEntityType = clientSetup?.entity_type || engagement.entity_type || "Company";
  const displayYearEnd = engagement.financial_year_end;
  const isMappingMode = activeSection === "mapping";

  const engagementStatus = String(engagement.status || "")
    .trim()
    .toLowerCase();

  const isFinalEngagement = engagementStatus === "final";
  const isArchivedEngagement = engagementStatus === "archived";

  const finalisationSummary = finalisationReadiness?.summary || null;
  const isReadyForFinalisation = Boolean(
    finalisationSummary?.readyForFinalisation,
  );

  const finalisationBlockingSections = Array.isArray(
    finalisationReadiness?.sections,
  )
    ? finalisationReadiness.sections.filter(
        (section: any) =>
          section?.applicability === "required" && !section?.complete,
      )
    : [];

  const finalisationOpenReviewPoints = Number(
    finalisationSummary?.openReviewPoints || 0,
  );

  const isLockedWorkingSection =
    (isArchivedEngagement &&
      activeSection !== "export-print" &&
      activeSection !== "financial-statements") ||
    (isFinalEngagement &&
      activeSection !== "finalisation" &&
      activeSection !== "export-print" &&
      activeSection !== "review" &&
      activeSection !== "financial-statements");

  function blockLockedInteraction(event: any) {
    if (!isLockedWorkingSection) return;

    event.preventDefault();
    event.stopPropagation();
  }

  const financialStatementQuickButtons = [
    { label: "Index", targetId: "afs-index" },
    { label: "Cover page", targetId: "afs-cover" },
    { label: "General information", targetId: "afs-general-info" },
    { label: "Directors' responsibilities", targetId: "afs-directors-responsibilities" },
    { label: "Directors' report", targetId: "afs-directors-report" },
    { label: "Compiler report", targetId: "afs-compilation-report" },
    { label: "Balance sheet", targetId: "afs-sfp" },
    { label: "Comprehensive income", targetId: "afs-sci" },
    { label: "Changes in equity", targetId: "afs-socie" },
    { label: "Cash flow", targetId: "afs-cash-flow" },
    { label: "Accounting policies", targetId: "afs-accounting-policies" },
    { label: "Notes", targetId: "afs-notes" },
    { label: "Detailed income statement", targetId: "afs-detailed-income" },
    { label: "Tax computation", targetId: "afs-tax-computation" },
  ];

  function jumpToFinancialStatementSection(targetId: string) {
    window.open(`/afs/${String(engagementId)}/print-studio`, "_blank", "noopener,noreferrer");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = document.getElementById(targetId);
        if (!target) return;

        window.history.replaceState(null, "", `#${targetId}`);

        const stickyOffset = 154;
        const targetTop = target.getBoundingClientRect().top + window.scrollY - stickyOffset;
        window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
      });
    });
  }


 

  return (
    <main style={styles.page}>
      <section style={styles.topBar}>
          <button style={styles.backButton} onClick={() => router.push("/afs")}>
            ← Back to AFS
          </button>



          <div style={styles.fileHeaderLine}>
            <span style={styles.fileHeaderLabel}>
              {isManagementAccounts(engagement.file_type)
                ? "Management Accounts"
                : "AFS Working File"}
            </span>
            <span style={styles.fileHeaderDivider}>|</span>
            <strong style={styles.fileHeaderClient}>{displayClientName}</strong>
            <span style={styles.fileHeaderDivider}>|</span>
            <span style={styles.fileHeaderMeta}>
              {displayEntityType} · Financial year end {displayYearEnd}
            </span>
          </div>

          <span style={styles.status}>{engagement.status || "Draft"}</span>
        </section>

      {isArchivedEngagement ? (
        <div style={styles.finalLockBanner}>
          <strong>Archived flight — read only</strong>
          <span>
            This engagement is archived and cannot be edited again.
          </span>
        </div>
      ) : isFinalEngagement ? (
        <div style={styles.finalLockBanner}>
          <strong>Final flight — read only</strong>
          <span>
            This engagement is locked. Reopen the flight under Finalisation before making changes.
          </span>
        </div>
      ) : null}

      {activeSection === "financial-statements" && (
        <div style={styles.financialQuickNavShell}>
          <div style={styles.financialQuickNav}>
            {financialStatementQuickButtons.map((button) => (
              <button
                key={button.targetId}
                type="button"
                style={styles.financialQuickButton}
                onClick={() => jumpToFinancialStatementSection(button.targetId)}
              >
                {button.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <section style={styles.fileLayout}>
        <aside style={styles.sidebar}>
          <div style={styles.sidebarHeader}>
            <strong>AFS</strong>
          </div>

          <nav style={styles.sectionList}>
            {sections.map((section) => {
              const isActive = section.key === activeSection;

              return (
                <div key={section.key} style={styles.sidebarGroup}>
                  <button
                    type="button"
                    style={{
                      ...styles.sidebarSectionButton,
                      ...(isActive ? styles.sidebarSectionButtonActive : {}),
                    }}
                    onClick={() => openSection(section.key)}
                  >
                    {section.title}
                  </button>

                  {section.key === "lead-schedules" && isActive ? (
                    <div style={styles.leadScheduleTree}>
                      {leadScheduleStatements.map((statement) => {
                        const isStatementOpen = Boolean(openLeadStatements[statement.key]);

                        return (
                          <div key={statement.key} style={styles.leadStatementBlock}>
                            <button
                              type="button"
                              style={styles.leadStatementButton}
                              onClick={() => toggleLeadStatement(statement.key)}
                            >
                              <span>{statement.title}</span>
                              <span style={styles.leadToggle}>
                                {isStatementOpen ? "−" : "+"}
                              </span>
                            </button>

                            {isStatementOpen ? (
                              <div style={styles.leadGroupList}>
                                {statement.groups.map((group) => {
                                  const isGroupOpen = Boolean(openLeadGroups[group.key]);

                                  return (
                                    <div key={group.key} style={styles.leadGroupBlock}>
                                      <button
                                        type="button"
                                        style={styles.leadGroupButton}
                                        onClick={() => toggleLeadGroup(group.key)}
                                      >
                                        <span>{formatSectionTitle(group)}</span>
                                        <span style={styles.leadToggle}>
                                          {isGroupOpen ? "−" : "+"}
                                        </span>
                                      </button>

                                      {isGroupOpen ? (
                                        <div style={styles.leadLeafList}>
                                          {group.schedules.map((schedule) => {
                                            const isLeadActive =
                                              schedule.key === activeLeadSchedule;

                                            return (
                                              <div
                                                key={`${schedule.number}-${schedule.key}`}
                                                style={styles.leadWpGroup}
                                              >
                                                <button
                                                  type="button"
                                                  style={{
                                                    ...styles.leadLeafButton,
                                                    ...(isLeadActive
                                                      ? styles.leadLeafButtonActive
                                                      : {}),
                                                  }}
                                                  onClick={() =>
                                                    openLeadSchedule(
                                                      schedule.key,
                                                      "lead-schedule"
                                                    )
                                                  }
                                                >
                                                  {schedule.number} · {schedule.title}
                                                </button>

                                                {isLeadActive ? (
                                                  <div style={styles.leadSubList}>
                                                    <button
                                                      type="button"
                                                      style={{
                                                        ...styles.leadSubButton,
                                                        ...(activeLeadSubPage ===
                                                        "lead-schedule"
                                                          ? styles.leadSubButtonActive
                                                          : {}),
                                                      }}
                                                      onClick={() =>
                                                        openLeadSchedule(
                                                          schedule.key,
                                                          "lead-schedule"
                                                        )
                                                      }
                                                    >
                                                      {schedule.number}.000 · Lead schedule
                                                    </button>

                                                    <button
                                                      type="button"
                                                      style={{
                                                        ...styles.leadSubButton,
                                                        ...(activeLeadSubPage ===
                                                        "supporting-working-paper"
                                                          ? styles.leadSubButtonActive
                                                          : {}),
                                                      }}
                                                      onClick={() =>
                                                        openLeadSchedule(
                                                          schedule.key,
                                                          "supporting-working-paper"
                                                        )
                                                      }
                                                    >
                                                      {schedule.number}.001 · Supporting
                                                      working paper
                                                    </button>

                                                    <button
                                                      type="button"
                                                      style={{
                                                        ...styles.leadSubButton,
                                                        ...(activeLeadSubPage ===
                                                        "review-notes"
                                                          ? styles.leadSubButtonActive
                                                          : {}),
                                                      }}
                                                      onClick={() =>
                                                        openLeadSchedule(
                                                          schedule.key,
                                                          "review-notes"
                                                        )
                                                      }
                                                    >
                                                      {schedule.number}.002 · Review points
                                                    </button>
                                                  </div>
                                                ) : null}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>
        </aside>

        <section
          style={{
            ...styles.workArea,
            ...(isMappingMode ? styles.workAreaMapping : {}),
            ...(isLockedWorkingSection ? styles.lockedWorkArea : {}),
          }}
          aria-disabled={isLockedWorkingSection}
          onClickCapture={blockLockedInteraction}
          onDoubleClickCapture={blockLockedInteraction}
          onPointerDownCapture={blockLockedInteraction}
          onChangeCapture={blockLockedInteraction}
          onInputCapture={blockLockedInteraction}
          onSubmitCapture={blockLockedInteraction}
          onKeyDownCapture={blockLockedInteraction}
          onDragStartCapture={blockLockedInteraction}
          onDropCapture={blockLockedInteraction}
        >
          {!isMappingMode && (
            <div style={styles.workHeader}>
              <h2 style={styles.workTitle}>{selectedSection?.title}</h2>
              <p style={styles.subtitle}>{selectedSection?.description}</p>
            </div>
          )}

          {selectedSection &&
activeSection !== "flight-settings" &&
activeSection !== "finalisation" &&
activeSection !== "review" &&
activeSection !== "lead-schedules" ? (
            <>
              <AfsSectionSignoffBar
                engagementId={engagementId}
                sectionKey={activeSection}
                sectionTitle={selectedSection.title}
                engagementStatus={engagement.status || "Draft"}
              />

              <AfsReviewPointsPanel
                engagementId={engagementId}
                sectionKey={activeSection}
                sectionTitle={selectedSection.title}
                engagementStatus={engagement.status || "Draft"}
              />
            </>
          ) : null}

          {isLockedWorkingSection ? (
            <div style={styles.lockedSectionNotice}>
              <strong>Read-only section</strong>
              <span>
                {isArchivedEngagement
                  ? "This flight is Archived and permanently read only."
                  : "This flight has been signed off as Final. Reopen it under Finalisation to edit this section."}
              </span>
            </div>
          ) : null}

          {activeSection === "client-setup" && (
            <ClientSetupPanel
              engagementId={engagementId}
              clientName={engagement.client_name}
              entityType={engagement.entity_type}
              financialYearEnd={engagement.financial_year_end}
              preparedBy={engagement.prepared_by}
              fileType={engagement.file_type}
              singlePeriod={
                isManagementAccounts(engagement.file_type) &&
                !engagement.rollover_source_engagement_id
              }
              onSaved={handleClientSetupSaved}
            />
          )}

          {activeSection === "trial-balance" && (
            <TrialBalancePanel
              clientName={displayClientName}
              yearEnd={engagement.financial_year_end}
              locked={isFinalEngagement || isArchivedEngagement}
              onQuickBooksImported={()=>void loadEngagement()}
              engagementId={engagementId}
              trialBalanceLines={trialBalanceLines}
              defaultImportMode={
                isManagementAccounts(engagement.file_type) &&
                !engagement.rollover_source_engagement_id
                  ? "Current-year final TB only"
                  : undefined
              }
              onImported={(lines) => setTrialBalanceLines(lines)}
            />
          )}

          {activeSection === "mapping" && (
            <MappingPanelNew
              trialBalanceLines={trialBalanceLines}
              onTrialBalanceLinesChanged={(lines) => setTrialBalanceLines(lines)}
              onDataChanged={loadEngagement}
            />
          )}

          {activeSection === "lead-schedules" && activeLeadSchedule === null && (
            <PlaceholderCard
              title="Lead Schedules"
              text="Select a lead schedule from the working paper index on the left."
            />
          )}

          {activeSection === "lead-schedules" && activeLeadSchedule !== null && (
  <>
    
    <LeadSchedulesPanel
      clientSetup={clientSetup as any}
      trialBalanceLines={trialBalanceLines}
      activeLeadSchedule={activeLeadSchedule}
      activeLeadSubPage={activeLeadSubPage}
    />
  </>
)}

          {activeSection === "adjusting-journals" && (
            <AdjustingJournalsPanel
              engagementId={engagementId}
              trialBalanceLines={trialBalanceLines}
              onAccountCreated={(line) => {
                setTrialBalanceLines((current) => {
                  const code = String(line?.account_code || "").trim();
                  if (!code) return current;
                  const exists = current.some((item) => String(item.account_code || "").trim() === code);
                  return exists ? current.map((item) => String(item.account_code || "").trim() === code ? { ...item, ...line } : item) : [...current, line as any];
                });
                loadEngagement();
              }}
              onTrialBalanceLinesChanged={(lines) => setTrialBalanceLines(lines as any)}
              onDataChanged={loadEngagement}
            />
          )}

          {activeSection === "tax-calculator" && (
            <TaxCalculatorPanel
              onApplied={loadEngagement}
              trialBalanceLines={trialBalanceLines}
              clientSetup={clientSetup}
            />
          )}

          {activeSection === "financial-statements" && (
            <FinancialStatementsPanel
              engagementId={engagementId}
              trialBalanceLines={trialBalanceLines}
              engagement={engagement}
              clientSetup={clientSetup}
              people={clientPeople}
            />
          )}

          {activeSection === "export-print" && (
            <ExportPrintPanel
              engagement={engagement}
              clientSetup={clientSetup}
              trialBalanceLines={trialBalanceLines}
              leadScheduleStatements={leadScheduleStatements}
              clientPeople={clientPeople}
              subordinationSelections={subordinationSelections}
              savingSubordinationId={savingSubordinationId}
              updateSubordinationSelection={updateSubordinationSelection}
              saveSubordinationSelection={saveSubordinationSelection}
            />
          )}

          {activeSection === "review" && (
            <>
            <AfsFlightSettingsPanel
              engagementId={engagementId}
              engagementStatus={engagement.status || "Draft"}
              onChanged={loadEngagement}
            />
            <AfsFlightControlOverview
              engagementId={engagementId}
              onJump={(section) => openSection(section as SectionKey)}
            />
            </>
          )}

          {activeSection === "minutes" && (
            <YearEndDocumentsPanel
              engagementId={engagement.id}
              clientName={engagement.client_name}
              entityType={engagement.entity_type}
              financialYearEnd={engagement.financial_year_end}
              clientSetup={clientSetup}
              trialBalanceLines={trialBalanceLines}
              clientPeople={clientPeople}
              subordinationSelections={subordinationSelections}
              savingSubordinationId={savingSubordinationId}
              updateSubordinationSelection={updateSubordinationSelection}
              saveSubordinationSelection={saveSubordinationSelection}
              subordinationContent={
                <PrintableSubordinationAgreements
                  trialBalanceLines={trialBalanceLines}
                  clientPeople={clientPeople}
                  subordinationSelections={subordinationSelections}
                  savingSubordinationId={savingSubordinationId}
                  updateSubordinationSelection={updateSubordinationSelection}
                  saveSubordinationSelection={saveSubordinationSelection}
                />
              }
            />
          )}

          {activeSection === "compilation-report" && (
            <PlaceholderCard
              title="Compilation Report"
              text="Compilation report settings and final practitioner wording will be managed here."
            />
          )}

          {activeSection === "xbrl" && (
            <PlaceholderCard
              title="XBRL / iXBRL"
              text="XBRL tagging and submission workflow will be added here."
            />
          )}

          {activeSection === "finalisation" && (
  <section style={styles.finalisationPanel}>
    <div style={styles.finalisationHeader}>
      <div>
        <h3 style={styles.finalisationTitle}>Flight Finalisation</h3>
        <p style={styles.finalisationText}>
          Complete the current AFS flight before launching the next financial year.
        </p>
      </div>

      <span style={styles.finalisationStatus}>
        {engagement.status || "Draft"}
      </span>
    </div>

    {isArchivedEngagement ? (
      <div style={styles.finalisationSection}>
        <strong style={styles.finalisationSectionTitle}>
          Flight archived
        </strong>

        <p style={styles.finalisationText}>
          This engagement is Archived and permanently read only. It cannot be reopened or edited.
        </p>
      </div>
    ) : engagement.status === "Final" ? (
      <div style={styles.finalisationSection}>
        <strong style={styles.finalisationSectionTitle}>
          Flight signed off
        </strong>

        <p style={styles.finalisationText}>
          This engagement is marked as Final. It may be deliberately reopened
          where corrections are required.
        </p>

        <label style={styles.finalisationLabel}>
          Reason for reopening
          <textarea
            style={styles.finalisationTextarea}
            value={reopenReason}
            onChange={(event) => setReopenReason(event.target.value)}
            placeholder="Explain why this completed flight must be reopened."
          />
        </label>

        <button
          type="button"
          style={styles.reopenFlightButton}
          onClick={reopenFlight}
          disabled={savingFinalisation}
        >
          {savingFinalisation ? "Reopening..." : "Reopen Flight"}
        </button>
      </div>
    ) : (
      <div style={styles.finalisationSection}>
        <strong style={styles.finalisationSectionTitle}>
          {loadingFinalisationReadiness
            ? "Checking finalisation readiness..."
            : isReadyForFinalisation
              ? "Ready for finalisation"
              : "Not ready for finalisation"}
        </strong>

        {finalisationReadiness?.error ? (
          <p style={styles.finalisationText}>{finalisationReadiness.error}</p>
        ) : null}

        {!loadingFinalisationReadiness && !isReadyForFinalisation ? (
          <>
            <p style={styles.finalisationText}>
              Complete the outstanding Flight Control items before signing off this
              AFS flight.
            </p>

            {finalisationBlockingSections.length > 0 ? (
              <div style={styles.finalisationBlockers}>
                {finalisationBlockingSections.map((section: any) => (
                  <div key={section.key} style={styles.finalisationBlockerRow}>
                    <strong>
                      {sections.find((item) => item.key === section.key)?.title ||
                        section.key}
                    </strong>
                    <span>
                      {section.reviewPoints?.open
                        ? `${section.reviewPoints.open} open review point${
                            section.reviewPoints.open === 1 ? "" : "s"
                          }`
                        : "Sign-off incomplete"}
                    </span>
                  </div>
                ))}

                {finalisationOpenReviewPoints > 0 ? (
                  <div style={styles.finalisationBlockerSummary}>
                    {finalisationOpenReviewPoints} open review point
                    {finalisationOpenReviewPoints === 1 ? "" : "s"} remain.
                  </div>
                ) : null}
              </div>
            ) : null}

            <button
              type="button"
              style={styles.secondaryButton}
              onClick={() => setActiveSection("review")}
            >
              Open Flight Control
            </button>
          </>
        ) : null}

        {!loadingFinalisationReadiness && isReadyForFinalisation ? (
          <p style={styles.finalisationText}>
            Flight Control is complete. Signing off will mark this engagement as
            Final and lock the working file.
          </p>
        ) : null}

        <button
          type="button"
          style={{
            ...styles.signOffFlightButton,
            ...(!isReadyForFinalisation || loadingFinalisationReadiness
              ? styles.signOffFlightButtonDisabled
              : {}),
          }}
          onClick={signOffFlight}
          disabled={
            savingFinalisation ||
            loadingFinalisationReadiness ||
            !isReadyForFinalisation
          }
        >
          {savingFinalisation ? "Signing off..." : "Sign Off Flight"}
        </button>
      </div>
    )}
  </section>
)}
        </section>
      </section>
    </main>
  );
}

function PlaceholderCard({ title, text }: { title: string; text: string }) {
  return (
    <section style={styles.card}>
      <h3 style={styles.cardTitle}>{title}</h3>
      <p style={styles.emptyText}>{text}</p>
    </section>
  );
}

type ExportDocumentKey =
  | "final-tb-pilot-view"
  | "final-tb-passenger-view"
  | "final-trial-balance"
  | "journals-passed"
  | "lead-sheets-used"
  | "full-working-file-pack";

type ExportPrintPanelProps = {
  engagement: AFSEngagement;
  clientSetup: ClientSetupData | null;
  trialBalanceLines: TrialBalanceLine[];
  leadScheduleStatements: LeadScheduleStatement[];
  clientPeople: ClientPerson[];
  subordinationSelections: Record<string, SubordinationSelection>;
  savingSubordinationId: string | null;
  updateSubordinationSelection: (
    key: string,
    patch: Partial<SubordinationSelection>
  ) => void;
  saveSubordinationSelection: (line: any, index: number) => Promise<void>;
};

type PostedJournalLine = {
  id: string;
  account_code: string;
  account_name: string;
  debit: number;
  credit: number;
  note: string;
};

type PostedJournal = {
  id: string;
  reference: string;
  description: string;
  journal_date: string;
  posted_at: string;
  journal_period: "current_year" | "prior_year" | "opening_balance";
  journal_purpose: "client" | "afs_only";
  is_balanced: boolean;
  debit_total: number;
  credit_total: number;
  lines: PostedJournalLine[];
};

type JournalPurposeFilter = "all" | "client" | "afs_only";
type JournalPeriodFilter =
  | "all"
  | "current_year"
  | "prior_year"
  | "opening_balance";

function cleanExportText(value: unknown) {
  return String(value ?? "").trim();
}

function postedJournalReference(rawJournal: Record<string, any>) {
  const explicit = cleanExportText(
    rawJournal.journal_reference ?? rawJournal.journalReference ?? rawJournal.reference,
  );

  if (explicit) return explicit;

  const numberValue = cleanExportText(rawJournal.journal_number ?? rawJournal.number);
  if (!numberValue) return "AJ";

  if (/^AJ/i.test(numberValue)) return numberValue.toUpperCase();

  return `AJ${String(Number(numberValue) || numberValue).padStart(3, "0")}`;
}

function normaliseExportJournalPeriod(
  value: unknown,
): PostedJournal["journal_period"] {
  const clean = cleanExportText(value).toLowerCase();

  if (
    clean === "prior_year" ||
    clean === "prior-year" ||
    clean === "prior year" ||
    clean === "comparative"
  ) {
    return "prior_year";
  }

  if (
    clean === "opening_balance" ||
    clean === "opening-balance" ||
    clean === "opening balance"
  ) {
    return "opening_balance";
  }

  return "current_year";
}

function normaliseExportJournalPurpose(
  value: unknown,
): PostedJournal["journal_purpose"] {
  return cleanExportText(value).toLowerCase() === "client"
    ? "client"
    : "afs_only";
}

function journalPeriodLabel(value: PostedJournal["journal_period"]) {
  if (value === "prior_year") return "Prior year";
  if (value === "opening_balance") return "Opening balance";
  return "Current year";
}

function journalPurposeLabel(value: PostedJournal["journal_purpose"]) {
  return value === "client" ? "Client journal" : "AFS-only journal";
}

function mapPostedJournalForExport(rawJournal: Record<string, any>): PostedJournal {
  const lines = Array.isArray(rawJournal?.lines) ? rawJournal.lines : [];

  const mappedLines: PostedJournalLine[] = lines.map((line: Record<string, any>, index: number) => ({
    id: cleanExportText(line.id) || `${cleanExportText(rawJournal.id) || "journal"}-${index}`,
    account_code: cleanExportText(line.account_code ?? line.accountCode),
    account_name: cleanExportText(line.account_name ?? line.accountName),
    debit: safeNumber(line.debit),
    credit: safeNumber(line.credit),
    note: cleanExportText(line.note),
  }));

  const debitTotal =
    rawJournal.debit_total !== undefined && rawJournal.debit_total !== null
      ? safeNumber(rawJournal.debit_total)
      : mappedLines.reduce((sum, line) => sum + safeNumber(line.debit), 0);

  const creditTotal =
    rawJournal.credit_total !== undefined && rawJournal.credit_total !== null
      ? safeNumber(rawJournal.credit_total)
      : mappedLines.reduce((sum, line) => sum + safeNumber(line.credit), 0);

  return {
    id: cleanExportText(rawJournal.id) || `${postedJournalReference(rawJournal)}-${rawJournal.created_at || ""}`,
    reference: postedJournalReference(rawJournal),
    description: cleanExportText(rawJournal.description) || "Adjusting journal",
    journal_date: cleanExportText(rawJournal.journal_date ?? rawJournal.journalDate),
    posted_at: cleanExportText(rawJournal.posted_at ?? rawJournal.postedAt),
    journal_period: normaliseExportJournalPeriod(
      rawJournal.journal_period ?? rawJournal.journalPeriod,
    ),
    journal_purpose: normaliseExportJournalPurpose(
      rawJournal.journal_purpose ?? rawJournal.journalPurpose,
    ),
    is_balanced:
      rawJournal.is_balanced === false
        ? false
        : Math.abs(debitTotal - creditTotal) < 0.01,
    debit_total: debitTotal,
    credit_total: creditTotal,
    lines: mappedLines,
  };
}

function safeNumber(value: unknown) {
  const numberValue = Number(value || 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function exportAccountKey(value: unknown) {
  return cleanExportText(value).toLowerCase();
}

function buildPostedJournalAdjustmentMap(journals: PostedJournal[]) {
  const byCode = new Map<string, number>();
  const byName = new Map<string, number>();

  journals.forEach((journal) => {
    journal.lines.forEach((line) => {
      const amount = safeNumber(line.debit) - safeNumber(line.credit);
      const code = exportAccountKey(line.account_code);
      const name = exportAccountKey(line.account_name);

      if (code) byCode.set(code, (byCode.get(code) || 0) + amount);
      if (name) byName.set(name, (byName.get(name) || 0) + amount);
    });
  });

  return { byCode, byName };
}

function postedJournalAdjustmentAmount(
  line: TrialBalanceLine,
  journalMap: ReturnType<typeof buildPostedJournalAdjustmentMap>,
) {
  const anyLine = line as any;
  const explicit =
    anyLine.journal_adjustment ??
    anyLine.journal_adjustments ??
    anyLine.journalAdj ??
    anyLine.journal_amount;

  if (explicit !== undefined && explicit !== null) return safeNumber(explicit);

  const code = exportAccountKey(line.account_code);
  const name = exportAccountKey(line.account_name || line.description);

  if (code && journalMap.byCode.has(code)) return safeNumber(journalMap.byCode.get(code));
  if (name && journalMap.byName.has(name)) return safeNumber(journalMap.byName.get(name));

  return 0;
}

type FinalTrialBalanceExportRow = {
  line: TrialBalanceLine;
  imported: number;
  manual: number;
  journal: number;
  reclass: number;
  finalAmount: number;
  prior: number;
};

type LeadSheetUsedExportAccount = {
  id: string;
  accountCode: string;
  accountName: string;
  mapping: string;
  finalAmount: number;
  prior: number;
};

type LeadSheetUsedExportGroup = {
  key: string;
  title: string;
  accountCount: number;
  total: number;
  priorTotal: number;
  rows: LeadSheetUsedExportAccount[];
};

function buildFinalTrialBalanceExportRows(
  lines: TrialBalanceLine[],
  journals: PostedJournal[],
): FinalTrialBalanceExportRow[] {
  const journalMap = buildPostedJournalAdjustmentMap(journals);

  return lines
    .map((line) => {
      const imported = preliminaryTrialBalanceAmount(line);
      const manual = manualAdjustmentAmount(line);
      const journal = postedJournalAdjustmentAmount(line, journalMap);
      const reclass = reclassificationAmount(line);
      const finalAmount = imported + manual + journal + reclass;
      const prior = safeNumber(line.prior_year_balance);

      return { line, imported, manual, journal, reclass, finalAmount, prior };
    })
    .filter(
      (row) =>
        Math.abs(row.imported) >= 0.005 ||
        Math.abs(row.manual) >= 0.005 ||
        Math.abs(row.journal) >= 0.005 ||
        Math.abs(row.reclass) >= 0.005 ||
        Math.abs(row.finalAmount) >= 0.005 ||
        Math.abs(row.prior) >= 0.005,
    )
    .sort((a, b) =>
      String(a.line.account_code || "").localeCompare(String(b.line.account_code || ""), undefined, {
        numeric: true,
      }),
    );
}

function finalTrialBalanceAmount(line: TrialBalanceLine) {
  const anyLine = line as any;

  if (anyLine.final_afs_balance !== undefined && anyLine.final_afs_balance !== null) {
    return safeNumber(anyLine.final_afs_balance);
  }

  const base =
    anyLine.current_year_balance !== undefined && anyLine.current_year_balance !== null
      ? safeNumber(anyLine.current_year_balance)
      : safeNumber(line.debit) - safeNumber(line.credit);

  return (
    base +
    safeNumber(anyLine.manual_adjustment) +
    safeNumber(anyLine.journal_adjustment) +
    safeNumber(anyLine.reclassification)
  );
}


function preliminaryTrialBalanceAmount(line: TrialBalanceLine) {
  const anyLine = line as any;

  /*
    The imported balance must come from the locked source/imported balance.
    current_year_balance may already include opening or adjusted values after
    rollover, which caused journals and manual adjustments to be counted twice.
  */
  if (anyLine.source_balance !== undefined && anyLine.source_balance !== null) {
    return safeNumber(anyLine.source_balance);
  }

  if (anyLine.imported_balance !== undefined && anyLine.imported_balance !== null) {
    return safeNumber(anyLine.imported_balance);
  }

  if (anyLine.opening_balance !== undefined && anyLine.opening_balance !== null) {
    return safeNumber(anyLine.opening_balance);
  }

  return safeNumber(line.debit);
}

function manualAdjustmentAmount(line: TrialBalanceLine) {
  const anyLine = line as any;
  return safeNumber(anyLine.manual_adjustment ?? anyLine.manual_adjustments ?? anyLine.manualAdj);
}

function journalAdjustmentAmount(line: TrialBalanceLine) {
  const anyLine = line as any;
  return safeNumber(anyLine.journal_adjustment ?? anyLine.journal_adjustments ?? anyLine.journalAdj);
}

function reclassificationAmount(line: TrialBalanceLine) {
  const anyLine = line as any;
  return safeNumber(anyLine.reclassification ?? anyLine.reclassification_adjustment ?? anyLine.reclass);
}

function reportAnnotationAmount(line: TrialBalanceLine) {
  return finalTrialBalanceAmount(line);
}

function percentageChangeAmount(current: number, prior: number) {
  const roundedPrior = Math.round(prior);
  const roundedCurrent = Math.round(current);

  if (roundedPrior === 0 && roundedCurrent === 0) return "";
  if (roundedPrior === 0) return "(100)";

  const percent = Math.round(((roundedCurrent - roundedPrior) / Math.abs(roundedPrior)) * 100);
  return `(${percent})`;
}

function leadScheduleReference(line: TrialBalanceLine) {
  const reference = String(line.lead_schedule_number || line.mapping_code || "").trim();
  return reference || "–";
}

function formatMoney(value: number) {
  const rounded = Math.round(value);

  if (rounded === 0) return "–";

  const absolute = Math.abs(rounded).toLocaleString("en-ZA", {
    maximumFractionDigits: 0,
  });

  return rounded < 0 ? `(${absolute})` : absolute;
}

function formatSignedMoney(value: number) {
  const rounded = Math.round(value);

  if (rounded === 0) return "–";

  return rounded.toLocaleString("en-ZA", {
    maximumFractionDigits: 0,
  });
}

function formatSignedMoneyCents(value: number) {
  if (Math.abs(value) < 0.005) return "–";

  return value.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function escapeExcelCell(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;");
}

function excelNumber(value: number) {
  const amount = Math.abs(value) < 0.005 ? 0 : value;
  return amount.toFixed(2);
}

function safeExportFilename(value: string) {
  const cleaned = String(value || "AFS export")
    .replace(/[’']/g, "")
    .replace(/&/g, "and")
    .replace(/[<>:"/\|?*\x00-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || "AFS export";
}

function roundedDisplayAmount(value: number) {
  return Math.round(value);
}

function presentationRoundingAdjustment(roundedTotal: number) {
  if (roundedTotal === 0) return 0;

  /*
    Whole-rand schedules can be R1 out because each row is rounded separately.
    This is a presentation line only. Larger differences must remain visible.
  */
  if (Math.abs(roundedTotal) <= 5) return -roundedTotal;

  return 0;
}

function leadScheduleTitleFromKey(
  leadScheduleStatements: LeadScheduleStatement[],
  scheduleKey: string | null | undefined,
) {
  if (!scheduleKey) return "";

  for (const statement of leadScheduleStatements) {
    for (const group of statement.groups) {
      const found = group.schedules.find((schedule) => schedule.key === scheduleKey);
      if (found) return `${found.number} · ${found.title}`;
    }
  }

  return String(scheduleKey);
}

function ExportPrintPanel({
  engagement,
  clientSetup,
  trialBalanceLines,
  leadScheduleStatements,
  clientPeople,
  subordinationSelections,
  savingSubordinationId,
  updateSubordinationSelection,
  saveSubordinationSelection,
}: ExportPrintPanelProps) {
  const [selectedDocument, setSelectedDocument] =
    useState<ExportDocumentKey>("final-tb-pilot-view");
  const [postedJournals, setPostedJournals] = useState<PostedJournal[]>([]);
  const [loadingPostedJournals, setLoadingPostedJournals] = useState(false);
  const [journalPurposeFilter, setJournalPurposeFilter] =
    useState<JournalPurposeFilter>("all");
  const [journalPeriodFilter, setJournalPeriodFilter] =
    useState<JournalPeriodFilter>("all");

  useEffect(() => {
    let cancelled = false;

    async function loadPostedJournalsForExport() {
      if (!engagement?.id) return;

      try {
        setLoadingPostedJournals(true);

        const response = await fetch(
          `/api/afs/engagements/${engagement.id}/journal-post`,
          { cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result?.error || "Failed to load posted journals.");
        }

        if (!cancelled) {
          const mapped = Array.isArray(result?.journals)
            ? result.journals.map(mapPostedJournalForExport)
            : [];

          setPostedJournals(mapped);
        }
      } catch (error) {
        console.error("Failed to load AFS posted journals for export", error);

        if (!cancelled) {
          setPostedJournals([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingPostedJournals(false);
        }
      }
    }

    loadPostedJournalsForExport();

    return () => {
      cancelled = true;
    };
  }, [engagement?.id]);

  const displayClientName = clientSetup?.registered_name || engagement.client_name;
  const displayYearEnd = clientSetup?.financial_year_end || engagement.financial_year_end;

  const finalTrialBalanceRows = buildFinalTrialBalanceExportRows(
    trialBalanceLines,
    postedJournals,
  );

  const filteredPostedJournals = postedJournals.filter((journal) => {
    const purposeMatches =
      journalPurposeFilter === "all" ||
      journal.journal_purpose === journalPurposeFilter;

    const periodMatches =
      journalPeriodFilter === "all" ||
      journal.journal_period === journalPeriodFilter;

    return purposeMatches && periodMatches;
  });

  const usedLeadScheduleMap = finalTrialBalanceRows
    .filter((row) => {
      return String(row.line.lead_schedule_key || "").trim() && Math.abs(row.finalAmount) >= 0.005;
    })
    .reduce<Record<string, LeadSheetUsedExportGroup>>((accumulator, row) => {
      const line = row.line;
      const key = String(line.lead_schedule_key || "").trim();
      const scheduleTitle = leadScheduleTitleFromKey(leadScheduleStatements, key);
      const fallbackTitle = key.replaceAll("-", " ");
      const title = scheduleTitle || fallbackTitle || "Unclassified lead schedule";
      const description = line.account_name || line.description || "";
      const mapping =
        line.mapping_label ||
        line.mapping_code ||
        line.lead_schedule_number ||
        "Unmapped";

      if (!accumulator[key]) {
        accumulator[key] = {
          key,
          title,
          accountCount: 0,
          total: 0,
          priorTotal: 0,
          rows: [],
        };
      }

      accumulator[key].rows.push({
        id: String(line.id || line.account_code || `${key}-${accumulator[key].rows.length}`),
        accountCode: String(line.account_code || ""),
        accountName: String(description || ""),
        mapping: String(mapping || ""),
        finalAmount: row.finalAmount,
        prior: row.prior,
      });
      accumulator[key].accountCount += 1;
      accumulator[key].total += row.finalAmount;
      accumulator[key].priorTotal += row.prior;

      return accumulator;
    }, {});

  const usedLeadScheduleGroups = Object.values(usedLeadScheduleMap)
    .map((group) => ({
      ...group,
      rows: [...group.rows].sort((a, b) =>
        a.accountCode.localeCompare(b.accountCode, undefined, { numeric: true }),
      ),
    }))
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));

  const documents: { key: ExportDocumentKey; title: string; description: string }[] = [
    {
      key: "final-tb-pilot-view",
      title: "Final TB - Pilot View",
      description:
        "Full PracticePilot control TB with imported balance, journals, reclassifications, final balance, prior year and mapping.",
    },
    {
      key: "final-tb-passenger-view",
      title: "Final TB - Passenger View",
      description:
        "Clean client-facing TB with account, description, final current year and final prior year only.",
    },
    {
      key: "journals-passed",
      title: "Journals Passed",
      description: "Summary of accounts affected by posted AFS journals.",
    },
    {
      key: "lead-sheets-used",
      title: "Lead Sheets Used",
      description: "Detailed list of used lead schedules and the accounts linked to each schedule.",
    },
    {
      key: "full-working-file-pack",
      title: "Full Working File Pack",
      description:
        "Combined working-file print pack: Pilot TB, journals passed and lead sheets used.",
    },
  ];

  function selectedExportPdfUrl() {
    const params = new URLSearchParams({
      document: selectedDocument,
    });

    if (selectedDocument === "journals-passed") {
      params.set("journalPurpose", journalPurposeFilter);
      params.set("journalPeriod", journalPeriodFilter);
    }

    return `/api/afs/engagements/${engagement.id}/working-file-export?${params.toString()}`;
  }

  function selectedDocumentTitle() {
    if (selectedDocument === "final-tb-pilot-view" || selectedDocument === "final-trial-balance") {
      return "Final Trial Balance - Working File";
    }

    if (selectedDocument === "final-tb-passenger-view") {
      return "Final Trial Balance";
    }

    if (selectedDocument === "full-working-file-pack") {
      return "Full Working File Pack";
    }

    return documents.find((document) => document.key === selectedDocument)?.title ||
      "AFS working-file export";
  }

  function buildExcelRowsForSelectedDocument() {
    if (selectedDocument === "final-tb-passenger-view") {
      const rows = finalTrialBalanceRows.map((row) => {
        const description = row.line.account_name || row.line.description || "";

        return `
          <tr>
            <td style="mso-number-format:'\@';">${escapeExcelCell(row.line.account_code)}</td>
            <td>${escapeExcelCell(description)}</td>
            <td style="mso-number-format:'#,##0.00';">${excelNumber(row.finalAmount)}</td>
            <td style="mso-number-format:'#,##0.00';">${excelNumber(row.prior)}</td>
          </tr>
        `;
      });

      const totals = finalTrialBalanceRows.reduce(
        (sum, row) => ({
          final: sum.final + row.finalAmount,
          prior: sum.prior + row.prior,
        }),
        { final: 0, prior: 0 },
      );

      return `
        <table>
          <thead>
            <tr>
              <th>Account</th>
              <th>Description</th>
              <th>Final current year</th>
              <th>Final prior year</th>
            </tr>
          </thead>
          <tbody>
            ${rows.join("")}
            <tr>
              <td colspan="2"><strong>Total</strong></td>
              <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.final)}</strong></td>
              <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.prior)}</strong></td>
            </tr>
          </tbody>
        </table>
      `;
    }

    if (selectedDocument === "journals-passed") {
      const sortedJournals = [...filteredPostedJournals].sort((a, b) => {
        const dateCompare = String(a.journal_date || a.posted_at).localeCompare(
          String(b.journal_date || b.posted_at),
        );

        if (dateCompare !== 0) return dateCompare;
        return a.reference.localeCompare(b.reference);
      });

      const rows = sortedJournals.flatMap((journal) => {
        const detailRows = journal.lines.map((line) => `
          <tr>
            <td>${escapeExcelCell(journal.reference)}</td>
            <td>${escapeExcelCell(journal.description)}</td>
            <td>${escapeExcelCell(journal.journal_date || journal.posted_at?.slice(0, 10) || "")}</td>
            <td>${escapeExcelCell(journal.is_balanced ? "Balanced" : "Unbalanced")}</td>
            <td style="mso-number-format:'\@';">${escapeExcelCell(line.account_code)}</td>
            <td>${escapeExcelCell(line.account_name)}</td>
            <td>${escapeExcelCell(line.note)}</td>
            <td style="mso-number-format:'#,##0.00';">${excelNumber(line.debit)}</td>
            <td style="mso-number-format:'#,##0.00';">${excelNumber(line.credit)}</td>
          </tr>
        `);

        return detailRows;
      });

      return `
        <table>
          <thead>
            <tr>
              <th>Journal</th>
              <th>Description</th>
              <th>Date</th>
              <th>Status</th>
              <th>Account</th>
              <th>Account description</th>
              <th>Note</th>
              <th>Debit</th>
              <th>Credit</th>
            </tr>
          </thead>
          <tbody>${rows.join("")}</tbody>
        </table>
      `;
    }

    if (selectedDocument === "lead-sheets-used") {
      const rows = usedLeadScheduleGroups.flatMap((group) => {
        const headerRow = `
          <tr>
            <td colspan="5"><strong>${escapeExcelCell(group.title)}</strong></td>
          </tr>
        `;

        const accountRows = group.rows.map((row) => `
          <tr>
            <td>${escapeExcelCell(group.title)}</td>
            <td style="mso-number-format:'\@';">${escapeExcelCell(row.accountCode)}</td>
            <td>${escapeExcelCell(row.accountName)}</td>
            <td>${escapeExcelCell(row.mapping)}</td>
            <td style="mso-number-format:'#,##0.00';">${excelNumber(row.finalAmount)}</td>
            <td style="mso-number-format:'#,##0.00';">${excelNumber(row.prior)}</td>
          </tr>
        `);

        const totalRow = `
          <tr>
            <td colspan="4"><strong>${escapeExcelCell(group.title)} total</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(group.total)}</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(group.priorTotal)}</strong></td>
          </tr>
        `;

        return [headerRow, ...accountRows, totalRow];
      });

      return `
        <table>
          <thead>
            <tr>
              <th>Lead schedule</th>
              <th>Account</th>
              <th>Description</th>
              <th>Mapping</th>
              <th>Final current year</th>
              <th>Final prior year</th>
            </tr>
          </thead>
          <tbody>${rows.join("")}</tbody>
        </table>
      `;
    }

    const rows = finalTrialBalanceRows.map((row) => {
      const description = row.line.account_name || row.line.description || "";
      const mapping =
        row.line.mapping_label ||
        row.line.mapping_code ||
        row.line.lead_schedule_number ||
        "Unmapped";

      return `
        <tr>
          <td style="mso-number-format:'\@';">${escapeExcelCell(row.line.account_code)}</td>
          <td>${escapeExcelCell(description)}</td>
          <td style="mso-number-format:'#,##0.00';">${excelNumber(row.imported)}</td>
          <td style="mso-number-format:'#,##0.00';">${excelNumber(row.manual)}</td>
          <td style="mso-number-format:'#,##0.00';">${excelNumber(row.journal)}</td>
          <td style="mso-number-format:'#,##0.00';">${excelNumber(row.reclass)}</td>
          <td style="mso-number-format:'#,##0.00';">${excelNumber(row.finalAmount)}</td>
          <td style="mso-number-format:'#,##0.00';">${excelNumber(row.prior)}</td>
          <td>${escapeExcelCell(mapping)}</td>
        </tr>
      `;
    });

    const totals = finalTrialBalanceRows.reduce(
      (sum, row) => ({
        imported: sum.imported + row.imported,
        manual: sum.manual + row.manual,
        journal: sum.journal + row.journal,
        reclass: sum.reclass + row.reclass,
        final: sum.final + row.finalAmount,
        prior: sum.prior + row.prior,
      }),
      { imported: 0, manual: 0, journal: 0, reclass: 0, final: 0, prior: 0 },
    );

    return `
      <table>
        <thead>
          <tr>
            <th>Account</th>
            <th>Description</th>
            <th>Imported balance</th>
            <th>Manual adj.</th>
            <th>Journal adj.</th>
            <th>Reclass.</th>
            <th>Final AFS balance</th>
            <th>Prior year</th>
            <th>Mapping</th>
          </tr>
        </thead>
        <tbody>
          ${rows.join("")}
          <tr>
            <td colspan="2"><strong>Total</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.imported)}</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.manual)}</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.journal)}</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.reclass)}</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.final)}</strong></td>
            <td style="mso-number-format:'#,##0.00';"><strong>${excelNumber(totals.prior)}</strong></td>
            <td></td>
          </tr>
        </tbody>
      </table>
    `;
  }

  function exportSelectedToExcel() {
    if (selectedDocument === "full-working-file-pack") {
      alert("Excel export is not available for the combined Working File Pack. Use Print or Download PDF.");
      return;
    }

    const title = selectedDocumentTitle();
    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:x="urn:schemas-microsoft-com:office:excel"
            xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <style>
            
            table { border-collapse: collapse; font-family: Arial, Helvetica, sans-serif; font-size: 10pt; }
            th { background: #eef2f7; border: 1px solid #9aa7b8; font-weight: 700; text-align: left; }
            td { border: 1px solid #d6dde8; }
            th, td { padding: 4px 6px; }
          </style>
        </head>
        <body>
          <h2>${escapeExcelCell(displayClientName)}</h2>
          <p>Financial year end ${escapeExcelCell(displayYearEnd)}</p>
          <h3>${escapeExcelCell(title)}</h3>
          ${buildExcelRowsForSelectedDocument()}
        </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", excelHtml], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = `${safeExportFilename(displayClientName)} - ${safeExportFilename(title)}.xls`;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function printSelectedDocument() {
    window.print();
  }

  return (
    <section style={styles.exportPanelShell}>
      <style>
        {`
          

          @media print {
            #afs-export-print-area > div > section:first-child {
              break-before: auto !important;
              page-break-before: auto !important;
            }

            body * {
              visibility: hidden !important;
            }

            #afs-export-print-area,
            #afs-export-print-area * {
              visibility: visible !important;
            }

            #afs-export-print-area {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              background: #ffffff !important;
              font-family: "Inter", Arial, Helvetica, sans-serif !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }

            #afs-export-print-controls {
              display: none !important;
            }

            @page {
              size: ${selectedDocument === "final-tb-pilot-view" || selectedDocument === "final-trial-balance" || selectedDocument === "full-working-file-pack" ? "A4 landscape" : "A4 portrait"};
              margin: 10mm;
            }
          }
        `}
      </style>

      <div id="afs-export-print-controls" style={styles.exportToolbar}>
        <div>
          <h3 style={styles.exportTitle}>Working File Pack</h3>
          <p style={styles.exportSubtitle}>
            Print or download the working-paper pack. Flight Control remains the source of truth for completion and sign-off.
          </p>
        </div>

        <div style={styles.exportToolbarActions}>
          <button
            type="button"
            style={styles.exportSecondaryButton}
            onClick={printSelectedDocument}
          >
            Print
          </button>
          <button
            type="button"
            style={styles.exportSecondaryButton}
            onClick={exportSelectedToExcel}
          >
            Export Excel
          </button>
          <a
            href={selectedExportPdfUrl()}
            style={{
              ...styles.exportPrimaryButton,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            Download PDF
          </a>
        </div>
      </div>

      <div style={styles.exportDocumentGrid}>
        {documents.map((document) => {
          const isActive = selectedDocument === document.key;

          return (
            <button
              key={document.key}
              type="button"
              style={{
                ...styles.exportDocumentButton,
                ...(isActive ? styles.exportDocumentButtonActive : {}),
              }}
              onClick={() => setSelectedDocument(document.key)}
            >
              <strong>{document.title}</strong>
              <span>{document.description}</span>
            </button>
          );
        })}
      </div>

      {selectedDocument === "journals-passed" ? (
        <div id="afs-export-print-controls" style={styles.journalFilterBar}>
          <label style={styles.journalFilterField}>
            <span style={styles.journalFilterLabel}>Purpose</span>
            <select
              value={journalPurposeFilter}
              onChange={(event) =>
                setJournalPurposeFilter(
                  event.target.value as JournalPurposeFilter,
                )
              }
              style={styles.journalFilterSelect}
            >
              <option value="all">All journals</option>
              <option value="client">Client journals</option>
              <option value="afs_only">AFS-only journals</option>
            </select>
          </label>

          <label style={styles.journalFilterField}>
            <span style={styles.journalFilterLabel}>Period</span>
            <select
              value={journalPeriodFilter}
              onChange={(event) =>
                setJournalPeriodFilter(
                  event.target.value as JournalPeriodFilter,
                )
              }
              style={styles.journalFilterSelect}
            >
              <option value="all">All periods</option>
              <option value="current_year">Current year</option>
              <option value="prior_year">Prior year</option>
              <option value="opening_balance">Opening balance</option>
            </select>
          </label>

          <div style={styles.journalFilterCount}>
            <strong>{filteredPostedJournals.length}</strong>
            <span>
              journal{filteredPostedJournals.length === 1 ? "" : "s"} selected
            </span>
          </div>
        </div>
      ) : null}

      <section id="afs-export-print-area" style={styles.exportPreviewPage}>
        <div style={styles.exportPrintHeader}>
          <strong>{displayClientName}</strong>
          <span>Financial year end {displayYearEnd}</span>
        </div>

        {(selectedDocument === "final-tb-pilot-view" ||
          selectedDocument === "final-trial-balance") && (
          <PrintableFinalTrialBalancePilotView rows={finalTrialBalanceRows} />
        )}

        {selectedDocument === "final-tb-passenger-view" && (
          <PrintableFinalTrialBalancePassengerView rows={finalTrialBalanceRows} />
        )}

        {selectedDocument === "journals-passed" && (
          <PrintableJournalsPassed
            journals={filteredPostedJournals}
            loading={loadingPostedJournals}
          />
        )}

        {selectedDocument === "lead-sheets-used" && (
          <PrintableLeadSheetsUsed groups={usedLeadScheduleGroups} />
        )}

        {selectedDocument === "full-working-file-pack" && (
          <div style={styles.fullPack}>
            <section style={styles.fullPackSection}>
              <PrintableFinalTrialBalancePilotView rows={finalTrialBalanceRows} />
            </section>

            <section style={styles.fullPackSection}>
              <PrintableJournalsPassed
                journals={postedJournals}
                loading={loadingPostedJournals}
              />
            </section>

            <section style={styles.fullPackSection}>
              <PrintableLeadSheetsUsed groups={usedLeadScheduleGroups} />
            </section>
          </div>
        )}

      </section>
    </section>
  );
}

function PrintableFinalTrialBalancePilotView({
  rows,
}: {
  rows: FinalTrialBalanceExportRow[];
}) {
  const totals = rows.reduce(
    (sum, row) => ({
      imported: sum.imported + row.imported,
      manual: sum.manual + row.manual,
      journals: sum.journals + row.journal,
      reclass: sum.reclass + row.reclass,
      final: sum.final + row.finalAmount,
      prior: sum.prior + row.prior,
    }),
    { imported: 0, manual: 0, journals: 0, reclass: 0, final: 0, prior: 0 },
  );

  return (
    <>
      <h3 style={styles.exportPrintTitle}>Final Trial Balance - Working File</h3>

      <table style={styles.exportTableCompact}>
        <thead>
          <tr>
            <th style={{ ...styles.exportTh, width: "10%" }}>Account</th>
            <th style={{ ...styles.exportTh, width: "24%" }}>Description</th>
            <th style={{ ...styles.exportThRight, width: "11%" }}>Imported balance</th>
            <th style={{ ...styles.exportThRight, width: "9%" }}>Manual adj.</th>
            <th style={{ ...styles.exportThRight, width: "9%" }}>Journal adj.</th>
            <th style={{ ...styles.exportThRight, width: "9%" }}>Reclass.</th>
            <th style={{ ...styles.exportThRight, width: "11%" }}>Final AFS balance</th>
            <th style={{ ...styles.exportThRight, width: "9%" }}>Prior year</th>
            <th style={{ ...styles.exportTh, width: "10%" }}>Mapping</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const imported = row.imported;
            const manual = row.manual;
            const journals = row.journal;
            const reclass = row.reclass;
            const prior = row.prior;
            const description = row.line.account_name || row.line.description || "";
            const mapping =
              row.line.mapping_label ||
              row.line.mapping_code ||
              row.line.lead_schedule_number ||
              "Unmapped";

            return (
              <tr key={row.line.id || row.line.account_code || row.line.account_name}>
                <td style={styles.exportTd}>{row.line.account_code}</td>
                <td style={styles.exportTd}>{description}</td>
                <td style={styles.exportTdRight}>{formatSignedMoneyCents(imported)}</td>
                <td style={styles.exportTdRight}>{formatSignedMoneyCents(manual)}</td>
                <td style={styles.exportTdRight}>{formatSignedMoneyCents(journals)}</td>
                <td style={styles.exportTdRight}>{formatSignedMoneyCents(reclass)}</td>
                <td style={styles.exportTdRight}>{formatSignedMoneyCents(row.finalAmount)}</td>
                <td style={styles.exportTdRight}>{formatSignedMoneyCents(prior)}</td>
                <td style={styles.exportTd}>{mapping}</td>
              </tr>
            );
          })}
          <tr>
            <td style={styles.exportTotalTd} colSpan={2}>Total</td>
            <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(totals.imported)}</td>
            <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(totals.manual)}</td>
            <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(totals.journals)}</td>
            <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(totals.reclass)}</td>
            <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(totals.final)}</td>
            <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(totals.prior)}</td>
            <td style={styles.exportTotalTd}></td>
          </tr>
        </tbody>
      </table>
    </>
  );
}


function PrintableFinalTrialBalancePassengerView({
  rows,
}: {
  rows: FinalTrialBalanceExportRow[];
}) {
  const totals = rows.reduce(
    (sum, row) => ({
      final: sum.final + row.finalAmount,
      prior: sum.prior + row.prior,
    }),
    { final: 0, prior: 0 },
  );

  return (
    <>
      <h3 style={styles.exportPrintTitle}>Final Trial Balance</h3>

      <table style={styles.exportTable}>
        <thead>
          <tr>
            <th style={{ ...styles.exportTh, width: "14%" }}>Account</th>
            <th style={{ ...styles.exportTh, width: "46%" }}>Description</th>
            <th style={{ ...styles.exportThRight, width: "20%" }}>
              Final current year
            </th>
            <th style={{ ...styles.exportThRight, width: "20%" }}>
              Final prior year
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const prior = row.prior;
            const description = row.line.account_name || row.line.description || "";

            return (
              <tr key={row.line.id || row.line.account_code || row.line.account_name}>
                <td style={styles.exportTd}>{row.line.account_code}</td>
                <td style={styles.exportTd}>{description}</td>
                <td style={styles.exportTdRight}>
                  {formatSignedMoneyCents(row.finalAmount)}
                </td>
                <td style={styles.exportTdRight}>
                  {formatSignedMoneyCents(prior)}
                </td>
              </tr>
            );
          })}
          <tr>
            <td style={styles.exportTotalTd} colSpan={2}>
              Total
            </td>
            <td style={styles.exportTotalTdRight}>
              {formatSignedMoneyCents(totals.final)}
            </td>
            <td style={styles.exportTotalTdRight}>
              {formatSignedMoneyCents(totals.prior)}
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}

function PrintableJournalsPassed({
  journals,
  loading,
}: {
  journals: PostedJournal[];
  loading: boolean;
}) {
  const sortedJournals = [...journals].sort((a, b) => {
    const periodOrder = {
      current_year: 1,
      prior_year: 2,
      opening_balance: 3,
    } as const;

    const periodCompare =
      periodOrder[a.journal_period] - periodOrder[b.journal_period];

    if (periodCompare !== 0) return periodCompare;

    const dateCompare = String(a.journal_date || a.posted_at).localeCompare(
      String(b.journal_date || b.posted_at),
    );

    if (dateCompare !== 0) return dateCompare;
    return a.reference.localeCompare(b.reference);
  });

  const grouped = [
    {
      period: "current_year" as const,
      title: "Current-year journals",
      journals: sortedJournals.filter(
        (journal) => journal.journal_period === "current_year",
      ),
    },
    {
      period: "prior_year" as const,
      title: "Prior-year journals",
      journals: sortedJournals.filter(
        (journal) => journal.journal_period === "prior_year",
      ),
    },
    {
      period: "opening_balance" as const,
      title: "Opening balance journals",
      journals: sortedJournals.filter(
        (journal) => journal.journal_period === "opening_balance",
      ),
    },
  ].filter((group) => group.journals.length > 0);

  return (
    <>
      <h3 style={styles.exportPrintTitle}>Journals Passed</h3>

      {loading ? (
        <p style={styles.exportEmpty}>Loading posted journals...</p>
      ) : sortedJournals.length === 0 ? (
        <p style={styles.exportEmpty}>
          No posted journals match the selected purpose and period.
        </p>
      ) : (
        <div style={styles.exportJournalList}>
          {grouped.map((group) => (
            <section key={group.period} style={styles.exportJournalPeriodGroup}>
              <div style={styles.exportJournalPeriodHeading}>{group.title}</div>

              {group.journals.map((journal) => (
                <section key={journal.id} style={styles.exportJournalBlock}>
                  <div style={styles.exportJournalHeader}>
                    <div>
                      <strong>{journal.reference}</strong>
                      <span>{journal.description}</span>
                      <small style={styles.exportJournalClassification}>
                        {journalPurposeLabel(journal.journal_purpose)} ·{" "}
                        {journalPeriodLabel(journal.journal_period)}
                      </small>
                    </div>
                    <div style={styles.exportJournalMeta}>
                      <span>
                        {journal.journal_date ||
                          journal.posted_at?.slice(0, 10) ||
                          ""}
                      </span>
                      <strong>
                        {journal.is_balanced ? "Balanced" : "Unbalanced"}
                      </strong>
                    </div>
                  </div>

                  <table style={styles.exportTableCompact}>
                    <thead>
                      <tr>
                        <th style={styles.exportTh}>Account</th>
                        <th style={styles.exportTh}>Description</th>
                        <th style={styles.exportTh}>Note</th>
                        <th style={styles.exportThRight}>Debit</th>
                        <th style={styles.exportThRight}>Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {journal.lines.map((line) => (
                        <tr key={line.id}>
                          <td style={styles.exportTd}>{line.account_code}</td>
                          <td style={styles.exportTd}>{line.account_name}</td>
                          <td style={styles.exportTd}>{line.note}</td>
                          <td style={styles.exportTdRight}>
                            {formatMoney(line.debit)}
                          </td>
                          <td style={styles.exportTdRight}>
                            {formatMoney(line.credit)}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td style={styles.exportTotalTd} colSpan={3}>
                          Total
                        </td>
                        <td style={styles.exportTotalTdRight}>
                          {formatMoney(journal.debit_total)}
                        </td>
                        <td style={styles.exportTotalTdRight}>
                          {formatMoney(journal.credit_total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </section>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function PrintableLeadSheetsUsed({
  groups,
}: {
  groups: LeadSheetUsedExportGroup[];
}) {
  return (
    <>
      <h3 style={styles.exportPrintTitle}>Lead Sheets Used</h3>

      {groups.length === 0 ? (
        <p style={styles.exportEmpty}>No lead schedules are currently linked to balances.</p>
      ) : (
        <div style={styles.exportJournalList}>
          {groups.map((group) => (
            <section key={group.key} style={styles.exportJournalBlock}>
              <div style={styles.exportJournalHeader}>
                <div>
                  <strong>{group.title}</strong>
                  <span>{group.accountCount} account{group.accountCount === 1 ? "" : "s"} linked</span>
                </div>
                <div style={styles.exportJournalMeta}>
                  <span>Final balance</span>
                  <strong>{formatSignedMoneyCents(group.total)}</strong>
                </div>
              </div>

              <table style={styles.exportTableCompact}>
                <thead>
                  <tr>
                    <th style={{ ...styles.exportTh, width: "13%" }}>Account</th>
                    <th style={{ ...styles.exportTh, width: "37%" }}>Description</th>
                    <th style={{ ...styles.exportTh, width: "22%" }}>Mapping</th>
                    <th style={{ ...styles.exportThRight, width: "14%" }}>Final current year</th>
                    <th style={{ ...styles.exportThRight, width: "14%" }}>Final prior year</th>
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row) => (
                    <tr key={row.id}>
                      <td style={styles.exportTd}>{row.accountCode}</td>
                      <td style={styles.exportTd}>{row.accountName}</td>
                      <td style={styles.exportTd}>{row.mapping}</td>
                      <td style={styles.exportTdRight}>{formatSignedMoneyCents(row.finalAmount)}</td>
                      <td style={styles.exportTdRight}>{formatSignedMoneyCents(row.prior)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td style={styles.exportTotalTd} colSpan={3}>Total</td>
                    <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(group.total)}</td>
                    <td style={styles.exportTotalTdRight}>{formatSignedMoneyCents(group.priorTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function PrintableSubordinationAgreements({
  trialBalanceLines,
  clientPeople,
  subordinationSelections,
  savingSubordinationId,
  updateSubordinationSelection,
  saveSubordinationSelection,
}: {
  trialBalanceLines: TrialBalanceLine[];
  clientPeople: ClientPerson[];
  subordinationSelections: Record<string, SubordinationSelection>;
  savingSubordinationId: string | null;
  updateSubordinationSelection: (
    key: string,
    patch: Partial<SubordinationSelection>
  ) => void;
  saveSubordinationSelection: (line: any, index: number) => Promise<void>;
}) {
  const eligibleLines = (trialBalanceLines || []).filter(
    isEligibleSubordinationLine
  );

  return (
    <SubordinationAgreementEditor
      lines={eligibleLines}
      selections={subordinationSelections}
      people={clientPeople}
      savingId={savingSubordinationId}
      getLineKey={subordinationLineId}
      getAccountCode={subordinationAccountCode}
      getAccountName={subordinationAccountName}
      getCurrentBalance={subordinationCurrentBalance}
      formatMoney={formatSubordinationMoney}
      onChange={updateSubordinationSelection}
      onSave={saveSubordinationSelection}
    />
  );
}

function valueStartsWith(value: unknown, prefixes: string[]) {
  const cleanValue = String(value || "").trim().toLowerCase();
  if (!cleanValue) return false;

  return prefixes.some((prefix) => {
    const cleanPrefix = String(prefix || "").trim().toLowerCase();
    return (
      cleanValue === cleanPrefix ||
      cleanValue.startsWith(`${cleanPrefix}.`) ||
      cleanValue.startsWith(`${cleanPrefix} `) ||
      cleanValue.includes(` ${cleanPrefix}.`) ||
      cleanValue.includes(` ${cleanPrefix} `)
    );
  });
}

function isEligibleSubordinationLine(line: any) {
  return [
    line.mapping_code,
    line.lead_schedule_number,
    line.lead_schedule_key,
    line.mapping_leaf_id,
  ].some((value) => valueStartsWith(value, ["548", "500.548"]));
}

function subordinationLineId(line: any, index: number) {
  return String(
    line.id ||
      line.trial_balance_line_id ||
      line.account_code ||
      line.account ||
      line.account_name ||
      `subordination-line-${index}`
  );
}

function subordinationAccountCode(line: any) {
  return String(line.account_code || line.account || line.code || "");
}

function subordinationAccountName(line: any) {
  return String(line.account_name || line.description || line.name || "");
}

function subordinationCurrentBalance(line: any) {
  const value =
    line.final_balance ??
    line.finalBalance ??
    line.current ??
    line.current_balance ??
    line.balance_current ??
    line.amount ??
    0;

  const numberValue = Number(value || 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function subordinationPriorBalance(line: any) {
  const value =
    line.prior_year_balance ??
    line.priorBalance ??
    line.prior ??
    line.prior_balance ??
    line.balance_prior ??
    0;

  const numberValue = Number(value || 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function formatSubordinationMoney(value: unknown) {
  const numberValue = Number(value || 0);
  const abs = Math.abs(numberValue);

  const formatted = abs.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return `${numberValue < 0 ? "-" : ""}R ${formatted}`;
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#eef4fb",
    padding: "8px 12px 16px",
    color: "#0f172a",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: "12px",
  },
  topBar: {
    background: "#ffffff",
    border: "1px solid #cfd8e6",
    borderRadius: "8px",
    padding: "6px 10px",
    marginBottom: "8px",
    minHeight: "34px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    boxShadow: "none",
    position: "sticky",
    top: "54px",
    zIndex: 1500,
  },
  backButton: {
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    padding: "5px 8px",
    background: "#ffffff",
    color: "#0f172a",
    fontSize: "11px",
    fontWeight: 750,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  fileHeaderLine: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "12px",
    whiteSpace: "nowrap",
    overflow: "hidden",
  },
  fileHeaderLabel: {
    color: "#1d4ed8",
    fontWeight: 850,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    fontSize: "10px",
    whiteSpace: "nowrap",
  },
  fileHeaderDivider: {
    color: "#94a3b8",
    fontWeight: 700,
    fontSize: "11px",
  },
  fileHeaderClient: {
    color: "#0f172a",
    fontSize: "12px",
    fontWeight: 850,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  fileHeaderMeta: {
    color: "#475569",
    fontSize: "11px",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  status: {
    borderRadius: "999px",
    background: "#eff6ff",
    color: "#1d4ed8",
    padding: "3px 7px",
    fontSize: "10px",
    fontWeight: 800,
    whiteSpace: "nowrap",
  },
  finalLockBanner: {
    border: "1px solid #f59e0b",
    borderLeft: "4px solid #d97706",
    background: "#fffbeb",
    color: "#78350f",
    padding: "8px 10px",
    marginBottom: "8px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "11px",
  },

  fileLayout: {
    display: "grid",
    gridTemplateColumns: "190px minmax(0, 1fr)",
    gap: "12px",
    alignItems: "start",
  },
  sidebar: {
    background: "#0f1b2d",
    borderRight: "1px solid #0f1b2d",
    padding: "10px 8px",
    position: "sticky",
    top: "118px",
    maxHeight: "calc(100vh - 126px)",
    overflow: "auto",
    minHeight: "calc(100vh - 126px)",
  },
  sidebarHeader: {
    color: "#9fb3cc",
    fontSize: "10px",
    letterSpacing: "0.18em",
    margin: "0 0 9px 2px",
    textTransform: "uppercase",
  },
  sectionList: {
    display: "grid",
    gap: "5px",
  },
  sidebarGroup: {
    display: "grid",
    gap: "3px",
  },
  sidebarSectionButton: {
    width: "100%",
    border: "1px solid transparent",
    borderRadius: "0px",
    background: "transparent",
    padding: "8px 6px",
    color: "#e5eef8",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    textAlign: "left",
    boxShadow: "none",
    lineHeight: 1.15,
  },
  sidebarSectionButtonActive: {
    background: "#ffffff",
    border: "1px solid #ffffff",
    color: "#0f1b2d",
  },
  leadScheduleTree: {
    display: "grid",
    gap: "2px",
    padding: "1px 0 3px",
  },
  leadStatementBlock: {
    display: "grid",
    gap: "1px",
  },
  leadStatementButton: {
    width: "100%",
    border: "0",
    borderTop: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "#ffffff",
    padding: "7px 6px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "6px",
    textAlign: "left",
    fontSize: "10px",
    fontWeight: 900,
    cursor: "pointer",
    lineHeight: 1.15,
    textTransform: "uppercase",
    letterSpacing: "0.12em",
    marginTop: "6px",
  },
  leadGroupList: {
    display: "grid",
    gap: "1px",
  },
  leadGroupBlock: {
    display: "grid",
    gap: "1px",
  },
  leadGroupButton: {
    width: "100%",
    border: "0",
    background: "transparent",
    color: "#e5eef8",
    padding: "5px 5px 5px 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "6px",
    textAlign: "left",
    fontSize: "10.5px",
    fontWeight: 850,
    cursor: "pointer",
    lineHeight: 1.14,
  },
  leadLeafList: {
    display: "grid",
    gap: "1px",
    paddingLeft: "24px",
  },
  leadWpGroup: {
    display: "grid",
    gap: "1px",
  },
  leadLeafButton: {
    width: "100%",
    border: "0",
    borderRadius: "0px",
    background: "transparent",
    color: "#f8fafc",
    padding: "5px 5px",
    textAlign: "left",
    fontSize: "10.5px",
    fontWeight: 600,
    cursor: "pointer",
    lineHeight: 1.16,
  },
  leadLeafButtonActive: {
    background: "#ffffff",
    color: "#0f1b2d",
    fontWeight: 850,
  },
  leadSubList: {
    display: "grid",
    gap: "1px",
    padding: "2px 0 2px 16px",
  },
  leadSubButton: {
    border: "0",
    background: "transparent",
    color: "#d1dce8",
    padding: "3px 5px",
    textAlign: "left",
    fontSize: "11px",
    fontWeight: 750,
    cursor: "pointer",
    lineHeight: 1.15,
  },
  leadSubButtonActive: {
    color: "#ffffff",
    fontWeight: 900,
    textDecoration: "underline",
  },
  leadToggle: {
    color: "#ffffff",
    fontWeight: 900,
    fontSize: "10px",
  },
  workArea: {
    minWidth: 0,
    display: "grid",
    gap: "8px",
  },
  workAreaMapping: {
    gap: "0px",
  },

  lockedWorkArea: {
    position: "relative",
  },

  lockedSectionNotice: {
    border: "1px solid #f59e0b",
    background: "#fff7ed",
    color: "#9a3412",
    padding: "8px 10px",
    display: "grid",
    gap: "3px",
    fontSize: "11px",
    lineHeight: 1.35,
  },

  workHeader: {
    background: "#ffffff",
    border: "1px solid #dbe3ef",
    borderRadius: "8px",
    padding: "7px 10px",
    boxShadow: "none",
  },
  kicker: {
    margin: "0 0 2px",
    color: "#2563eb",
    fontSize: "9.5px",
    fontWeight: 850,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  workTitle: {
    margin: 0,
    color: "#0f172a",
    fontSize: "14px",
    lineHeight: 1.15,
    fontWeight: 850,
  },
  subtitle: {
    margin: "3px 0 0",
    color: "#475569",
    fontSize: "11px",
    lineHeight: 1.25,
  },

  financialQuickNavShell: {
    position: "sticky",
    top: "96px",
    zIndex: 1450,
    background: "#eef4fb",
    borderBottom: "1px solid #cbd5e1",
    padding: "6px 8px 7px",
    margin: "0 -12px 8px",
  },
  financialQuickNav: {
    display: "flex",
    flexWrap: "wrap",
    gap: "5px",
    alignItems: "center",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    padding: "6px",
    boxShadow: "0 2px 6px rgba(15, 23, 42, 0.08)",
  },
  financialQuickButton: {
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    color: "#0f172a",
    padding: "4px 8px",
    fontSize: "12px",
    fontWeight: 850,
    cursor: "pointer",
    borderRadius: "5px",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #dbe3ef",
    borderRadius: "8px",
    padding: "10px",
    boxShadow: "none",
  },
  cardTitle: {
    margin: 0,
    fontSize: "14px",
    color: "#0f172a",
    fontWeight: 850,
  },
  emptyText: {
    margin: "5px 0 0",
    color: "#64748b",
    fontSize: "11px",
    lineHeight: 1.25,
  },

  exportPanelShell: {
    display: "grid",
    gap: "10px",
  },
  exportToolbar: {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: "0px",
    padding: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
  },
  exportTitle: {
    margin: 0,
    color: "#0f172a",
    fontSize: "15px",
    fontWeight: 900,
  },
  exportSubtitle: {
    margin: "3px 0 0",
    color: "#64748b",
    fontSize: "11px",
  },
  exportPrimaryButton: {
    border: "1px solid #0f172a",
    background: "#0f172a",
    color: "#ffffff",
    padding: "9px 13px",
    fontSize: "12px",
    fontWeight: 850,
    cursor: "pointer",
    borderRadius: "0px",
    whiteSpace: "nowrap",
  },
  exportToolbarActions: {
    display: "flex",
    gap: "8px",
    alignItems: "center",
  },
  exportSecondaryButton: {
    border: "1px solid #94a3b8",
    background: "#ffffff",
    color: "#0f172a",
    padding: "9px 13px",
    fontSize: "12px",
    fontWeight: 900,
    cursor: "pointer",
    borderRadius: "0px",
  },
  exportDisabledButton: {
    background: "#e5e7eb",
    border: "1px solid #d1d5db",
    color: "#9ca3af",
    cursor: "not-allowed",
    borderRadius: "0px",
  },
  fullPack: {
    display: "grid",
    gap: "18px",
  },
  fullPackSection: {
    breakBefore: "page",
    pageBreakBefore: "always",
  },
  exportJournalList: {
    display: "grid",
    gap: "14px",
  },
  exportJournalBlock: {
    breakInside: "avoid",
    pageBreakInside: "avoid",
  },
  exportJournalHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    borderBottom: "1px solid #cbd5e1",
    paddingBottom: "7px",
    marginBottom: "7px",
    fontSize: "12px",
  },
  exportJournalMeta: {
    display: "grid",
    gap: "3px",
    textAlign: "right",
    color: "#334155",
  },
  exportTableCompact: {
    width: "100%",
    borderCollapse: "collapse",
    tableLayout: "fixed",
    fontSize: "10.25px",
    lineHeight: 1.18,
    marginBottom: "10px",
  },
  exportDocumentGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
    gap: "8px",
  },
  exportDocumentButton: {
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    borderRadius: "0px",
    padding: "9px",
    textAlign: "left",
    cursor: "pointer",
    display: "grid",
    gap: "4px",
    color: "#0f172a",
  },
  exportDocumentButtonActive: {
    borderColor: "#0f172a",
    background: "#f8fafc",
    boxShadow: "inset 3px 0 0 #0f172a",
  },
  journalFilterBar: {
    display: "flex",
    alignItems: "end",
    gap: "10px",
    padding: "8px 10px",
    borderLeft: "1px solid #cbd5e1",
    borderRight: "1px solid #cbd5e1",
    borderBottom: "1px solid #cbd5e1",
    background: "#f8fafc",
  },
  journalFilterField: {
    display: "grid",
    gap: "3px",
    minWidth: "180px",
  },
  journalFilterLabel: {
    fontSize: "9px",
    fontWeight: 900,
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  journalFilterSelect: {
    height: "31px",
    border: "1px solid #94a3b8",
    borderRadius: 0,
    background: "#ffffff",
    color: "#0f172a",
    padding: "0 8px",
    fontSize: "11px",
    fontWeight: 700,
  },
  journalFilterCount: {
    marginLeft: "auto",
    minWidth: "90px",
    display: "grid",
    justifyItems: "end",
    color: "#475569",
    fontSize: "10px",
  },
  exportJournalPeriodGroup: {
    marginBottom: "16px",
  },
  exportJournalPeriodHeading: {
    borderBottom: "2px solid #0f172a",
    padding: "4px 0",
    marginBottom: "8px",
    fontSize: "11px",
    fontWeight: 900,
    textTransform: "uppercase",
    letterSpacing: "0.03em",
  },
  exportJournalClassification: {
    display: "block",
    marginTop: "2px",
    color: "#64748b",
    fontSize: "9px",
    fontWeight: 700,
  },
  exportPreviewPage: {
    width: "100%",
    maxWidth: "1180px",
    minHeight: "auto",
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    boxShadow: "none",
    padding: "28px 36px",
    boxSizing: "border-box",
    color: "#0f172a",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: "11px",
    lineHeight: 1.28,
    overflowX: "auto",
  },
  exportPrintHeader: {
    borderBottom: "1px solid #0f172a",
    paddingBottom: "6px",
    marginBottom: "12px",
    display: "grid",
    gap: "2px",
  },
  exportPrintTitle: {
    margin: "0 0 10px",
    fontSize: "18px",
    color: "#0f172a",
    fontWeight: 900,
  },

  exportPrintText: {
    margin: "0 0 12px",
    color: "#334155",
    fontSize: "12px",
    lineHeight: 1.45,
  },
  exportTable: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "10.5px",
  },
  exportTh: {
    borderBottom: "1px solid #0f172a",
    padding: "4px 3px",
    textAlign: "left",
    fontWeight: 900,
    verticalAlign: "bottom",
  },
  exportThRight: {
    borderBottom: "1px solid #0f172a",
    padding: "4px 3px",
    textAlign: "right",
    fontWeight: 900,
    verticalAlign: "bottom",
  },
  exportTd: {
    borderBottom: "1px solid #e5e7eb",
    padding: "3px",
    verticalAlign: "top",
    overflowWrap: "anywhere",
  },
  exportTdRight: {
    borderBottom: "1px solid #e5e7eb",
    padding: "3px",
    textAlign: "right",
    verticalAlign: "top",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  },
  exportRoundingTd: {
    borderTop: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#334155",
    padding: "4px 3px",
    fontSize: "10px",
    fontStyle: "italic",
    verticalAlign: "top",
  },
  exportRoundingTdRight: {
    borderTop: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#334155",
    padding: "4px 3px",
    fontSize: "10px",
    fontStyle: "italic",
    textAlign: "right",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    verticalAlign: "top",
  },
  exportTotalTd: {
    borderTop: "1.5px solid #0f172a",
    padding: "5px 4px",
    fontWeight: 900,
  },
  exportTotalTdRight: {
    borderTop: "1.5px solid #0f172a",
    padding: "5px 4px",
    textAlign: "right",
    fontWeight: 900,
    whiteSpace: "nowrap",
  },

  exportEmptyState: {
    border: "1px dashed #cbd5e1",
    background: "#f8fafc",
    color: "#475569",
    padding: "12px",
    fontSize: "12px",
    fontWeight: 700,
  },
  exportEmpty: {
    color: "#475569",
    fontSize: "12px",
    margin: "0",
  },

finalisationPanel: {
  background: "#ffffff",
  border: "1px solid #dbe3ef",
  padding: "14px",
  display: "grid",
  gap: "14px",
},

finalisationHeader: {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "12px",
  borderBottom: "1px solid #dbe3ef",
  paddingBottom: "10px",
},

finalisationTitle: {
  margin: 0,
  fontSize: "16px",
  fontWeight: 900,
  color: "#0f172a",
},

finalisationText: {
  margin: "5px 0 0",
  color: "#475569",
  fontSize: "12px",
  lineHeight: 1.4,
},

finalisationStatus: {
  border: "1px solid #bfdbfe",
  background: "#eff6ff",
  color: "#1d4ed8",
  padding: "5px 9px",
  fontSize: "11px",
  fontWeight: 900,
  whiteSpace: "nowrap",
},

finalisationSection: {
  display: "grid",
  gap: "10px",
  maxWidth: "720px",
},

finalisationSectionTitle: {
  color: "#0f172a",
  fontSize: "13px",
  fontWeight: 900,
},

finalisationLabel: {
  display: "grid",
  gap: "6px",
  color: "#334155",
  fontSize: "12px",
  fontWeight: 900,
},

finalisationTextarea: {
  width: "100%",
  minHeight: "90px",
  border: "1px solid #cbd5e1",
  padding: "9px",
  fontSize: "12px",
  color: "#0f172a",
  resize: "vertical",
  boxSizing: "border-box",
  borderRadius: 0,
},

finalisationBlockers: {
  display: "grid",
  gap: "6px",
  margin: "10px 0 12px",
  borderTop: "1px solid #e5e7eb",
  borderBottom: "1px solid #e5e7eb",
  padding: "8px 0",
},

finalisationBlockerRow: {
  display: "flex",
  justifyContent: "space-between",
  gap: "16px",
  alignItems: "center",
  fontSize: "12px",
  color: "#334155",
},

finalisationBlockerSummary: {
  fontSize: "12px",
  fontWeight: 700,
  color: "#92400e",
  paddingTop: "4px",
},

signOffFlightButtonDisabled: {
  opacity: 0.5,
  cursor: "not-allowed",
},

signOffFlightButton: {
  width: "fit-content",
  border: "1px solid #166534",
  background: "#166534",
  color: "#ffffff",
  padding: "8px 14px",
  fontSize: "12px",
  fontWeight: 900,
  cursor: "pointer",
},

reopenFlightButton: {
  width: "fit-content",
  border: "1px solid #b45309",
  background: "#fff7ed",
  color: "#9a3412",
  padding: "8px 14px",
  fontSize: "12px",
  fontWeight: 900,
  cursor: "pointer",
},

  secondaryButton: {
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    padding: "6px 9px",
    background: "#ffffff",
    color: "#0f172a",
    fontSize: "11px",
    fontWeight: 800,
    cursor: "pointer",
  },
};
