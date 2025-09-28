const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const userRoutes = require('./routes/users');
const { poolStatsMiddleware } = require('./middleware/performance');
const { getPoolStats, pool } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(poolStatsMiddleware); // เพิ่ม pool stats ใน response headers

// Routes
app.use('/api/users', userRoutes);

// Performance and monitoring endpoints
app.get('/api/performance/pool-status', async (req, res) => {
  try {
    const stats = getPoolStats();
    
    // ดึงข้อมูล performance logs
    const performanceLogs = await pool.query(
      'SELECT query_type, AVG(execution_time) as avg_time, COUNT(*) as count FROM connection_logs WHERE created_at > NOW() - INTERVAL \'1 hour\' GROUP BY query_type ORDER BY avg_time DESC'
    );

    res.json({
      success: true,
      data: {
        poolStats: stats,
        performanceStats: performanceLogs.rows
      }
    });
  } catch (error) {
    console.error('Error getting pool status:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

app.get('/api/performance/connections', async (req, res) => {
  const startTime = Date.now();
  const connections = [];
  
  try {
    // ทดสอบการเชื่อมต่อหลายครั้งพร้อมกัน
    const promises = [];
    
    for (let i = 0; i < 10; i++) {
      const promise = pool.query('SELECT NOW(), pg_backend_pid() as connection_id')
        .then(result => ({
          query: i + 1,
          timestamp: result.rows[0].now,
          connectionId: result.rows[0].connection_id,
          success: true
        }))
        .catch(error => ({
          query: i + 1,
          error: error.message,
          success: false
        }));
      
      promises.push(promise);
    }
    
    const results = await Promise.all(promises);
    const totalTime = Date.now() - startTime;
    
    res.json({
      success: true,
      data: {
        totalTime: `${totalTime}ms`,
        connections: results,
        poolStats: getPoolStats()
      }
    });
  } catch (error) {
    console.error('Error testing connections:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      service: 'Lab02 PostgreSQL with pgpool',
      database: 'Connected',
      databaseTime: result.rows[0].now,
      poolStats: getPoolStats()
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      service: 'Lab02 PostgreSQL with pgpool',
      database: 'Disconnected',
      error: error.message
    });
  }
});

// Default route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Lab02 - PostgreSQL with pgpool Connection Pooling',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      users: '/api/users',
      performance: {
        poolStatus: '/api/performance/pool-status',
        connections: '/api/performance/connections',
        logs: '/api/users/performance'
      }
    },
    poolStats: getPoolStats()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: 'Something went wrong!'
  });
});

// Handle 404
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Pool status: http://localhost:${PORT}/api/performance/pool-status`);
  console.log(`Connection test: http://localhost:${PORT}/api/performance/connections`);
});

module.exports = app;