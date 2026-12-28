import Letterhead,{SignedContent,companyPdf} from './Letterhead'
import { useEffect, useState, type ReactNode } from "react";
import { dateAt, modules, uid, type Company, type Entry, type Store } from "./hrms";
import {
  initialDetails,


  nextEmployeeNumber,
  type OnboardingDetails,
} from "./onboarding";
import { Badge, Dialog, Field, Icon, card, input, primary, secondary } from "./ui";
import { saveFile } from "./ModuleScreen";
import { DynamicDocumentsSection, type DocDraft } from "./AddEmployeeForm";
import { INDIA_STATES, INDIA_STATES_DISTRICTS } from "./indiaGeo";
import { fieldError } from "./validation";

type Props = {
  row?: Entry;
  mode: string;
  company: Company;
  companyName: string;
  store: Store;
  close: () => void;
  edit: (entry: Entry) => void;
  onSave: (entry: Entry, documents?: Entry[]) => void;
  onDiscard: (entry: Entry) => void;
};
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];
const maskPan = (raw: string) => {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let out = "";
  for (const ch of s) {
    const pos = out.length;
    if (pos < 5 && /[A-Z]/.test(ch)) out += ch;
    else if (pos >= 5 && pos < 9 && /[0-9]/.test(ch)) out += ch;
    else if (pos === 9 && /[A-Z]/.test(ch)) out += ch;
    if (out.length >= 10) break;
  }
  return out;
};
const maskIfsc = (raw: string) => {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let out = "";
  for (const ch of s) {
    const pos = out.length;
    if (pos < 4 && /[A-Z]/.test(ch)) out += ch;
    else if (pos === 4 && ch === "0") out += ch;
    else if (pos > 4 && pos < 11) out += ch;
    if (out.length >= 11) break;
  }
  return out;
};
const maskDigits = (raw: string, maxLen: number) => raw.replace(/\D/g, "").slice(0, maxLen);
const dateLabel = (date: string) =>
  new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t border-line pt-3">
      <legend className="pr-3 text-base font-bold text-navy">{title}</legend>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
export function Photo({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <div className="flex min-w-0 items-center gap-3">
      {url && <img alt="Employee photo" className="size-16 rounded-xl object-cover" src={url} />}
      <span className="truncate">{file.name}</span>
    </div>
  );
}
function CandidateSummary({ candidate }: { candidate: Entry }) {
  const file = candidate.resume;
  return (
    <section className="rounded-xl bg-blue-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-navy">From recruitment</h3>
        <Badge value={candidate.values.at(-1) ?? ""} />
      </div>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        {modules.recruitment.fields.slice(0, -1).map((field, i) => (
          <div key={field} className="min-w-0">
            <dt className="text-xs text-muted">{field}</dt>
            <dd className="font-semibold break-words">{candidate.values[i] || "—"}</dd>
          </div>
        ))}
      </dl>
      {file ? (
        <button
          type="button"
          className={secondary + " mt-3 max-w-full"}
          onClick={() => saveFile(file.name, file)}
        >
          <Icon name="download" size={16} />
          Resume <span className="truncate">{file.name}</span>
        </button>
      ) : (
        <p className="mt-2 text-muted">No resume attached.</p>
      )}
    </section>
  );
}

export function AppointmentLetter({
  entry,
  companyName,
  settings,
}: {
  entry: Entry;
  companyName: string;
  settings: Entry;
}) {
  const [name] = entry.values;
  const d = entry.onboarding!;
  const lines = [
    dateLabel(d.issued!),
    "",
    `Dear ${name},`,
    "",
    `We are pleased to appoint you as ${d.designation} at ${companyName}, effective ${dateLabel(d.joiningDate)}.`,
    ...(d.compensation ? ["", `Compensation: ${d.compensation}`] : []),
    "",
    "Please confirm your acceptance by signing and returning a copy of this letter to Human Resources.",
    "",
    `Welcome to ${companyName}.`,
    "",
    "For " + companyName,
    "",
    "Authorized signatory ____________________",
    "",
    "Accepted by " + name,
    "",
    "Signature ____________________       Date ____________________",
  ];
  const download=()=>companyPdf(settings,"Appointment letter",entry,lines).catch(()=>window.alert("Unable to generate PDF. Check the company logo and try again."))
  return (
    <section className="rounded-xl border border-line bg-white p-5 dark:bg-[#1B1D33]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-navy">Appointment letter</h3>
        <button className={primary} onClick={download}>
          <Icon name="download" size={16} />
          Download PDF
        </button>
      </div>
      <div className="leading-6 break-words">
        <Letterhead settings={settings}/>
        <SignedContent settings={settings} lines={lines}/>
      </div>
    </section>
  );
}

export default function OnboardingDialog({
  row,
  mode,
  company,
  companyName,
  store,
  close,
  edit,
  onSave,
  onDiscard,
}: Props) {
  const self = mode === "self";
  const onboarding = self && !row?.id.startsWith("profile:") && !row?.onboarding?.issued;
  const [step, setStep] = useState(self ? 1 : 0);
  const lastStep = self ? 5 : 0;
  const [newDocs, setNewDocs] = useState<DocDraft[]>([]);
  const [uan, setUan] = useState(() =>
    row?.onboarding?.displayName?.startsWith("UAN:")
      ? row.onboarding.displayName.replace("UAN:", "").trim()
      : "",
  );
  const [panDoc, setPanDoc] = useState<File | undefined>();
  const [aadhaarDoc, setAadhaarDoc] = useState<File | undefined>();
  const [uanDoc, setUanDoc] = useState<File | undefined>();
  const [values, setValues] = useState(
    row?.values ?? ["", "", "Pending", "Pending", "Pending", "0%", "Pending"],
  );
  const originalPerson =
    row && !row.onboarding ? store.people.find((p) => p.values[1] === row.values[0]) : undefined;
  const [details, setDetails] = useState<OnboardingDetails>(() =>
    row?.onboarding
      ? { ...initialDetails(), ...row.onboarding }
      : {
          ...initialDetails(),
          designation: originalPerson?.values[3] ?? "",
          personKey: originalPerson?.id,
          status: row?.values[6] ?? "Pending",
          employeeNumber: row?.onboarding?.employeeNumber ?? nextEmployeeNumber(store, company),
        },
  );
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState("");
  const [samePhone, setSamePhone] = useState(!!details.phone && details.phone === details.whatsapp);
  const [id] = useState(() => row?.id ?? uid());
  const [name, department] = values;
  const candidate = details.candidate;
  const existingPerson = store.people.find(
    (p) => p.id === details.personKey || p.onboardingId === id,
  );
  const update = (i: number, v: string) => setValues((old) => old.map((x, j) => (j === i ? v : x)));
  const duplicate = store.onboarding.find(
    (r) => r.id !== id && r.values[0].toLowerCase() === name.trim().toLowerCase(),
  );
  const set = (key: keyof OnboardingDetails, value: string) =>
    setDetails((old) => ({ ...old, [key]: value }));
  const hiredCandidates = store.recruitment.filter((r) => r.values.at(-1) === "Hired");
  const sourceValue = candidate ? `candidate:${candidate.id}` : details.personKey ? `person:${details.personKey}` : "";
  const lockedSelection = !!row || !!candidate || !!details.personKey;
  function chooseSource(selection: string) {
    if (!selection) {
      setValues(["", "", "Pending", "Pending", "Pending", "0%", "Pending"]);
      setDetails({ ...initialDetails(), employeeNumber: nextEmployeeNumber(store, company) });
      return;
    }
    if (selection.startsWith("candidate:")) {
      const candidateId = selection.slice("candidate:".length);
      const picked = hiredCandidates.find((r) => r.id === candidateId);
      if (!picked) return;
      const existing = store.onboarding.find((r) => r.onboarding?.candidate?.id === picked.id);
      if (existing) {
        edit(existing);
        return;
      }
      const dept = store.jobs.find((j) => j.values[0] === picked.values[1])?.values[1] ?? "";
      setValues([picked.values[0], dept, "Verified", "Done", "Done", "0%", "Pending"]);
      setDetails({
        ...initialDetails(picked),
        joiningDate: dateAt(),
        employeeNumber: nextEmployeeNumber(store, company),
      });
      return;
    }
    if (selection.startsWith("person:")) {
      const personId = selection.slice("person:".length);
      const person = store.people.find((p) => p.id === personId);
      if (!person) return;
      const existing = store.onboarding.find(
        (r) => r.id === person.onboardingId || r.onboarding?.personKey === person.id,
      );
      if (existing) {
        edit(existing);
        return;
      }
      setValues([person.values[1], person.values[2] ?? "", "Verified", "Done", "Done", "0%", "Pending"]);
      setDetails({
        ...initialDetails(),
        ...person.onboarding,
        designation: person.values[3] || person.onboarding?.designation || "",
        joiningDate: person.onboarding?.joiningDate || person.date || dateAt(),
        email: person.email || person.onboarding?.email || "",
        employeeNumber: person.values[0],
        personKey: person.id,
      });
    }
  }
  async function discard() {
    if (!row || row.values[6] !== "Draft") return;
    setBusy(true);
    try {
      
      onDiscard(row);
    } catch {
      setError("Could not remove the draft from this browser. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function move(next: number) {
    setStep(next);
    setError("");
    document.querySelector("dialog")?.scrollTo?.(0, 0);
  }
  const validPhone = (value: string) => !!value.trim() && !fieldError("Phone number", value, true);
  async function submit(draft: boolean) {
    setError("");
    if (!name.trim()) {
      setError("Enter the employee name.");
      return;
    }
    const nameIssue = fieldError("Employee name", name);
    if (nameIssue) {
      setError(nameIssue);
      return;
    }
    if (!self && duplicate) {
      setError("This employee already has an onboarding record.");
      return;
    }
    const email = details.email.trim();
    const commonFields: [string, string][] = [
      ["Email", email], ["Phone number", details.phone], ["WhatsApp number", details.whatsapp],
      ["Date of birth", details.dob], ["Pincode", details.pincode], ["PAN", details.pan],
      ["Aadhaar number", details.aadhaar], ["UAN number", uan], ["IFSC code", details.ifsc],
      ["Bank account number", details.account], ["Experience", details.experience],
    ];
    for (const [label, value] of commonFields) {
      const issue = fieldError(label, value, true);
      if (issue) {
        setError(issue);
        return;
      }
    }
    if (self && step === 1) {
      if (draft && !/^[^\s@]+@[^\s@]+$/.test(email)) {
        setError("Enter a valid email before saving.");
        return;
      }
      if ((onboarding || details.requested || details.phone) && !validPhone(details.phone)) {
        setError("Enter a valid 10-digit phone number.");
        return;
      }
      if (!draft && (onboarding || details.whatsapp) && !samePhone && !validPhone(details.whatsapp)) {
        setError("Enter a valid 10-digit WhatsApp number or select Same as phone number.");
        return;
      }
      if (
        email &&
        (store.onboarding.some(
          (r) =>
            r.id !== id &&
            r.onboarding?.requested &&
            r.onboarding.email.toLowerCase() === email.toLowerCase(),
        ) || email.toLowerCase() === "demo@peopleos.example")
      ) {
        setError("This email is already used for another login.");
        return;
      }
    }
    if (!draft && step < lastStep) {
      move(step + 1);
      return;
    }
    if (!self && !draft) {
      if (!department.trim()) {
        setError("Enter the employee department.");
        return;
      }
      if (!details.employeeNumber?.trim()) {
        setError("Employee ID could not be generated. Close and reopen onboarding, then try again.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Enter a valid employee email address.");
        return;
      }
      if (store.people.some(p=>p.id!==details.personKey&&p.email?.toLowerCase()===email.toLowerCase())||store.onboarding.some(r=>r.id!==id&&r.onboarding?.personKey!==details.personKey&&r.onboarding?.requested&&r.onboarding.email.toLowerCase()===email.toLowerCase())) {
        setError("This email already belongs to another employee.");
        return;
      }
      if (!validPhone(details.phone)) {
        setError("Enter a valid 10-digit phone number.");
        return;
      }
      if (!details.joiningDate) {
        setError("Select the date of joining.");
        return;
      }
      const joiningDateIssue = fieldError("Date of joining", details.joiningDate);
      if (joiningDateIssue) {
        setError(joiningDateIssue);
        return;
      }
      if (!details.designation.trim()) {
        setError("Enter the designation.");
        return;
      }
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(details.pan.trim())) {
        setError("PAN must be 5 letters, 4 digits, and 1 letter (e.g. ABCDE1234F).");
        return;
      }
      const hasExistingPan = store.documents.some(
        (d) => d.values[2] === name.trim() && d.values[0].toLowerCase().includes("pan"),
      );
      if (!panDoc && !hasExistingPan) {
        setError("Upload the PAN document.");
        return;
      }
      if (!/^[0-9]{12}$/.test(details.aadhaar.trim())) {
        setError("Aadhaar number must be exactly 12 digits.");
        return;
      }
      const hasExistingAadhaar = store.documents.some(
        (d) => d.values[2] === name.trim() && d.values[0].toLowerCase().includes("aadhaar"),
      );
      if (!aadhaarDoc && !hasExistingAadhaar) {
        setError("Upload the Aadhaar document.");
        return;
      }
      if (uan.trim() && !/^[0-9]{12}$/.test(uan.trim())) {
        setError("UAN number must be exactly 12 digits.");
        return;
      }
      for (const f of [panDoc, aadhaarDoc, uanDoc]) {
        if (f && f.size > 10 * 1024 * 1024) {
          setError(`"${f.name}" exceeds the 10 MB limit.`);
          return;
        }
      }
      if (
        !details.bank.trim() ||
        !details.holder.trim() ||
        !/^[0-9]{6,24}$/.test(details.account.trim()) ||
        !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(details.ifsc.trim())
      ) {
        setError("Complete all bank details with a valid account number and IFSC code.");
        return;
      }
    }
    const completed = !self && !draft;
    const data: OnboardingDetails = {
      ...details,
      email,
      whatsapp: samePhone ? details.phone : details.whatsapp,
      displayName: uan.trim() ? `UAN:${uan.trim()}` : details.displayName,
    };
    let nextValues = [...values];
    if (self) {
      if (onboarding) {
        data.submitted = !draft;
        data.status = draft ? "Awaiting details" : "In progress";
        nextValues[5] = draft ? "25%" : "75%";
        nextValues[6] = data.status;
      }
    } else {
      data.requested = details.requested || !draft;
      data.submitted = completed ? true : details.submitted;
      data.status = completed ? "Completed" : "Draft";
      if (completed) {
        data.issued = dateAt();
        data.employeeNumber =
          details.employeeNumber || existingPerson?.values[0] || nextEmployeeNumber(store, company);
      }
      nextValues = [
        name.trim(),
        department,
        completed ? "Verified" : values[2],
        completed ? "Done" : values[3],
        completed ? "Done" : values[4],
        completed ? "100%" : values[5],
        data.status,
      ];
    }
    const record: Entry = { id, date: row?.date ?? dateAt(), onboarding: data, values: nextValues };
    for (const d of newDocs) {
      if ((d.name.trim() && !d.file) || (!d.name.trim() && d.file)) {
        setError("Provide both document name and file for every added document.");
        return;
      }
      if (d.file && d.file.size > 10 * 1024 * 1024) {
        setError(`"${d.name}" exceeds the 10 MB limit.`);
        return;
      }
    }
    const statutoryDocs: Entry[] = [
      ...(panDoc
        ? [
            {
              id: uid(),
              date: dateAt(),
              values: ["PAN Document", "Identity", name.trim(), "Restricted", "Verified"],
              resume: panDoc,
            },
          ]
        : []),
      ...(aadhaarDoc
        ? [
            {
              id: uid(),
              date: dateAt(),
              values: ["Aadhaar Document", "Identity", name.trim(), "Restricted", "Verified"],
              resume: aadhaarDoc,
            },
          ]
        : []),
      ...(uanDoc
        ? [
            {
              id: uid(),
              date: dateAt(),
              values: ["UAN Document", "Employment", name.trim(), "Restricted", "Verified"],
              resume: uanDoc,
            },
          ]
        : []),
    ];
    const documentEntries: Entry[] = [
      ...statutoryDocs,
      ...newDocs
        .filter((d) => d.name.trim() && d.file)
        .map((d) => ({
          id: uid(),
          date: dateAt(),
          values: [d.name.trim(), d.category, name.trim(), "Restricted", self ? "Pending" : "Verified"],
          resume: d.file,
        })),
    ];
    setBusy(true);
    try {
      await onSave(record, documentEntries);
    } catch {
      setError("Could not save the record. Check the server connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  if (mode === "view" && row) {
    const masked = (s: string) => (s ? "•••• " + s.slice(-4) : "—");
    const info = [...modules.onboarding.fields.map((field, i) => [field, values[i]]).filter((_,i)=>i!==1)];
    if (row.onboarding)
      info.push(
        ["Designation", details.designation],
        ["Joining date", details.joiningDate],
        ["Email", details.email],
        ["Phone number", details.phone],
        ["WhatsApp number", details.whatsapp],
        ["Date of birth", details.dob],
        ["Blood group", details.blood],
        ["Address line 1", details.address],
        ["Address line 2", details.address2],
        ["City", details.city],
        ["Pincode", details.pincode],
        ["District", details.district],
        ["State", details.state],
        ["Education", details.education],
        ["Work experience (years)", details.experience],
        ["PAN", masked(details.pan)],
        ["Aadhaar", masked(details.aadhaar)],
        ["Bank", details.bank],
        ["Account holder", details.holder],
        ["Account number", masked(details.account)],
        ["IFSC", details.ifsc],
      );
    return (
      <Dialog title="Onboarding details" onClose={close}>
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{name}</h3>
            <button className={secondary} onClick={() => edit(row)}>
              {details.issued ? "Edit details" : "Continue onboarding"}
            </button>
          </div>
          {details.requested && !details.issued && (
            <p className="rounded-lg bg-blue-50 p-3">
              {details.submitted
                ? "Employee details submitted. Review the information and complete onboarding."
                : "Waiting for the employee to sign in with " +
                  details.email +
                  " and fill in My Profile. No email is sent in this demo."}
            </p>
          )}
          {details.issued && (
            <AppointmentLetter
              entry={row}
              companyName={companyName}
              settings={store.settings[0]}
            />
          )}
          {candidate && <CandidateSummary candidate={candidate} />}
          {details.photo && <Photo file={details.photo} />}
          {store.documents.filter((d) => d.values[2] === name).length > 0 && (
            <section className="rounded-xl bg-canvas p-4">
              <h3 className="mb-2 font-bold text-navy">Uploaded documents</h3>
              <ul className="space-y-2">
                {store.documents
                  .filter((d) => d.values[2] === name)
                  .map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>
                        <strong>{d.values[0]}</strong> · {d.values[1]}
                      </span>
                      {d.resume && (
                        <button
                          type="button"
                          className={secondary}
                          onClick={() => saveFile(d.resume!.name, d.resume!)}
                        >
                          <Icon name="download" size={15} />
                          Download
                        </button>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          )}
          <dl className="grid gap-2 sm:grid-cols-2">
            {info.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-lg bg-canvas p-3">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold break-words">{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Dialog>
    );
  }
  type TextKey = Exclude<
    keyof OnboardingDetails,
    "candidate" | "photo" | "issued" | "requested" | "submitted"
  >;
  function field(
    key: TextKey,
    label: string,
    attrs: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) {
    return (
      <Field label={label}>
        <input
          className={input}
          required={
            !self || onboarding || key === "email" || (key === "phone" && details.requested)
          }
          value={details[key] ?? ""}
          onChange={(e) =>
            set(
              key,
              ["pan", "ifsc"].includes(key)
                ? e.target.value.toUpperCase()
                : ["phone", "whatsapp"].includes(key)
                  ? e.target.value.replace(/\D/g, "").slice(0, 10)
                  : e.target.value,
            )
          }
          {...attrs}
        />
      </Field>
    );
  }
  return (
    <Dialog
      title={
        self
          ? onboarding
            ? "Complete personal details"
            : "Edit my profile"
          : row?.values[6] === "Draft"
            ? "Resume onboarding draft"
            : row
              ? "Edit onboarding"
              : "Start onboarding"
      }
      onClose={() => {
        if (!busy) close();
      }}
    >
      <form
        autoComplete="off"
        className="grid min-w-0 gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(false);
        }}
      >
        {self ? <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2 text-sm font-semibold text-royal">
            <span>My Profile</span><span>Step {step} of 5</span>
          </div>
          <div className="flex gap-1">{Array.from({length:5},(_,i)=><span key={i} className={`h-1 flex-1 rounded-full ${i<=step-1?"bg-royal":"bg-slate-200"}`}/>)}</div>
          <p className="text-xs text-muted">Use sample data only. Details and attachments are saved in the company workspace.</p>
        </div> : null}
        {row?.values[6] === "Draft" &&
          (confirmDiscard ? (
            <div className="rounded-xl border border-rose-200 p-3">
              <p className="mb-2">
                Discard the saved draft and unsaved changes for {row.values[0]}?
              </p>
              <div className="flex gap-2">
                <button
                  className={secondary}
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDiscard(false)}
                >
                  Keep draft
                </button>
                <button
                  className={secondary + " text-rose-800"}
                  type="button"
                  disabled={busy}
                  onClick={discard}
                >
                  Confirm discard
                </button>
              </div>
            </div>
          ) : (
            <button
              className="justify-self-start font-semibold text-rose-800"
              type="button"
              onClick={() => setConfirmDiscard(true)}
            >
              Discard draft
            </button>
          ))}
        {!self && step === 0 && (
          <>
            {candidate && <CandidateSummary candidate={candidate} />}
            <Section title="Employee Details">
              {!row&&<div className="sm:col-span-2">
                <Field label="Select Hired Candidate or Employee *">
                  <select className={input} required disabled={lockedSelection} value={sourceValue} onChange={e=>chooseSource(e.target.value)}>
                    <option value="">Select candidate or employee</option>
                    {hiredCandidates.length>0&&<optgroup label="Hired Candidates (Recruitment)">{hiredCandidates.map(c=><option key={c.id} value={`candidate:${c.id}`}>{c.values[0]} · {c.values[1]}</option>)}</optgroup>}
                    {store.people.map(p=><option key={p.id} value={`person:${p.id}`}>{p.values[0]} · {p.values[1]}</option>)}
                  </select>
                </Field>
              </div>}
              <Field label="Employee Name *">
                <input
                  className={input}
                  required
                  readOnly
                  placeholder="Enter employee name"
                  value={name}
                  onChange={(e) => update(0, e.target.value)}
                />
              </Field>
              <Field label="Department *">
                <input className={input} required placeholder="Enter department" value={department} onChange={e=>update(1,e.target.value)}/>
              </Field>
              <Field label="Employee ID *">
                <input
                  className={input}
                  required
                  readOnly
                  placeholder="Auto-generated"
                  value={details.employeeNumber ?? ""}
                />
              </Field>
              {field("email", "Email *", {type:"email",placeholder:"name@company.com"})}
              {field("phone", "Phone number *", {type:"tel",inputMode:"numeric",placeholder:"10-digit phone number"})}
              {field("joiningDate", "Date of joining *", {
                type: "date",
                required: true,
              })}
              {field("designation", "Designation *", { required: true })}
            </Section>

            <Section title="Identity & Statutory">
              <Field label="PAN number * (5 letters, 4 digits, 1 letter)">
                <input
                  className={input}
                  required
                  pattern="[A-Z]{5}[0-9]{4}[A-Z]"
                  maxLength={10}
                  placeholder="ABCDE1234F"
                  title="First 5 letters, next 4 digits, last 1 letter"
                  value={details.pan}
                  onChange={(e) => set("pan", maskPan(e.target.value))}
                />
              </Field>
              <Field label="PAN Document *">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className={`${input} h-auto py-2`}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setPanDoc(f);
                    setError("");
                  }}
                />
                {panDoc && <span className="text-xs text-muted">{panDoc.name}</span>}
              </Field>

              <Field label="Aadhaar number * (12 digits)">
                <input
                  className={input}
                  required
                  inputMode="numeric"
                  pattern="[0-9]{12}"
                  maxLength={12}
                  placeholder="12 digits"
                  value={details.aadhaar}
                  onChange={(e) => set("aadhaar", maskDigits(e.target.value, 12))}
                />
              </Field>
              <Field label="Aadhaar Document *">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className={`${input} h-auto py-2`}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setAadhaarDoc(f);
                    setError("");
                  }}
                />
                {aadhaarDoc && <span className="text-xs text-muted">{aadhaarDoc.name}</span>}
              </Field>

              <Field label="UAN number (12 digits, optional)">
                <input
                  className={input}
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="12 digits (optional)"
                  value={uan}
                  onChange={(e) => setUan(maskDigits(e.target.value, 12))}
                />
              </Field>
              <Field label="UAN Document (optional)">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className={`${input} h-auto py-2`}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setUanDoc(f);
                    setError("");
                  }}
                />
                {uanDoc && <span className="text-xs text-muted">{uanDoc.name}</span>}
              </Field>
            </Section>

            <Section title="Bank Details">
              {field("bank", "Bank name *", { required: true })}
              {field("holder", "Account holder name *", { required: true })}
              <Field label="Bank account number *">
                <input
                  className={input}
                  required
                  inputMode="numeric"
                  maxLength={24}
                  placeholder="Digits only"
                  value={details.account}
                  onChange={(e) => set("account", maskDigits(e.target.value, 24))}
                />
              </Field>
              <Field label="IFSC code *">
                <input
                  className={input}
                  required
                  pattern="[A-Z]{4}0[A-Z0-9]{6}"
                  maxLength={11}
                  placeholder="ABCD0123456"
                  value={details.ifsc}
                  onChange={(e) => set("ifsc", maskIfsc(e.target.value))}
                />
              </Field>
            </Section>
          </>
        )}
        {self && step === 1 && (
          <Section title="Personal details">
            {field("displayName", "Display name", { required: false, placeholder: name })}
            <div className="grid min-w-0 gap-2 sm:col-span-2">
              {details.photo && <Photo file={details.photo} />}
              <Field label={details.photo ? "Replace photo" : "Employee photo"}>
                <input
                  className={input + " min-w-0 py-2"}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={onboarding && !details.photo}
                  onChange={(e) => {
                    const photo = e.target.files?.[0];
                    if (!photo) return;
                    if (
                      photo.size > 10 * 1024 * 1024 ||
                      !["image/png", "image/jpeg", "image/webp"].includes(photo.type)
                    ) {
                      e.target.value = "";
                      setError("Choose a JPG, PNG or WebP photo up to 10 MB.");
                      return;
                    }
                    setError("");
                    setDetails({ ...details, photo });
                  }}
                />
              </Field>
            </div>
            {field("phone", "Phone number", { type: "tel", inputMode: "numeric", maxLength: 10, placeholder: "9876543210" })}
            {field("email", "Email", { type: "email" })}
            {details.requested && (
              <p className="text-sm text-muted sm:col-span-2">
                Changing your email or mobile number also changes your sign-in details. Your
                registered name stays the same.
              </p>
            )}
            <div className="grid gap-1">
              {field("whatsapp", "WhatsApp phone number", {
                type: "tel",
                inputMode: "numeric",
                maxLength: 10,
                placeholder: "9876543210",
                readOnly: samePhone,
                value: samePhone ? details.phone : details.whatsapp,
              })}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={samePhone}
                  onChange={(e) => setSamePhone(e.target.checked)}
                />
                Same as phone number
              </label>
            </div>
            <div>{field("dob", "Date of birth", { type: "date", max: dateAt(-1) })}</div>
            <Field label="Blood group">
              <select
                required={onboarding}
                className={input}
                value={details.blood}
                onChange={(e) => set("blood", e.target.value)}
              >
                <option value="">Select blood group</option>
                {bloodGroups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </Field>
          </Section>
        )}
        {self && step === 2 && (
          <Section title="Address">
            {field("address", "Address line 1")}
            {field("address2", "Address line 2", { required: false })}
            <Field label="State">
              <select
                required={onboarding}
                className={input}
                value={details.state}
                onChange={(e) =>
                  setDetails((old) => ({ ...old, state: e.target.value, district: "" }))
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
                required={onboarding}
                disabled={!details.state}
                className={input}
                value={details.district}
                onChange={(e) => set("district", e.target.value)}
              >
                <option value="">
                  {details.state ? "Select district" : "Select state first"}
                </option>
                {(INDIA_STATES_DISTRICTS[details.state] ?? []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            {field("city", "City")}
            {field("pincode", "Pincode", {
              inputMode: "numeric",
              pattern: "[0-9]{6}",
              maxLength: 6,
              placeholder: "6 digits",
            })}
          </Section>
        )}
        {self && step === 3 && (
          <Section title="Education and work">
            {field("education", "Education", { placeholder: "Qualification and institution" })}
            {field("experience", "Work experience (years)", {
              type: "number",
              min: 0,
              step: "any",
              placeholder: "0",
            })}
          </Section>
        )}
        {self && step === 4 && (
          <Section title="Identity and bank details">
            <Field label="PAN">
              <input
                className={input}
                required={onboarding}
                pattern="[A-Z]{5}[0-9]{4}[A-Z]"
                maxLength={10}
                placeholder="ABCDE1234F"
                title="First 5 letters, next 4 digits, last 1 letter"
                value={details.pan}
                onChange={(e) => set("pan", maskPan(e.target.value))}
              />
            </Field>
            <Field label="Aadhaar number">
              <input
                className={input}
                required={onboarding}
                inputMode="numeric"
                pattern="[0-9]{12}"
                maxLength={12}
                placeholder="12 digits"
                value={details.aadhaar}
                onChange={(e) => set("aadhaar", maskDigits(e.target.value, 12))}
              />
            </Field>
            {field("bank", "Bank name")}
            {field("holder", "Account holder name")}
            <Field label="Bank account number">
              <input
                className={input}
                required={onboarding}
                inputMode="numeric"
                maxLength={24}
                value={details.account}
                onChange={(e) => set("account", maskDigits(e.target.value, 24))}
              />
            </Field>
            <Field label="IFSC code">
              <input
                className={input}
                required={onboarding}
                pattern="[A-Z]{4}0[A-Z0-9]{6}"
                maxLength={11}
                placeholder="ABCD0123456"
                value={details.ifsc}
                onChange={(e) => set("ifsc", maskIfsc(e.target.value))}
              />
            </Field>
          </Section>
        )}
        {self && step === 5 && (
          <div className="space-y-4">
            <DynamicDocumentsSection docs={newDocs} onChange={setNewDocs} optional />
            {store.documents.filter((d) => d.values[2] === name).length > 0 && (
              <div className="rounded-xl bg-canvas p-3">
                <h4 className="mb-2 text-xs font-bold text-navy">Uploaded documents</h4>
                <ul className="space-y-1 text-xs text-muted">
                  {store.documents
                    .filter((d) => d.values[2] === name)
                    .map((d) => (
                      <li key={d.id} className="flex items-center justify-between">
                        <span>{d.values[0]} ({d.values[1]})</span>
                        {d.resume && (
                          <button type="button" className="text-royal hover:underline" onClick={() => saveFile(d.resume!.name, d.resume!)}>
                            Download
                          </button>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        )}
        {!self && step === 1 && !row?.onboarding?.submitted && (
          <DynamicDocumentsSection docs={newDocs} onChange={setNewDocs} optional />
        )}
        {!self && step === 1 && row?.onboarding?.submitted && (
          <ProfileInfo
            entry={row}
            companyName={companyName}
            settings={store.settings[0]}
            personalOnly
          />
        )}
        {!self && step === 2 && row?.onboarding?.submitted && (
          <DynamicDocumentsSection docs={newDocs} onChange={setNewDocs} optional />
        )}
        {!self && step === 3 && (
          <Section title="Onboarding checklist">
            {[2, 3, 4].map((i) => (
              <Field key={i} label={modules.onboarding.fields[i]}>
                <input
                  className={input}
                  required
                  value={values[i]}
                  onChange={(e) => update(i, e.target.value)}
                />
              </Field>
            ))}
            <Field label="Progress (%)">
              <input
                className={input}
                type="number"
                required
                min="0"
                max="100"
                value={values[5].replace("%", "")}
                onChange={(e) => update(5, e.target.value + "%")}
              />
            </Field>
            <p className="text-sm text-muted sm:col-span-2">
              Completing onboarding sets progress to 100%, adds the employee to the directory and
              generates the appointment letter.
            </p>
          </Section>
        )}
        <footer className="sticky bottom-0 grid gap-2 border-t border-line bg-white py-3 dark:bg-[#1B1D33]">
          {error && (
            <p role="alert" className="text-rose-800">
              {error}
            </p>
          )}
          {duplicate && !self && (
            <button
              type="button"
              className="text-left font-semibold text-royal"
              onClick={() => edit(duplicate)}
            >
              Open existing onboarding for {duplicate.values[0]}
            </button>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              className={secondary}
              type="button"
              disabled={busy}
              onClick={() => (step > (self ? 1 : 0) ? move(step - 1) : close())}
            >
              {step > (self ? 1 : 0) ? "Back" : "Cancel"}
            </button>
            {(onboarding || (!self && !details.issued && !details.requested)) && (
              <button
                className={secondary}
                type="button"
                disabled={busy}
                onClick={() => void submit(true)}
              >
                Save draft
              </button>
            )}
            <button className={primary} disabled={busy} type="submit">
              {step < lastStep
                ? "Next"
                : self
                  ? onboarding
                    ? "Submit personal details"
                    : "Save profile"
                  : "Complete onboarding & generate letter"}
            </button>
          </div>
        </footer>
      </form>
    </Dialog>
  );
}
export function ProfileInfo({
  page = false,
  entry,
  companyName,
  settings,
  personalOnly = false,
}: {
  entry: Entry;
  companyName: string;
  settings: Entry;
  personalOnly?: boolean;
  page?: boolean;
}) {
  const d = entry.onboarding!;
  const resume = d.candidate?.resume;
  const masked = (value: string) => (value ? "•••• " + value.slice(-4) : "");
  const groups: [string, [string, string | undefined][]][] = [
    [
      "Personal details",
      [
        ["Registered name", entry.values[0]],
        ["Email", d.email],
        ["Phone number", d.phone],
        ["WhatsApp", d.whatsapp],
        ["Date of birth", d.dob],
        ["Blood group", d.blood],
      ],
    ],
    [
      "Address",
      [
        ["Address line 1", d.address],
        ["Address line 2", d.address2],
        ["City", d.city],
        ["Pincode", d.pincode],
        ["District", d.district],
        ["State", d.state],
      ],
    ],
    [
      "Education and work",
      [
        ["Education", d.education],
        ["Experience (years)", d.experience],
        
        ["Designation", d.designation],
        ["Joining date", d.joiningDate],
        ["Employee ID", d.employeeNumber],
      ],
    ],
    [
      "Identity and bank details",
      [
        ["PAN", masked(d.pan)],
        ["Aadhaar", masked(d.aadhaar)],
        ["Bank", d.bank],
        ["Account holder", d.holder],
        ["Account number", masked(d.account)],
        ["IFSC", d.ifsc],
      ],
    ],
  ];
  return (
    <div className="grid min-w-0 gap-4">
      {!page && d.photo && <Photo file={d.photo} />}
      {resume && (
        <button
          className={secondary + " min-w-0 max-w-full justify-self-start"}
          type="button"
          onClick={() => saveFile(resume.name, resume)}
        >
          <Icon name="download" size={16} />
          Download resume <span className="truncate">{resume.name}</span>
        </button>
      )}
      {!personalOnly && d.issued && (
        <details className="min-w-0 rounded-lg border border-line p-3">
          <summary className="cursor-pointer font-bold text-royal">Appointment letter</summary>
          <AppointmentLetter entry={entry} companyName={companyName} settings={settings} />
        </details>
      )}
      <div className={page ? "grid min-w-0 gap-5 lg:grid-cols-2" : "grid min-w-0 gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))]"}>
        {groups.map(([title, pairs]) => (
          <section key={title} className={page ? card + " min-w-0 p-5" : "min-w-0 rounded-xl bg-canvas p-4"}>
            <h3 className="mb-4 border-b border-line pb-3 text-lg font-bold text-navy">{title}</h3>
            <dl className="grid gap-4 sm:grid-cols-2">
              {pairs.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-medium break-words">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
