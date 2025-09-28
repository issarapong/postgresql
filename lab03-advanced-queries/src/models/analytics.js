const { executeQuery, explainQuery } = require('../config/database');

class Analytics {
  // ยอดขายรายหมวดหมู่
  static async getSalesByCategory(dateFrom, dateTo) {
    const query = `
      SELECT 
        c.name as category_name,
        COUNT(DISTINCT o.id) as total_orders,
        SUM(oi.quantity) as total_items_sold,
        SUM(oi.total_price) as total_revenue,
        ROUND(AVG(oi.unit_price), 2) as avg_unit_price,
        ROUND(SUM(oi.total_price) / COUNT(DISTINCT o.id), 2) as avg_order_value
      FROM categories c
      JOIN products p ON c.id = p.category_id
      JOIN order_items oi ON p.id = oi.product_id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status IN ('delivered', 'shipped', 'processing')
        AND ($1::date IS NULL OR o.order_date >= $1::date)
        AND ($2::date IS NULL OR o.order_date <= $2::date)
      GROUP BY c.id, c.name
      ORDER BY total_revenue DESC
    `;

    const result = await executeQuery(
      query, 
      [dateFrom, dateTo], 
      `Sales by Category: ${dateFrom || 'All time'} to ${dateTo || 'Now'}`
    );
    return result.rows;
  }

  // Top customers โดยยอดซื้อ
  static async getTopCustomers(limit = 20) {
    const query = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.city,
        COUNT(DISTINCT o.id) as total_orders,
        SUM(o.total_amount) as total_spent,
        ROUND(AVG(o.total_amount), 2) as avg_order_value,
        MAX(o.order_date) as last_order_date,
        ROW_NUMBER() OVER (ORDER BY SUM(o.total_amount) DESC) as customer_rank
      FROM users u
      JOIN orders o ON u.id = o.user_id
      WHERE o.status IN ('delivered', 'shipped', 'processing')
      GROUP BY u.id, u.name, u.email, u.city
      ORDER BY total_spent DESC
      LIMIT $1
    `;

    const result = await executeQuery(query, [limit], `Top ${limit} Customers`);
    return result.rows;
  }

  // ยอดขายรายเดือน (Monthly sales trend)
  static async getMonthlySalesTrend(months = 12) {
    const query = `
      SELECT 
        DATE_TRUNC('month', o.order_date) as month,
        COUNT(DISTINCT o.id) as total_orders,
        COUNT(DISTINCT o.user_id) as unique_customers,
        SUM(o.total_amount) as total_revenue,
        ROUND(AVG(o.total_amount), 2) as avg_order_value,
        SUM(SUM(o.total_amount)) OVER (ORDER BY DATE_TRUNC('month', o.order_date)) as cumulative_revenue
      FROM orders o
      WHERE o.status IN ('delivered', 'shipped', 'processing')
        AND o.order_date >= CURRENT_DATE - INTERVAL '${months} months'
      GROUP BY DATE_TRUNC('month', o.order_date)
      ORDER BY month DESC
    `;

    const result = await executeQuery(query, [], `Monthly Sales Trend: Last ${months} months`);
    return result.rows;
  }

  // Product performance analysis
  static async getProductPerformance() {
    const query = `
      WITH product_stats AS (
        SELECT 
          p.id,
          p.name,
          p.price,
          p.stock_quantity,
          c.name as category_name,
          COALESCE(SUM(oi.quantity), 0) as total_sold,
          COALESCE(SUM(oi.total_price), 0) as total_revenue,
          COUNT(DISTINCT r.id) as review_count,
          ROUND(AVG(r.rating), 1) as avg_rating,
          COUNT(DISTINCT w.id) as wishlist_count,
          p.created_at
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN order_items oi ON p.id = oi.product_id
        LEFT JOIN orders o ON oi.order_id = o.id AND o.status IN ('delivered', 'shipped', 'processing')
        LEFT JOIN reviews r ON p.id = r.product_id
        LEFT JOIN wishlist w ON p.id = w.product_id
        WHERE p.is_active = true
        GROUP BY p.id, p.name, p.price, p.stock_quantity, c.name, p.created_at
      ),
      ranked_products AS (
        SELECT *,
          ROW_NUMBER() OVER (ORDER BY total_revenue DESC) as revenue_rank,
          ROW_NUMBER() OVER (ORDER BY total_sold DESC) as quantity_rank,
          ROW_NUMBER() OVER (ORDER BY avg_rating DESC NULLS LAST) as rating_rank,
          ROW_NUMBER() OVER (ORDER BY wishlist_count DESC) as wishlist_rank
        FROM product_stats
      )
      SELECT *,
        ROUND(
          (1.0 / NULLIF(revenue_rank, 0) * 0.4 + 
           1.0 / NULLIF(quantity_rank, 0) * 0.3 + 
           1.0 / NULLIF(rating_rank, 0) * 0.2 + 
           1.0 / NULLIF(wishlist_rank, 0) * 0.1) * 1000, 2
        ) as performance_score
      FROM ranked_products
      ORDER BY performance_score DESC
    `;

    const result = await executeQuery(query, [], 'Product Performance Analysis');
    return result.rows;
  }

  // Customer segmentation analysis
  static async getCustomerSegmentation() {
    const query = `
      WITH customer_metrics AS (
        SELECT 
          u.id,
          u.name,
          u.city,
          COUNT(DISTINCT o.id) as order_count,
          SUM(o.total_amount) as total_spent,
          AVG(o.total_amount) as avg_order_value,
          MAX(o.order_date) as last_order_date,
          MIN(o.order_date) as first_order_date,
          EXTRACT(DAYS FROM (MAX(o.order_date) - MIN(o.order_date))) as customer_lifetime_days
        FROM users u
        JOIN orders o ON u.id = o.user_id
        WHERE o.status IN ('delivered', 'shipped', 'processing')
        GROUP BY u.id, u.name, u.city
      ),
      customer_segments AS (
        SELECT *,
          CASE 
            WHEN total_spent >= 50000 AND order_count >= 5 THEN 'VIP'
            WHEN total_spent >= 20000 AND order_count >= 3 THEN 'Premium'
            WHEN total_spent >= 10000 OR order_count >= 2 THEN 'Regular'
            ELSE 'New'
          END as segment,
          CASE
            WHEN CURRENT_DATE - last_order_date <= 30 THEN 'Active'
            WHEN CURRENT_DATE - last_order_date <= 90 THEN 'At Risk'
            ELSE 'Inactive'
          END as activity_status
        FROM customer_metrics
      )
      SELECT 
        segment,
        activity_status,
        COUNT(*) as customer_count,
        ROUND(AVG(total_spent), 2) as avg_total_spent,
        ROUND(AVG(order_count), 1) as avg_order_count,
        ROUND(AVG(avg_order_value), 2) as avg_order_value,
        SUM(total_spent) as segment_total_revenue
      FROM customer_segments
      GROUP BY segment, activity_status
      ORDER BY 
        CASE segment 
          WHEN 'VIP' THEN 1 
          WHEN 'Premium' THEN 2 
          WHEN 'Regular' THEN 3 
          ELSE 4 
        END,
        CASE activity_status 
          WHEN 'Active' THEN 1 
          WHEN 'At Risk' THEN 2 
          ELSE 3 
        END
    `;

    const result = await executeQuery(query, [], 'Customer Segmentation Analysis');
    return result.rows;
  }

  // Inventory analysis
  static async getInventoryAnalysis() {
    const query = `
      WITH product_velocity AS (
        SELECT 
          p.id,
          p.name,
          p.stock_quantity,
          p.price,
          c.name as category_name,
          COALESCE(SUM(oi.quantity), 0) as sold_last_30_days,
          CASE 
            WHEN COALESCE(SUM(oi.quantity), 0) > 0 
            THEN ROUND(p.stock_quantity / (SUM(oi.quantity) / 30.0), 1)
            ELSE NULL 
          END as days_of_inventory,
          p.stock_quantity * p.price as inventory_value
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN order_items oi ON p.id = oi.product_id
        LEFT JOIN orders o ON oi.order_id = o.id 
          AND o.status IN ('delivered', 'shipped', 'processing')
          AND o.order_date >= CURRENT_DATE - INTERVAL '30 days'
        WHERE p.is_active = true
        GROUP BY p.id, p.name, p.stock_quantity, p.price, c.name
      )
      SELECT *,
        CASE 
          WHEN days_of_inventory IS NULL THEN 'No Sales'
          WHEN days_of_inventory <= 7 THEN 'Low Stock'
          WHEN days_of_inventory <= 30 THEN 'Normal'
          WHEN days_of_inventory <= 90 THEN 'Overstocked'
          ELSE 'Slow Moving'
        END as stock_status
      FROM product_velocity
      ORDER BY 
        CASE 
          WHEN days_of_inventory IS NULL THEN 999999
          ELSE days_of_inventory 
        END ASC
    `;

    const result = await executeQuery(query, [], 'Inventory Analysis');
    return result.rows;
  }

  // Geographic sales analysis
  static async getGeographicSales() {
    const query = `
      SELECT 
        u.city,
        u.country,
        COUNT(DISTINCT u.id) as total_customers,
        COUNT(DISTINCT o.id) as total_orders,
        SUM(o.total_amount) as total_revenue,
        ROUND(AVG(o.total_amount), 2) as avg_order_value,
        ROUND(SUM(o.total_amount) / COUNT(DISTINCT u.id), 2) as revenue_per_customer,
        STRING_AGG(DISTINCT c.name, ', ') as popular_categories
      FROM users u
      JOIN orders o ON u.id = o.user_id
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      WHERE o.status IN ('delivered', 'shipped', 'processing')
      GROUP BY u.city, u.country
      ORDER BY total_revenue DESC
    `;

    const result = await executeQuery(query, [], 'Geographic Sales Analysis');
    return result.rows;
  }

  // Performance benchmark for queries
  static async benchmarkQueries() {
    const queries = [
      {
        name: 'Simple Product List',
        query: 'SELECT id, name, price FROM products WHERE is_active = true LIMIT 100'
      },
      {
        name: 'Complex Product Search',
        query: `
          SELECT p.*, c.name as category_name, AVG(r.rating) as avg_rating
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id  
          LEFT JOIN reviews r ON p.id = r.product_id
          WHERE p.is_active = true
          GROUP BY p.id, c.name
          ORDER BY avg_rating DESC NULLS LAST
          LIMIT 50
        `
      },
      {
        name: 'Sales Analytics',
        query: `
          SELECT c.name, COUNT(*) as orders, SUM(oi.total_price) as revenue
          FROM categories c
          JOIN products p ON c.id = p.category_id
          JOIN order_items oi ON p.id = oi.product_id
          JOIN orders o ON oi.order_id = o.id
          WHERE o.status = 'delivered'
          GROUP BY c.name
          ORDER BY revenue DESC
        `
      }
    ];

    const benchmarks = [];
    
    for (const { name, query } of queries) {
      try {
        const startTime = Date.now();
        const result = await executeQuery(query, [], name);
        const executionTime = Date.now() - startTime;
        
        benchmarks.push({
          query_name: name,
          execution_time_ms: executionTime,
          rows_returned: result.rows.length,
          performance_rating: executionTime < 100 ? 'Excellent' : 
                            executionTime < 500 ? 'Good' : 
                            executionTime < 1000 ? 'Fair' : 'Needs Optimization'
        });
      } catch (error) {
        benchmarks.push({
          query_name: name,
          execution_time_ms: null,
          rows_returned: 0,
          error: error.message,
          performance_rating: 'Failed'
        });
      }
    }

    return benchmarks;
  }
}

module.exports = Analytics;