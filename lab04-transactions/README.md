# Lab 04: Transaction & Error Handling

## วัตถุประสงค์
- เรียนรู้การจัดการ Transaction ขั้นสูง
- Error handling และ rollback mechanisms
- ใช้ Stored Procedures และ Functions
- Concurrency control และ locking

## สิ่งที่จะได้เรียนรู้
- ACID properties (Atomicity, Consistency, Isolation, Durability)
- Transaction isolation levels
- Deadlock prevention และ handling
- Stored procedures และ functions ใน PostgreSQL
- Optimistic vs Pessimistic locking
- Error handling patterns ใน Express.js

## Features
- 💰 **Banking System**: Transfer money between accounts with full ACID compliance
- 🛒 **E-commerce Checkout**: Handle inventory, payment, and order creation in single transaction
- 🔄 **Concurrent Operations**: Multiple users performing operations simultaneously
- ⚠️ **Error Recovery**: Automatic rollback on failures
- 📊 **Transaction Monitoring**: Real-time monitoring of transaction performance

## API Endpoints
- `POST /api/transactions/transfer` - Transfer money between accounts
- `POST /api/transactions/checkout` - Complete e-commerce checkout
- `GET /api/transactions/history` - View transaction history
- `GET /api/transactions/stats` - Transaction statistics

**ระดับความยาก**: ⭐⭐⭐⭐ (2 ชั่วโมง)