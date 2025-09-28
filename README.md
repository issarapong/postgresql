# PostgreSQL 18 Lab Series - ตั้งแต่พื้นฐานสู่ขั้นสูง

ชุด Lab การเรียนรู้ PostgreSQL 18 พร้อม Express.js, pgpool และ Docker Compose แบบครบครัน จัดเรียงตามลำดับความยาก

## 📋 รายการ Lab ทั้งหมด

### 🟢 **Lab 01: Basic PostgreSQL Setup**
- ติดตั้ง PostgreSQL 18 ด้วย Docker Compose
- สร้าง Express.js app เชื่อมต่อฐานข้อมูล
- CRUD operations พื้นฐาน (users table)
- 🔗 [ไปยัง Lab 01](./lab01-basic-setup/)

### 🟡 **Lab 02: pgpool Connection Pooling**
- เพิ่ม pgpool ใน Docker Compose
- Connection pooling และ load balancing
- ตรวจสอบประสิทธิภาพการเชื่อมต่อ
- Performance monitoring
- 🔗 [ไปยัง Lab 02](./lab02-pgpool/)

### 🟠 **Lab 03: Advanced Query & Indexing**
- สร้าง table หลายแบบ (users, products, orders, categories)
- ใช้ JOIN, Subquery, Window Functions
- Index optimization และ performance tuning
- Full-text search
- 🔗 [ไปยัง Lab 03](./lab03-advanced-queries/)

### 🔴 **Lab 04: Transaction & Error Handling**
- Transaction management ขั้นสูง
- Error handling และ rollback mechanisms
- ใช้ Stored Procedures และ Functions
- Concurrency control
- 🔗 [ไปยัง Lab 04](./lab04-transactions/)

### 🟣 **Lab 05: Master-Slave Replication**
- Master-Slave PostgreSQL setup
- pgpool load balancing กับ replication
- Failover และ automatic recovery
- Read/Write splitting
- 🔗 [ไปยัง Lab 05](./lab05-replication/)

### ⚫ **Lab 06: Security & Authentication**
- SSL/TLS encryption
- User roles และ permissions
- JWT authentication ใน Express.js
- Database security best practices
- 🔗 [ไปยัง Lab 06](./lab06-security/)

### 🔵 **Lab 07: Monitoring & Scaling**
- pgAdmin, Prometheus, Grafana setup
- Performance monitoring และ alerting
- Database metrics และ logging
- Health checks และ auto-scaling
- 🔗 [ไปยัง Lab 07](./lab07-monitoring/)

### 🏆 **Lab 08: Real-world Use Case**
- สร้างระบบ E-commerce แบบสมบูรณ์
- Partitioning และ sharding
- Advanced PostgreSQL features
- Production deployment strategies
- 🔗 [ไปยัง Lab 08](./lab08-production/)

## 🚀 วิธีการเริ่มต้น

### Prerequisites
- Docker และ Docker Compose
- Node.js 18+ 
- Git

### เริ่มต้นใช้งาน
```bash
# Clone repository
git clone <repository-url>
cd postgresql

# เลือก Lab ที่ต้องการ (เริ่มจาก Lab 01)
cd lab01-basic-setup

# เริ่มต้น services
docker-compose up -d

# ติดตั้ง dependencies
npm install

# รัน application
npm start
```

## 📊 ความยากของแต่ละ Lab

| Lab | ระดับความยาก | เวลาที่ใช้โดยประมาณ | Skills ที่ได้รับ |
|-----|-------------|---------------------|-----------------|
| 01  | ⭐          | 30 นาที             | Basic CRUD, Docker |
| 02  | ⭐⭐        | 45 นาที             | Connection Pooling |
| 03  | ⭐⭐⭐      | 1.5 ชั่วโมง          | Advanced SQL, Indexing |
| 04  | ⭐⭐⭐⭐    | 2 ชั่วโมง            | Transactions, Error Handling |
| 05  | ⭐⭐⭐⭐    | 2.5 ชั่วโมง          | Replication, HA |
| 06  | ⭐⭐⭐⭐⭐  | 2 ชั่วโมง            | Security, Authentication |
| 07  | ⭐⭐⭐⭐⭐  | 3 ชั่วโมง            | Monitoring, DevOps |
| 08  | ⭐⭐⭐⭐⭐⭐ | 4+ ชั่วโมง           | Production, Scaling |

## 🛠 Technology Stack

- **Database**: PostgreSQL 18
- **Connection Pool**: pgpool-II 4.5
- **Backend**: Node.js + Express.js
- **Containerization**: Docker + Docker Compose
- **Monitoring**: Prometheus + Grafana
- **Admin Tool**: pgAdmin / Adminer

## 📚 สิ่งที่จะได้เรียนรู้

### Database Concepts
- PostgreSQL 18 features และการติดตั้ง
- Connection pooling และ performance optimization
- Advanced SQL queries และ indexing strategies
- Transaction management และ ACID properties
- Database replication และ high availability
- Security และ authentication mechanisms

### Application Development
- Express.js REST API development
- Database connection patterns
- Error handling และ logging
- Performance monitoring และ metrics
- Production deployment strategies

### DevOps & Infrastructure
- Docker containerization
- Service orchestration ด้วย Docker Compose
- Monitoring stack setup
- Database backup และ recovery
- Scaling strategies

## 🎯 Use Cases ที่ครอบคลุม

1. **User Management System** - Basic CRUD
2. **E-commerce Platform** - Complex queries, transactions
3. **Analytics Dashboard** - Aggregation queries, reporting
4. **High-Traffic Application** - Connection pooling, caching
5. **Multi-tenant System** - Data partitioning, security
6. **Microservices Architecture** - Database per service
7. **Real-time Applications** - Event-driven architecture
8. **Enterprise System** - Full production setup

## 🔧 การแก้ไขปัญหา

### ปัญหาที่พบบ่อย

#### Docker Issues
```bash
# ลบ containers และ volumes ทั้งหมด
docker-compose down -v
docker system prune -a

# เริ่มใหม่
docker-compose up -d
```

#### Database Connection Issues
```bash
# ตรวจสอบ logs
docker-compose logs postgres
docker-compose logs pgpool

# ทดสอบการเชื่อมต่อ
docker exec -it <container_name> psql -U testuser -d testdb
```

#### Performance Issues
```bash
# ตรวจสอบ pgpool status
docker exec <pgpool_container> show pool_nodes
```

## 📖 คู่มือเพิ่มเติม

- [PostgreSQL 18 Documentation](https://www.postgresql.org/docs/18/)
- [pgpool-II Documentation](https://www.pgpool.net/docs/latest/en/html/)
- [Express.js Guide](https://expressjs.com/en/guide/)
- [Docker Compose Reference](https://docs.docker.com/compose/)

## 🤝 การสนับสนุน

หากพบปัญหาหรือมีคำถาม:
1. ตรวจสอบ README ใน Lab นั้นๆ
2. ดูที่ Troubleshooting section
3. ตรวจสอบ logs ของ Docker containers
4. อ่าน documentation ของเครื่องมือที่เกี่ยวข้อง

---

**เริ่มต้นจาก Lab 01 และทำตามลำดับเพื่อผลลัพธ์ที่ดีที่สุด! 🚀**