const { getPoolStats } = require('../config/database');

// Middleware สำหรับวัดเวลาการทำงานของ API
const performanceMiddleware = (req, res, next) => {
  req.startTime = Date.now();
  
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - req.startTime;
    console.log(`${req.method} ${req.path} - ${duration}ms`);
    
    // เพิ่ม performance header
    res.set('X-Response-Time', `${duration}ms`);
    
    originalSend.call(this, data);
  };
  
  next();
};

// Middleware สำหรับแสดง pool stats
const poolStatsMiddleware = (req, res, next) => {
  const stats = getPoolStats();
  res.set('X-Pool-Total', stats.totalCount.toString());
  res.set('X-Pool-Idle', stats.idleCount.toString());
  res.set('X-Pool-Waiting', stats.waitingCount.toString());
  
  next();
};

module.exports = {
  performanceMiddleware,
  poolStatsMiddleware
};