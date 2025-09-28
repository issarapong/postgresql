# Lab 05: Replication & High Availability

## 🎯 Lab Overview
Master PostgreSQL 18 replication, high availability, and disaster recovery strategies.

**Difficulty**: ⭐⭐⭐⭐⭐ (Expert)

## 📋 Features
- Master-slave replication setup
- Hot standby configuration
- Automatic failover with pgpool-II
- Streaming replication
- Point-in-time recovery (PITR)
- Read/write splitting
- Connection load balancing
- Health monitoring & alerting

## 🚀 Quick Start
```bash
# From project root
./start-lab.sh 05

# Or manually
cd lab05-replication-ha
docker-compose up -d
npm install
npm start
```

## 🏗️ Architecture

### Replication Topology
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Primary DB    │────│   Standby DB    │────│   Archive DB    │
│  (Read/Write)   │    │  (Read Only)    │    │   (Backup)      │
│   Port: 5435    │    │   Port: 5436    │    │   Port: 5437    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   pgpool-II     │
                    │ Load Balancer   │
                    │   Port: 5432    │
                    └─────────────────┘
                             │
                    ┌─────────────────┐
                    │   Express API   │
                    │   Port: 3002    │
                    └─────────────────┘
```

## 🗄️ Database Schema

### E-commerce Platform (Distributed)
```sql
-- Orders table (Primary)
CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'PENDING',
    total_amount DECIMAL(10,2),
    shipping_address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table (Replicated)
CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    category_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Replication status monitoring
CREATE TABLE replication_status (
    id SERIAL PRIMARY KEY,
    server_name VARCHAR(50),
    server_role VARCHAR(20), -- primary, standby, archive
    last_wal_received VARCHAR(50),
    last_wal_applied VARCHAR(50),
    replication_lag_mb DECIMAL(10,2),
    is_connected BOOLEAN,
    checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔧 API Endpoints

### Health & Status
- `GET /health` - Overall system health
- `GET /replication/status` - Replication status
- `GET /replication/lag` - Replication lag metrics
- `GET /servers/primary` - Primary server status
- `GET /servers/standby` - Standby server status

### Order Management (Write Operations)
- `POST /orders` - Create new order (Primary only)
- `PUT /orders/:id` - Update order (Primary only)
- `DELETE /orders/:id` - Cancel order (Primary only)

### Product Catalog (Read Operations)
- `GET /products` - List products (Load balanced)
- `GET /products/:id` - Get product details (Read from standby)
- `GET /products/search` - Search products (Read from standby)

### Failover & Recovery
- `POST /failover/initiate` - Initiate manual failover
- `POST /recovery/pitr` - Point-in-time recovery
- `GET /backup/status` - Backup status
- `POST /backup/create` - Create backup

## 🧪 Testing Scenarios

### 1. Read/Write Split Test
```bash
# Write to primary
curl -X POST http://localhost:3002/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 1,
    "total_amount": 299.99,
    "shipping_address": "123 Main St"
  }'

# Read from standby
curl http://localhost:3002/products
```

### 2. Replication Lag Test
```bash
# Check current lag
curl http://localhost:3002/replication/lag

# Monitor real-time status
curl http://localhost:3002/replication/status
```

### 3. Failover Simulation
```bash
# Stop primary server
docker-compose stop postgres-primary

# Check automatic failover
curl http://localhost:3002/health

# Verify standby promotion
curl http://localhost:3002/servers/primary
```

## 📚 Learning Objectives
- Master-slave replication setup
- Streaming replication configuration
- WAL (Write-Ahead Logging) management
- Automatic failover mechanisms
- Load balancing strategies
- Backup and recovery procedures
- High availability patterns

## 🔍 Key Replication Concepts
- `pg_basebackup` for standby setup
- `recovery.conf` configuration
- WAL shipping and streaming
- Hot standby queries
- Replication slots
- Cascading replication
- Synchronous vs asynchronous replication

## 🛠️ Technology Stack
- PostgreSQL 18 (Primary + Standby + Archive)
- pgpool-II (Load balancing + Failover)
- Express.js (API Gateway)
- Docker Compose (Container orchestration)
- WAL-E/WAL-G (Continuous archiving)
- Prometheus (Metrics collection)
- Custom monitoring scripts

## 📊 Monitoring Metrics
- Replication lag (bytes & time)
- WAL generation rate
- Connection distribution
- Failover detection time
- Recovery point objective (RPO)
- Recovery time objective (RTO)
- Primary/standby sync status

## 🚨 Alerts & Notifications
- High replication lag warnings
- Connection failures to primary
- Standby server disconnection
- WAL archiving failures
- Disk space thresholds
- Automatic failover events

## 🔧 Configuration Files
- `postgresql.conf` - Primary/standby settings
- `pg_hba.conf` - Replication authentication
- `pgpool.conf` - Load balancing rules
- `recovery.conf` - Standby recovery settings

---
**Next**: [Lab 06 - Security & Authentication](../lab06-security-auth/README.md)