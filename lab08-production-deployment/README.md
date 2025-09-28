# Lab 08: Production Deployment & DevOps

## 🎯 Lab Overview
Master production-ready PostgreSQL 18 deployment with complete DevOps pipeline, scaling strategies, and enterprise features.

**Difficulty**: ⭐⭐⭐⭐⭐ (Expert)

## 📋 Features
- Production-grade Docker deployment
- Kubernetes orchestration
- CI/CD pipeline setup
- Load balancing & auto-scaling
- Comprehensive monitoring
- Backup & disaster recovery
- Security hardening
- Multi-environment configuration

## 🚀 Quick Start
```bash
# From project root
./start-lab.sh 08

# Or manually
cd lab08-production-deployment
docker-compose -f docker-compose.prod.yml up -d
npm install
npm start
```

## 🏗️ Production Architecture

### Complete Production Stack
```
                    ┌─────────────────┐
                    │   Load Balancer │
                    │     (nginx)     │
                    │    Port: 80/443 │
                    └─────────────────┘
                             │
                    ┌─────────────────┐
                    │   API Gateway   │
                    │  (Express.js)   │
                    │   Port: 3005    │
                    └─────────────────┘
                             │
                    ┌─────────────────┐
                    │   pgpool-II     │
                    │ (Load Balancer) │
                    │   Port: 5432    │
                    └─────────────────┘
                             │
    ┌─────────────────────────┼─────────────────────────┐
    │                         │                         │
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  PostgreSQL     │  │  PostgreSQL     │  │  PostgreSQL     │
│   Primary       │  │   Standby       │  │   Archive       │
│  Port: 5440     │  │  Port: 5441     │  │  Port: 5442     │
└─────────────────┘  └─────────────────┘  └─────────────────┘
         │                     │                     │
         └─────────────────────┼─────────────────────┘
                               │
                    ┌─────────────────┐
                    │   Monitoring    │
                    │ Prometheus +    │
                    │    Grafana      │
                    └─────────────────┘
```

## 🗄️ Database Schema

### Enterprise E-commerce Platform
```sql
-- Complete product catalog
CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2),
    category_id INTEGER,
    brand_id INTEGER,
    stock_quantity INTEGER DEFAULT 0,
    weight_kg DECIMAL(8,3),
    dimensions JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customer management
CREATE TABLE customers (
    customer_id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    phone VARCHAR(20),
    date_of_birth DATE,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Order processing
CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(customer_id),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',
    subtotal DECIMAL(10,2),
    tax_amount DECIMAL(10,2),
    shipping_cost DECIMAL(10,2),
    total_amount DECIMAL(10,2),
    currency VARCHAR(3) DEFAULT 'USD',
    payment_status VARCHAR(20) DEFAULT 'PENDING',
    shipping_address JSONB,
    billing_address JSONB,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    shipped_date TIMESTAMP,
    delivered_date TIMESTAMP
);

-- Inventory management
CREATE TABLE inventory_transactions (
    transaction_id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(product_id),
    transaction_type VARCHAR(20) NOT NULL, -- IN, OUT, ADJUSTMENT
    quantity INTEGER NOT NULL,
    reference_id INTEGER, -- order_id or other reference
    reference_type VARCHAR(20), -- ORDER, RETURN, ADJUSTMENT
    unit_cost DECIMAL(10,2),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50)
);
```

## 🔧 API Endpoints

### Production API Gateway
- `GET /health` - Health check with detailed status
- `GET /metrics` - Prometheus metrics endpoint
- `GET /status` - System status dashboard

### Product Management
- `GET /api/v1/products` - List products (cached)
- `POST /api/v1/products` - Create product
- `GET /api/v1/products/:id` - Get product details
- `PUT /api/v1/products/:id` - Update product
- `DELETE /api/v1/products/:id` - Soft delete product

### Customer Management
- `GET /api/v1/customers` - List customers (admin)
- `POST /api/v1/customers` - Create customer account
- `GET /api/v1/customers/:id` - Get customer details
- `PUT /api/v1/customers/:id` - Update customer

### Order Processing
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/:id` - Get order status
- `PUT /api/v1/orders/:id/status` - Update order status
- `GET /api/v1/orders/customer/:customerId` - Customer orders

### Analytics & Reporting
- `GET /api/v1/analytics/sales` - Sales analytics
- `GET /api/v1/analytics/inventory` - Inventory reports
- `GET /api/v1/analytics/customers` - Customer analytics

## 🧪 Production Testing Scenarios

### 1. Load Testing
```bash
# High-volume product creation
for i in {1..1000}; do
  curl -X POST http://localhost:3005/api/v1/products \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"name\": \"Product $i\", \"price\": $((RANDOM % 1000)).99}"
done
```

### 2. Failover Testing
```bash
# Simulate primary database failure
docker-compose stop postgres-primary

# Verify automatic failover
curl http://localhost:3005/health
```

### 3. Performance Testing
```bash
# Concurrent order processing
ab -n 1000 -c 50 -T application/json \
   -p order.json http://localhost:3005/api/v1/orders
```

## 📚 Learning Objectives
- Production deployment strategies
- Container orchestration with Docker/Kubernetes
- CI/CD pipeline implementation
- Load balancing and auto-scaling
- Production monitoring and alerting
- Disaster recovery planning
- Security hardening
- Performance optimization at scale

## 🔍 Key Production Concepts
- Blue-green deployments
- Rolling updates
- Circuit breaker patterns
- Rate limiting and throttling
- Caching strategies
- Database sharding
- Connection pooling optimization
- SSL/TLS termination

## 🛠️ Technology Stack
- PostgreSQL 18 (Production cluster)
- Docker & Docker Compose
- Kubernetes (K8s manifests)
- nginx (Load balancer)
- Express.js (Production API)
- Redis (Caching layer)
- Elasticsearch (Search & analytics)
- Prometheus + Grafana (Monitoring)
- CI/CD (GitHub Actions/GitLab CI)

## 📊 Production Metrics
- Request throughput (RPS)
- Response time percentiles
- Error rates and types
- Database connection pool usage
- Memory and CPU utilization
- Disk I/O and space usage
- Cache hit ratios
- Queue depths and processing times

## 🚨 Production Monitoring
- Application performance monitoring (APM)
- Infrastructure monitoring
- Log aggregation and analysis
- Error tracking and alerting
- Business metrics tracking
- Security event monitoring
- Backup verification
- Compliance reporting

## 🔒 Security Features
- SSL/TLS encryption
- API authentication & authorization
- Rate limiting per endpoint
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CORS configuration
- Security headers

## 🔧 Configuration Management
- Environment-specific configs
- Secret management
- Feature flags
- Database migrations
- Schema versioning
- Configuration validation
- Hot configuration reloading

## 📦 Deployment Options
1. **Docker Compose** (Single host)
2. **Kubernetes** (Container orchestration)
3. **AWS ECS/EKS** (Cloud deployment)
4. **Google Cloud Run** (Serverless)
5. **Azure Container Instances** (Cloud containers)

## 🚀 Scaling Strategies
- Horizontal pod autoscaling
- Database read replicas
- Connection pool sizing
- Caching layers
- CDN integration
- Database partitioning
- Microservices decomposition

---
**Complete**: All 8 PostgreSQL labs finished! 🎉