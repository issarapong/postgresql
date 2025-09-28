const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const productsRoutes = require('./routes/products');
const analyticsRoutes = require('./routes/analytics');
const { getPoolStats } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet()); // Security headers
app.use(cors()); // Enable CORS
app.use(morgan('combined')); // Logging
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Performance monitoring middleware
app.use((req, res, next) => {
  req.startTime = Date.now();
  
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - req.startTime;
    res.set('X-Response-Time', `${duration}ms`);
    
    const poolStats = getPoolStats();
    res.set('X-Pool-Total', poolStats.totalCount.toString());
    res.set('X-Pool-Idle', poolStats.idleCount.toString());
    
    originalSend.call(this, data);
  };
  
  next();
});

// Routes
app.use('/api/products', productsRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  const poolStats = getPoolStats();
  
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Lab03 Advanced PostgreSQL Queries & Indexing',
    version: '1.0.0',
    database: {
      status: 'Connected',
      connection_pool: poolStats
    },
    features: [
      'Advanced SQL queries',
      'Full-text search',
      'Query optimization',
      'Performance analytics',
      'Complex joins and aggregations'
    ]
  });
});

// Default route with API documentation
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Welcome to Lab03 - Advanced PostgreSQL Queries & Indexing',
    version: '1.0.0',
    description: 'Advanced e-commerce database with complex queries, full-text search, and performance optimization',
    
    endpoints: {
      products: {
        list: 'GET /api/products',
        search: 'GET /api/products/search?q=term',
        detail: 'GET /api/products/:id',
        top_sellers: 'GET /api/products/top-sellers',
        most_wishlisted: 'GET /api/products/most-wishlisted',
        query_analysis: 'GET /api/products/:id/analyze'
      },
      analytics: {
        sales_by_category: 'GET /api/analytics/sales-by-category',
        top_customers: 'GET /api/analytics/top-customers',
        monthly_trend: 'GET /api/analytics/monthly-trend',
        product_performance: 'GET /api/analytics/product-performance',
        customer_segmentation: 'GET /api/analytics/customer-segmentation',
        inventory: 'GET /api/analytics/inventory',
        geographic_sales: 'GET /api/analytics/geographic-sales',
        performance_benchmark: 'GET /api/analytics/performance-benchmark'
      },
      system: {
        health: 'GET /health'
      }
    },
    
    query_features: [
      '🔍 Full-text search with ranking',
      '📊 Complex aggregations and window functions',
      '🔗 Advanced JOINs (INNER, LEFT, OUTER)',
      '📈 Performance analytics and monitoring',
      '🎯 Customer segmentation analysis',
      '📦 Inventory management queries',
      '🗂️ Query optimization with EXPLAIN',
      '⚡ Connection pooling via pgpool-II'
    ],
    
    sample_queries: {
      search_products: '/api/products/search?q=gaming laptop&limit=10',
      filter_by_category: '/api/products?category_id=2&min_price=1000&max_price=50000',
      sales_analytics: '/api/analytics/sales-by-category?date_from=2024-01-01',
      performance_test: '/api/analytics/performance-benchmark'
    }
  });
});

// Query tips endpoint
app.get('/query-tips', (req, res) => {
  res.json({
    success: true,
    tips: [
      {
        category: 'Full-text Search',
        tip: 'Use /api/products/search?q=your-search-term for intelligent product search',
        example: '/api/products/search?q=gaming laptop'
      },
      {
        category: 'Filtering',
        tip: 'Combine multiple filters for precise results',
        example: '/api/products?category_id=2&brand=ASUS&min_price=20000&max_price=50000'
      },
      {
        category: 'Analytics',
        tip: 'Use analytics endpoints to get business insights',
        example: '/api/analytics/customer-segmentation'
      },
      {
        category: 'Performance',
        tip: 'Check query performance with the benchmark endpoint',
        example: '/api/analytics/performance-benchmark'
      },
      {
        category: 'Sorting',
        tip: 'Sort products by different criteria',
        example: '/api/products?sort_by=price&sort_order=ASC'
      }
    ]
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
    timestamp: new Date().toISOString(),
    ...(isDevelopment && { stack: err.stack })
  });
});

// Handle 404
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    message: 'The requested endpoint does not exist',
    available_endpoints: {
      main: '/',
      health: '/health',
      products: '/api/products',
      analytics: '/api/analytics',
      tips: '/query-tips'
    },
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Received SIGINT. Graceful shutdown...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Received SIGTERM. Graceful shutdown...');
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  console.log('Lab03 Advanced Queries Server Started!');
  console.log('='.repeat(50));
  console.log(`Server running on: http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API docs: http://localhost:${PORT}/`);
  console.log(`Query tips: http://localhost:${PORT}/query-tips`);
  console.log('='.repeat(50));
  console.log('Features:');
  console.log('   • Advanced SQL queries & indexing');
  console.log('   • Full-text search capabilities');
  console.log('   • Performance analytics');
  console.log('   • Query optimization tools');
  console.log('   • Connection pooling via pgpool-II');
  console.log('='.repeat(50));
  console.log('Ready to handle advanced database operations!');
});

module.exports = app;