const express = require('express');
const Analytics = require('../models/analytics');
const router = express.Router();

// GET /api/analytics/sales-by-category - ยอดขายตามหมวดหมู่
router.get('/sales-by-category', async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    
    const salesData = await Analytics.getSalesByCategory(date_from, date_to);
    
    const totalRevenue = salesData.reduce((sum, cat) => sum + parseFloat(cat.total_revenue), 0);
    
    res.json({
      success: true,
      data: salesData,
      summary: {
        total_categories: salesData.length,
        total_revenue: totalRevenue,
        date_range: {
          from: date_from || 'Beginning',
          to: date_to || 'Now'
        }
      }
    });
  } catch (error) {
    console.error('Error fetching sales by category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sales by category'
    });
  }
});

// GET /api/analytics/top-customers - ลูกค้าชั้นนำ
router.get('/top-customers', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const topCustomers = await Analytics.getTopCustomers(limit);
    
    res.json({
      success: true,
      data: topCustomers,
      summary: {
        total_customers: topCustomers.length,
        top_customer_spent: topCustomers[0]?.total_spent || 0,
        avg_customer_value: topCustomers.reduce((sum, c) => sum + parseFloat(c.total_spent), 0) / topCustomers.length
      }
    });
  } catch (error) {
    console.error('Error fetching top customers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top customers'
    });
  }
});

// GET /api/analytics/monthly-trend - แนวโน้มยอดขายรายเดือน
router.get('/monthly-trend', async (req, res) => {
  try {
    const months = parseInt(req.query.months) || 12;
    const trendData = await Analytics.getMonthlySalesTrend(months);
    
    res.json({
      success: true,
      data: trendData,
      summary: {
        months_analyzed: months,
        total_months_with_data: trendData.length,
        latest_month_revenue: trendData[0]?.total_revenue || 0,
        growth_trend: trendData.length >= 2 ? 
          ((parseFloat(trendData[0]?.total_revenue) - parseFloat(trendData[1]?.total_revenue)) / parseFloat(trendData[1]?.total_revenue) * 100).toFixed(2) + '%' : 
          'Insufficient data'
      }
    });
  } catch (error) {
    console.error('Error fetching monthly trend:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch monthly sales trend'
    });
  }
});

// GET /api/analytics/product-performance - การวิเคราะห์ประสิทธิภาพสินค้า
router.get('/product-performance', async (req, res) => {
  try {
    const performanceData = await Analytics.getProductPerformance();
    const topPerformers = performanceData.slice(0, 10);
    const lowPerformers = performanceData.slice(-10).reverse();
    
    res.json({
      success: true,
      data: {
        all_products: performanceData,
        top_performers: topPerformers,
        low_performers: lowPerformers
      },
      summary: {
        total_products_analyzed: performanceData.length,
        best_performer: topPerformers[0]?.name || 'N/A',
        best_performance_score: topPerformers[0]?.performance_score || 0,
        avg_performance_score: (performanceData.reduce((sum, p) => sum + (p.performance_score || 0), 0) / performanceData.length).toFixed(2)
      }
    });
  } catch (error) {
    console.error('Error fetching product performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch product performance data'
    });
  }
});

// GET /api/analytics/customer-segmentation - การจัดกลุ่มลูกค้า
router.get('/customer-segmentation', async (req, res) => {
  try {
    const segmentData = await Analytics.getCustomerSegmentation();
    
    const totalCustomers = segmentData.reduce((sum, seg) => sum + parseInt(seg.customer_count), 0);
    const totalRevenue = segmentData.reduce((sum, seg) => sum + parseFloat(seg.segment_total_revenue), 0);
    
    res.json({
      success: true,
      data: segmentData,
      summary: {
        total_customers: totalCustomers,
        total_revenue: totalRevenue,
        segments: segmentData.reduce((acc, seg) => {
          if (!acc[seg.segment]) {
            acc[seg.segment] = { customers: 0, revenue: 0 };
          }
          acc[seg.segment].customers += parseInt(seg.customer_count);
          acc[seg.segment].revenue += parseFloat(seg.segment_total_revenue);
          return acc;
        }, {})
      }
    });
  } catch (error) {
    console.error('Error fetching customer segmentation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch customer segmentation data'
    });
  }
});

// GET /api/analytics/inventory - การวิเคราะห์ inventory
router.get('/inventory', async (req, res) => {
  try {
    const inventoryData = await Analytics.getInventoryAnalysis();
    
    const stockSummary = inventoryData.reduce((acc, item) => {
      acc[item.stock_status] = (acc[item.stock_status] || 0) + 1;
      return acc;
    }, {});
    
    const totalInventoryValue = inventoryData.reduce((sum, item) => sum + parseFloat(item.inventory_value), 0);
    
    res.json({
      success: true,
      data: inventoryData,
      summary: {
        total_products: inventoryData.length,
        stock_status_breakdown: stockSummary,
        total_inventory_value: totalInventoryValue.toFixed(2),
        urgent_attention: inventoryData.filter(item => 
          item.stock_status === 'Low Stock' || item.stock_status === 'No Sales'
        ).length
      }
    });
  } catch (error) {
    console.error('Error fetching inventory analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch inventory analysis'
    });
  }
});

// GET /api/analytics/geographic-sales - การวิเคราะห์ยอดขายตามพื้นที่
router.get('/geographic-sales', async (req, res) => {
  try {
    const geoData = await Analytics.getGeographicSales();
    
    const totalRevenue = geoData.reduce((sum, city) => sum + parseFloat(city.total_revenue), 0);
    const topCity = geoData[0];
    
    res.json({
      success: true,
      data: geoData,
      summary: {
        total_cities: geoData.length,
        total_revenue: totalRevenue.toFixed(2),
        top_city: {
          name: topCity?.city,
          revenue: topCity?.total_revenue,
          customers: topCity?.total_customers
        },
        avg_revenue_per_city: (totalRevenue / geoData.length).toFixed(2)
      }
    });
  } catch (error) {
    console.error('Error fetching geographic sales:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch geographic sales data'
    });
  }
});

// GET /api/analytics/performance-benchmark - ทดสอบประสิทธิภาพ query
router.get('/performance-benchmark', async (req, res) => {
  try {
    const benchmarks = await Analytics.benchmarkQueries();
    
    const avgExecutionTime = benchmarks
      .filter(b => b.execution_time_ms !== null)
      .reduce((sum, b) => sum + b.execution_time_ms, 0) / benchmarks.filter(b => b.execution_time_ms !== null).length;
    
    res.json({
      success: true,
      data: benchmarks,
      summary: {
        total_queries_tested: benchmarks.length,
        avg_execution_time_ms: avgExecutionTime.toFixed(2),
        fastest_query: benchmarks.reduce((fastest, current) => 
          (current.execution_time_ms && (!fastest.execution_time_ms || current.execution_time_ms < fastest.execution_time_ms)) ? current : fastest, {}).query_name,
        performance_distribution: benchmarks.reduce((acc, b) => {
          acc[b.performance_rating] = (acc[b.performance_rating] || 0) + 1;
          return acc;
        }, {})
      }
    });
  } catch (error) {
    console.error('Error running performance benchmark:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run performance benchmark'
    });
  }
});

module.exports = router;