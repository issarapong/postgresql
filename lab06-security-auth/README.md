# Lab 06: Security & Authentication

## 🎯 Lab Overview
Master PostgreSQL 18 security features, authentication methods, and access control systems.

**Difficulty**: ⭐⭐⭐⭐☆ (Advanced)

## 📋 Features
- Role-based access control (RBAC)
- Row-level security (RLS)
- JWT authentication
- SSL/TLS encryption
- Password policies
- Audit logging
- Data masking
- Column-level permissions

## 🚀 Quick Start
```bash
# From project root
./start-lab.sh 06

# Or manually
cd lab06-security-auth
docker-compose up -d
npm install
npm start
```

## 🔐 Security Architecture

### Authentication Flow
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Client    │────│  Express    │────│ PostgreSQL  │
│ (JWT Token) │    │   (Auth)    │    │   (RBAC)    │
└─────────────┘    └─────────────┘    └─────────────┘
        │                   │                   │
        │                   │                   │
   ┌─────────┐         ┌─────────┐         ┌─────────┐
   │  Login  │         │ Verify  │         │  RLS    │
   │ Request │         │  JWT    │         │ Checks  │
   └─────────┘         └─────────┘         └─────────┘
```

## 🗄️ Database Schema

### User Management System
```sql
-- Users table with security features
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user',
    department_id INTEGER,
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    password_expires_at TIMESTAMP,
    failed_login_attempts INTEGER DEFAULT 0,
    account_locked_until TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sensitive documents with RLS
CREATE TABLE documents (
    doc_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    classification VARCHAR(20) DEFAULT 'PUBLIC', -- PUBLIC, INTERNAL, CONFIDENTIAL, SECRET
    owner_id INTEGER REFERENCES users(user_id),
    department_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit log
CREATE TABLE audit_logs (
    log_id SERIAL PRIMARY KEY,
    user_id INTEGER,
    action VARCHAR(50),
    table_name VARCHAR(50),
    record_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔧 API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login (JWT)
- `POST /auth/logout` - User logout
- `POST /auth/refresh` - Refresh JWT token
- `POST /auth/change-password` - Change password
- `GET /auth/profile` - Get user profile

### User Management (Admin only)
- `GET /users` - List all users
- `POST /users` - Create user
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user
- `POST /users/:id/lock` - Lock user account
- `POST /users/:id/unlock` - Unlock user account

### Document Management (RLS Protected)
- `GET /documents` - List accessible documents
- `POST /documents` - Create document
- `GET /documents/:id` - Get document (if authorized)
- `PUT /documents/:id` - Update document (if owner)
- `DELETE /documents/:id` - Delete document (if owner)

### Security Monitoring
- `GET /security/audit-logs` - View audit logs
- `GET /security/failed-logins` - Failed login attempts
- `GET /security/active-sessions` - Active user sessions

## 🧪 Testing Scenarios

### 1. User Registration & Login
```bash
# Register new user
curl -X POST http://localhost:3003/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "SecurePass123!",
    "department_id": 1
  }'

# Login
curl -X POST http://localhost:3003/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "SecurePass123!"
  }'
```

### 2. JWT Protected Request
```bash
# Get user profile (requires JWT)
curl -H "Authorization: Bearer <JWT_TOKEN>" \
     http://localhost:3003/auth/profile
```

### 3. Row-Level Security Test
```bash
# Create document as user
curl -X POST http://localhost:3003/documents \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Confidential Report",
    "content": "Sensitive information...",
    "classification": "CONFIDENTIAL"
  }'

# Try to access as different user (should fail)
curl -H "Authorization: Bearer <OTHER_USER_TOKEN>" \
     http://localhost:3003/documents/1
```

## 📚 Learning Objectives
- Role-based access control implementation
- Row-level security policies
- JWT token authentication
- Password security best practices
- SSL/TLS configuration
- Database audit logging
- Data classification systems

## 🔍 Key Security Concepts
- `CREATE ROLE` and permission management
- `ENABLE ROW LEVEL SECURITY`
- `CREATE POLICY` for data access
- `GRANT` and `REVOKE` commands
- SSL certificate configuration
- Password encryption with bcrypt
- JWT token validation

## 🛠️ Technology Stack
- PostgreSQL 18 (Security features)
- Express.js (Authentication middleware)
- JWT (JSON Web Tokens)
- bcrypt (Password hashing)
- helmet (Security headers)
- rate-limiter-flexible (Rate limiting)
- SSL/TLS certificates
- Docker Compose

## 📊 Security Metrics
- Failed login attempts
- Account lockout events
- Password expiration tracking
- Session duration monitoring
- Privilege escalation attempts
- Data access patterns

## 🚨 Security Alerts
- Multiple failed login attempts
- Account lockout notifications
- Suspicious data access patterns
- Privilege changes
- SSL certificate expiration
- Unusual login locations

## 🔧 Security Configuration
- Password complexity requirements
- Session timeout settings
- Rate limiting rules
- SSL/TLS protocols
- Database connection encryption
- Audit log retention

---
**Next**: [Lab 07 - Performance Monitoring](../lab07-monitoring-performance/README.md)