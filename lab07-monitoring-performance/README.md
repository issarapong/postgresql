# Lab 07: Performance Monitoring & Optimization

## 🎯 Lab Overview
Master PostgreSQL 18 performance monitoring, query optimization, and system tuning with comprehensive metrics.

**Difficulty**: ⭐⭐⭐⭐⭐ (Expert)

## 📋 Features
- Real-time performance monitoring
- Query execution analysis
- Index optimization recommendations
- Connection pool monitoring
- System metrics collection
- Slow query detection
- Performance dashboards
- Automated alerts

## 🚀 Quick Start
```bash
# From project root
./start-lab.sh 07

# Or manually
cd lab07-monitoring-performance
docker-compose up -d
npm install
npm start
```

## 📊 Monitoring Stack

### Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │────│   Prometheus    │────│     Grafana     │
│   + Extensions  │    │   (Metrics)     │    │  (Dashboards)   │
│   Port: 5439    │    │   Port: 9090    │    │   Port: 3000    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         │              │  postgres_exp   │              │
         └──────────────│   (Exporter)    │──────────────┘
                        │   Port: 9187    │
                        └─────────────────┘
                                 │
                    ┌─────────────────┐
                    │   Express API   │
                    │   Port: 3004    │
                    └─────────────────┘
```

## 🗄️ Database Schema

### Performance Monitoring Tables
```sql
-- Query performance tracking
CREATE TABLE query_stats (
    query_id SERIAL PRIMARY KEY,
    query_hash VARCHAR(64) UNIQUE,
    query_text TEXT,
    total_calls BIGINT DEFAULT 0,
    total_time DOUBLE PRECISION DEFAULT 0,
    mean_time DOUBLE PRECISION DEFAULT 0,
    max_time DOUBLE PRECISION DEFAULT 0,
    rows_examined BIGINT DEFAULT 0,
    rows_returned BIGINT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index usage statistics
CREATE TABLE index_stats (
    index_name VARCHAR(100) PRIMARY KEY,
    table_name VARCHAR(100),
    scans BIGINT DEFAULT 0,
    tuples_read BIGINT DEFAULT 0,
    tuples_fetched BIGINT DEFAULT 0,
    size_mb DECIMAL(10,2),
    usage_ratio DECIMAL(5,2),
    last_analyzed TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- System metrics
CREATE TABLE system_metrics (
    metric_id SERIAL PRIMARY KEY,
    metric_name VARCHAR(50),
    metric_value DECIMAL(15,4),
    metric_unit VARCHAR(20),
    collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔧 API Endpoints

### Performance Monitoring
- `GET /performance/overview` - System performance overview
- `GET /performance/queries` - Query performance statistics
- `GET /performance/slow-queries` - Slow query identification
- `GET /performance/indexes` - Index usage analysis
- `GET /performance/connections` - Connection pool status

### Query Analysis
- `POST /analyze/query` - Analyze specific query
- `GET /analyze/explain/:id` - Get query execution plan
- `POST /analyze/suggest-indexes` - Index recommendations
- `GET /analyze/table-stats` - Table statistics

### System Metrics
- `GET /metrics/cpu` - CPU usage metrics
- `GET /metrics/memory` - Memory usage statistics
- `GET /metrics/disk` - Disk I/O metrics
- `GET /metrics/network` - Network statistics

### Optimization Tools
- `POST /optimize/vacuum` - Run VACUUM operations
- `POST /optimize/analyze` - Update table statistics
- `POST /optimize/reindex` - Rebuild indexes
- `GET /optimize/recommendations` - Performance recommendations

## 🧪 Testing Scenarios

### 1. Query Performance Analysis
```bash
# Analyze slow queries
curl http://localhost:3004/performance/slow-queries

# Get query execution plan
curl -X POST http://localhost:3004/analyze/query \
  -H "Content-Type: application/json" \
  -d '{"query": "SELECT * FROM products WHERE category_id = 1"}'
```

### 2. Index Optimization
```bash
# Get index usage statistics
curl http://localhost:3004/performance/indexes

# Get index recommendations
curl -X POST http://localhost:3004/analyze/suggest-indexes \
  -H "Content-Type: application/json" \
  -d '{"table_name": "products"}'
```

### 3. System Monitoring
```bash
# Get system overview
curl http://localhost:3004/performance/overview

# Get connection pool status
curl http://localhost:3004/performance/connections
```

## 📚 Learning Objectives
- PostgreSQL performance monitoring
- Query execution plan analysis
- Index optimization strategies
- Connection pool tuning
- System resource monitoring
- Automated performance alerting
- Grafana dashboard creation

## 🔍 Key Performance Concepts
- `EXPLAIN` and `EXPLAIN ANALYZE`
- `pg_stat_statements` extension
- `pg_stat_user_indexes` views
- Connection pooling optimization
- Buffer cache tuning
- WAL optimization
- Checkpoint configuration

## 🛠️ Technology Stack
- PostgreSQL 18 (Performance extensions)
- Prometheus (Metrics collection)
- Grafana (Visualization)
- postgres_exporter (Metrics export)
- Express.js (API & Dashboard)
- Node.js performance monitoring
- Docker Compose

## 📊 Key Metrics
- Query execution time
- Index hit ratio
- Buffer cache hit ratio
- Connection pool utilization
- Disk I/O operations
- CPU and memory usage
- Lock contention
- Replication lag

## 🚨 Performance Alerts
- Slow query detection
- High CPU/memory usage
- Index scan ratio drops
- Connection pool saturation
- Disk space warnings
- Lock timeout alerts

---
**Next**: [Lab 08 - Production Deployment](../lab08-production-deployment/README.md)