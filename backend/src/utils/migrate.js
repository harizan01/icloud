const fs = require('fs');
const path = require('path');
const db = require('../config/database');

/**
 * Run database migrations
 */
const runMigrations = async () => {
    try {
        console.log('Starting database migrations...');

        // Create migrations tracking table if it doesn't exist
        await db.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT NOW()
      )
    `);

        // Get list of migration files
        const migrationsDir = path.join(__dirname, '..', '..', 'migrations');
        const files = fs.readdirSync(migrationsDir)
            .filter(f => f.endsWith('.sql'))
            .sort();

        // Get already executed migrations
        const executed = await db.query('SELECT name FROM migrations');
        const executedNames = executed.rows.map(r => r.name);

        // Run pending migrations
        for (const file of files) {
            if (executedNames.includes(file)) {
                console.log(`Skipping ${file} (already executed)`);
                continue;
            }

            console.log(`Running migration: ${file}`);
            const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

            await db.query(sql);
            await db.query('INSERT INTO migrations (name) VALUES ($1)', [file]);

            console.log(`Completed migration: ${file}`);
        }

        console.log('All migrations completed successfully');
    } catch (error) {
        console.error('Migration error:', error);
        process.exit(1);
    } finally {
        await db.closePool();
    }
};

// Run if called directly
if (require.main === module) {
    runMigrations();
}

module.exports = { runMigrations };
