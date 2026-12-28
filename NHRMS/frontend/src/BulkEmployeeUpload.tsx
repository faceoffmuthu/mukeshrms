import { useState } from "react";
import { dateAt, uid, type Company, type Entry, type Store } from "./hrms";
import { initialDetails, nextEmployeeNumber, type OnboardingDetails } from "./onboarding";
import { saveFile } from "./ModuleScreen";
import { fieldError } from "./validation";
import { Badge, Icon, card, primary, secondary } from "./ui";

const TEMPLATE_HEADERS = [
  "Name",
  "Department",
  "Designation",
  "Joining Date",
  "Email",
  "Mobile",
  "WhatsApp",
  "DOB",
  "Blood Group",
  "Address 1",
  "Address 2",
  "City",
  "State",
  "District",
  "Pincode",
  "Education",
  "Experience",
  "PAN",
  "Aadhaar",
  "Bank",
  "Account Holder",
  "Account Number",
  "IFSC",
  "Compensation",
];

function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v !== "")) rows.push(row);
  return rows;
}

type ParsedEmployee = {
  index: number;
  name: string;
  department: string;
  designation: string;
  email: string;
  phone: string;
  error?: string;
  entry?: Entry;
};

export default function BulkEmployeeUpload({
  company,
  store,
  onCancel,
  onImport,
}: {
  company: Company;
  store: Store;
  onCancel: () => void;
  onImport: (entries: Entry[]) => Promise<void>;
}) {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedEmployee[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function downloadTemplate() {
    const sample = [
      "Aarav Patel",
      "Engineering",
      "Software Engineer",
      dateAt(),
      "aarav.patel@example.com",
      "9876543210",
      "9876543210",
      "1998-05-14",
      "O+",
      "12 MG Road",
      "Indiranagar",
      "Bengaluru",
      "Karnataka",
      "Bengaluru Urban",
      "560038",
      "B.Tech CSE",
      "3",
      "ABCDE1234F",
      "123456789012",
      "HDFC Bank",
      "Aarav Patel",
      "501002345678",
      "HDFC0001234",
      "₹9,00,000 / year",
    ];
    const csvBody =
      "\uFEFF" +
      [TEMPLATE_HEADERS, sample]
        .map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(","))
        .join("\r\n");
    saveFile("nhrms-bulk-employees-template.csv", csvBody, "text/csv;charset=utf-8");
  }

  async function handleFile(file: File) {
    setError("");
    setFileName(file.name);
    const text = await file.text();
    const matrix = parseCsv(text);
    if (matrix.length < 2) {
      setRows([]);
      setError("CSV file must include a header row and at least one employee row.");
      return;
    }

    const headers = matrix[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
    const col = (aliases: string[]) =>
      headers.findIndex((h) => aliases.some((a) => h === a));

    const idx = {
      name: col(["name", "fullname", "employeename"]),
      dept: col(["department", "dept"]),
      designation: col(["designation", "role", "title"]),
      joiningDate: col(["joiningdate", "doj", "startdate"]),
      email: col(["email", "emailid", "loginemail"]),
      phone: col(["mobile", "mobilenumber", "phone", "phonenumber"]),
      whatsapp: col(["whatsapp", "whatsappnumber"]),
      dob: col(["dob", "dateofbirth"]),
      blood: col(["blood", "bloodgroup"]),
      address: col(["address1", "addressline1", "address"]),
      address2: col(["address2", "addressline2"]),
      city: col(["city", "town"]),
      state: col(["state"]),
      district: col(["district"]),
      pincode: col(["pincode", "pin", "zip"]),
      education: col(["education", "qualification"]),
      experience: col(["experience", "workexperience"]),
      pan: col(["pan", "pannumber"]),
      aadhaar: col(["aadhaar", "aadhar", "aadhaarnumber"]),
      bank: col(["bank", "bankname"]),
      holder: col(["accountholder", "holder", "accountholdername"]),
      account: col(["accountnumber", "account", "bankaccountnumber"]),
      ifsc: col(["ifsc", "ifsccode"]),
      compensation: col(["compensation", "salary", "ctc"]),
    };

    if (idx.name === -1 || idx.email === -1 || idx.phone === -1) {
      setRows([]);
      setError("CSV must contain Name, Email, and Mobile columns. Download the template to see all columns.");
      return;
    }

    const existingNames = new Set(store.people.map((p) => p.values[1].toLowerCase()));
    const existingEmails = new Set([
      ...store.people.map((p) => p.email?.toLowerCase()).filter(Boolean),
      ...store.onboarding
        .filter((r) => r.onboarding?.requested)
        .map((r) => r.onboarding!.email.toLowerCase()),
    ]);

    const seenNames = new Set<string>();
    const seenEmails = new Set<string>();
    let tempStore: Store = { ...store, people: [...store.people] };

    const parsed: ParsedEmployee[] = matrix.slice(1).map((r, i) => {
      const get = (k: keyof typeof idx) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");
      const name = get("name");
      const department = get("dept");
      const designation = get("designation") || "Associate";
      const email = get("email").toLowerCase();
      const phone = get("phone");
      const digits = phone.replace(/\D/g, "");

      let rowErr: string | undefined;
      if (!name) rowErr = "Missing name";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) rowErr = "Invalid email";
      else if (existingEmails.has(email) || seenEmails.has(email)) rowErr = "Duplicate email";
      else if (digits.length !== 10) rowErr = "Enter a 10-digit mobile number";
      if (!rowErr) {
        const checks: [string, string][] = [
          ["Name", name], ["Joining date", get("joiningDate")], ["Email", email],
          ["Phone number", phone], ["WhatsApp number", get("whatsapp")], ["Date of birth", get("dob")],
          ["Pincode", get("pincode")], ["Experience", get("experience")], ["PAN", get("pan")],
          ["Aadhaar number", get("aadhaar")], ["Bank account number", get("account")], ["IFSC code", get("ifsc")],
        ];
        for (const [label, value] of checks) {
          if (!value) continue;
          const issue = fieldError(label, value, true);
          if (issue) { rowErr = issue; break; }
        }
      }

      if (rowErr) {
        return { index: i + 1, name: name || `Row ${i + 1}`, department, designation, email, phone, error: rowErr };
      }

      seenNames.add(name.toLowerCase());
      seenEmails.add(email);
      const employeeNumber = nextEmployeeNumber(tempStore, company);
      const onboardingId = uid();
      const details: OnboardingDetails = {
        ...initialDetails(),
        designation,
        joiningDate: get("joiningDate") || dateAt(),
        email,
        phone,
        whatsapp: get("whatsapp") || phone,
        dob: get("dob"),
        blood: get("blood"),
        address: get("address"),
        address2: get("address2"),
        city: get("city"),
        state: get("state"),
        district: get("district"),
        pincode: get("pincode"),
        education: get("education"),
        experience: get("experience"),
        pan: get("pan").toUpperCase(),
        aadhaar: get("aadhaar"),
        bank: get("bank"),
        holder: get("holder") || name,
        account: get("account"),
        ifsc: get("ifsc").toUpperCase(),
        compensation: get("compensation"),
        requested: true,
        submitted: true,
        issued: dateAt(),
        employeeNumber,
        status: "Completed",
      };

      const entry: Entry = {
        id: onboardingId,
        date: dateAt(),
        values: [name, department, "Verified", "Done", "Done", "100%", "Completed"],
        onboarding: details,
      };
      tempStore = {
        ...tempStore,
        people: [
          ...tempStore.people,
          { id: "temp-" + onboardingId, values: [employeeNumber, name, department, designation, "Active"] },
        ],
      };

      return { index: i + 1, name, department, designation, email, phone, entry };
    });

    setRows(parsed);
  }

  const validEntries = rows.filter((r) => r.entry).map((r) => r.entry!);
  const invalidCount = rows.length - validEntries.length;

  async function submitBulk() {
    if (!validEntries.length) return;
    if (validEntries.length > 200) {
      setError("Upload up to 200 employees at a time.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onImport(validEntries);
    } catch {
      setError("Bulk import failed. Reload the workspace and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" className={secondary} onClick={onCancel} disabled={busy}>
            <Icon name="back" size={16} />
            Back to Employee list
          </button>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-navy">
            Bulk Upload Employees
          </h2>
          <p className="text-sm text-muted">
            Download the CSV template, fill in employee details, and upload to import them together.
          </p>
        </div>
        <button type="button" className={secondary} onClick={downloadTemplate}>
          <Icon name="download" size={16} />
          Download CSV Template
        </button>
      </div>

      <section className={`${card} space-y-4 p-5`}>
        <label className="grid cursor-pointer justify-items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-[#F8F9FD] p-8 text-center hover:border-royal/50 transition dark:bg-[#141628]">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#EFEBFB] text-royal dark:bg-[#2A2850]">
            <Icon name="file" size={22} />
          </span>
          <span className="text-sm font-bold text-navy">
            {fileName ? `Selected: ${fileName}` : "Choose a CSV file to upload"}
          </span>
          <span className="text-xs text-muted">
            Supports UTF-8 CSV with Name, Department, Designation, Email, Mobile, Address &amp; Bank columns
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-coral-soft p-3 text-xs font-semibold text-[#B92D58]">
            {error}
          </p>
        )}

        {rows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-navy">
                Preview: {validEntries.length} valid · {invalidCount} skipped
              </span>
            </div>
            <div className="max-h-80 overflow-auto rounded-2xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F9FD] font-bold text-muted dark:bg-[#141628]">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Name</th>
                    <th className="px-3 py-2.5">Department</th>
                    <th className="px-3 py-2.5">Designation</th>
                    <th className="px-3 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Mobile</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.index}>
                      <td className="px-3 py-2 text-muted">{r.index}</td>
                      <td className="px-3 py-2 font-bold text-navy dark:text-white">{r.name}</td>
                      <td className="px-3 py-2">{r.department}</td>
                      <td className="px-3 py-2">{r.designation}</td>
                      <td className="px-3 py-2">{r.email || "—"}</td>
                      <td className="px-3 py-2">{r.phone || "—"}</td>
                      <td className="px-3 py-2">
                        {r.error ? (
                          <span className="rounded-full bg-coral-soft px-2.5 py-0.5 font-semibold text-[#D13F6C]">
                            {r.error}
                          </span>
                        ) : (
                          <Badge value="Ready" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={secondary} disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className={primary}
          disabled={busy || validEntries.length === 0}
          onClick={() => void submitBulk()}
        >
          <Icon name="check" size={17} />
          {busy ? "Importing…" : `Import ${validEntries.length} Employee${validEntries.length === 1 ? "" : "s"}`}
        </button>
      </div>
    </div>
  );
}
