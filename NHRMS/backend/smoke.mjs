import assert from "node:assert/strict";
const call = async (path, method, body, token) =>
  fetch("http://127.0.0.1:3100/api/" + path, {
    method,
    headers: { Authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
assert.equal((await call("workspace", "GET")).status, 401);
const { token } = await (
  await call("login", "POST", {
    company: "NOVARA",
    role: "hr",
    email: "HR-001",
    password: process.env.HR_PASSWORD,
  })
).json();
const get = async () => (await call("workspace", "GET", undefined, token)).json();
const { revision, store } = await get();
assert(store.people.length);
const id = crypto.randomUUID();
const patch = (revision, row) =>
  call("workspace", "PATCH", { revision, changes: [["onboarding", row]] }, token);
assert.equal(
  (await patch(revision, { id, values: ["Test", "HR", "", "", "", "0%", "Draft"] })).status,
  200,
);
assert((await get()).store.onboarding.some((r) => r.id === id));
assert.equal((await patch(revision, { id, deleted: true })).status, 409);
assert.equal((await patch(revision + 1, { id, deleted: true })).status, 200);
console.log("MySQL integration passed");
