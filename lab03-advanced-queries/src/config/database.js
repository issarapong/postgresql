const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5433,
  database: process.env.DB_NAME || 'ecommerce',
  user: process.env.DB_USER || 'ecommerce_user',
  password: process.env.DB_PASSWORD || 'ecommerce_pass',
  max: 25, // maximum number of clients in the pool
  idleTimeoutMillis: 30000, // close idle clients after 30 seconds
  connectionTimeoutMillis: 5000, // return an error after 5 seconds if connection could not be established
  statement_timeout: 30000, // terminate any statement that takes more than 30 seconds
  query_timeout: 30000, // terminate any query that takes more than 30 seconds
});

// Test database connection
pool.on('connect', (client) => {
  console.log(`🔗 Connected to PostgreSQL via pgpool - Connection ID: ${client.processID}`);
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
  process.exit(-1);
});

pool.on('acquire', () => {
  console.log('📤 Client acquired from pool');
});

pool.on('release', () => {
  console.log('📥 Client released back to pool');
});

// Function to execute queries with performance logging
const executeQuery = async (text, params, description = 'Query') => {
  const startTime = Date.now();
  const client = await pool.connect();
  
  try {
    console.log(`🔍 Executing: ${description}`);
    console.log(`📝 Query: ${text.substring(0, 100)}${text.length > 100 ? '...' : ''}`);
    
    const result = await client.query(text, params);
    const duration = Date.now() - startTime;
    
    console.log(`✅ Query completed in ${duration}ms, returned ${result.rows.length} rows`);
    
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ Query failed after ${duration}ms:`, error.message);
    throw error;
  } finally {
    client.release();
  }
};

// Function to get pool statistics
const getPoolStats = () => {
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
    timestamp: new Date().toISOString()
  };
};

// Function to explain query execution plan
const explainQuery = async (query, params = []) => {
  try {
    const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query}`;
    const result = await executeQuery(explainQuery, params, 'EXPLAIN ANALYZE');
    return result.rows[0]['QUERY PLAN'][0];
  } catch (error) {
    console.error('Error explaining query:', error);
    throw error;
  }
};

module.exports = {
  pool,
  executeQuery,
  getPoolStats,
  explainQuery
};