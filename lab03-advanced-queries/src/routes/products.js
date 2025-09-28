const express = require('express');
const Product = require('../models/product');
const router = express.Router();

// GET /api/products - ดึงสินค้าทั้งหมดพร้อม filters
router.get('/', async (req, res) => {
  try {
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20,
      category_id: req.query.category_id,
      brand: req.query.brand,
      min_price: req.query.min_price,
      max_price: req.query.max_price,
      in_stock: req.query.in_stock !== 'false',
      sort_by: req.query.sort_by || 'created_at',
      sort_order: req.query.sort_order || 'DESC'
    };

    const result = await Product.findAll(options);
    
    res.json({
      success: true,
      data: result.products,
      pagination: result.pagination,
      filters_applied: {
        category_id: options.category_id || null,
        brand: options.brand || null,
        price_range: options.min_price || options.max_price ? 
          `${options.min_price || '0'} - ${options.max_price || 'unlimited'}` : null,
        in_stock_only: options.in_stock,
        sort: `${options.sort_by} ${options.sort_order}`
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch products'
    });
  }
});

// GET /api/products/search - Full-text search
router.get('/search', async (req, res) => {
  try {
    const { q: searchTerm, page = 1, limit = 20, category_id } = req.query;
    
    if (!searchTerm || searchTerm.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search term must be at least 2 characters long'
      });
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      category_id
    };

    const results = await Product.search(searchTerm.trim(), options);
    
    res.json({
      success: true,
      data: results,
      search_term: searchTerm,
      results_count: results.length,
      search_info: {
        query: searchTerm,
        category_filter: category_id || null,
        page: options.page,
        limit: options.limit
      }
    });
  } catch (error) {
    console.error('Error searching products:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed'
    });
  }
});

// GET /api/products/top-sellers - สินค้าขายดี
router.get('/top-sellers', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const topSellers = await Product.getTopSellers(limit);
    
    res.json({
      success: true,
      data: topSellers,
      period: 'Last 30 days',
      limit
    });
  } catch (error) {
    console.error('Error fetching top sellers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top selling products'
    });
  }
});

// GET /api/products/most-wishlisted - สินค้าที่ถูกเพิ่มใน wishlist มากที่สุด
router.get('/most-wishlisted', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const mostWishlisted = await Product.getMostWishlisted(limit);
    
    res.json({
      success: true,
      data: mostWishlisted,
      limit
    });
  } catch (error) {
    console.error('Error fetching most wishlisted products:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch most wishlisted products'
    });
  }
});

// GET /api/products/:id - ดึงสินค้าตาม ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid product ID'
      });
    }

    const product = await Product.findById(parseInt(id));
    
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    // ดึงสินค้าที่เกี่ยวข้อง
    const relatedProducts = await Product.getRelated(parseInt(id), 5);
    
    res.json({
      success: true,
      data: {
        product,
        related_products: relatedProducts
      }
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch product'
    });
  }
});

// GET /api/products/:id/analyze - วิเคราะห์ query performance
router.get('/:id/analyze', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid product ID'
      });
    }

    const query = `
      SELECT 
        p.*,
        c.name as category_name,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(r.id) as review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE p.id = $1
      GROUP BY p.id, c.name
    `;

    const analysis = await Product.analyzeQuery('Product Detail Query', query, [id]);
    
    res.json({
      success: true,
      data: analysis,
      query_info: {
        description: 'Product detail query with category and reviews',
        product_id: id
      }
    });
  } catch (error) {
    console.error('Error analyzing query:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze query performance'
    });
  }
});

module.exports = router;