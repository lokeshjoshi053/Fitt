import { config } from "dotenv";
import { getDb, schema } from "../src/db";
import { ROUTINE, SUPPLEMENTS } from "../src/db/seed-data";
import { planDate } from "../src/lib/dates";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const db = getDb();
  const startDate = process.env.SEED_START_DATE ?? planDate(new Date(), 10);
  const seeded = await db.transaction(async (tx) => {
    await tx.insert(schema.settings).values({ id: 1, startDate }).onConflictDoNothing();
    const existing = await tx.select({ id: schema.routineItems.id }).from(schema.routineItems).limit(1);
    if (existing.length) return false;
    const ids = new Map<string, number>();
    for (const { key, ...values } of SUPPLEMENTS) {
      const [row] = await tx.insert(schema.supplements).values(values).returning({ id: schema.supplements.id });
      ids.set(key, row!.id);
    }
    const [settings] = await tx.select().from(schema.settings);
    await tx.insert(schema.routineItems).values(
      ROUTINE.map(([time, label, type, supp, optional], sortOrder) => ({
        time, label, type, sortOrder,
        optional: optional ?? false,
        supplementId: supp ? ids.get(supp)! : null,
        addedOn: settings!.startDate,
      })),
    );
    return true;
  });
  console.log(seeded ? "Seeded routine and supplements." : "Routine already exists; nothing changed.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
