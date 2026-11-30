import { pool, query } from '../config/db.js';
import { readFileSync } from 'fs';
import { join } from 'path';

const migrationsDir = join(process.cwd(), 'server/migrations');

async function runMigrations() {
  try {
    // Create migrations tracking table
    await query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        migration VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const executed = await query('SELECT migration FROM schema_migrations ORDER BY id');
    const executedSet = new Set(executed.rows.map((r) => r.migration));

    const fs = await import('fs');
    const path = await import('path');
    const migrationFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

    for (const file of migrationFiles) {
      if (executedSet.has(file)) continue;

      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await query(sql);
      await query('INSERT INTO schema_migrations (migration) VALUES ($1)', [file]);
      console.log(`Applied migration: ${file}`);
    }

    console.log('All migrations completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

runMigrations();
