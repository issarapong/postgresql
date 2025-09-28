# Lab 06: Security & Authentication

## วัตถุประสงค์
- ปรับปรุงความปลอดภัยของ PostgreSQL
- ใช้ SSL/TLS encryption
- สร้างระบบ authentication และ authorization
- Database security best practices

## สิ่งที่จะได้เรียนรู้
- SSL/TLS configuration สำหรับ PostgreSQL และ pgpool
- User roles และ permission management
- Row Level Security (RLS)
- JWT authentication ใน Express.js
- Password hashing และ encryption
- SQL injection prevention
- Audit logging และ monitoring

## Security Features
- 🔐 **SSL/TLS Encryption**: All connections encrypted
- 👥 **Role-Based Access Control**: Fine-grained permissions
- 🛡️ **Row Level Security**: Data isolation per user
- 🔑 **JWT Authentication**: Secure token-based auth
- 📝 **Audit Logging**: Track all database operations
- 🚫 **SQL Injection Protection**: Parameterized queries
- 🔒 **Password Security**: Bcrypt hashing

## User Roles
- **admin**: Full database access
- **manager**: Read/write access to business data
- **employee**: Limited read/write access
- **customer**: Read-only access to own data

## API Endpoints
- `POST /api/auth/login` - User authentication
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/change-password` - Change password
- `GET /api/security/audit-log` - View audit logs

**ระดับความยาก**: ⭐⭐⭐⭐⭐ (2 ชั่วโมง)