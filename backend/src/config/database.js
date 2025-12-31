const { Pool } = require('pg');
const config = require('./index');

// Create connection pool
const pool = new Pool({
    connectionString: config.database.url,
    max: 20, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000, // How long a client can be idle before being closed
    connectionTimeoutMillis: 2000, // How long to wait for a connection
});

// Log connection events in development
if (config.nodeEnv === 'development') {
    pool.on('connect', () => {
        console.log('Database: New client connected to the pool');
    });

    pool.on('error', (err) => {
        console.error('Database: Unexpected error on idle client', err);
    });
}

// Helper function to execute queries
const query = async (text, params) => {
    const start = Date.now();
    try {
        const result = await pool.query(text, params);
        const duration = Date.now() - start;

        if (config.nodeEnv === 'development') {
            console.log('Database query:', { text: text.substring(0, 100), duration: `${duration}ms`, rows: result.rowCount });
        }

        return result;
    } catch (error) {
        console.error('Database query error:', error.message);
        throw error;
    }
};

// Helper function to get a client from the pool for transactions
const getClient = async () => {
    const client = await pool.connect();
    const originalQuery = client.query.bind(client);
    const originalRelease = client.release.bind(client);

    // Set a timeout of 5 seconds for releasing the client
    const timeout = setTimeout(() => {
        console.error('Database: Client has been checked out for too long');
    }, 5000);

    client.query = (...args) => {
        return originalQuery(...args);
    };

    client.release = () => {
        clearTimeout(timeout);
        return originalRelease();
    };

    return client;
};

// Test database connection
const testConnection = async () => {
    try {
        const result = await query('SELECT NOW()');
        console.log('Database: Connection successful at', result.rows[0].now);
        return true;
    } catch (error) {
        console.error('Database: Connection failed', error.message);
        return false;
    }
};

// Close all connections (for graceful shutdown)
const closePool = async () => {
    await pool.end();
    console.log('Database: Connection pool closed');
};

module.exports = {
    pool,
    query,
    getClient,
    testConnection,
    closePool,
};
