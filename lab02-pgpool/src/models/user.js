const { pool, logConnectionPerformance } = require('../config/database');

class User {
  // สร้างผู้ใช้ใหม่
  static async create(userData) {
    const { name, email, age } = userData;
    const query = 'INSERT INTO users (name, email, age) VALUES ($1, $2, $3) RETURNING *';
    const values = [name, email, age];
    
    const startTime = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(query, values);
      const executionTime = Date.now() - startTime;
      
      // Log performance
      await logConnectionPerformance('CREATE', executionTime, client.processID);
      
      return result.rows[0];
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  // ดึงผู้ใช้ทั้งหมด
  static async findAll() {
    const query = 'SELECT * FROM users ORDER BY created_at DESC';
    
    const startTime = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(query);
      const executionTime = Date.now() - startTime;
      
      // Log performance
      await logConnectionPerformance('SELECT_ALL', executionTime, client.processID);
      
      return result.rows;
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  // ดึงผู้ใช้ตาม ID
  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    const values = [id];
    
    const startTime = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(query, values);
      const executionTime = Date.now() - startTime;
      
      // Log performance
      await logConnectionPerformance('SELECT_BY_ID', executionTime, client.processID);
      
      return result.rows[0];
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  // อัพเดทผู้ใช้
  static async update(id, userData) {
    const { name, email, age } = userData;
    const query = 'UPDATE users SET name = $1, email = $2, age = $3 WHERE id = $4 RETURNING *';
    const values = [name, email, age, id];
    
    const startTime = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(query, values);
      const executionTime = Date.now() - startTime;
      
      // Log performance
      await logConnectionPerformance('UPDATE', executionTime, client.processID);
      
      return result.rows[0];
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  // ลบผู้ใช้
  static async delete(id) {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING *';
    const values = [id];
    
    const startTime = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(query, values);
      const executionTime = Date.now() - startTime;
      
      // Log performance
      await logConnectionPerformance('DELETE', executionTime, client.processID);
      
      return result.rows[0];
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  // ค้นหาผู้ใช้ตาม email
  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const values = [email];
    
    const startTime = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(query, values);
      const executionTime = Date.now() - startTime;
      
      // Log performance
      await logConnectionPerformance('SELECT_BY_EMAIL', executionTime, client.processID);
      
      return result.rows[0];
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  // ดึง performance logs
  static async getPerformanceLogs(limit = 50) {
    const query = 'SELECT * FROM connection_logs ORDER BY created_at DESC LIMIT $1';
    const values = [limit];
    
    try {
      const result = await pool.query(query, values);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = User;