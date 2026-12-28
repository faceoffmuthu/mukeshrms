import { db, transaction } from "./db.mjs";
import { initialize, importRows, read } from "./repository.mjs";
import assert from "node:assert/strict";
try {
  await initialize(db);
  await transaction(async (c) => {
    const [companies] = await c.query("SELECT company FROM workspace FOR UPDATE");
    for (const { company } of companies) {
      const [rows] = await c.execute(
        "SELECT module,payload FROM records WHERE company=? ORDER BY seq DESC",
        [company],
      );
      const original = {};
      for (const { module, payload } of rows) (original[module] ??= []).push(payload);
      await importRows(c, company, original);
      const { store } = await read(c, company);
      for (const [key, entries] of Object.entries(original))
        assert.deepEqual(store[key], entries, key);
      console.log(company, rows.length, "records verified");
    }
  });
} finally {
  await db.end();
}
