const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'testdb',
  user: process.env.DB_USER || 'testuser',
  password: process.env.DB_PASSWORD || 'testpass',
  max: 20, // maximum number of clients in the pool
  idleTimeoutMillis: 30000, // close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // return an error after 2 seconds if connection could not be established
  statement_timeout: 30000, // terminate any statement that takes more than 30 seconds
  query_timeout: 30000, // terminate any query that takes more than 30 seconds
});

// Test database connection
pool.on('connect', (client) => {
  console.log('Connected to PostgreSQL via pgpool - Connection ID:', client.processID);
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

pool.on('acquire', () => {
  console.log('Client acquired from pool');
});

pool.on('release', () => {
  console.log('Client released back to pool');
});

// Function to log connection performance
const logConnectionPerformance = async (queryType, executionTime, connectionId) => {
  try {
    await pool.query(
      'INSERT INTO connection_logs (connection_id, query_type, execution_time) VALUES ($1, $2, $3)',
      [connectionId, queryType, executionTime]
    );
  } catch (error) {
    console.error('Error logging performance:', error);
  }
};

// Function to get pool statistics
const getPoolStats = () => {
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount
  };
};

module.exports = {
  pool,
  logConnectionPerformance,
  getPoolStats
};