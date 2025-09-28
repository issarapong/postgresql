const express = require('express');
const { pool, getPoolStats } = require('../config/database');
const router = express.Router();

// GET /api/performance/pool-status - ดูสถานะ connection pool
router.get('/pool-status', async (req, res) => {
  try {
    const stats = getPoolStats();
    
    res.json({
      success: true,
      data: {
        pool_stats: stats,
        timestamp: new Date().toISOString(),
        status: 'healthy'
      }
    });
  } catch (error) {
    console.error('Error getting pool status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get pool status'
    });
  }
});

// GET /api/performance/connections - ทดสอบการเชื่อมต่อ
router.get('/connections', async (req, res) => {
  const startTime = Date.now();
  const connections = [];
  
  try {
    // ทดสอบการสร้าง connection หลายครั้งพร้อมกัน
    const connectionPromises = [];
    
    for (let i = 0; i < 5; i++) {
      connectionPromises.push(
        pool.query('SELECT NOW() as current_time, pg_backend_pid() as connection_id')
      );
    }
    
    const results = await Promise.all(connectionPromises);
    
    results.forEach((result, index) => {
      connections.push({
        test_number: index + 1,
        current_time: result.rows[0].current_time,
        connection_id: result.rows[0].connection_id
      });
    });
    
    const totalTime = Date.now() - startTime;
    
    res.json({
      success: true,
      data: {
        connections,
        performance: {
          total_time_ms: totalTime,
          average_time_ms: totalTime / 5,
          connections_tested: 5
        },
        pool_stats: getPoolStats()
      }
    });
  } catch (error) {
    console.error('Error testing connections:', error);
    res.status(500).json({
      success: false,
      error: 'Connection test failed'
    });
  }
});

// GET /api/performance/stats - สถิติประสิทธิภาพโดยรวม
router.get('/stats', async (req, res) => {
  try {
    // Query สำหรับสถิติ database
    const dbStatsQuery = `
      SELECT 
        schemaname,
        tablename,
        n_tup_ins as inserts,
        n_tup_upd as updates,
        n_tup_del as deletes,
        n_tup_hot_upd as hot_updates
      FROM pg_stat_user_tables
      ORDER BY (n_tup_ins + n_tup_upd + n_tup_del) DESC;
    `;
    
    const dbStats = await pool.query(dbStatsQuery);
    
    // Query สำหรับสถิติ connection
    const connectionStatsQuery = `
      SELECT 
        state,
        COUNT(*) as count
      FROM pg_stat_activity 
      WHERE datname = current_database()
      GROUP BY state;
    `;
    
    const connectionStats = await pool.query(connectionStatsQuery);
    
    res.json({
      success: true,
      data: {
        pool_stats: getPoolStats(),
        database_stats: dbStats.rows,
        connection_stats: connectionStats.rows,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error getting performance stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get performance statistics'
    });
  }
});

module.exports = router;