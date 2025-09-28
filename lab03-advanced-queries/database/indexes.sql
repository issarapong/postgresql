-- Lab 03: Database Indexes for Performance Optimization

-- B-tree indexes สำหรับ foreign keys และ frequent queries
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock_quantity);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

-- Composite indexes สำหรับ complex queries
CREATE INDEX IF NOT EXISTS idx_products_category_price ON products(category_id, price);
CREATE INDEX IF NOT EXISTS idx_products_active_category ON products(is_active, category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand_price ON products(brand, price DESC);

-- GIN index สำหรับ full-text search
CREATE INDEX IF NOT EXISTS idx_products_search_vector ON products USING GIN(search_vector);

-- GIN index สำหรับ JSONB columns
CREATE INDEX IF NOT EXISTS idx_products_dimensions ON products USING GIN(dimensions);
CREATE INDEX IF NOT EXISTS idx_orders_shipping_address ON orders USING GIN(shipping_address);

-- GIN index สำหรับ arrays
CREATE INDEX IF NOT EXISTS idx_products_tags ON products USING GIN(tags);

-- Orders table indexes
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_user_date ON orders(user_id, order_date DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_date ON orders(status, order_date DESC);

-- Order items indexes
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_created ON order_items(product_id, created_at DESC);

-- Reviews indexes
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_product_rating ON reviews(product_id, rating DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_city ON users(city);
CREATE INDEX IF NOT EXISTS idx_users_country ON users(country);
CREATE INDEX IF NOT EXISTS idx_users_registration_date ON users(registration_date);
CREATE INDEX IF NOT EXISTS idx_users_city_country ON users(city, country);

-- Categories indexes
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);

-- Wishlist indexes
CREATE INDEX IF NOT EXISTS idx_wishlist_user_id ON wishlist(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_product_id ON wishlist(product_id);

-- Partial indexes สำหรับ specific conditions
CREATE INDEX IF NOT EXISTS idx_products_active_in_stock 
    ON products(category_id, price) 
    WHERE is_active = true AND stock_quantity > 0;

CREATE INDEX IF NOT EXISTS idx_orders_pending 
    ON orders(created_at DESC) 
    WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_reviews_high_rating 
    ON reviews(product_id, created_at DESC) 
    WHERE rating >= 4;

-- Expression indexes สำหรับ computed values
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_products_name_lower ON products(LOWER(name));

-- Covering indexes (INCLUDE) สำหรับ performance
-- PostgreSQL 11+ feature
CREATE INDEX IF NOT EXISTS idx_products_category_covering 
    ON products(category_id) 
    INCLUDE (name, price, stock_quantity);

CREATE INDEX IF NOT EXISTS idx_orders_user_covering 
    ON orders(user_id) 
    INCLUDE (order_number, status, total_amount, order_date);