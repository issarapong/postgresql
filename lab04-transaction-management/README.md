# Lab 04: Transaction Management & Banking System

## 🎯 Lab Overview
Learn advanced transaction management, ACID properties, and banking system implementation with PostgreSQL 18.

**Difficulty**: ⭐⭐⭐⭐☆ (Advanced)

## 📋 Features
- Banking account management
- Money transfer with ACID transactions
- Transaction history & auditing
- Deadlock prevention
- Isolation levels demonstration
- Rollback & savepoints
- Concurrent transaction handling

## 🚀 Quick Start
```bash
# From project root
./start-lab.sh 04

# Or manually
cd lab04-transaction-management
docker-compose up -d
npm install
npm start
```

## 🗄️ Database Schema

### Accounts Table
```sql
CREATE TABLE accounts (
    account_id SERIAL PRIMARY KEY,
    account_number VARCHAR(20) UNIQUE NOT NULL,
    holder_name VARCHAR(100) NOT NULL,
    balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    account_type VARCHAR(20) DEFAULT 'SAVINGS',
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Transactions Table
```sql
CREATE TABLE transactions (
    transaction_id SERIAL PRIMARY KEY,
    from_account_id INTEGER REFERENCES accounts(account_id),
    to_account_id INTEGER REFERENCES accounts(account_id),
    transaction_type VARCHAR(20) NOT NULL, -- TRANSFER, DEPOSIT, WITHDRAW
    amount DECIMAL(15,2) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, COMPLETED, FAILED, ROLLED_BACK
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);
```

## 🔧 API Endpoints

### Account Management
- `GET /accounts` - List all accounts
- `POST /accounts` - Create new account
- `GET /accounts/:id` - Get account details
- `GET /accounts/:id/balance` - Check account balance
- `GET /accounts/:id/history` - Transaction history

### Transaction Operations
- `POST /transactions/transfer` - Transfer money between accounts
- `POST /transactions/deposit` - Deposit money
- `POST /transactions/withdraw` - Withdraw money
- `GET /transactions/:id` - Get transaction details
- `POST /transactions/:id/rollback` - Rollback transaction

### Advanced Features
- `GET /demo/isolation-levels` - Demonstrate isolation levels
- `POST /demo/deadlock` - Simulate deadlock scenario
- `GET /analytics/daily-summary` - Daily transaction summary

## 🧪 Testing Scenarios

### 1. Basic Transfer
```bash
curl -X POST http://localhost:3001/transactions/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "fromAccountId": 1,
    "toAccountId": 2,
    "amount": 1000.00,
    "description": "Payment for services"
  }'
```

### 2. Concurrent Transfers
```bash
# Terminal 1
curl -X POST http://localhost:3001/transactions/transfer \
  -H "Content-Type: application/json" \
  -d '{"fromAccountId": 1, "toAccountId": 2, "amount": 500.00}'

# Terminal 2 (simultaneously)
curl -X POST http://localhost:3001/transactions/transfer \
  -H "Content-Type: application/json" \
  -d '{"fromAccountId": 1, "toAccountId": 3, "amount": 600.00}'
```

## 📚 Learning Objectives
- Understanding ACID properties
- Transaction isolation levels
- Deadlock detection and prevention
- Savepoints and nested transactions
- Concurrent access patterns
- Banking system best practices

## 🔍 Key SQL Concepts
- `BEGIN`, `COMMIT`, `ROLLBACK`
- `SAVEPOINT` and `ROLLBACK TO SAVEPOINT`
- `SET TRANSACTION ISOLATION LEVEL`
- Row-level locking
- `SELECT ... FOR UPDATE`
- Transaction retry mechanisms

## 🛠️ Technology Stack
- PostgreSQL 18 (Transaction management)
- Express.js (REST API)
- pgpool-II (Connection pooling)
- Node.js pg driver
- Docker Compose
- Joi (Validation)
- Morgan (Logging)

## 📊 Monitoring
- Transaction success/failure rates
- Deadlock frequency
- Average transaction time
- Concurrent transaction metrics
- Account balance audits

---
**Next**: [Lab 05 - Replication & High Availability](../lab05-replication-ha/README.md)