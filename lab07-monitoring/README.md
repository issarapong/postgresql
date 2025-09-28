# Lab 07: Monitoring & Scaling

## วัตถุประสงค์
- ติดตั้ง monitoring stack แบบสมบูรณ์
- ใช้ Prometheus, Grafana, และ pgAdmin
- Database performance monitoring
- Alerting และ notification systems

## สิ่งที่จะได้เรียนรู้
- Prometheus metrics collection
- Grafana dashboard creation
- PostgreSQL performance monitoring
- pgpool monitoring และ statistics
- Application performance monitoring (APM)
- Alert rules และ notification setup
- Log aggregation และ analysis
- Capacity planning และ scaling strategies

## Monitoring Stack
- 📊 **Grafana**: Beautiful dashboards และ visualization
- 📈 **Prometheus**: Metrics collection และ storage
- 🗄️ **pgAdmin**: PostgreSQL administration
- 📋 **Node Exporter**: System metrics
- 🔍 **postgres_exporter**: PostgreSQL metrics
- 🚨 **Alertmanager**: Alert routing และ notification

## Dashboards
1. **PostgreSQL Overview**: Database performance metrics
2. **pgpool Status**: Connection pool monitoring
3. **Application Metrics**: Express.js performance
4. **System Resources**: CPU, Memory, Disk usage
5. **Query Performance**: Slow queries และ optimization

## Alerts
- High CPU/Memory usage
- Database connection pool exhaustion
- Long-running queries
- Replication lag (if applicable)
- Failed transactions
- Disk space warnings

## API Endpoints
- `GET /api/metrics` - Prometheus metrics endpoint
- `GET /api/health/detailed` - Comprehensive health check
- `GET /api/monitoring/slow-queries` - Slow query analysis
- `GET /api/monitoring/connections` - Connection statistics

**ระดับความยาก**: ⭐⭐⭐⭐⭐ (3 ชั่วโมง)