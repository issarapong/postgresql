# Lab 03: Advanced Query & Indexing

## วัตถุประสงค์
- เรียนรู้การใช้งาน Advanced SQL Queries
- การออกแบบและใช้งาน Database Index
- การปรับแต่งประสิทธิภาพ (Performance Tuning)
- Full-text Search และ GIN Index

## สิ่งที่จะได้เรียนรู้
- Complex JOINs (INNER, LEFT, RIGHT, FULL OUTER)
- Subqueries และ Common Table Expressions (CTE)
- Window Functions และ Aggregate Functions
- Index Types (B-tree, Hash, GIN, GiST)
- Query Optimization และ EXPLAIN ANALYZE
- Full-text Search ด้วย PostgreSQL

## โครงสร้างโฟลเดอร์
```
lab03-advanced-queries/
├── docker-compose.yml
├── package.json
├── src/
│   ├── app.js
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   ├── user.js
│   │   ├── product.js
│   │   ├── order.js
│   │   └── category.js
│   ├── routes/
│   │   ├── users.js
│   │   ├── products.js
│   │   ├── orders.js
│   │   └── analytics.js
│   └── utils/
│       └── queryBuilder.js
├── database/
│   ├── schema.sql
│   ├── indexes.sql
│   └── sample-data.sql
├── pgpool/
│   ├── pgpool.conf
│   └── pool_hba.conf
└── README.md
```

## Database Schema

### Tables
- **users** - ข้อมูลผู้ใช้
- **categories** - หมวดหมู่สินค้า
- **products** - สินค้า (มี full-text search)
- **orders** - คำสั่งซื้อ
- **order_items** - รายการสินค้าในคำสั่งซื้อ
- **reviews** - รีวิวสินค้า

### Relationships
```
users (1) -----> (M) orders
orders (1) -----> (M) order_items
products (1) -----> (M) order_items
products (1) -----> (M) reviews
categories (1) -----> (M) products
users (1) -----> (M) reviews
```

## วิธีการรัน

1. เริ่มต้นระบบ
```bash
docker-compose up -d
```

2. ติดตั้ง dependencies
```bash
npm install
```

3. รัน Express.js app
```bash
npm start
```

## API Endpoints

### Users
- `GET /api/users` - ดูรายการผู้ใช้ทั้งหมด
- `GET /api/users/:id/orders` - ดูประวัติการสั่งซื้อ
- `GET /api/users/:id/reviews` - ดูรีวิวที่เขียน

### Products
- `GET /api/products` - ดูสินค้าทั้งหมด (มี pagination, filter, sort)
- `GET /api/products/search` - ค้นหาสินค้าด้วย full-text search
- `GET /api/products/:id` - ดูรายละเอียดสินค้า
- `GET /api/products/:id/reviews` - ดูรีวิวสินค้า

### Orders
- `POST /api/orders` - สร้างคำสั่งซื้อ
- `GET /api/orders/:id` - ดูรายละเอียดคำสั่งซื้อ

### Analytics
- `GET /api/analytics/sales` - รายงานยอดขาย
- `GET /api/analytics/popular-products` - สินค้าขายดี
- `GET /api/analytics/user-spending` - การใช้จ่ายของลูกค้า

## Advanced Features

### 1. Complex Queries
```sql
-- Top 10 สินค้าขายดีพร้อมยอดขาย
SELECT p.name, SUM(oi.quantity) as total_sold, 
       SUM(oi.quantity * oi.price) as total_revenue
FROM products p
JOIN order_items oi ON p.id = oi.product_id
GROUP BY p.id, p.name
ORDER BY total_sold DESC
LIMIT 10;
```

### 2. Window Functions
```sql
-- Ranking ลูกค้าตามยอดซื้อ
SELECT u.name, SUM(o.total_amount) as total_spent,
       ROW_NUMBER() OVER (ORDER BY SUM(o.total_amount) DESC) as rank
FROM users u
JOIN orders o ON u.id = o.user_id
GROUP BY u.id, u.name;
```

### 3. Full-text Search
```sql
-- ค้นหาสินค้า
SELECT *, ts_rank(search_vector, plainto_tsquery('laptop gaming')) as rank
FROM products 
WHERE search_vector @@ plainto_tsquery('laptop gaming')
ORDER BY rank DESC;
```

### 4. Index Optimization
- B-tree indexes สำหรับ sorting และ range queries
- GIN indexes สำหรับ full-text search
- Partial indexes สำหรับ filtered queries
- Composite indexes สำหรับ multiple column queries

## Performance Testing

```bash
# ทดสอบ query performance
curl "http://localhost:3000/api/analytics/performance-test"

# ดู index usage
curl "http://localhost:3000/api/analytics/index-stats"
```