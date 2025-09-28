# Lab 01: Basic PostgreSQL 18 Setup with Express.js

## วัตถุประสงค์
- ติดตั้งและใช้งาน PostgreSQL 18 พื้นฐาน
- สร้าง Express.js app เชื่อมต่อกับ PostgreSQL
- ทำ CRUD operations เบื้องต้น

## สิ่งที่จะได้เรียนรู้
- การติดตั้ง PostgreSQL 18 ด้วย Docker Compose
- การเชื่อมต่อ Express.js กับ PostgreSQL
- การสร้าง database และ table
- CRUD operations พื้นฐาน (Create, Read, Update, Delete)

## โครงสร้างโฟลเดอร์
```
lab01-basic-setup/
├── docker-compose.yml
├── package.json
├── src/
│   ├── app.js
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   └── user.js
│   └── routes/
│       └── users.js
├── database/
│   └── init.sql
└── README.md
```

## วิธีการรัน

1. เริ่มต้น PostgreSQL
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
- `GET /api/users` - ดูรายการผู้ใช้ทั้งหมด
- `GET /api/users/:id` - ดูข้อมูลผู้ใช้ตาม ID
- `POST /api/users` - สร้างผู้ใช้ใหม่
- `PUT /api/users/:id` - อัพเดทข้อมูลผู้ใช้
- `DELETE /api/users/:id` - ลบผู้ใช้

## ทดสอบ API
```bash
# สร้างผู้ใช้ใหม่
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","age":30}'

# ดูรายการผู้ใช้ทั้งหมด
curl http://localhost:3000/api/users
```