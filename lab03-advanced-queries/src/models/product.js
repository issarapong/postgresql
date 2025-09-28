const { executeQuery, explainQuery } = require('../config/database');

class Product {
  // ดึงสินค้าทั้งหมดพร้อม pagination และ filters
  static async findAll(options = {}) {
    const {
      page = 1,
      limit = 20,
      category_id,
      brand,
      min_price,
      max_price,
      in_stock = true,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = options;

    const offset = (page - 1) * limit;
    let whereConditions = ['p.is_active = true'];
    let params = [];
    let paramIndex = 1;

    // Build WHERE conditions
    if (category_id) {
      whereConditions.push(`p.category_id = $${paramIndex++}`);
      params.push(category_id);
    }

    if (brand) {
      whereConditions.push(`LOWER(p.brand) = LOWER($${paramIndex++})`);
      params.push(brand);
    }

    if (min_price) {
      whereConditions.push(`p.price >= $${paramIndex++}`);
      params.push(min_price);
    }

    if (max_price) {
      whereConditions.push(`p.price <= $${paramIndex++}`);
      params.push(max_price);
    }

    if (in_stock) {
      whereConditions.push('p.stock_quantity > 0');
    }

    const query = `
      SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.stock_quantity,
        p.sku,
        p.brand,
        p.weight,
        p.dimensions,
        p.tags,
        c.name as category_name,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(r.id) as review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY p.id, c.name
      ORDER BY ${sort_by} ${sort_order}
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;

    params.push(limit, offset);

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(DISTINCT p.id) as total
      FROM products p
      WHERE ${whereConditions.join(' AND ')}
    `;

    const [products, totalResult] = await Promise.all([
      executeQuery(query, params, 'Get Products with Filters'),
      executeQuery(countQuery, params.slice(0, -2), 'Count Products')
    ]);

    return {
      products: products.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(totalResult.rows[0].total),
        pages: Math.ceil(totalResult.rows[0].total / limit)
      }
    };
  }

  // Full-text search สำหรับสินค้า
  static async search(searchTerm, options = {}) {
    const { page = 1, limit = 20, category_id } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['p.is_active = true AND p.search_vector @@ plainto_tsquery(\'english\', $1)'];
    let params = [searchTerm];
    let paramIndex = 2;

    if (category_id) {
      whereConditions.push(`p.category_id = $${paramIndex++}`);
      params.push(category_id);
    }

    const query = `
      SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.stock_quantity,
        p.brand,
        c.name as category_name,
        ts_rank(p.search_vector, plainto_tsquery('english', $1)) as search_rank,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(r.id) as review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY p.id, c.name, p.search_vector
      ORDER BY search_rank DESC, avg_rating DESC NULLS LAST
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;

    params.push(limit, offset);

    const result = await executeQuery(query, params, `Full-text Search: "${searchTerm}"`);
    return result.rows;
  }

  // ดึงสินค้าตาม ID พร้อมรายละเอียด
  static async findById(id) {
    const query = `
      SELECT 
        p.*,
        c.name as category_name,
        c.description as category_description,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(r.id) as review_count,
        ARRAY_AGG(
          CASE WHEN r.id IS NOT NULL THEN
            json_build_object(
              'id', r.id,
              'rating', r.rating,
              'title', r.title,
              'comment', r.comment,
              'user_name', u.name,
              'created_at', r.created_at
            )
          END
        ) FILTER (WHERE r.id IS NOT NULL) as recent_reviews
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id
      LEFT JOIN users u ON r.user_id = u.id
      WHERE p.id = $1 AND p.is_active = true
      GROUP BY p.id, c.name, c.description
    `;

    const result = await executeQuery(query, [id], `Get Product Details: ID ${id}`);
    return result.rows[0];
  }

  // ดึงสินค้าที่เกี่ยวข้อง (same category, similar price range)
  static async getRelated(productId, limit = 5) {
    const query = `
      WITH target_product AS (
        SELECT category_id, price FROM products WHERE id = $1
      )
      SELECT 
        p.id,
        p.name,
        p.price,
        p.stock_quantity,
        c.name as category_name,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(r.id) as review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id,
      target_product tp
      WHERE p.id != $1 
        AND p.is_active = true
        AND p.stock_quantity > 0
        AND p.category_id = tp.category_id
        AND p.price BETWEEN tp.price * 0.5 AND tp.price * 2
      GROUP BY p.id, c.name
      ORDER BY ABS(p.price - (SELECT price FROM target_product)), avg_rating DESC NULLS LAST
      LIMIT $2
    `;

    const result = await executeQuery(query, [productId, limit], `Get Related Products: ${productId}`);
    return result.rows;
  }

  // สินค้าขายดี (top sellers)
  static async getTopSellers(limit = 10) {
    const query = `
      SELECT 
        p.id,
        p.name,
        p.price,
        p.brand,
        c.name as category_name,
        SUM(oi.quantity) as total_sold,
        SUM(oi.total_price) as total_revenue,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(DISTINCT r.id) as review_count
      FROM products p
      JOIN order_items oi ON p.id = oi.product_id
      JOIN orders o ON oi.order_id = o.id
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE o.status IN ('delivered', 'shipped')
        AND o.order_date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY p.id, p.name, p.price, p.brand, c.name
      ORDER BY total_sold DESC, total_revenue DESC
      LIMIT $1
    `;

    const result = await executeQuery(query, [limit], 'Get Top Selling Products');
    return result.rows;
  }

  // สินค้าที่ถูกเพิ่มใน wishlist มากที่สุด
  static async getMostWishlisted(limit = 10) {
    const query = `
      SELECT 
        p.id,
        p.name,
        p.price,
        p.brand,
        c.name as category_name,
        COUNT(w.id) as wishlist_count,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(DISTINCT r.id) as review_count
      FROM products p
      JOIN wishlist w ON p.id = w.product_id
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE p.is_active = true
      GROUP BY p.id, p.name, p.price, p.brand, c.name
      ORDER BY wishlist_count DESC, avg_rating DESC NULLS LAST
      LIMIT $1
    `;

    const result = await executeQuery(query, [limit], 'Get Most Wishlisted Products');
    return result.rows;
  }

  // วิเคราะห์ query performance
  static async analyzeQuery(queryName, query, params = []) {
    try {
      const explanation = await explainQuery(query, params);
      return {
        query_name: queryName,
        execution_time: explanation['Execution Time'],
        planning_time: explanation['Planning Time'],
        total_cost: explanation['Plan']['Total Cost'],
        execution_plan: explanation
      };
    } catch (error) {
      throw new Error(`Query analysis failed: ${error.message}`);
    }
  }
}

module.exports = Product;