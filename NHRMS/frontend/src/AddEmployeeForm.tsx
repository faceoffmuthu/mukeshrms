import { useEffect, useState, type FormEvent } from "react";
import { dateAt, uid, type Company, type Entry, type Store } from "./hrms";
import { initialDetails, nextEmployeeNumber, type OnboardingDetails } from "./onboarding";
import { INDIA_STATES, INDIA_STATES_DISTRICTS } from "./indiaGeo";
import { fieldError } from "./validation";
import { idCardPdf } from "./Letterhead";
import { Field, Icon, card, input, primary, secondary } from "./ui";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];
const maritalStatuses = ["Single", "Married", "Divorced", "Widowed"];
const docCategories = ["Identity", "Employment", "Certification", "Other"];

export type DocDraft = {
  id: string;
  name: string;
  category: string;
  file?: File;
};

export type AddEmployeePayload = {
  onboardingEntry: Entry;
  documents: Entry[];
};

export function DynamicDocumentsSection({
  docs,
  onChange,
  optional = false,
}: {
  docs: DocDraft[];
  onChange: (next: DocDraft[]) => void;
  optional?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h3 className="text-base font-bold text-navy">Documents</h3>
          <p className="text-xs text-muted">
            Add as many documents as needed with a document name and file.
          </p>
        </div>
        <button
          type="button"
          className={secondary}
          onClick={() =>
            onChange([...docs, { id: uid(), name: "", category: "Identity" }])
          }
        >
          <Icon name="plus" size={16} />
          Add document
        </button>
      </div>

      {docs.length === 0 && (
        <p className="text-xs text-muted">
          No documents added. Click “Add document” to attach files.
        </p>
      )}

      <div className="space-y-3">
        {docs.map((doc, idx) => (
          <div
            key={doc.id}
            className="grid items-end gap-3 rounded-2xl border border-line bg-[#F8F9FD] p-3.5 sm:grid-cols-[1.2fr_0.8fr_1.2fr_auto] dark:bg-[#141628]"
          >
            <Field label={`Document ${idx + 1} name`}>
              <input
                className={input}
                required={!optional || !!doc.file}
                placeholder="e.g. PAN Card, Degree Certificate"
                value={doc.name}
                onChange={(e) =>
                  onChange(
                    docs.map((d) => (d.id === doc.id ? { ...d, name: e.target.value } : d)),
                  )
                }
              />
            </Field>
            <Field label="Category">
              <select
                className={input}
                value={doc.category}
                onChange={(e) =>
                  onChange(
                    docs.map((d) => (d.id === doc.id ? { ...d, category: e.target.value } : d)),
                  )
                }
              >
                {docCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Upload file (PDF, PNG, JPG)">
              <input
                type="file"
                required={!optional || !!doc.name.trim()}
                accept=".pdf,.png,.jpg,.jpeg"
                className={`${input} h-auto py-2`}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  onChange(
                    docs.map((d) =>
                      d.id === doc.id
                        ? {
                            ...d,
                            file,
                            name: d.name || (file ? file.name.replace(/\.[^.]+$/, "") : ""),
                          }
                        : d,
                    ),
                  );
                }}
              />
            </Field>
            <button
              type="button"
              aria-label={`Remove document ${idx + 1}`}
              className={secondary}
              onClick={() => onChange(docs.filter((d) => d.id !== doc.id))}
            >
              <Icon name="x" size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

type AddressBlock = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  district: string;
  pincode: string;
};

type EducationKind = "College" | "12th / HSC" | "10th / SSLC";

type EducationRow = {
  id: string;
  kind: EducationKind;
  degree: string;
  specification: string;
  college: string;
  university: string;
  from: string;
  end: string;
  cgpa: string;
};

type ExperienceRow = {
  id: string;
  designation: string;
  company: string;
  from: string;
  end: string;
};

const emptyAddress = (): AddressBlock => ({
  line1: "",
  line2: "",
  city: "",
  state: "",
  district: "",
  pincode: "",
});

function calcYears(from: string, end: string): number {
  const f = Number(from);
  const t = Number(end);
  if (!/^\d{4}$/.test(from) || !/^\d{4}$/.test(end) || t < f) return 0;
  return t - f;
}

const schoolBoards = ["CBSE", "State Board", "ICSE / ISC", "NIOS", "IB", "Other"];

const steps = ["Personal Info", "Education & Work Experience"];

export default function AddEmployeeForm({
  company,
  store,
  onCancel,
  onSubmit,
}: {
  company: Company;
  store: Store;
  onCancel: () => void;
  onSubmit: (payload: AddEmployeePayload) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  const employeeId = nextEmployeeNumber(store, company);
  const [photo, setPhoto] = useState<File | undefined>();
  const [photoPreview, setPhotoPreview] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [samePhone, setSamePhone] = useState(false);
  const [blood, setBlood] = useState("");
  const [dob, setDob] = useState("");
  const [maritalStatus, setMaritalStatus] = useState("");

  const [tempAddr, setTempAddr] = useState<AddressBlock>(emptyAddress);
  const [permAddr, setPermAddr] = useState<AddressBlock>(emptyAddress);
  const [sameAddress, setSameAddress] = useState(false);

  const [educations, setEducations] = useState<EducationRow[]>([
    { id: uid(), kind: "College", degree: "", specification: "", college: "", university: "", from: "", end: "", cgpa: "" },
  ]);
  const [experiences, setExperiences] = useState<ExperienceRow[]>([
    { id: uid(), designation: "", company: "", from: "", end: "" },
  ]);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const effectivePerm = sameAddress ? tempAddr : permAddr;
  const effectiveWhatsapp = samePhone ? phone : whatsapp;
  const totalExpYears =
    Math.round(experiences.reduce((sum, ex) => sum + calcYears(ex.from, ex.end), 0) * 10) / 10;

  const validPhone = (v: string) => !!v.trim() && !fieldError("Phone number", v, true);

  function validateStep(currentStep: number): string | undefined {
    const trimmedName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (currentStep === 0) {
      if (!firstName.trim()) return "Enter the first name.";
      if (!lastName.trim()) return "Enter the last name.";
      if (!photo) return "Upload a profile picture.";
      if (photo && (!photo.type.startsWith("image/") || photo.size > 10 * 1024 * 1024)) return "Choose an image up to 10 MB for the profile picture.";
      for (const [label, value] of [["First name", firstName], ["Last name", lastName], ["Email", cleanEmail], ["Phone number", phone], ["WhatsApp number", effectiveWhatsapp], ["Date of birth", dob], ["Pincode", tempAddr.pincode], ...(!sameAddress ? [["Pincode", permAddr.pincode]] : [])] as [string, string][]) {
        const issue = fieldError(label, value);
        if (issue) return issue;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return "Enter a valid email ID.";
      if (
        store.people.some((p) => p.email?.toLowerCase() === cleanEmail) ||
        store.onboarding.some(
          (r) => r.onboarding?.requested && r.onboarding.email.toLowerCase() === cleanEmail,
        )
      ) {
        return "This email ID already belongs to another employee.";
      }
      if (!validPhone(phone)) return "Enter a valid 10-digit phone number.";
      if (!validPhone(effectiveWhatsapp)) {
        return "Enter a valid 10-digit WhatsApp number or select Same as phone number.";
      }
      if (!blood) return "Select a blood group.";
      if (!dob) return "Enter the date of birth.";
      if (!maritalStatus) return "Select marital status.";
      if (!tempAddr.line1.trim() || !tempAddr.state || !tempAddr.district || !tempAddr.city.trim()) {
        return "Complete all temporary address fields.";
      }
      if (!/^[0-9]{6}$/.test(tempAddr.pincode.trim())) {
        return "Enter a valid 6-digit temporary address pincode.";
      }
      if (!sameAddress) {
        if (!permAddr.line1.trim() || !permAddr.state || !permAddr.district || !permAddr.city.trim()) {
          return "Complete all permanent address fields or check Same as temporary address.";
        }
        if (!/^[0-9]{6}$/.test(permAddr.pincode.trim())) {
          return "Enter a valid 6-digit permanent address pincode.";
        }
      }
    }

    if (currentStep === 1) {
      for (const ed of educations) {
        if (ed.kind === "College") {
          if (!ed.degree.trim() || !ed.college.trim() || !ed.university.trim()) {
            return "Fill in Degree, College, and University for college education.";
          }
        } else if (!ed.college.trim() || !ed.university.trim()) {
          return `Fill in School Name and Board for ${ed.kind}.`;
        }
        if (ed.from && ed.end && ed.end < ed.from) {
          return "Education end month must be after start month.";
        }
        if (ed.cgpa.trim()) {
          const issue = fieldError(ed.kind === "College" ? "CGPA" : "Score", ed.cgpa, true);
          if (issue) return issue;
        }
      }
      for (const ex of experiences) {
        const hasAny = ex.designation.trim() || ex.company.trim() || ex.from || ex.end;
        if (hasAny && (!ex.designation.trim() || !ex.company.trim() || !ex.from || !ex.end)) {
          return "Complete Designation, Company, From, and End dates for each work experience entry.";
        }
        if (ex.from && ex.end && ex.end < ex.from) {
          return "Work experience end date must be after start date.";
        }
      }
    }
    return undefined;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const issue = validateStep(step);
    if (issue) {
      setError(issue);
      return;
    }
    if (step < steps.length - 1) {
      setStep(step + 1);
      window.scrollTo(0, 0);
      return;
    }

    const trimmedName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanEmpId = employeeId.trim();
    const primaryDesignation = experiences[0]?.designation.trim() || "Employee";

    const formatAddr = (a: AddressBlock) =>
      [a.line1.trim(), a.line2.trim(), a.city.trim(), a.district, a.state, a.pincode.trim()]
        .filter(Boolean)
        .join(", ");

    const eduSummary = educations
      .map((ed) => {
        const title = ed.kind === "College" ? ed.degree.trim() : ed.kind;
        return `${title}${ed.specification.trim() ? ` (${ed.specification.trim()})` : ""} · ${ed.college.trim()}, ${ed.university.trim()}${ed.from || ed.end ? ` (${ed.from} to ${ed.end})` : ""}${ed.cgpa.trim() ? ` · ${ed.kind === "College" ? "CGPA" : "Score"} ${ed.cgpa.trim()}` : ""}`;
      })
      .join(" | ");

    const onboardingId = uid();
    const completedDetails: OnboardingDetails = {
      ...initialDetails(),
      photo,
      designation: primaryDesignation,
      joiningDate: dateAt(),
      email: cleanEmail,
      phone,
      whatsapp: effectiveWhatsapp,
      dob,
      blood,
      address: formatAddr(tempAddr),
      address2: `Permanent: ${formatAddr(effectivePerm)} | Marital: ${maritalStatus}`,
      city: tempAddr.city.trim(),
      state: tempAddr.state,
      district: tempAddr.district,
      pincode: tempAddr.pincode.trim(),
      education: eduSummary,
      experience: String(totalExpYears),
      requested: true,
      submitted: true,
      issued: dateAt(),
      employeeNumber: cleanEmpId,
      status: "Completed",
    };

    const onboardingEntry: Entry = {
      id: onboardingId,
      date: dateAt(),
      values: [
        trimmedName,
        "",
        "Verified",
        "Done",
        "Done",
        "100%",
        "Completed",
      ],
      onboarding: completedDetails,
    };
    const savedEmployee: Entry = {
      id: `employee-${onboardingId}`,
      date: dateAt(),
      email: cleanEmail,
      onboardingId,
      onboarding: completedDetails,
      values: [cleanEmpId, trimmedName, "", primaryDesignation, "Active"],
    };

    setBusy(true);
    try {
      await onSubmit({ onboardingEntry, documents: [] });
      try {
        await idCardPdf(store.settings[0], savedEmployee, savedEmployee);
      } catch {
        window.alert("Employee saved, but the ID card could not be generated. Check the company profile and employee photo.");
      }
    } catch {
      setError("Could not save employee. Check the details and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" className={secondary} onClick={onCancel} disabled={busy}>
            <Icon name="back" size={16} />
            Back to Employee list
          </button>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-navy">
            Add Employee
          </h2>
          <p className="text-sm text-muted">
            Page {step + 1} of {steps.length} · {steps[step]}
          </p>
        </div>
      </div>

      <div className={`${card} p-4`}>
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-royal">
          <span>{steps[step]}</span>
          <span>
            Page {step + 1} of {steps.length}
          </span>
        </div>
        <div className="flex gap-2">
          {steps.map((label, idx) => (
            <button
              key={label}
              type="button"
              disabled={idx > step}
              onClick={() => {
                if (idx <= step) {
                  setError("");
                  setStep(idx);
                }
              }}
              className={`h-2 flex-1 rounded-full transition ${
                idx <= step ? "bg-gradient-to-r from-[#7263BD] to-[#574B9E]" : "bg-[#ECEEF7] dark:bg-[#2A2C46]"
              }`}
              title={label}
            />
          ))}
        </div>
      </div>

      {step === 0 && (
        <div className="space-y-5">
          <section className={`${card} grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3`}>
            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-2 border-b border-line pb-2">
              <h3 className="text-base font-bold text-navy">Personal Info</h3>
            </div>
            <Field label="First name">
              <input
                className={input}
                required
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </Field>
            <Field label="Last name">
              <input
                className={input}
                required
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </Field>
            <Field label="Employee ID (Auto-generated)">
              <div
                aria-label="Employee ID (Auto-generated)"
                className={`${input} flex items-center cursor-default select-none bg-[#F2F4FA] text-muted dark:bg-[#191C32]`}
              >
                {employeeId}
              </div>
            </Field>
            <div className="grid gap-2">
              <Field label="Profile picture">
                <input
                  type="file"
                  required={!photo}
                  accept="image/jpeg,image/png,image/webp"
                  className={`${input} h-auto py-2`}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (
                      file.size > 10 * 1024 * 1024 ||
                      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
                    ) {
                      e.target.value = "";
                      setError("Choose a JPG, PNG or WebP photo up to 10 MB.");
                      return;
                    }
                    setError("");
                    setPhoto(file);
                  }}
                />
              </Field>
              {photoPreview && (
                <div className="flex items-center gap-2">
                  <img src={photoPreview} alt="Profile preview" className="size-10 rounded-full object-cover" />
                  <span className="truncate text-xs text-muted">{photo?.name}</span>
                </div>
              )}
            </div>
            <Field label="Email ID">
              <input
                type="email"
                className={input}
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Phone number">
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                className={input}
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              />
            </Field>
            <div className="grid gap-1.5">
              <Field label="WhatsApp number">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  className={input}
                  required
                  readOnly={samePhone}
                  placeholder="9876543210"
                  value={effectiveWhatsapp}
                  onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, "").slice(0, 10))}
                />
              </Field>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  className="size-4 accent-royal"
                  checked={samePhone}
                  onChange={(e) => setSamePhone(e.target.checked)}
                />
                Same as phone number
              </label>
            </div>
            <Field label="Blood group">
              <select
                className={input}
                required
                value={blood}
                onChange={(e) => setBlood(e.target.value)}
              >
                <option value="">Select blood group</option>
                {bloodGroups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date of birth">
              <input
                type="date"
                className={input}
                required
                max={dateAt(-1)}
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </Field>
            <Field label="Marital status">
              <select
                className={input}
                required
                value={maritalStatus}
                onChange={(e) => setMaritalStatus(e.target.value)}
              >
                <option value="">Select marital status</option>
                {maritalStatuses.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Field>
          </section>

          <section className={`${card} grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3`}>
            <div className="sm:col-span-2 lg:col-span-3 border-b border-line pb-2">
              <h3 className="text-base font-bold text-navy">Temporary Address</h3>
            </div>
            <Field label="Address line 1">
              <input
                className={input}
                required
                value={tempAddr.line1}
                onChange={(e) => setTempAddr((a) => ({ ...a, line1: e.target.value }))}
              />
            </Field>
            <Field label="Address line 2">
              <input
                className={input}
                value={tempAddr.line2}
                onChange={(e) => setTempAddr((a) => ({ ...a, line2: e.target.value }))}
              />
            </Field>
            <Field label="State">
              <select
                className={input}
                required
                value={tempAddr.state}
                onChange={(e) =>
                  setTempAddr((a) => ({ ...a, state: e.target.value, district: "" }))
                }
              >
                <option value="">Select state</option>
                {INDIA_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="District">
              <select
                className={input}
                required
                disabled={!tempAddr.state}
                value={tempAddr.district}
                onChange={(e) => setTempAddr((a) => ({ ...a, district: e.target.value }))}
              >
                <option value="">{tempAddr.state ? "Select district" : "Select state first"}</option>
                {(INDIA_STATES_DISTRICTS[tempAddr.state] ?? []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="City">
              <input
                className={input}
                required
                value={tempAddr.city}
                onChange={(e) => setTempAddr((a) => ({ ...a, city: e.target.value }))}
              />
            </Field>
            <Field label="Pincode">
              <input
                className={input}
                required
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="6 digits"
                value={tempAddr.pincode}
                onChange={(e) => setTempAddr((a) => ({ ...a, pincode: e.target.value }))}
              />
            </Field>
          </section>

          <section className={`${card} grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3`}>
            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
              <h3 className="text-base font-bold text-navy">Permanent Address</h3>
              <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                <input
                  type="checkbox"
                  className="size-4 accent-royal"
                  checked={sameAddress}
                  onChange={(e) => setSameAddress(e.target.checked)}
                />
                Same as temporary address
              </label>
            </div>
            <Field label="Address line 1">
              <input
                className={input}
                required
                readOnly={sameAddress}
                value={effectivePerm.line1}
                onChange={(e) => setPermAddr((a) => ({ ...a, line1: e.target.value }))}
              />
            </Field>
            <Field label="Address line 2">
              <input
                className={input}
                readOnly={sameAddress}
                value={effectivePerm.line2}
                onChange={(e) => setPermAddr((a) => ({ ...a, line2: e.target.value }))}
              />
            </Field>
            <Field label="State">
              <select
                className={input}
                required
                disabled={sameAddress}
                value={effectivePerm.state}
                onChange={(e) =>
                  setPermAddr((a) => ({ ...a, state: e.target.value, district: "" }))
                }
              >
                <option value="">Select state</option>
                {INDIA_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="District">
              <select
                className={input}
                required
                disabled={sameAddress || !effectivePerm.state}
                value={effectivePerm.district}
                onChange={(e) => setPermAddr((a) => ({ ...a, district: e.target.value }))}
              >
                <option value="">{effectivePerm.state ? "Select district" : "Select state first"}</option>
                {(INDIA_STATES_DISTRICTS[effectivePerm.state] ?? []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="City">
              <input
                className={input}
                required
                readOnly={sameAddress}
                value={effectivePerm.city}
                onChange={(e) => setPermAddr((a) => ({ ...a, city: e.target.value }))}
              />
            </Field>
            <Field label="Pincode">
              <input
                className={input}
                required
                readOnly={sameAddress}
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="6 digits"
                value={effectivePerm.pincode}
                onChange={(e) => setPermAddr((a) => ({ ...a, pincode: e.target.value }))}
              />
            </Field>
          </section>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <section className={`${card} space-y-4 p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-base font-bold text-navy">Education</h3>
                <p className="text-xs text-muted">Add one or more educational qualifications.</p>
              </div>
              <button
                type="button"
                className={secondary}
                onClick={() =>
                  setEducations((old) => [
                    ...old,
                    { id: uid(), kind: "College", degree: "", specification: "", college: "", university: "", from: "", end: "", cgpa: "" },
                  ])
                }
              >
                <Icon name="plus" size={16} />
                Add Education
              </button>
            </div>

            <div className="space-y-4">
              {educations.map((ed, idx) => {
                const school = ed.kind !== "College";
                return (
                <div
                  key={ed.id}
                  className="grid gap-3 rounded-2xl border border-line bg-[#F8F9FD] p-4 sm:grid-cols-2 lg:grid-cols-4 dark:bg-[#141628]"
                >
                  <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between">
                    <span className="text-xs font-bold text-royal">Education {idx + 1}</span>
                    {educations.length > 1 && (
                      <button
                        type="button"
                        className="text-xs font-semibold text-rose-600 hover:underline"
                        onClick={() => setEducations((old) => old.filter((item) => item.id !== ed.id))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <Field label="Level">
                    <select
                      className={input}
                      value={ed.kind}
                      onChange={(e) =>
                        setEducations((old) =>
                          old.map((item) =>
                            item.id === ed.id ? { ...item, kind: e.target.value as EducationKind } : item,
                          ),
                        )
                      }
                    >
                      <option value="College">College / Degree</option>
                      <option value="12th / HSC">12th / HSC (Schooling)</option>
                      <option value="10th / SSLC">10th / SSLC (Schooling)</option>
                    </select>
                  </Field>
                  {!school && (
                    <Field label="Degree">
                      <input
                        className={input}
                        required
                        placeholder="e.g. B.Tech"
                        value={ed.degree}
                        onChange={(e) =>
                          setEducations((old) =>
                            old.map((item) => (item.id === ed.id ? { ...item, degree: e.target.value } : item)),
                          )
                        }
                      />
                    </Field>
                  )}
                  <Field label={school ? "Stream / Group" : "Specification"}>
                    <input
                      className={input}
                      placeholder={school ? "e.g. Science / Maths (optional)" : "e.g. Computer Science"}
                      value={ed.specification}
                      onChange={(e) =>
                        setEducations((old) =>
                          old.map((item) =>
                            item.id === ed.id ? { ...item, specification: e.target.value } : item,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={school ? "School name" : "College"}>
                    <input
                      className={input}
                      required
                      placeholder={school ? "School name" : "College name"}
                      value={ed.college}
                      onChange={(e) =>
                        setEducations((old) =>
                          old.map((item) => (item.id === ed.id ? { ...item, college: e.target.value } : item)),
                        )
                      }
                    />
                  </Field>
                  <Field label={school ? "Board" : "University"}>
                    {school ? (
                      <select
                        className={input}
                        required
                        value={ed.university}
                        onChange={(e) =>
                          setEducations((old) =>
                            old.map((item) =>
                              item.id === ed.id ? { ...item, university: e.target.value } : item,
                            ),
                          )
                        }
                      >
                        <option value="">Select board</option>
                        {schoolBoards.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className={input}
                        required
                        placeholder="University name"
                        value={ed.university}
                        onChange={(e) =>
                          setEducations((old) =>
                            old.map((item) =>
                              item.id === ed.id ? { ...item, university: e.target.value } : item,
                            ),
                          )
                        }
                      />
                    )}
                  </Field>
                  <Field label="From (Year)">
                    <input
                      type="number"
                      min={1950}
                      max={2100}
                      placeholder="YYYY"
                      className={input}
                      value={ed.from}
                      onChange={(e) =>
                        setEducations((old) =>
                          old.map((item) =>
                            item.id === ed.id
                              ? { ...item, from: e.target.value.replace(/\D/g, "").slice(0, 4) }
                              : item,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="End (Year)">
                    <input
                      type="number"
                      min={1950}
                      max={2100}
                      placeholder="YYYY"
                      className={input}
                      value={ed.end}
                      onChange={(e) =>
                        setEducations((old) =>
                          old.map((item) =>
                            item.id === ed.id
                              ? { ...item, end: e.target.value.replace(/\D/g, "").slice(0, 4) }
                              : item,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={school ? "Percentage / CGPA" : "CGPA"}>
                    <input
                      className={input}
                      placeholder={school ? "e.g. 92%" : "e.g. 8.5"}
                      value={ed.cgpa}
                      onChange={(e) =>
                        setEducations((old) =>
                          old.map((item) => (item.id === ed.id ? { ...item, cgpa: e.target.value } : item)),
                        )
                      }
                    />
                  </Field>
                </div>
                );
              })}
            </div>
          </section>

          <section className={`${card} space-y-4 p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-base font-bold text-navy">Work Experience</h3>
                <p className="text-xs text-muted">
                  Years are automatically calculated from From &amp; End dates (Total: <strong>{totalExpYears} yrs</strong>).
                </p>
              </div>
              <button
                type="button"
                className={secondary}
                onClick={() =>
                  setExperiences((old) => [
                    ...old,
                    { id: uid(), designation: "", company: "", from: "", end: "" },
                  ])
                }
              >
                <Icon name="plus" size={16} />
                Add Experience
              </button>
            </div>

            <div className="space-y-4">
              {experiences.map((ex, idx) => {
                const yrs = calcYears(ex.from, ex.end);
                return (
                  <div
                    key={ex.id}
                    className="grid gap-3 rounded-2xl border border-line bg-[#F8F9FD] p-4 sm:grid-cols-2 lg:grid-cols-5 dark:bg-[#141628]"
                  >
                    <div className="sm:col-span-2 lg:col-span-5 flex items-center justify-between">
                      <span className="text-xs font-bold text-royal">Experience {idx + 1}</span>
                      {experiences.length > 1 && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-rose-600 hover:underline"
                          onClick={() => setExperiences((old) => old.filter((item) => item.id !== ex.id))}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <Field label="Designation">
                      <input
                        className={input}
                        placeholder="e.g. Software Engineer"
                        value={ex.designation}
                        onChange={(e) =>
                          setExperiences((old) =>
                            old.map((item) =>
                              item.id === ex.id ? { ...item, designation: e.target.value } : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field label="Company">
                      <input
                        className={input}
                        placeholder="Company name"
                        value={ex.company}
                        onChange={(e) =>
                          setExperiences((old) =>
                            old.map((item) => (item.id === ex.id ? { ...item, company: e.target.value } : item)),
                          )
                        }
                      />
                    </Field>
                    <Field label="From (Year)">
                      <input
                        type="number"
                        min={1950}
                        max={2100}
                        placeholder="YYYY"
                        className={input}
                        value={ex.from}
                        onChange={(e) =>
                          setExperiences((old) =>
                            old.map((item) =>
                              item.id === ex.id
                                ? { ...item, from: e.target.value.replace(/\D/g, "").slice(0, 4) }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field label="End (Year)">
                      <input
                        type="number"
                        min={1950}
                        max={2100}
                        placeholder="YYYY"
                        className={input}
                        value={ex.end}
                        onChange={(e) =>
                          setExperiences((old) =>
                            old.map((item) =>
                              item.id === ex.id
                                ? { ...item, end: e.target.value.replace(/\D/g, "").slice(0, 4) }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field label="Calculated Years">
                      <input className={input} readOnly value={`${yrs} yrs`} />
                    </Field>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-coral-soft p-3.5 text-sm font-semibold text-[#B92D58]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 pb-4">
        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={() => (step > 0 ? (setError(""), setStep(step - 1)) : onCancel())}
        >
          {step > 0 ? "Back" : "Cancel"}
        </button>
        <button type="submit" className={primary} disabled={busy}>
          <Icon name={step < steps.length - 1 ? "arrow" : "check"} size={17} />
          {busy
            ? "Saving employee…"
            : step < steps.length - 1
              ? "Next"
              : "Save Employee"}
        </button>
      </div>
    </form>
  );
}
