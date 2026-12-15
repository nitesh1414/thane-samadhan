const db = require('./index');
const { seedIfEmpty } = require('./seed');

(async () => {
  try {
    await db.initDb();
    const ran = await seedIfEmpty();
    console.log(ran ? 'Database seeded successfully.' : 'Database already seeded (no changes).');
    await db.closeDb();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
})();
