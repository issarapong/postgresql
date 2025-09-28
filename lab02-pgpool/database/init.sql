-- Lab 02 Database Schema
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    age INTEGER CHECK (age > 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- เพิ่มตารางสำหรับทดสอบ performance
CREATE TABLE IF NOT EXISTS connection_logs (
    id SERIAL PRIMARY KEY,
    connection_id VARCHAR(50),
    query_type VARCHAR(20),
    execution_time INTEGER, -- milliseconds
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- สร้าง function สำหรับ update timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- สร้าง trigger สำหรับ auto-update timestamp
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- เพิ่มข้อมูลตัวอย่างจำนวนมากสำหรับทดสอบ performance
INSERT INTO users (name, email, age) VALUES
    ('Alice Johnson', 'alice@example.com', 25),
    ('Bob Smith', 'bob@example.com', 30),
    ('Charlie Brown', 'charlie@example.com', 35),
    ('David Wilson', 'david@example.com', 28),
    ('Eva Davis', 'eva@example.com', 32),
    ('Frank Miller', 'frank@example.com', 27),
    ('Grace Lee', 'grace@example.com', 29),
    ('Henry Taylor', 'henry@example.com', 31),
    ('Ivy Chen', 'ivy@example.com', 26),
    ('Jack Wang', 'jack@example.com', 33)
ON CONFLICT (email) DO NOTHING;

-- สร้าง index สำหรับประสิทธิภาพ
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_age ON users(age);
CREATE INDEX IF NOT EXISTS idx_connection_logs_created_at ON connection_logs(created_at);