# Lab 05: Master-Slave Replication & High Availability

## วัตถุประสงค์
- ตั้งค่า Master-Slave PostgreSQL replication
- ใช้ pgpool สำหรับ load balancing และ failover
- เรียนรู้ Read/Write splitting
- Automatic failover และ recovery

## สิ่งที่จะได้เรียนรู้
- PostgreSQL Streaming Replication
- pgpool-II replication และ load balancing
- Failover scenarios และ recovery procedures
- Read replica optimization
- Connection routing (read vs write operations)
- High Availability architecture patterns

## Architecture
```
   Express.js App
        |
     pgpool-II
    /         \
Master      Slave(s)
(Write)     (Read)
```

## Features
- 🔄 **Automatic Replication**: Real-time data sync between master and slaves
- ⚡ **Load Balancing**: Distribute read queries across multiple slaves
- 🛡️ **High Availability**: Automatic failover when master goes down
- 📊 **Monitoring**: Real-time replication lag and status monitoring
- 🔧 **Health Checks**: Automatic health monitoring of all nodes

## API Endpoints
- `GET /api/replication/status` - Check replication status
- `GET /api/replication/lag` - Monitor replication lag
- `POST /api/replication/failover` - Manual failover trigger
- `GET /api/health/nodes` - Health status of all nodes

**ระดับความยาก**: ⭐⭐⭐⭐ (2.5 ชั่วโมง)