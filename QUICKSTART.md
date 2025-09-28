# 🚀 Quick Start Guide - PostgreSQL Lab Series

เริ่มต้นการเรียนรู้ PostgreSQL 18 ด้วยชุด Lab ที่จัดเรียงตามลำดับความยาก

## 📋 เริ่มต้นด่วน

### 1. ติดตั้ง Prerequisites
```bash
# ตรวจสอบว่าติดตั้งแล้ว
docker --version
docker-compose --version
node --version
npm --version
```

### 2. Clone และเข้าสู่ workspace
```bash
git clone <your-repository>
cd postgresql
```

### 3. เริ่ม Lab แรก
```bash
# ใช้ start script (แนะนำ)
./start-lab.sh start 01

# หรือเริ่มด้วยตนเอง
cd lab01-basic-setup
docker-compose up -d
npm install
npm start
```

## 🎯 เส้นทางการเรียนรู้

### สำหรับผู้เริ่มต้น (0-6 เดือนประสบการณ์)
1. **Lab 01** - เรียนรู้พื้นฐาน PostgreSQL + Express.js
2. **Lab 02** - เข้าใจ Connection Pooling
3. **Lab 03** - ฝึกเขียน SQL ขั้นสูง

### สำหรับผู้ที่มีประสบการณ์ (6เดือน-2ปี)
1. เริ่มจาก **Lab 01-03** (ทบทวนพื้นฐาน)
2. **Lab 04** - Transaction Management
3. **Lab 05** - High Availability Setup
4. **Lab 06** - Security Implementation

### สำหรับ Senior/Lead (2ปี+)
1. ทบทวนรวดเร็ว **Lab 01-04**
2. เน้นที่ **Lab 05-08** (Production ready)
3. ประยุกต์ใช้ในโปรเจคจริง

## ⚡ คำสั่งที่ใช้บ่อย

### เริ่ม/หยุด Lab
```bash
# เริ่ม Lab
./start-lab.sh start 01

# หยุด Lab ทั้งหมด
./start-lab.sh stop

# ดู Lab ที่มี
./start-lab.sh list
```

### ตรวจสอบสถานะ
```bash
# ตรวจสอบ containers
docker-compose ps

# ดู logs
docker-compose logs -f postgres
docker-compose logs -f pgpool

# เข้าสู่ database
docker exec -it <container_name> psql -U testuser -d testdb
```

### ทดสอบ API
```bash
# Health check
curl http://localhost:3000/health

# ดู users (Lab 01+)
curl http://localhost:3000/api/users

# ส่งข้อมูล JSON
curl -X POST http://localhost:3000/api/users \
  -H \"Content-Type: application/json\" \
  -d '{\"name\":\"John\",\"email\":\"john@example.com\",\"age\":30}'
```

## 🎓 แผนการเรียนรู้แนะนำ

### สัปดาห์ที่ 1-2: พื้นฐาน
- [ ] Lab 01: Basic Setup (30 นาที)
- [ ] Lab 02: pgpool (45 นาที)
- [ ] ฝึกใช้ API ด้วย curl/Postman
- [ ] อ่าน PostgreSQL documentation

### สัปดาห์ที่ 3-4: ขั้นกลาง
- [ ] Lab 03: Advanced Queries (1.5 ชั่วโมง)
- [ ] Lab 04: Transactions (2 ชั่วโมง)
- [ ] ศึกษา best practices
- [ ] ทดลองเขียน SQL complex queries

### สัปดาห์ที่ 5-6: ขั้นสูง
- [ ] Lab 05: Replication (2.5 ชั่วโมง)
- [ ] Lab 06: Security (2 ชั่วโมง)
- [ ] ศึกษา production patterns
- [ ] ออกแบบ database schema

### สัปดาห์ที่ 7-8: Production
- [ ] Lab 07: Monitoring (3 ชั่วโมง)
- [ ] Lab 08: Full Production (4+ ชั่วโมง)
- [ ] Deploy ใน cloud environment
- [ ] Performance tuning

## 🛠 การแก้ไขปัญหาเร่งด่วน

### Container ไม่เริ่มต้น
```bash
docker-compose down -v
docker system prune -a
docker-compose up -d
```

### Database เชื่อมต่อไม่ได้
```bash
# รอให้ database พร้อม
sleep 10

# ตรวจสอบ logs
docker-compose logs postgres

# ทดสอบการเชื่อมต่อ
docker exec -it lab01_postgres psql -U testuser -d testdb -c \"SELECT version();\"
```

### npm install ล้มเหลว
```bash
# ลบ node_modules และติดตั้งใหม่
rm -rf node_modules package-lock.json
npm install
```

### Port ถูกใช้แล้ว
```bash
# ตรวจสอบ process ที่ใช้ port
lsof -i :3000
lsof -i :5432

# หยุด process ที่ขัดแย้ง
kill -9 <PID>
```

## 📚 ทรัพยากรเพิ่มเติม

### Documentation
- [PostgreSQL 18 Docs](https://www.postgresql.org/docs/18/)
- [pgpool-II Manual](https://www.pgpool.net/docs/latest/en/html/)
- [Express.js Guide](https://expressjs.com/)

### Tools
- **pgAdmin**: Database administration UI
- **Adminer**: Lightweight database UI (included in labs)
- **DBeaver**: Database client
- **Postman**: API testing

### Online Resources
- [PostgreSQL Tutorial](https://www.postgresql.org/docs/current/tutorial.html)
- [SQL Exercises](https://www.w3resource.com/postgresql-exercises/)
- [Performance Tips](https://wiki.postgresql.org/wiki/Performance_Optimization)

## 🤝 Community & Support

### ขณะทำ Lab
1. อ่าน README ของแต่ละ Lab ก่อน
2. ทำตามขั้นตอนอย่างละเอียด
3. ทดสอบ API ด้วย curl หรือ Postman
4. ตรวจสอบ logs เมื่อมีปัญหา

### หากติดปัญหา
1. ตรวจสอบ container status
2. ดู error logs
3. ทดสอบการเชื่อมต่อ database
4. อ่าน troubleshooting section

---

**Happy Learning! 🎉**

เริ่มต้นจาก Lab 01 และก้าวไปสู่การเป็น PostgreSQL Expert! 🚀