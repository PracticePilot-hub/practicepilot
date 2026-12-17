"use client";
import {reportingTaxRate} from './tax/taxEntityRates';

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { defaultSmesEdition, validateFrameworkSelection, type SmesEdition } from "../afsFrameworkEdition";

type ClientSetup = {
  registered_name: string | null;
  logo_url: string | null;
  registration_number: string | null;
  entity_type: string | null;
  country: string | null;
  currency: string | null;
  currency_symbol: string | null;
  legal_framework: string | null;
  nature_of_business: string | null;
  type_of_trust: string | null;
  trading_name: string | null;
  financial_year_end: string | null;
  reporting_period_start: string | null;

  basis_of_preparation: string | null;
  // Edition fields must also be supported by the client-setup API/database.
  ifrs_smes_edition?: SmesEdition | null;
  ifrs_smes_early_adoption_confirmed?: boolean | null;
  ifrs_smes_transition_assessment_completed?: boolean | null;
  ifrs_smes_comparatives_assessed?: boolean | null;
  type_of_engagement: string | null;
  report_required: string | null;
  industry: string | null;
  group_description: string | null;
  parent_entity: string | null;

  income_tax_number: string | null;
  vat_number: string | null;
  paye_number: string | null;
  sdl_number: string | null;
  uif_number: string | null;
  tax_loss_prior_year: number | string | null; // Assessed loss brought forward
  tax_rate_current_year: number | string | null;
  tax_rate_prior_year: number | string | null;

  registered_office_line_1: string | null;
  registered_office_line_2: string | null;
  registered_office_city: string | null;
  registered_office_province: string | null;
  registered_office_postal_code: string | null;

  physical_address_line_1: string | null;
  physical_address_line_2: string | null;
  physical_address_city: string | null;
  physical_address_province: string | null;
  physical_address_postal_code: string | null;

  postal_address_line_1: string | null;
  postal_address_line_2: string | null;
  postal_address_city: string | null;
  postal_address_province: string | null;
  postal_address_postal_code: string | null;

  banker_name: string | null;
  account_holder: string | null;
  account_type: string | null;

  public_officer_name: string | null;
  public_officer_email: string | null;
  public_officer_cell: string | null;
  public_officer_income_tax_number: string | null;
  public_officer_id_number: string | null;

  secretary_name: string | null;
  secretary_address: string | null;

  number_of_directors: number | string | null;
  date_of_incorporation: string | null;
  date_business_commenced: string | null;
  signature_date: string | null;
  afs_approval_date: string | null;
  publish_date: string | null;

  practitioner_name: string | null;
  practitioner_designation: string | null;
  practice_name: string | null;
  member_firm: string | null;
  place_of_signature: string | null;

  authorised_ordinary_shares: string | null;
  authorised_ordinary_share_par_value: string | null;
  issued_ordinary_shares: string | null;
  issued_ordinary_share_par_value: string | null;
  share_capital_note: string | null;
  shareholder_note: string | null;

  current_period_heading: string | null;
  prior_period_heading: string | null;
};

type ClientPerson = {
  id: string;
  person_type: string;
  full_name: string;
  nationality: string | null;
  id_number: string | null;
  income_tax_number: string | null;
  appointment_date: string | null;
  resignation_date: string | null;
  email: string | null;
  cell: string | null;
};

type NewPerson = {
  person_type: string;
  full_name: string;
  nationality: string;
  id_number: string;
  income_tax_number: string;
  appointment_date: string;
  resignation_date: string;
  email: string;
  cell: string;
};

type Props = {
  engagementId: string;
  clientName: string;
  entityType: string | null;
  financialYearEnd: string;
  preparedBy: string | null;
  fileType?: string | null;
  singlePeriod?: boolean;
  onSaved?: (payload: {
    setup: ClientSetup;
    engagement?: {
      client_name?: string | null;
      entity_type?: string | null;
      financial_year_end?: string | null;
      prepared_by?: string | null;
      status?: string | null;
    } | null;
    people?: ClientPerson[];
  }) => void;
};

const blankSetup: ClientSetup = {
  registered_name: "",
  logo_url: "",
  registration_number: "",
  entity_type: "",
  country: "South Africa",
  currency: "Rand",
  currency_symbol: "R",
  legal_framework: "Companies Act of South Africa",
  nature_of_business: "",
  type_of_trust: "",
  trading_name: "",
  financial_year_end: "",
  reporting_period_start: "",

  basis_of_preparation: "IFRS for SMEs",
  ifrs_smes_edition: "2015",
  ifrs_smes_early_adoption_confirmed: false,
  ifrs_smes_transition_assessment_completed: false,
  ifrs_smes_comparatives_assessed: false,
  type_of_engagement: "Compilation",
  report_required: "Practitioner compilation report",
  industry: "",
  group_description: "",
  parent_entity: "",

  income_tax_number: "",
  vat_number: "",
  paye_number: "",
  sdl_number: "",
  uif_number: "",
  tax_loss_prior_year: "",
  tax_rate_current_year: 27,
  tax_rate_prior_year: 27,

  registered_office_line_1: "",
  registered_office_line_2: "",
  registered_office_city: "",
  registered_office_province: "",
  registered_office_postal_code: "",

  physical_address_line_1: "",
  physical_address_line_2: "",
  physical_address_city: "",
  physical_address_province: "",
  physical_address_postal_code: "",

  postal_address_line_1: "",
  postal_address_line_2: "",
  postal_address_city: "",
  postal_address_province: "",
  postal_address_postal_code: "",

  banker_name: "",
  account_holder: "",
  account_type: "",

  public_officer_name: "",
  public_officer_email: "",
  public_officer_cell: "",
  public_officer_income_tax_number: "",
  public_officer_id_number: "",

  secretary_name: "",
  secretary_address: "",

  number_of_directors: 0,
  date_of_incorporation: "",
  date_business_commenced: "",
  signature_date: "",
  afs_approval_date: "",
  publish_date: "",

  practitioner_name: "",
  practitioner_designation: "Professional Accountant (SA)",
  practice_name: "Bizzacc Menlyn (Pty) Ltd",
  member_firm: "",
  place_of_signature: "Pretoria",

  authorised_ordinary_shares: "",
  authorised_ordinary_share_par_value: "",
  issued_ordinary_shares: "",
  issued_ordinary_share_par_value: "",
  share_capital_note: "",
  shareholder_note: "",

  current_period_heading: "",
  prior_period_heading: "",
};

const blankPerson: NewPerson = {
  person_type: "Director",
  full_name: "",
  nationality: "South African",
  id_number: "",
  income_tax_number: "",
  appointment_date: "",
  resignation_date: "",
  email: "",
  cell: "",
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

function isCloseCorporationEntity(value: unknown) {
  const lower = String(value || "").trim().toLowerCase();
  return lower === "cc" || lower.includes("close corporation");
}

function isTrustEntity(value: unknown) {
  return String(value || "").trim().toLowerCase().includes("trust");
}

function defaultPersonForEntity(value: unknown): NewPerson {
  if (isTrustEntity(value)) {
    return {
      ...blankPerson,
      person_type: "Trustee",
    };
  }

  if (isCloseCorporationEntity(value)) {
    return {
      ...blankPerson,
      person_type: "Member",
    };
  }

  return {
    ...blankPerson,
    person_type: "Director",
  };
}

function defaultLegalFrameworkForEntity(value: unknown) {
  if (isTrustEntity(value)) {
    return "Trust Property Control Act 57 of 1988, as amended";
  }

  if (isCloseCorporationEntity(value)) {
    return "Close Corporations Act 69 of 1984, as amended";
  }

  return "Companies Act 71 of 2008, as amended";
}

function isGenericLegalFramework(value: unknown) {
  const clean = String(value || "").trim().toLowerCase();

  return (
    !clean ||
    clean === "companies act of south africa" ||
    clean === "companies act 71 of 2008, as amended" ||
    clean === "close corporations act of south africa" ||
    clean === "close corporations act 69 of 1984, as amended" ||
    clean === "trust property control act 57 of 1988, as amended"
  );
}

function isCompaniesActEntity(value: unknown) {
  const lower = String(value || "").trim().toLowerCase();
  return lower === "company" || lower.includes("non-profit company") || lower.includes("non profit company");
}

function parseIsoDate(value: unknown) {
  const raw = String(value || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
}

function maxReportingPeriodEnd(startValue: unknown, maximumMonths: number) {
  const start = parseIsoDate(startValue);
  if (!start) return null;

  const maxExclusive = new Date(start.getTime());
  maxExclusive.setUTCMonth(maxExclusive.getUTCMonth() + maximumMonths);
  maxExclusive.setUTCDate(maxExclusive.getUTCDate() - 1);
  return maxExclusive;
}

function reportingPeriodInfo(startValue: unknown, endValue: unknown) {
  const start = parseIsoDate(startValue);
  const end = parseIsoDate(endValue);

  if (!start || !end) {
    return {
      validDates: false,
      days: 0,
      approximateMonths: 0,
      exceeds15Months: false,
      exceeds18Months: false,
    };
  }

  if (end < start) {
    return {
      validDates: true,
      days: -1,
      approximateMonths: 0,
      exceeds15Months: false,
      exceeds18Months: false,
    };
  }

  const days = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
  const max15End = maxReportingPeriodEnd(startValue, 15);
  const max18End = maxReportingPeriodEnd(startValue, 18);
  const exceeds15Months = Boolean(max15End && end > max15End);
  const exceeds18Months = Boolean(max18End && end > max18End);

  // Financial reporting periods are shown by calendar months covered.
  // Example: 1 Jan 2024 to 28 Feb 2026 covers Jan 2024 through Feb 2026 = 26 months.
  const months = Math.max(
    1,
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      (end.getUTCMonth() - start.getUTCMonth()) +
      1,
  );

  return {
    validDates: true,
    days,
    approximateMonths: months,
    exceeds15Months,
    exceeds18Months,
  };
}

export default function ClientSetupPanel({
  engagementId,
  clientName,
  entityType,
  financialYearEnd,
  preparedBy,
  fileType,
  singlePeriod = false,
  onSaved,
}: Props) {
  function priorHeading(yearEnd: string, saved?: string | null) {
    if (singlePeriod) return String(saved || "");
    return makePriorPeriodHeading(yearEnd);
  }
  const [setup, setSetup] = useState<ClientSetup>({
    ...blankSetup,
    registered_name: clientName,
    entity_type: entityType || "Company",
    tax_rate_current_year: isTrustEntity(entityType) ? 45 : 27,
    tax_rate_prior_year: isTrustEntity(entityType) ? 45 : 27,
    practitioner_name: preparedBy || "",
    financial_year_end: financialYearEnd || "",
    current_period_heading: makeCurrentPeriodHeading(financialYearEnd),
    prior_period_heading: priorHeading(financialYearEnd),
  });

  const [people, setPeople] = useState<ClientPerson[]>([]);
  const [savingPersonId, setSavingPersonId] = useState<string | null>(null);
  const [newPerson, setNewPerson] = useState<NewPerson>(() => defaultPersonForEntity(entityType));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  async function loadSetup() {
    setLoading(true);

    try {
      const res = await fetch(`/api/afs/engagements/${engagementId}/client-setup`, {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load client setup.");
      }

      if (data.setup) {
        const savedYearEnd =
          data.setup.financial_year_end || financialYearEnd || "";

        setSetup({
          ...blankSetup,
          ...data.setup,
          ifrs_smes_edition: data.setup.ifrs_smes_edition || defaultSmesEdition(String(data.setup.reporting_period_start || "")),
          financial_year_end: savedYearEnd,
          current_period_heading: makeCurrentPeriodHeading(savedYearEnd),
          prior_period_heading: priorHeading(savedYearEnd, data.setup.prior_period_heading),
        });
      } else {
        setSetup((current) => ({
          ...current,
          financial_year_end: financialYearEnd || "",
          current_period_heading: makeCurrentPeriodHeading(financialYearEnd),
          prior_period_heading: priorHeading(financialYearEnd),
        }));
      }

      setPeople(data.people || []);
    } catch (error: any) {
      alert(error.message || "Failed to load client setup.");
    } finally {
      setLoading(false);
    }
  }

  function notifyClientSetupSignoffRefresh() {
    window.dispatchEvent(
      new CustomEvent("afs-signoff-refresh", {
        detail: {
          engagementId,
          sectionKey: "client-setup",
        },
      }),
    );
  }

  async function saveSetup() {
    setSaving(true);

    try {
      const masterYearEnd = String(setup.financial_year_end || financialYearEnd || "");
      const periodStart = String(setup.reporting_period_start || "").trim();
      const periodInfo = reportingPeriodInfo(periodStart, masterYearEnd);

      if (!periodStart) {
        throw new Error("Reporting period start date is required.");
      }

      if (!periodInfo.validDates || periodInfo.days <= 0) {
        throw new Error("Reporting period start date must be before the financial year end.");
      }

      if (isCompaniesActEntity(setup.entity_type) && periodInfo.exceeds15Months) {
        throw new Error("A South African company / NPC reporting period may not exceed 15 months.");
      }

      if (isCloseCorporationEntity(setup.entity_type) && periodInfo.exceeds18Months) {
        throw new Error("A Close Corporation reporting period may not exceed 18 months.");
      }

      if (setup.basis_of_preparation === "IFRS for SMEs" || setup.basis_of_preparation === "IFRS") {
        const selection = validateFrameworkSelection({
          framework: setup.basis_of_preparation === "IFRS" ? "full_ifrs" : "ifrs_smes",
          smesEdition: setup.basis_of_preparation === "IFRS" ? null : (setup.ifrs_smes_edition || "2015"),
          periodStart,
          earlyAdoptionConfirmed: Boolean(setup.ifrs_smes_early_adoption_confirmed),
          transitionAssessmentCompleted: Boolean(setup.ifrs_smes_transition_assessment_completed),
          comparativesAssessed: Boolean(setup.ifrs_smes_comparatives_assessed),
        }, { requireComparatives: fileType !== "Management Accounts" });
        if (!selection.valid) {
          throw new Error(selection.blockers.join("\n"));
        }
      }

      const setupToSave: ClientSetup = {
        ...setup,
        financial_year_end: masterYearEnd,
        current_period_heading: makeCurrentPeriodHeading(masterYearEnd),
        prior_period_heading: priorHeading(masterYearEnd, setup.prior_period_heading),
      };

      const res = await fetch(`/api/afs/engagements/${engagementId}/client-setup`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(setupToSave),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save client setup.");
      }

      if (setup.basis_of_preparation === "IFRS for SMEs") {
        const returned = data.setup || {};
        if (returned.ifrs_smes_edition !== setupToSave.ifrs_smes_edition ||
            Boolean(returned.ifrs_smes_early_adoption_confirmed) !== Boolean(setupToSave.ifrs_smes_early_adoption_confirmed) ||
            Boolean(returned.ifrs_smes_transition_assessment_completed) !== Boolean(setupToSave.ifrs_smes_transition_assessment_completed) ||
            Boolean(returned.ifrs_smes_comparatives_assessed) !== Boolean(setupToSave.ifrs_smes_comparatives_assessed)) {
          throw new Error("The client-setup API did not confirm that the IFRS for SMEs edition and transition choices were saved. The API/database needs updating before this selection can be relied upon.");
        }
      }

      const savedYearEnd =
        data.engagement?.financial_year_end || setup.financial_year_end || financialYearEnd;

      const savedSetup = {
        ...blankSetup,
        ...data.setup,
        financial_year_end: savedYearEnd,
        current_period_heading: makeCurrentPeriodHeading(savedYearEnd),
        prior_period_heading: priorHeading(savedYearEnd, data.setup?.prior_period_heading),
      };

      setSetup(savedSetup);
      onSaved?.({ setup: savedSetup, engagement: data.engagement || null, people });

      if (data.signoffInvalidated) {
        notifyClientSetupSignoffRefresh();
      }

      alert("Client setup saved.");
    } catch (error: any) {
      alert(error.message || "Failed to save client setup.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadClientLogo(file: File) {
    if (!supabase) {
      alert("Supabase is not configured.");
      return;
    }

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/svg+xml",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please upload a PNG, JPG, WEBP or SVG logo.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("The logo may not be larger than 5 MB.");
      return;
    }

    setUploadingLogo(true);

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() ||
        (file.type === "image/svg+xml" ? "svg" : "png");

      const filePath = `${engagementId}/client-logo-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("afs-client-logos")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("afs-client-logos")
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData.publicUrl;

      if (!publicUrl) {
        throw new Error("The logo uploaded, but no public URL was returned.");
      }

      setSetup((current) => ({
        ...current,
        logo_url: publicUrl,
      }));
    } catch (error: any) {
      alert(error.message || "Failed to upload the client logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  function removeClientLogo() {
    setSetup((current) => ({
      ...current,
      logo_url: "",
    }));
  }

  async function addPerson() {
    if (!newPerson.full_name.trim()) {
      alert("Full name is required.");
      return;
    }

    try {
      const res = await fetch(`/api/afs/engagements/${engagementId}/client-people`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newPerson),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to add person.");
      }

      setPeople((current) => [...current, data.person]);
      setNewPerson(defaultPersonForEntity(setup.entity_type));

      if (data.signoffInvalidated) {
        notifyClientSetupSignoffRefresh();
      }
    } catch (error: any) {
      alert(error.message || "Failed to add person.");
    }
  }

  function updateExistingPerson(
    personId: string,
    field: keyof ClientPerson,
    value: string,
  ) {
    setPeople((current) =>
      current.map((person) =>
        person.id === personId ? { ...person, [field]: value } : person,
      ),
    );
  }

  async function saveExistingPerson(person: ClientPerson) {
    if (!String(person.full_name || "").trim()) {
      alert("Full name is required.");
      return;
    }

    setSavingPersonId(person.id);

    try {
      const res = await fetch(`/api/afs/engagements/${engagementId}/client-people`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personId: person.id,
          person_type: person.person_type,
          full_name: person.full_name,
          nationality: person.nationality || "",
          id_number: person.id_number || "",
          income_tax_number: person.income_tax_number || "",
          appointment_date: person.appointment_date || "",
          resignation_date: person.resignation_date || "",
          email: person.email || "",
          cell: person.cell || "",
        }),
      });

      const responseText = await res.text();
      let data: any = null;

      if (responseText) {
        try {
          data = JSON.parse(responseText);
        } catch {
          throw new Error(
            `Client people API returned an invalid response (HTTP ${res.status}).`,
          );
        }
      }

      if (!res.ok) {
        throw new Error(
          data?.error ||
            `Failed to update person (HTTP ${res.status}). Check that the client-people route exports PATCH.`,
        );
      }

      if (!data?.person) {
        throw new Error(
          "Client people API returned no updated person. Check the client-people PATCH route.",
        );
      }

      setPeople((current) =>
        current.map((row) => (row.id === person.id ? data.person : row)),
      );

      if (data.signoffInvalidated) {
        notifyClientSetupSignoffRefresh();
      }
    } catch (error: any) {
      alert(error.message || "Failed to update person.");
    } finally {
      setSavingPersonId(null);
    }
  }

  async function deletePerson(personId: string) {
    const confirmed = confirm("Delete this person from the AFS setup?");

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/afs/engagements/${engagementId}/client-people`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ personId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete person.");
      }

      setPeople((current) => current.filter((person) => person.id !== personId));

      if (data.signoffInvalidated) {
        notifyClientSetupSignoffRefresh();
      }
    } catch (error: any) {
      alert(error.message || "Failed to delete person.");
    }
  }

  function update(field: keyof ClientSetup, value: string | number | boolean) {
    setSetup((current) => {
      const next = {
        ...current,
        [field]: value,
      };

      if (field === "financial_year_end") {
        next.current_period_heading = makeCurrentPeriodHeading(String(value || ""));
        next.prior_period_heading = priorHeading(
          String(value || ""),
          singlePeriod ? "" : undefined,
        );
      }

      if (field === "ifrs_smes_edition" && value !== current.ifrs_smes_edition) {
        next.ifrs_smes_early_adoption_confirmed = false;
        next.ifrs_smes_transition_assessment_completed = false;
        next.ifrs_smes_comparatives_assessed = false;
      }

      if (field === "entity_type") {
        next.tax_rate_current_year = isTrustEntity(value) ? 45 : 27;
        next.tax_rate_prior_year = isTrustEntity(value) ? 45 : 27;
        if (isGenericLegalFramework(current.legal_framework)) {
          next.legal_framework = defaultLegalFrameworkForEntity(value);
        }
      }

      return next;
    });

    if (field === "entity_type") {
      setNewPerson((current) => ({
        ...current,
        person_type: isTrustEntity(value)
          ? "Trustee"
          : isCloseCorporationEntity(value)
            ? "Member"
            : current.person_type === "Trustee" || current.person_type === "Member"
              ? "Director"
              : current.person_type,
      }));
    }
  }

  function copyAddress(
    sourcePrefix: "registered_office" | "physical_address" | "postal_address",
    targetPrefix: "registered_office" | "physical_address" | "postal_address",
  ) {
    setSetup((current) => ({
      ...current,
      [`${targetPrefix}_line_1`]: current[`${sourcePrefix}_line_1` as keyof ClientSetup] || "",
      [`${targetPrefix}_line_2`]: current[`${sourcePrefix}_line_2` as keyof ClientSetup] || "",
      [`${targetPrefix}_city`]: current[`${sourcePrefix}_city` as keyof ClientSetup] || "",
      [`${targetPrefix}_province`]: current[`${sourcePrefix}_province` as keyof ClientSetup] || "",
      [`${targetPrefix}_postal_code`]:
        current[`${sourcePrefix}_postal_code` as keyof ClientSetup] || "",
    }));
  }

  function updatePerson(field: keyof NewPerson, value: string) {
    setNewPerson((current) => ({
      ...current,
      [field]: value,
    }));
  }

  useEffect(() => {
    loadSetup();
  }, [engagementId]);

  if (loading) {
    return <section style={styles.card}>Loading client setup...</section>;
  }

  return (
    <section style={styles.wrapper}>
      <div style={styles.actionBar}>
        <div>
          <h3 style={styles.pageTitle}>Client Setup</h3>
          <p style={styles.pageText}>
            Capture the core information used for the AFS, reports, minutes and
            finalisation documents.
          </p>
        </div>

        <button style={styles.primaryButton} onClick={saveSetup} disabled={saving}>
          {saving ? "Saving..." : "Save client setup"}
        </button>
      </div>

      <SetupSection title="General Information">
        <Field label="Registered name">
          <input
            style={styles.input}
            value={setup.registered_name || ""}
            onChange={(e) => update("registered_name", e.target.value)}
          />
        </Field>

        <Field
          label={
            isTrustEntity(setup.entity_type)
              ? "Trust registration number"
              : "Registration number"
          }
        >
          <input
            style={styles.input}
            value={setup.registration_number || ""}
            onChange={(e) => update("registration_number", e.target.value)}
          />
        </Field>

        <Field label="Entity type">
          <select
            style={styles.input}
            value={setup.entity_type || ""}
            onChange={(e) => update("entity_type", e.target.value)}
          >
            <option value="Company">Company</option>
            <option value="Close Corporation">Close Corporation</option>
            <option value="Trust">Trust</option>
            <option value="Sole Proprietor">Sole Proprietor</option>
            <option value="Partnership">Partnership</option>
            <option value="Non-Profit Company">Non-Profit Company</option>
          </select>
        </Field>

        {isTrustEntity(setup.entity_type) ? (
          <Field label="Type of trust">
            <input
              style={styles.input}
              value={setup.type_of_trust || ""}
              onChange={(e) => update("type_of_trust", e.target.value)}
              placeholder="e.g. Inter vivos trust"
            />
          </Field>
        ) : null}

        <Field label="Reporting period start">
          <input
            style={styles.input}
            type="date"
            value={setup.reporting_period_start || ""}
            onChange={(e) => update("reporting_period_start", e.target.value)}
          />
        </Field>

        <Field label="Financial year end">
          <input
            style={styles.input}
            type="date"
            value={setup.financial_year_end || ""}
            onChange={(e) => update("financial_year_end", e.target.value)}
          />
        </Field>

        {setup.reporting_period_start && setup.financial_year_end ? (() => {
          const info = reportingPeriodInfo(setup.reporting_period_start, setup.financial_year_end);
          const companyLimitError = isCompaniesActEntity(setup.entity_type) && info.exceeds15Months;
          const ccLimitError = isCloseCorporationEntity(setup.entity_type) && info.exceeds18Months;
          const dateError = info.validDates && info.days <= 0;
          const periodLimitError = companyLimitError || ccLimitError;

          return (
            <div style={{ gridColumn: "1 / -1" }}>
              <div
                style={{
                  padding: "8px 10px",
                  border: `1px solid ${periodLimitError || dateError ? "#b91c1c" : "#cbd5e1"}`,
                  background: periodLimitError || dateError ? "#fff7f7" : "#f8fafc",
                  fontSize: 12,
                  lineHeight: 1.4,
                }}
              >
                {dateError ? (
                  <strong>Reporting period start must be before the financial year end.</strong>
                ) : companyLimitError ? (
                  <strong>Invalid reporting period: South African companies / NPCs may not exceed 15 months.</strong>
                ) : ccLimitError ? (
                  <strong>Invalid reporting period: Close Corporations may not exceed 18 months.</strong>
                ) : (
                  <>
                    Reporting period: <strong>{info.approximateMonths} month{info.approximateMonths === 1 ? "" : "s"}</strong>
                    {info.approximateMonths !== 12 ? " — non-standard reporting period." : " — standard reporting period."}
                  </>
                )}
              </div>
            </div>
          );
        })() : null}

        <Field label="Trading name">
          <input
            style={styles.input}
            value={setup.trading_name || ""}
            onChange={(e) => update("trading_name", e.target.value)}
          />
        </Field>

        <Field label="AFS cover logo">
          <div style={styles.logoField}>
            {setup.logo_url ? (
              <div style={styles.logoPreviewWrap}>
                <img
                  src={setup.logo_url}
                  alt="Client logo"
                  style={styles.logoPreview}
                />
              </div>
            ) : (
              <div style={styles.logoPlaceholder}>No logo uploaded</div>
            )}

            <div style={styles.logoActions}>
              <label style={styles.secondaryButton}>
                {uploadingLogo
                  ? "Uploading..."
                  : setup.logo_url
                    ? "Replace logo"
                    : "Upload logo"}
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                  disabled={uploadingLogo}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.currentTarget.value = "";

                    if (file) {
                      void uploadClientLogo(file);
                    }
                  }}
                  style={{ display: "none" }}
                />
              </label>

              {setup.logo_url ? (
                <button
                  type="button"
                  style={styles.removeLogoButton}
                  onClick={removeClientLogo}
                  disabled={uploadingLogo}
                >
                  Remove
                </button>
              ) : null}
            </div>

            <div style={styles.logoHelp}>
              PNG, JPG, WEBP or SVG. Maximum 5 MB. Click “Save client setup”
              after uploading or removing the logo.
            </div>
          </div>
        </Field>

        <Field label="Country">
          <input
            style={styles.input}
            value={setup.country || ""}
            onChange={(e) => update("country", e.target.value)}
          />
        </Field>

        <Field label="Currency">
          <input
            style={styles.input}
            value={setup.currency || ""}
            onChange={(e) => update("currency", e.target.value)}
          />
        </Field>

        <Field label="Currency symbol">
          <input
            style={styles.input}
            value={setup.currency_symbol || ""}
            onChange={(e) => update("currency_symbol", e.target.value)}
          />
        </Field>

        <Field label="Legal framework">
          <input
            style={styles.input}
            value={
              isGenericLegalFramework(setup.legal_framework)
                ? defaultLegalFrameworkForEntity(setup.entity_type)
                : setup.legal_framework || ""
            }
            onChange={(e) => update("legal_framework", e.target.value)}
          />
        </Field>

        <Field label="Nature of business">
          <input
            style={styles.input}
            value={setup.nature_of_business || ""}
            onChange={(e) => update("nature_of_business", e.target.value)}
          />
        </Field>
      </SetupSection>

      <SetupSection title="Engagement Settings">
        <Field label="Basis of preparation">
          <select
            style={styles.input}
            value={setup.basis_of_preparation || ""}
            onChange={(e) => update("basis_of_preparation", e.target.value)}
          >
            <option value="IFRS for SMEs">IFRS for SMEs</option>
            <option value="IFRS">IFRS</option>
            <option value="Modified cash basis">Modified cash basis</option>
            <option value="Other">Other</option>
          </select>
        </Field>

        {setup.basis_of_preparation === "IFRS for SMEs" ? (
          <div style={{ gridColumn: "1 / -1", border: "1px solid #cbd5e1", padding: 12, background: "#f8fafc", display: "grid", gap: 10 }}>
            <strong>IFRS for SMEs edition and transition</strong>
            <span style={styles.fieldHelp}>
              The 2025 Third Edition can be adopted early. Selecting the edition does not itself complete the accounting policy, recognition, measurement and comparative transition work.
            </span>
            <Field label="IFRS for SMEs edition">
              <select style={styles.input} value={setup.ifrs_smes_edition || "2015"}
                onChange={(e) => update("ifrs_smes_edition", e.target.value)}>
                <option value="2015">2015 Edition (existing)</option>
                <option value="2025">2025 Third Edition</option>
              </select>
            </Field>
            {setup.ifrs_smes_edition === "2025" ? (
              <div style={{ display: "grid", gap: 10 }}>
                {String(setup.reporting_period_start || "") < "2027-01-01" ? (
                  <label style={{ fontSize: 12 }}>
                    <input type="checkbox" checked={Boolean(setup.ifrs_smes_early_adoption_confirmed)}
                      onChange={(e) => update("ifrs_smes_early_adoption_confirmed", e.target.checked)} />
                    {" "}The entity elects to apply the complete 2025 Third Edition early.
                  </label>
                ) : null}
                <label style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={Boolean(setup.ifrs_smes_transition_assessment_completed)}
                    onChange={(e) => update("ifrs_smes_transition_assessment_completed", e.target.checked)} />
                  {" "}Appendix A transition requirements, exemptions and exceptions have been assessed.
                </label>
                <label style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={Boolean(setup.ifrs_smes_comparatives_assessed)}
                    onChange={(e) => update("ifrs_smes_comparatives_assessed", e.target.checked)} />
                  {" "}Comparatives and required retrospective adjustments have been assessed.
                </label>
                <span style={styles.fieldHelp}>These confirmations document the preparer's assessment; they do not automatically apply accounting adjustments or publish an early-adoption disclosure.</span>
              </div>
            ) : null}
          </div>
        ) : null}

        <Field label="Type of engagement">
          <select
            style={styles.input}
            value={setup.type_of_engagement || ""}
            onChange={(e) => update("type_of_engagement", e.target.value)}
          >
            <option value="Compilation">Compilation</option>
            <option value="Independent Review">Independent Review</option>
            <option value="Audit">Audit</option>
            <option value="Accounting Officer">Accounting Officer</option>
          </select>
        </Field>

        <Field label="Report required">
          <select
            style={styles.input}
            value={setup.report_required || ""}
            onChange={(e) => update("report_required", e.target.value)}
          >
            <option value="Practitioner compilation report">
              Practitioner compilation report
            </option>
            <option value="Independent reviewer's report">
              Independent reviewer's report
            </option>
            <option value="Independent auditor's report">
              Independent auditor's report
            </option>
            <option value="Accounting officer's report">
              Accounting officer's report
            </option>
          </select>
        </Field>

        <Field label="Industry">
          <input
            style={styles.input}
            value={setup.industry || ""}
            onChange={(e) => update("industry", e.target.value)}
          />
        </Field>

        <Field label="Group description">
          <input
            style={styles.input}
            value={setup.group_description || ""}
            onChange={(e) => update("group_description", e.target.value)}
          />
        </Field>

        <Field label="Parent entity">
          <input
            style={styles.input}
            value={setup.parent_entity || ""}
            onChange={(e) => update("parent_entity", e.target.value)}
          />
        </Field>
      </SetupSection>

      <SetupSection title="Tax Information">
        <Field label="Income tax number">
          <input
            style={styles.input}
            value={setup.income_tax_number || ""}
            onChange={(e) => update("income_tax_number", e.target.value)}
          />
        </Field>

        <Field label="VAT number">
          <input
            style={styles.input}
            value={setup.vat_number || ""}
            onChange={(e) => update("vat_number", e.target.value)}
          />
        </Field>

        <Field label="PAYE number">
          <input
            style={styles.input}
            value={setup.paye_number || ""}
            onChange={(e) => update("paye_number", e.target.value)}
          />
        </Field>

        <Field label="SDL number">
          <input
            style={styles.input}
            value={setup.sdl_number || ""}
            onChange={(e) => update("sdl_number", e.target.value)}
          />
        </Field>

        <Field label="UIF number">
          <input
            style={styles.input}
            value={setup.uif_number || ""}
            onChange={(e) => update("uif_number", e.target.value)}
          />
        </Field>

        <Field label="Assessed loss brought forward">
          <div style={styles.taxLossField}>
            <input
              style={styles.input}
              type="number"
              min="0"
              step="0.01"
              value={setup.tax_loss_prior_year ?? ""}
              onChange={(e) => {
                const raw = e.target.value;

                if (raw === "") {
                  update("tax_loss_prior_year", "");
                  return;
                }

                const amount = Number(raw);

                update(
                  "tax_loss_prior_year",
                  Number.isFinite(amount) ? Math.max(0, amount) : "",
                );
              }}
              placeholder="Example: 250000"
            />
            <span style={styles.fieldHelp}>
              Enter the unused assessed loss brought forward as a positive amount.
              Example: an assessed loss of R250,000 must be entered as 250000, not
              -250000. PracticePilot deducts the available loss in the Tax Calculator.
            </span>
          </div>
        </Field>

        <Field label="Tax rate current year">
          <input
            style={styles.input}
            type="number"
            value={reportingTaxRate(setup,"current")}
            readOnly={isTrustEntity(setup.entity_type)}
            onChange={(e) => update("tax_rate_current_year", e.target.value)}
          />
        </Field>

        <Field label="Tax rate prior year">
          <input
            style={styles.input}
            type="number"
            value={reportingTaxRate(setup,"prior")}
            readOnly={isTrustEntity(setup.entity_type)}
            onChange={(e) => update("tax_rate_prior_year", e.target.value)}
          />
        </Field>
      </SetupSection>

      <SetupSection title="Contact Information">
        <AddressBlock
          title="Registered office"
          prefix="registered_office"
          setup={setup}
          update={update}
        />

        <AddressBlock
          title="Physical address"
          prefix="physical_address"
          setup={setup}
          update={update}
          copyActions={[
            {
              label: "Copy registered",
              onClick: () => copyAddress("registered_office", "physical_address"),
            },
          ]}
        />

        <AddressBlock
          title="Postal address"
          prefix="postal_address"
          setup={setup}
          update={update}
          copyActions={[
            {
              label: "Copy registered",
              onClick: () => copyAddress("registered_office", "postal_address"),
            },
            {
              label: "Copy physical",
              onClick: () => copyAddress("physical_address", "postal_address"),
            },
          ]}
        />

        <Field label="Banker">
          <input
            style={styles.input}
            value={setup.banker_name || ""}
            onChange={(e) => update("banker_name", e.target.value)}
          />
        </Field>

        <Field label="Account holder">
          <input
            style={styles.input}
            value={setup.account_holder || ""}
            onChange={(e) => update("account_holder", e.target.value)}
          />
        </Field>

        <Field label="Account type">
          <input
            style={styles.input}
            value={setup.account_type || ""}
            onChange={(e) => update("account_type", e.target.value)}
          />
        </Field>
      </SetupSection>

      <SetupSection
        title={
          isTrustEntity(setup.entity_type)
            ? "Trustees and Beneficiaries"
            : isCloseCorporationEntity(setup.entity_type)
              ? "Members"
              : "Directors / Members / Trustees"
        }
      >
        <div style={styles.peopleArea}>
          <div style={styles.peopleForm}>
            <Field label="Type">
              <select
                style={styles.input}
                value={newPerson.person_type}
                onChange={(e) => updatePerson("person_type", e.target.value)}
              >
                {isTrustEntity(setup.entity_type) ? (
                  <>
                    <option value="Trustee">Trustee</option>
                    <option value="Beneficiary">Beneficiary</option>
                    <option value="Other">Other</option>
                  </>
                ) : isCloseCorporationEntity(setup.entity_type) ? (
                  <>
                    <option value="Member">Member</option>
                    <option value="Other">Other</option>
                  </>
                ) : (
                  <>
                    <option value="Director">Director</option>
                    <option value="Member">Member</option>
                    <option value="Trustee">Trustee</option>
                    <option value="Shareholder">Shareholder</option>
                    <option value="Other">Other</option>
                  </>
                )}
              </select>
            </Field>

            <Field label="Full name">
              <input
                style={styles.input}
                value={newPerson.full_name}
                onChange={(e) => updatePerson("full_name", e.target.value)}
              />
            </Field>

            <Field label="Nationality">
              <input
                style={styles.input}
                value={newPerson.nationality}
                onChange={(e) => updatePerson("nationality", e.target.value)}
              />
            </Field>

            <Field label="ID number">
              <input
                style={styles.input}
                value={newPerson.id_number}
                onChange={(e) => updatePerson("id_number", e.target.value)}
              />
            </Field>

            <Field label="Income tax number">
              <input
                style={styles.input}
                value={newPerson.income_tax_number}
                onChange={(e) =>
                  updatePerson("income_tax_number", e.target.value)
                }
              />
            </Field>

            <Field label="Appointment date">
              <input
                style={styles.input}
                type="date"
                value={newPerson.appointment_date}
                onChange={(e) => updatePerson("appointment_date", e.target.value)}
              />
            </Field>

            <Field label="Resignation date">
              <input
                style={styles.input}
                type="date"
                value={newPerson.resignation_date}
                onChange={(e) => updatePerson("resignation_date", e.target.value)}
              />
            </Field>

            <Field label="Email">
              <input
                style={styles.input}
                value={newPerson.email}
                onChange={(e) => updatePerson("email", e.target.value)}
              />
            </Field>

            <Field label="Cell">
              <input
                style={styles.input}
                value={newPerson.cell}
                onChange={(e) => updatePerson("cell", e.target.value)}
              />
            </Field>

            <button type="button" style={styles.primaryButton} onClick={addPerson}>
              Add person
            </button>
          </div>

          {people.length === 0 ? (
            <p style={styles.emptyText}>
              {isTrustEntity(setup.entity_type)
                ? "No trustees or beneficiaries added yet."
                : "No people added yet."}
            </p>
          ) : (
            <table style={styles.peopleTable}>
              <thead>
                <tr>
                  <th style={styles.th}>Type</th>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Nationality</th>
                  <th style={styles.th}>ID number</th>
                  <th style={styles.th}>Tax number</th>
                  <th style={styles.th}>Appointment</th>
                  <th style={styles.th}></th>
                </tr>
              </thead>
              <tbody>
                {people.map((person) => (
                  <tr key={person.id}>
                    <td style={styles.td}>
                      <select
                        style={styles.input}
                        value={person.person_type || ""}
                        onChange={(e) =>
                          updateExistingPerson(person.id, "person_type", e.target.value)
                        }
                      >
                        {isTrustEntity(setup.entity_type) ? (
                          <>
                            <option value="Trustee">Trustee</option>
                            <option value="Beneficiary">Beneficiary</option>
                            <option value="Other">Other</option>
                          </>
                        ) : isCloseCorporationEntity(setup.entity_type) ? (
                          <>
                            <option value="Member">Member</option>
                            <option value="Other">Other</option>
                          </>
                        ) : (
                          <>
                            <option value="Director">Director</option>
                            <option value="Member">Member</option>
                            <option value="Trustee">Trustee</option>
                            <option value="Shareholder">Shareholder</option>
                            <option value="Other">Other</option>
                          </>
                        )}
                      </select>
                    </td>

                    <td style={styles.td}>
                      <input
                        style={styles.input}
                        value={person.full_name || ""}
                        onChange={(e) =>
                          updateExistingPerson(person.id, "full_name", e.target.value)
                        }
                      />
                    </td>

                    <td style={styles.td}>
                      <input
                        style={styles.input}
                        value={person.nationality || ""}
                        onChange={(e) =>
                          updateExistingPerson(person.id, "nationality", e.target.value)
                        }
                      />
                    </td>

                    <td style={styles.td}>
                      <input
                        style={styles.input}
                        value={person.id_number || ""}
                        onChange={(e) =>
                          updateExistingPerson(person.id, "id_number", e.target.value)
                        }
                      />
                    </td>

                    <td style={styles.td}>
                      <input
                        style={styles.input}
                        value={person.income_tax_number || ""}
                        onChange={(e) =>
                          updateExistingPerson(
                            person.id,
                            "income_tax_number",
                            e.target.value,
                          )
                        }
                      />
                    </td>

                    <td style={styles.td}>
                      <input
                        style={styles.input}
                        type="date"
                        value={person.appointment_date || ""}
                        onChange={(e) =>
                          updateExistingPerson(
                            person.id,
                            "appointment_date",
                            e.target.value,
                          )
                        }
                      />
                    </td>

                    <td style={styles.tdRight}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          style={styles.primaryButton}
                          disabled={savingPersonId === person.id}
                          onClick={() => saveExistingPerson(person)}
                        >
                          {savingPersonId === person.id ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          style={styles.deleteButton}
                          onClick={() => deletePerson(person.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </SetupSection>

      <SetupSection
        title={
          isTrustEntity(setup.entity_type)
            ? "Tax Representative"
            : isCloseCorporationEntity(setup.entity_type)
              ? "Public Officer"
              : "Public Officer and Secretary"
        }
      >
        <Field label={isTrustEntity(setup.entity_type) ? "Tax representative name" : "Public officer name"}>
          <input
            style={styles.input}
            value={setup.public_officer_name || ""}
            onChange={(e) => update("public_officer_name", e.target.value)}
          />
        </Field>

        <Field label={isTrustEntity(setup.entity_type) ? "Tax representative email" : "Public officer email"}>
          <input
            style={styles.input}
            value={setup.public_officer_email || ""}
            onChange={(e) => update("public_officer_email", e.target.value)}
          />
        </Field>

        <Field label={isTrustEntity(setup.entity_type) ? "Tax representative cell" : "Public officer cell"}>
          <input
            style={styles.input}
            value={setup.public_officer_cell || ""}
            onChange={(e) => update("public_officer_cell", e.target.value)}
          />
        </Field>

        <Field label={isTrustEntity(setup.entity_type) ? "Tax representative income tax number" : "Public officer income tax number"}>
          <input
            style={styles.input}
            value={setup.public_officer_income_tax_number || ""}
            onChange={(e) =>
              update("public_officer_income_tax_number", e.target.value)
            }
          />
        </Field>

        <Field label={isTrustEntity(setup.entity_type) ? "Tax representative ID number" : "Public officer ID number"}>
          <input
            style={styles.input}
            value={setup.public_officer_id_number || ""}
            onChange={(e) => update("public_officer_id_number", e.target.value)}
          />
        </Field>

        {!isTrustEntity(setup.entity_type) &&
        !isCloseCorporationEntity(setup.entity_type) ? (
          <>
            <Field label="Secretary name">
              <input
                style={styles.input}
                value={setup.secretary_name || ""}
                onChange={(e) => update("secretary_name", e.target.value)}
              />
            </Field>

            <Field label="Secretary address">
              <textarea
                style={{ ...styles.input, minHeight: 80 }}
                value={setup.secretary_address || ""}
                onChange={(e) => update("secretary_address", e.target.value)}
              />
            </Field>
          </>
        ) : null}
      </SetupSection>

      <SetupSection title="Dates and Sign-offs">
        <Field
          label={
            isTrustEntity(setup.entity_type)
              ? "Number of trustees"
              : isCloseCorporationEntity(setup.entity_type)
                ? "Number of members"
                : "Number of directors"
          }
        >
          <input
            style={styles.input}
            type="number"
            value={setup.number_of_directors ?? 0}
            onChange={(e) => update("number_of_directors", e.target.value)}
          />
        </Field>

        <Field
          label={
            isTrustEntity(setup.entity_type)
              ? "Date trust registered / established"
              : isCloseCorporationEntity(setup.entity_type)
                ? "Date of registration"
                : "Date of incorporation"
          }
        >
          <input
            style={styles.input}
            type="date"
            value={setup.date_of_incorporation || ""}
            onChange={(e) => update("date_of_incorporation", e.target.value)}
          />
        </Field>

        <Field label="Signature date">
          <input
            style={styles.input}
            type="date"
            value={setup.signature_date || ""}
            onChange={(e) => update("signature_date", e.target.value)}
          />
        </Field>

        <Field label="AFS approval date">
          <input
            style={styles.input}
            type="date"
            value={setup.afs_approval_date || ""}
            onChange={(e) => update("afs_approval_date", e.target.value)}
          />
        </Field>
      </SetupSection>

      <SetupSection title="Firm and Practitioner Details">
        <Field label="Practitioner name">
          <input
            style={styles.input}
            value={setup.practitioner_name || ""}
            onChange={(e) => update("practitioner_name", e.target.value)}
          />
        </Field>

        <Field label="Practitioner designation">
          <input
            style={styles.input}
            value={setup.practitioner_designation || ""}
            onChange={(e) => update("practitioner_designation", e.target.value)}
          />
        </Field>

        <Field label="Practice / firm name">
          <input
            style={styles.input}
            value={setup.practice_name || ""}
            onChange={(e) => update("practice_name", e.target.value)}
          />
        </Field>

        <Field label="Place of signature">
          <input
            style={styles.input}
            value={setup.place_of_signature || ""}
            onChange={(e) => update("place_of_signature", e.target.value)}
          />
        </Field>
      </SetupSection>

      <SetupSection title="Report Settings">
        <Field label="Current period heading">
          <div style={styles.automaticField}>
            <input
              style={{ ...styles.input, background: "#f8fafc" }}
              value={makeCurrentPeriodHeading(String(setup.financial_year_end || ""))}
              readOnly
            />
            <span style={styles.fieldHelp}>
              Automatic from Financial year end above.
            </span>
          </div>
        </Field>

        <Field label="Prior period heading">
          <div style={styles.automaticField}>
            <input
              style={{ ...styles.input, background: "#f8fafc" }}
              value={priorHeading(
                String(setup.financial_year_end || ""),
                setup.prior_period_heading,
              )}
              readOnly
            />
            <span style={styles.fieldHelp}>
              {singlePeriod
                ? "Not used. A new management accounts file has one current period and no prior-year figures."
                : "Automatic comparative date from Financial year end."}
            </span>
          </div>
        </Field>

        {isTrustEntity(setup.entity_type) ? (
          <>
            <Field label="Trust capital / accumulated funds wording override">
              <textarea
                style={styles.textarea}
                value={setup.share_capital_note || ""}
                onChange={(e) => update("share_capital_note", e.target.value)}
                placeholder="Leave blank to use the default trust wording."
              />
            </Field>

            <Field label="Trustee / beneficiary wording override">
              <textarea
                style={styles.textarea}
                value={setup.shareholder_note || ""}
                onChange={(e) => update("shareholder_note", e.target.value)}
                placeholder="Leave blank to use the default trust wording."
              />
            </Field>
          </>
        ) : isCloseCorporationEntity(setup.entity_type) ? (
          <>
            <Field label="Member's contribution note / wording override">
              <textarea
                style={styles.textarea}
                value={setup.share_capital_note || ""}
                onChange={(e) => update("share_capital_note", e.target.value)}
                placeholder="Leave blank to use the default wording."
              />
            </Field>

            <Field label="Members / ownership wording override">
              <textarea
                style={styles.textarea}
                value={setup.shareholder_note || ""}
                onChange={(e) => update("shareholder_note", e.target.value)}
                placeholder="Leave blank to use the default wording."
              />
            </Field>
          </>
        ) : (
          <>
            <Field label="Authorised ordinary shares">
              <input
                style={styles.input}
                value={setup.authorised_ordinary_shares || ""}
                onChange={(e) => update("authorised_ordinary_shares", e.target.value)}
                placeholder="Example: 1 000"
              />
            </Field>

            <Field label="Authorised ordinary share par value">
              <input
                style={styles.input}
                value={setup.authorised_ordinary_share_par_value || ""}
                onChange={(e) =>
                  update("authorised_ordinary_share_par_value", e.target.value)
                }
                placeholder="Example: 1.00"
              />
            </Field>

            <Field label="Issued ordinary shares">
              <input
                style={styles.input}
                value={setup.issued_ordinary_shares || ""}
                onChange={(e) => update("issued_ordinary_shares", e.target.value)}
                placeholder="Example: 100"
              />
            </Field>

            <Field label="Issued ordinary share par value">
              <input
                style={styles.input}
                value={setup.issued_ordinary_share_par_value || ""}
                onChange={(e) =>
                  update("issued_ordinary_share_par_value", e.target.value)
                }
                placeholder="Example: 1.00"
              />
            </Field>

            <Field label="Share capital note / wording override">
              <textarea
                style={styles.textarea}
                value={setup.share_capital_note || ""}
                onChange={(e) => update("share_capital_note", e.target.value)}
                placeholder="Leave blank to use the default wording."
              />
            </Field>

            <Field label="Shareholder / ownership wording override">
              <textarea
                style={styles.textarea}
                value={setup.shareholder_note || ""}
                onChange={(e) => update("shareholder_note", e.target.value)}
                placeholder="Leave blank to use the default wording."
              />
            </Field>
          </>
        )}
      </SetupSection>
    </section>
  );
}

function SetupSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(title === "General Information");

  return (
    <section style={styles.card}>
      <button
        type="button"
        style={styles.sectionToggle}
        onClick={() => setOpen((current) => !current)}
      >
        <h4 style={styles.sectionTitle}>{title}</h4>
        <span style={styles.toggleText}>{open ? "Hide" : "Show"}</span>
      </button>

      {open && <div style={styles.formGrid}>{children}</div>}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label style={styles.label}>
      {label}
      {children}
    </label>
  );
}

function AddressBlock({
  title,
  prefix,
  setup,
  update,
  copyActions = [],
}: {
  title: string;
  prefix: "registered_office" | "physical_address" | "postal_address";
  setup: ClientSetup;
  update: (field: keyof ClientSetup, value: string | number) => void;
  copyActions?: Array<{
    label: string;
    onClick: () => void;
  }>;
}) {
  const line1 = `${prefix}_line_1` as keyof ClientSetup;
  const line2 = `${prefix}_line_2` as keyof ClientSetup;
  const city = `${prefix}_city` as keyof ClientSetup;
  const province = `${prefix}_province` as keyof ClientSetup;
  const postalCode = `${prefix}_postal_code` as keyof ClientSetup;

  return (
    <div style={styles.addressBox}>
      <div style={styles.addressHeader}>
        <strong style={styles.addressTitle}>{title}</strong>

        {copyActions.length > 0 ? (
          <div style={styles.addressActions}>
            {copyActions.map((action) => (
              <button
                key={action.label}
                type="button"
                style={styles.addressCopyButton}
                onClick={action.onClick}
              >
                {action.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <input
        style={styles.input}
        value={String(setup[line1] || "")}
        onChange={(e) => update(line1, e.target.value)}
        placeholder="Address line 1"
      />

      <input
        style={styles.input}
        value={String(setup[line2] || "")}
        onChange={(e) => update(line2, e.target.value)}
        placeholder="Address line 2"
      />

      <input
        style={styles.input}
        value={String(setup[city] || "")}
        onChange={(e) => update(city, e.target.value)}
        placeholder="City"
      />

      <input
        style={styles.input}
        value={String(setup[province] || "")}
        onChange={(e) => update(province, e.target.value)}
        placeholder="Province"
      />

      <input
        style={styles.input}
        value={String(setup[postalCode] || "")}
        onChange={(e) => update(postalCode, e.target.value)}
        placeholder="Postal code"
      />
    </div>
  );
}

function parseFinancialYearEnd(financialYearEnd: string) {
  const match = String(financialYearEnd || "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  return { year, month, day };
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function makeCurrentPeriodHeading(financialYearEnd: string) {
  const parsed = parseFinancialYearEnd(financialYearEnd);
  if (!parsed) return "";

  return `Year ended ${formatDateLongParts(
    parsed.year,
    parsed.month,
    parsed.day,
  )}`;
}

function makePriorPeriodHeading(financialYearEnd: string) {
  const parsed = parseFinancialYearEnd(financialYearEnd);
  if (!parsed) return "";

  const priorYear = parsed.year - 1;
  const priorDay = Math.min(
    parsed.day,
    daysInMonth(priorYear, parsed.month),
  );

  return `Year ended ${formatDateLongParts(
    priorYear,
    parsed.month,
    priorDay,
  )}`;
}

function makeLegacyPriorPeriodHeading(financialYearEnd: string) {
  if (!financialYearEnd) return "";

  const date = new Date(financialYearEnd);
  if (Number.isNaN(date.getTime())) return "";

  date.setFullYear(date.getFullYear() - 1);

  return `Year ended ${formatDateLong(date)}`;
}

function resolvePriorPeriodHeading(
  savedHeading: unknown,
  financialYearEnd: string,
) {
  const saved = String(savedHeading || "").trim();
  const correct = makePriorPeriodHeading(financialYearEnd);

  if (!saved) return correct;

  const legacy = makeLegacyPriorPeriodHeading(financialYearEnd);

  // Migrate only the old automatically generated heading.
  // Genuine manual overrides remain untouched.
  if (saved === legacy) return correct;

  return saved;
}

function formatDateLongParts(year: number, month: number, day: number) {
  return new Intl.DateTimeFormat("en-ZA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatDateLong(date: Date) {
  return new Intl.DateTimeFormat("en-ZA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    display: "grid",
    gap: "10px",
  },
  actionBar: {
    background: "white",
    border: "1px solid #cbd5e1",
    borderRadius: "0px",
    padding: "12px",
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "center",
  },
  pageTitle: {
    margin: 0,
    fontSize: "19px",
  },
  pageText: {
    margin: "6px 0 0",
    color: "#64748b",
    fontSize: "13px",
  },
  card: {
    background: "white",
    border: "1px solid #cbd5e1",
    borderRadius: "0px",
    padding: "0px",
    boxShadow: "none",
  },
  sectionToggle: {
    width: "100%",
    border: "none",
    borderBottom: "1px solid #e2e8f0",
    background: "#f8fafc",
    padding: "10px 12px",
    margin: 0,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    textAlign: "left",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "16px",
  },
  toggleText: {
    fontSize: "12px",
    fontWeight: 800,
    color: "#2563eb",
  },
  formGrid: {
    marginTop: "0px",
    padding: "12px",
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "10px",
    alignItems: "start",
  },
  label: {
    display: "grid",
    gap: "6px",
    fontSize: "12px",
    fontWeight: 800,
    color: "#334155",
  },
  automaticField: {
    display: "grid",
    gap: "5px",
  },
  taxLossField: {
    display: "grid",
    gap: "5px",
  },
  fieldHelp: {
    color: "#64748b",
    fontSize: "10px",
    fontWeight: 500,
    lineHeight: 1.35,
  },

  input: {
    width: "100%",
    border: "1px solid #cbd5e1",
    borderRadius: "0px",
    padding: "8px 9px",
    fontSize: "13px",
    outline: "none",
    color: "#111827",
    background: "white",
    boxSizing: "border-box",
  },
  textarea: {
    width: "100%",
    minHeight: "88px",
    border: "1px solid #cbd5e1",
    borderRadius: "0px",
    padding: "8px 9px",
    fontSize: "13px",
    outline: "none",
    color: "#111827",
    background: "white",
    boxSizing: "border-box",
    fontFamily: "inherit",
    resize: "vertical",
  },
  primaryButton: {
    border: "1px solid #0f172a",
    borderRadius: "0px",
    padding: "9px 13px",
    background: "#0f172a",
    color: "white",
    fontWeight: 800,
    fontSize: "13px",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  logoField: {
    display: "grid",
    gap: "8px",
  },
  logoPreviewWrap: {
    minHeight: "92px",
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    padding: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  logoPreview: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "72px",
    objectFit: "contain",
  },
  logoPlaceholder: {
    minHeight: "92px",
    border: "1px dashed #94a3b8",
    background: "#f8fafc",
    color: "#64748b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "12px",
    fontWeight: 600,
  },
  logoActions: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  secondaryButton: {
    border: "1px solid #0f172a",
    padding: "7px 10px",
    background: "#ffffff",
    color: "#0f172a",
    fontWeight: 800,
    fontSize: "12px",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  removeLogoButton: {
    border: "1px solid #dc2626",
    padding: "7px 10px",
    background: "#ffffff",
    color: "#b91c1c",
    fontWeight: 800,
    fontSize: "12px",
    cursor: "pointer",
  },
  logoHelp: {
    color: "#64748b",
    fontSize: "10px",
    fontWeight: 500,
    lineHeight: 1.35,
  },
  deleteButton: {
    border: "1px solid #dc2626",
    borderRadius: "0px",
    padding: "6px 9px",
    background: "#ffffff",
    color: "#b91c1c",
    fontWeight: 800,
    fontSize: "12px",
    cursor: "pointer",
  },
  addressBox: {
    border: "1px solid #e2e8f0",
    borderRadius: "0px",
    padding: "10px",
    display: "grid",
    gap: "8px",
    background: "#f8fafc",
  },
  addressHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    minHeight: "26px",
  },
  addressTitle: {
    fontSize: "13px",
    color: "#111827",
  },
  addressActions: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  addressCopyButton: {
    border: "1px solid #94a3b8",
    borderRadius: "0px",
    padding: "4px 7px",
    background: "#ffffff",
    color: "#334155",
    fontWeight: 700,
    fontSize: "10px",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  peopleArea: {
    gridColumn: "1 / -1",
    display: "grid",
    gap: "14px",
  },
  peopleForm: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "12px",
    alignItems: "end",
  },
  peopleTable: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    textAlign: "left",
    borderBottom: "1px solid #e5e7eb",
    padding: "10px",
    fontSize: "12px",
    color: "#64748b",
  },
  td: {
    borderBottom: "1px solid #f3f4f6",
    padding: "10px",
    fontSize: "13px",
  },
  tdRight: {
    borderBottom: "1px solid #f3f4f6",
    padding: "10px",
    fontSize: "13px",
    textAlign: "right",
  },
  emptyText: {
    color: "#64748b",
    fontSize: "14px",
  },
};
