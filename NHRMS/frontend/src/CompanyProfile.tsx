import { useEffect, useState } from "react";
import { modules, type Entry } from "./hrms";
import { INDIA_STATES_DISTRICTS } from "./indiaGeo";
import { fieldError } from "./validation";
import { Field, card, input, primary, secondary, Icon } from "./ui";

const sections: [string, number[]][] = [
  ["Company details", [0, 10, 11, 12]],
  ["Registration and tax", [7, 8, 9]],
  ["Contact information", [13, 14, 15]],
  ["Registered office", [2, 16, 17, 18, 19, 20]],
];
const types: Record<number, string> = { 12: "date", 13: "email", 14: "tel" };
const patterns: Record<number, string> = {
  7: "[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]",
  8: "[A-Z]{5}[0-9]{4}[A-Z]",
  9: "[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}",
  14: "[0-9]{10}",
  19: "[0-9]{6}",
};
export default function CompanyProfile({
  row,
  save,
}: {
  row: Entry;
  save: (r: Entry) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Entry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  const { values, logo } = draft ?? row;
  useEffect(() => {
    if (!logo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(logo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logo]);
  return (
    <form
      className="mx-auto grid max-w-5xl gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!draft || busy) return;
        if (!values[0].trim()) {
          setError("Enter the company name.");
          return;
        }
        for (let i = 0; i < modules.settings.fields.length; i++) {
          if (i === 1) continue;
          const issue = fieldError(modules.settings.fields[i], values[i] ?? "", i !== 0);
          if (issue) {
            setError(issue);
            return;
          }
        }
        setBusy(true);
        try {
          const cleaned = values.map((v, idx) => (idx === 18 ? "Tamil Nadu" : v.trim()));
          await save({ ...draft, values: cleaned });
          setDraft(null);
          setError("");
        } catch {
          setError("Could not save the company profile. Reload and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="text-3xl font-bold text-navy">Company Profile</h1>
      <div className={card + " flex flex-wrap items-center gap-4 p-5"}>
        {preview ? (
          <img className="size-20 rounded-xl object-contain" src={preview} alt="Company logo" />
        ) : (
          <div className="grid size-20 place-items-center rounded-xl bg-blue-50 text-2xl font-bold text-royal">
            {values[0].slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold break-words">{values[0]}</h2>
          
        </div>
        {!draft ? (
          <button type="button" className={primary} onClick={() => setDraft({ ...row, values: row.values.map((v, idx) => (idx === 18 ? "Tamil Nadu" : v)) })}>
            <Icon name="edit" size={16} />
            Edit company profile
          </button>
        ) : (
          <div className="grid gap-1">
            <Field label="Company logo">
              <input
                type="file"
                className="max-w-full text-sm"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (
                    file.size > 2097152 ||
                    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
                  ) {
                    setError("Choose a PNG, JPG or WebP logo up to 2 MB.");
                    e.target.value = "";
                    return;
                  }
                  setDraft({ ...draft, logo: file });
                  setError("");
                }}
              />
            </Field>
            {logo && (
              <button
                type="button"
                className="text-left text-royal"
                onClick={() => setDraft({ ...draft, logo: undefined })}
              >
                Remove logo
              </button>
            )}
          </div>
        )}
      </div>
      <section className={card + " p-5"}>
        <h2 className="mb-2 text-lg font-bold text-navy">Document authorization</h2>
        <p className="mb-4 text-sm text-muted">
          These images appear on appointment letters, offer letters and payslips. Use PNG, JPG or
          WebP up to 2 MB each.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["signature", "seal"] as const).map((key) => (
            <AuthorizationImage
              key={key}
              label={key === "signature" ? "Authorized signature" : "Company seal"}
              file={(draft ?? row)[key]}
              editing={!!draft}
              change={(file) => {
                setDraft((current) => (current ? { ...current, [key]: file } : current));
                setError("");
              }}
              error={setError}
            />
          ))}
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        {sections.map(([title, indices]) => (
          <section key={title} className={card + " min-w-0 p-5"}>
            <h2 className="mb-4 border-b border-line pb-3 text-lg font-bold text-navy">{title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {indices.map((i) => {
                const label =
                  i === 2
                    ? "Street address"
                    : i === 7
                      ? "GST number (GSTIN)"
                      : modules.settings.fields[i];
                return (
                  <div key={i} className={[0, 2, 13, 15].includes(i) ? "sm:col-span-2" : ""}>
                    {draft && i !== 1 ? (
                      <Field label={label}>
                        {i === 17 ? (
                          <select
                            className={input}
                            value={values[i] ?? ""}
                            onChange={(e) => {
                              const next = [...values];
                              next[i] = e.target.value;
                              setDraft({ ...draft, values: next });
                            }}
                          >
                            <option value="">Select district</option>
                            {values[i] &&
                              !(INDIA_STATES_DISTRICTS["Tamil Nadu"] ?? []).includes(values[i]) && (
                                <option value={values[i]}>{values[i]}</option>
                              )}
                            {(INDIA_STATES_DISTRICTS["Tamil Nadu"] ?? []).map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        ) : i === 18 ? (
                          <input className={input} readOnly value="Tamil Nadu" />
                        ) : (
                          <input
                            className={input}
                            required={i === 0}
                            type={types[i] ?? "text"}
                            pattern={patterns[i]}
                            maxLength={i === 7 ? 15 : i === 8 ? 10 : i === 9 ? 21 : i === 14 ? 10 : i === 19 ? 6 : undefined}
                            inputMode={i === 14 || i === 19 ? "numeric" : undefined}
                            placeholder={i === 15 ? "lordminds.com" : i === 14 ? "9876543210" : undefined}
                            value={values[i] ?? ""}
                            onChange={(e) => {
                              const next = [...values];
                              next[i] = [7, 8, 9].includes(i)
                                ? e.target.value.toUpperCase()
                                : i === 14
                                  ? e.target.value.replace(/\D/g, "").slice(0, 10)
                                  : e.target.value;
                              setDraft({ ...draft, values: next });
                            }}
                          />
                        )}
                      </Field>
                    ) : (
                      <>
                        <p className="text-sm text-muted">{label}</p>
                        <p className="font-semibold break-words">{values[i] || "—"}</p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      {draft && (
        <div
          className={card + " sticky bottom-2 flex flex-wrap items-center justify-end gap-3 p-3"}
        >
          {error && (
            <p role="alert" className="mr-auto text-rose-800">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            className={secondary}
            onClick={() => {
              setDraft(null);
              setError("");
            }}
          >
            Cancel
          </button>
          <button className={primary} disabled={busy}>
            Save changes
          </button>
        </div>
      )}
    </form>
  );
}

function AuthorizationImage({
  label,
  file,
  editing,
  change,
  error,
}: {
  label: string;
  file?: File;
  editing: boolean;
  change: (file?: File) => void;
  error: (message: string) => void;
}) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!file) {
      setSrc("");
      return;
    }
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="min-w-0 rounded-xl border border-line p-4">
      <h3 className="font-semibold">{label}</h3>
      <div className="my-3 grid h-24 place-items-center">
        {src ? (
          <img className="max-h-24 max-w-full object-contain" src={src} alt={label} />
        ) : (
          <span className="text-muted">No image uploaded</span>
        )}
      </div>
      {editing && (
        <>
          <input
            aria-label={label}
            className="w-full text-sm"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const image = e.target.files?.[0];
              e.target.value = "";
              if (!image) return;
              if (
                !["image/jpeg", "image/png", "image/webp"].includes(image.type) ||
                image.size > 2097152
              ) {
                error("Choose a PNG, JPG or WebP up to 2 MB.");
                return;
              }
              try {
                (await createImageBitmap(image)).close();
                change(image);
              } catch {
                error("Choose a readable image file.");
              }
            }}
          />
          {file && (
            <button className="mt-2 text-sm text-royal" type="button" onClick={() => change()}>
              Remove {label.toLowerCase()}
            </button>
          )}
        </>
      )}
    </div>
  );
}
