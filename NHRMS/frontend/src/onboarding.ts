import { dateAt, type Company, type Entry, type Store } from "./hrms.ts";

export type OnboardingDetails = {
  candidate?: Pick<Entry, "id" | "values" | "resume" | "date">;
  photo?: File;
  designation: string;
  joiningDate: string;
  email: string;
  phone: string;
  whatsapp: string;
  dob: string;
  blood: string;
  address: string;
  address2: string;
  city: string;
  pincode: string;
  district: string;
  state: string;
  displayName?: string;
  requested?: boolean;
  submitted?: boolean;
  employeeNumber?: string;
  personKey?: string;
  education: string;
  experience: string;
  pan: string;
  aadhaar: string;
  bank: string;
  holder: string;
  account: string;
  ifsc: string;
  compensation: string;
  status: string;
  issued?: string;
};

export function initialDetails(candidate?: Entry): OnboardingDetails {
  const [, designation, , , email, phone, experience] = candidate?.values ?? [];
  return {
    candidate,
    designation: designation ?? "",
    joiningDate: "",
    email: email ?? "",
    phone: phone ?? "",
    whatsapp: "",
    dob: "",
    blood: "",
    address: "",
    address2: "",
    city: "",
    pincode: "",
    district: "",
    state: "",
    education: "",
    experience: experience ?? "",
    pan: "",
    aadhaar: "",
    bank: "",
    holder: "",
    account: "",
    ifsc: "",
    compensation: "",
    status: "Pending",
  };
}

export function upsert(rows: Entry[], entry: Entry) {
  return rows.some((r) => r.id === entry.id)
    ? rows.map((r) => (r.id === entry.id ? entry : r))
    : [entry, ...rows];
}

export function nextEmployeeNumber(store: Store, company: Company) {
  const prefix = company === "NOVARA" ? "EMP" : "INF";
  let serial = 1200 + store.people.length;
  while (store.people.some((p) => p.values[0] === prefix + "-" + serial)) serial++;
  return prefix + "-" + serial;
}

export function findEmployeeLogin(store: Store, email: string, password: string) {
  const match = store.onboarding.find(
    (r) =>
      r.onboarding?.requested &&
      r.onboarding.email.trim().toLowerCase() === email.trim().toLowerCase(),
  );
  if (!match?.onboarding) return;
  const person = store.people.find((p) => p.onboardingId === match.id);
  if (person?.values[4] === "Inactive") return;
  const prefix = Array.from(match.values[0].trim().replace(/\s/g, "")).slice(0, 4).join("");
  const digits = match.onboarding.phone.replace(/\D/g, "");
  if (prefix && digits.length >= 7 && password === prefix + "@" + digits.slice(-4)) return match.id;
}

// All recruitment actions, including direct status edits, use the same candidate ID.
export function syncCandidate(store: Store, candidate: Entry): Store {
  const [name, job] = candidate.values;
  const status = candidate.values.at(-1);
  const old = store.onboarding.find((r) => r.onboarding?.candidate?.id === candidate.id);
  if (old?.onboarding?.requested || old?.onboarding?.issued) return store;
  if (!old && status !== "Selected" && status !== "Hired") return store;
  const dept = store.jobs.find((r) => r.values[0] === job)?.values[1] ?? "";
  const details = initialDetails(candidate);
  const previous = old?.onboarding;
  if (previous) {
    const original = initialDetails(previous.candidate);
    for (const key of ["email", "phone", "experience", "designation"] as const) {
      if (previous[key] !== original[key]) details[key] = previous[key];
    }
  }
  const values = old
    ? [...old.values]
    : [name, dept, "Pending", "Pending", "Pending", "0%", "Pending"];
  values[0] = name;
  if (!values[1] || previous?.candidate?.values[1] !== job) values[1] = dept;
  const entry: Entry = {
    id: old?.id ?? "join-" + candidate.id,
    date: old?.date ?? dateAt(),
    values,
    onboarding: previous
      ? {
          ...previous,
          candidate,
          email: details.email,
          phone: details.phone,
          experience: details.experience,
          designation: details.designation,
        }
      : details,
  };
  const next: Store = { ...store, onboarding: upsert(store.onboarding, entry) };
  return next;
}

export function saveOnboarding(store: Store, company: Company, entry: Entry): Store {
  const info = entry.onboarding;
  if (entry.id.startsWith("profile:")) {
    const people = store.people.map((person) =>
      person.values[0] === info?.employeeNumber && !person.onboardingId
        ? { ...person, onboarding: info }
        : person,
    );
    return { ...store, people, profiles: upsert(store.profiles, entry) };
  }
  const next: Store = { ...store, onboarding: upsert(store.onboarding, entry) };
  if (!info) return next;
  if (
    info.candidate &&
    !store.recruitment.some((r) => r.id === info.candidate!.id && r.values.at(-1) === "Hired")
  )
    next.recruitment = upsert(store.recruitment, info.candidate);
  if (entry.values[6] !== "Completed" || !info.issued) {
    next.people=store.people.map(p=>p.onboardingId===entry.id?{...p,email:info.email.toLowerCase(),onboarding:info}:p)
    return next
  }
  const existing = store.people.find((p) => p.onboardingId === entry.id || p.id === info.personKey);
  const number = existing?.values[0] ?? info.employeeNumber ?? nextEmployeeNumber(store, company);
  const employee: Entry = {
    id: existing?.id ?? "employee-" + entry.id,
    date: existing?.date ?? entry.date,
    email:info.email.trim().toLowerCase(),
    onboardingId: entry.id,
    onboarding: info,
    values: [
      number,
      entry.values[0],
      entry.values[1],
      info.designation,
      existing?.values[4] ?? "Active",
    ],
  };
  next.people = upsert(store.people, employee);
  return next;
}

