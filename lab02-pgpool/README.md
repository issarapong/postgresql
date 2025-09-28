# Lab 02: PostgreSQL with pgpool Connection Pooling

## วัตถุประสงค์
- ใช้ pgpool สำหรับ Connection Pooling และ Load Balancing
- เรียนรู้การติดตั้งและกำหนดค่า pgpool
- ทดสอบประสิทธิภาพการเชื่อมต่อ

## สิ่งที่จะได้เรียนรู้
- pgpool architecture และประโยชน์
- การกำหนดค่า pgpool.conf
- Connection pooling และ load balancing
- การตรวจสอบสถานะการเชื่อมต่อ

## โครงสร้างโฟลเดอร์
```
lab02-pgpool/
├── docker-compose.yml
├── package.json
├── src/
│   ├── app.js
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   └── user.js
│   ├── routes/
│   │   └── users.js
│   └── middleware/
│       └── performance.js
├── database/
│   └── init.sql
├── pgpool/
│   ├── pgpool.conf
│   └── pool_hba.conf
└── README.md
```

## Architecture
```
Express.js App → pgpool → PostgreSQL
```

## วิธีการรัน

1. เริ่มต้นระบบ (PostgreSQL + pgpool)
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

## การทดสอบ Performance

### ดู pgpool status
```bash
docker exec lab02_pgpool show pool_nodes
```

### ทดสอบ Connection Pool
```bash
# ทดสอบการเชื่อมต่อหลายครั้งพร้อมกัน
curl http://localhost:3000/api/performance/connections
```

## pgpool Configuration

- **Connection Pool Size**: 25 connections
- **Max Pool Size**: 4
- **Load Balancing**: Enabled
- **Statement Timeout**: 30 seconds

## Monitoring Endpoints
- `GET /api/performance/pool-status` - ดูสถานะ connection pool
- `GET /api/performance/connections` - ทดสอบการเชื่อมต่อ
- `GET /health` - Health check