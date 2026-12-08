/**
 * Removes duplicate MySQL indexes created by past `sequelize.sync({ alter: true })` runs
 * (such as `email_2`, `email_3`, ..., `slug_2`, ...), keeping one index per column set.
 *
 * Usage:
 *   node src/utils/cleanupDuplicateIndexes.js --dry-run
 *   npm run db:cleanup-indexes
 */
require('dotenv').config();
const sequelize = require('../config/db');

function col(row, name) {
  return row[name] !== undefined ? row[name] : row[name.toLowerCase()];
}

function escapeId(identifier) {
  return `\`${String(identifier).replace(/`/g, '``')}\``;
}

async function cleanupDuplicateIndexes({ dryRun = false } = {}) {
  await sequelize.authenticate();

  const [rows] = await sequelize.query(`
    SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
    FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND INDEX_NAME <> 'PRIMARY'
    ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX
  `);

  // Group columns per (tableName, indexName) in index-column order.
  const indexMap = new Map();
  for (const row of rows) {
    const tableName = col(row, 'TABLE_NAME');
    const indexName = col(row, 'INDEX_NAME');
    const nonUnique = Number(col(row, 'NON_UNIQUE'));
    const columnName = col(row, 'COLUMN_NAME');
    const key = `${tableName}\0${indexName}`;

    if (!indexMap.has(key)) {
      indexMap.set(key, { tableName, indexName, nonUnique, columns: [] });
    }
    indexMap.get(key).columns.push(columnName);
  }

  // Group indexes by (tableName, nonUnique, exact ordered column list).
  const bySignature = new Map();
  for (const idx of indexMap.values()) {
    const sig = `${idx.tableName}\0${idx.nonUnique}\0${idx.columns.join(',')}`;
    if (!bySignature.has(sig)) bySignature.set(sig, []);
    bySignature.get(sig).push(idx.indexName);
  }

  let dropped = 0;
  let skipped = 0;

  for (const [sig, names] of bySignature.entries()) {
    if (names.length <= 1) continue;

    const [tableName, , columns] = sig.split('\0');
    // Keep the canonical (non-numbered / shortest) index name and drop duplicates.
    const sorted = [...names].sort((a, b) => {
      const aNum = /_\d+$/.test(a) ? 1 : 0;
      const bNum = /_\d+$/.test(b) ? 1 : 0;
      if (aNum !== bNum) return aNum - bNum;
      return a.length - b.length || a.localeCompare(b);
    });

    const [keep, ...duplicates] = sorted;
    console.log(`[${tableName}] (${columns}) -> keeping "${keep}", dropping ${duplicates.length} duplicate(s)`);

    for (const dupName of duplicates) {
      const sql = `ALTER TABLE ${escapeId(tableName)} DROP INDEX ${escapeId(dupName)}`;
      if (dryRun) {
        console.log(`  [dry-run] ${sql}`);
        dropped++;
        continue;
      }
      try {
        await sequelize.query(sql);
        dropped++;
      } catch (err) {
        skipped++;
        console.warn(`  [skipped] ${dupName}: ${err.message}`);
      }
    }
  }

  console.log(
    dryRun
      ? `Dry run complete. ${dropped} duplicate index(es) would be dropped.`
      : `Cleanup complete. Dropped ${dropped} duplicate index(es), skipped ${skipped}.`
  );
}

if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  cleanupDuplicateIndexes({ dryRun })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Index cleanup failed:', err.message);
      process.exit(1);
    });
}

module.exports = cleanupDuplicateIndexes;
