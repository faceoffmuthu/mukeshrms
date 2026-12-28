import type { Store, Entry } from "./hrms";
import type { Session } from "./Authentication";
let token = sessionStorage.getItem("api-token") || "";
let revision = 0;
let queue = Promise.resolve();
export async function api(path: string, body?: unknown) {
  const response = await fetch("/api/" + path, {
    method: body ? (path === "workspace" ? "PATCH" : "POST") : "GET",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok && path === "attendance/clock") {
    const code = (await response.json().catch(() => ({}))).face;
    const messages: Record<string, string> = {
      reference: "No usable registered photo. Check your profile or use a passkey.",
      capture: "Show one face clearly in good light and retake the photo.",
      mismatch: "Face did not match the onboarding photo. Retake the photo or contact HR.",
      unavailable: "Face verification unavailable. No check-in was recorded.",
    };
    if (code) throw new Error(messages[code] || messages.unavailable);
  }
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "Workspace changed. Reload before saving."
        : response.status === 401
          ? "Invalid credentials or expired session."
          : "Database request failed.",
    );
  return response.json();
}
export async function authenticate(
  company: string,
  role: string,
  email: string,
  password: string,
  remember: boolean,
  credential?: string,
) {
  // Sign-in uses password or Google only. WebAuthn remains limited to attendance.
  const result = await api("login", { company, role, email, password, credential, platform: false });
  if (!result?.token || !result?.user) {
    throw new Error("Login service returned an unexpected response. Update the backend and try again.");
  }
  token = result.token;
  if (remember) sessionStorage.setItem("api-token", token);
  return { ...result.user, remember } as Session;
}
export async function logout() {
  await queue.catch(() => {});
  await api("logout", {}).catch(() => {});
  token = "";
  sessionStorage.removeItem("api-token");
}
async function encode(row: Entry) {
  const files: File[] = [];
  const json = JSON.stringify(row, (_, v) =>
    v instanceof File ? { fileIndex: files.push(v) - 1 } : v,
  );
  const data = await Promise.all(
    files.map(
      (f) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = reject;
          reader.onload = () => resolve({ attachment: reader.result, name: f.name, type: f.type });
          reader.readAsDataURL(f);
        }),
    ),
  );
  return JSON.parse(json, (_, v) => (typeof v?.fileIndex === "number" ? data[v.fileIndex] : v));
}
export async function refreshWorkspace(isCurrent: () => boolean) {
  const pending = queue;
  const auth = token;
  await pending;
  const result = await api("workspace");
  if (pending !== queue || auth !== token || !isCurrent() || result.revision < revision) return;
  return decodeWorkspace(result);
}
export async function workspace(): Promise<Store> {
  return decodeWorkspace(await api("workspace"));
}
function decodeWorkspace(result: {revision: number; store: Store}): Store {
  revision = result.revision;
  queue = Promise.resolve();
  return JSON.parse(JSON.stringify(result.store), (_, v) =>
    typeof v?.attachment === "string"
      ? new File(
          [Uint8Array.from(atob(v.attachment.split(",")[1]), (c) => c.charCodeAt(0))],
          v.name,
          { type: v.type },
        )
      : v,
  );
}
export function persist(before: Store, after: Store) {
  const next = queue.catch(() => {}).then(async () => {
    const changes = [];
    for (const [key, rows] of Object.entries(after)) {
      if (before[key] === rows) continue;
      const prior = new Map(before[key].map((r) => [r.id, r]));
      for (const row of rows) {
        if (prior.get(row.id) !== row) changes.push([key, await encode(row)]);
        prior.delete(row.id);
      }
      for (const id of prior.keys()) changes.push([key, { id, deleted: true }]);
    }
    if (changes.length) revision = (await api("workspace", { revision, changes })).revision;
  });
  queue = next.catch(() => {});
  return next;
}

export async function submitClock(data: object) {
  await queue;
  const { time } = await api("attendance/clock", data);
  return { time, store: await workspace() };
}
