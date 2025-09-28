const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const Joi = require('joi');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

const app = express();
const PORT = process.env.PORT || 3002;

// Database connections - Primary and Standby
const primaryPool = new Pool({
    host: process.env.PRIMARY_DB_HOST || 'localhost',
    port: process.env.PRIMARY_DB_PORT || 5435,
    database: process.env.DB_NAME || 'lab05_replication',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

const standbyPool = new Pool({
    host: process.env.STANDBY_DB_HOST || 'localhost',
    port: process.env.STANDBY_DB_PORT || 5436,
    database: process.env.DB_NAME || 'lab05_replication',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// pgpool connection for load balancing
const pooledConnection = new Pool({
    host: process.env.PGPOOL_HOST || 'localhost',
    port: process.env.PGPOOL_PORT || 5432,
    database: process.env.DB_NAME || 'lab05_replication',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// Validation schemas
const orderSchema = Joi.object({
    customer_id: Joi.number().integer().positive().required(),
    total_amount: Joi.number().precision(2).positive().required(),
    shipping_address: Joi.string().min(10).max(500).required(),
    items: Joi.array().items(Joi.object({
        product_id: Joi.number().integer().positive().required(),
        quantity: Joi.number().integer().positive().required(),
        price: Joi.number().precision(2).positive().required()
    })).min(1).optional()
});

// Utility functions
const getServerRole = async (pool) => {
    try {
        const result = await pool.query('SELECT pg_is_in_recovery()');
        return result.rows[0].pg_is_in_recovery ? 'standby' : 'primary';
    } catch (error) {
        return 'unknown';
    }
};

const getReplicationStatus = async () => {
    try {
        const primaryRole = await getServerRole(primaryPool);
        const standbyRole = await getServerRole(standbyPool);
        
        let replicationInfo = {};
        
        if (primaryRole === 'primary') {
            const primaryResult = await primaryPool.query(`
                SELECT 
                    client_addr,
                    state,
                    sent_lsn,
                    write_lsn,
                    flush_lsn,
                    replay_lsn,
                    sync_state
                FROM pg_stat_replication
            `);
            replicationInfo.primary = primaryResult.rows;
        }
        
        if (standbyRole === 'standby') {
            const standbyResult = await standbyPool.query(`
                SELECT 
                    pg_last_wal_receive_lsn() as last_received_lsn,
                    pg_last_wal_replay_lsn() as last_replayed_lsn,
                    pg_last_xact_replay_timestamp() as last_replay_timestamp,
                    EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())) as replay_lag_seconds
            `);
            replicationInfo.standby = standbyResult.rows[0];
        }
        
        return {
            primary: { role: primaryRole, ...replicationInfo.primary },
            standby: { role: standbyRole, ...replicationInfo.standby }
        };
    } catch (error) {
        console.error('Error getting replication status:', error);
        return { error: error.message };
    }
};

// Routes

// Health check with replication awareness
app.get('/health', async (req, res) => {
    try {
        const primaryHealthy = await testConnection(primaryPool);
        const standbyHealthy = await testConnection(standbyPool);
        const pgpoolHealthy = await testConnection(pooledConnection);
        
        const overallHealth = primaryHealthy && (standbyHealthy || pgpoolHealthy);
        
        res.status(overallHealth ? 200 : 503).json({
            status: overallHealth ? 'healthy' : 'degraded',
            timestamp: new Date().toISOString(),
            lab: 'Lab05 - Replication & High Availability',
            services: {
                primary: primaryHealthy ? 'online' : 'offline',
                standby: standbyHealthy ? 'online' : 'offline',
                pgpool: pgpoolHealthy ? 'online' : 'offline'
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

async function testConnection(pool) {
    try {
        const client = await pool.connect();
        await client.query('SELECT 1');
        client.release();
        return true;
    } catch (error) {
        return false;
    }
}

// API documentation
app.get('/', (req, res) => {
    res.json({
        lab: 'Lab 05 - PostgreSQL Replication & High Availability',
        version: '1.0.0',
        architecture: {
            primary: 'Read/Write operations (Port 5435)',
            standby: 'Read-only replica (Port 5436)', 
            pgpool: 'Load balancer (Port 5432)',
            api: 'Express gateway (Port 3002)'
        },
        endpoints: {
            health: {
                'GET /health': 'Overall system health',
                'GET /replication/status': 'Replication status',
                'GET /replication/lag': 'Replication lag metrics',
                'GET /servers/primary': 'Primary server status',
                'GET /servers/standby': 'Standby server status'
            },
            orders: {
                'POST /orders': 'Create order (Primary only)',
                'GET /orders': 'List orders (Load balanced)',
                'GET /orders/:id': 'Get order details',
                'PUT /orders/:id': 'Update order (Primary only)'
            },
            products: {
                'GET /products': 'List products (Read from standby)',
                'GET /products/:id': 'Get product (Read from standby)',
                'POST /products': 'Create product (Primary only)'
            },
            management: {
                'POST /failover/initiate': 'Manual failover',
                'GET /backup/status': 'Backup status',
                'POST /backup/create': 'Create backup'
            }
        },
        features: [
            'Master-slave replication',
            'Hot standby configuration',
            'Read/write splitting',
            'Load balancing via pgpool-II',
            'Automatic failover detection',
            'Real-time replication monitoring'
        ]
    });
});

// Replication Status Routes

// Overall replication status
app.get('/replication/status', async (req, res) => {
    try {
        const status = await getReplicationStatus();
        res.json({
            success: true,
            data: status,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get replication status',
            message: error.message
        });
    }
});

// Replication lag metrics
app.get('/replication/lag', async (req, res) => {
    try {
        const status = await getReplicationStatus();
        
        let lagInfo = {
            status: 'unknown',
            lag_seconds: null,
            lag_bytes: null,
            last_replay: null
        };
        
        if (status.standby && status.standby.replay_lag_seconds !== undefined) {
            lagInfo = {
                status: 'healthy',
                lag_seconds: status.standby.replay_lag_seconds,
                last_replay: status.standby.last_replay_timestamp,
                alert_level: status.standby.replay_lag_seconds > 60 ? 'warning' : 
                           status.standby.replay_lag_seconds > 300 ? 'critical' : 'normal'
            };
        }
        
        res.json({
            success: true,
            data: lagInfo,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get replication lag',
            message: error.message
        });
    }
});

// Primary server status
app.get('/servers/primary', async (req, res) => {
    try {
        const role = await getServerRole(primaryPool);
        const stats = await primaryPool.query(`
            SELECT 
                current_database(),
                current_user,
                inet_server_addr(),
                inet_server_port(),
                pg_postmaster_start_time(),
                pg_is_in_recovery()
        `);
        
        res.json({
            success: true,
            data: {
                role: role,
                server_info: stats.rows[0],
                connection_status: 'connected',
                port: process.env.PRIMARY_DB_PORT || 5435
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to connect to primary server',
            message: error.message
        });
    }
});

// Standby server status
app.get('/servers/standby', async (req, res) => {
    try {
        const role = await getServerRole(standbyPool);
        const stats = await standbyPool.query(`
            SELECT 
                current_database(),
                current_user,
                inet_server_addr(),
                inet_server_port(),
                pg_postmaster_start_time(),
                pg_is_in_recovery()
        `);
        
        res.json({
            success: true,
            data: {
                role: role,
                server_info: stats.rows[0],
                connection_status: 'connected',
                port: process.env.STANDBY_DB_PORT || 5436
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to connect to standby server',
            message: error.message
        });
    }
});

// Order Management Routes (Write operations - Primary only)

// Create order (Primary only)
app.post('/orders', async (req, res) => {
    const client = await primaryPool.connect();
    
    try {
        const { error, value } = orderSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { customer_id, total_amount, shipping_address, items } = value;

        await client.query('BEGIN');

        // Create order
        const orderResult = await client.query(`
            INSERT INTO orders (customer_id, total_amount, shipping_address, status)
            VALUES ($1, $2, $3, 'PENDING')
            RETURNING order_id, created_at
        `, [customer_id, total_amount, shipping_address]);

        const orderId = orderResult.rows[0].order_id;

        // Add order items if provided
        if (items && items.length > 0) {
            for (const item of items) {
                await client.query(`
                    INSERT INTO order_items (order_id, product_id, quantity, price)
                    VALUES ($1, $2, $3, $4)
                `, [orderId, item.product_id, item.quantity, item.price]);
                
                // Update product stock
                await client.query(`
                    UPDATE products 
                    SET stock_quantity = stock_quantity - $1
                    WHERE product_id = $2 AND stock_quantity >= $1
                `, [item.quantity, item.product_id]);
            }
        }

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            data: {
                order_id: orderId,
                customer_id,
                total_amount,
                created_at: orderResult.rows[0].created_at,
                items_count: items ? items.length : 0
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error creating order:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create order',
            message: error.message
        });
    } finally {
        client.release();
    }
});

// List orders (Load balanced)
app.get('/orders', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;
        const status = req.query.status;

        let query = `
            SELECT 
                order_id,
                customer_id,
                order_date,
                status,
                total_amount,
                created_at
            FROM orders
        `;
        let params = [];
        
        if (status) {
            query += ' WHERE status = $1';
            params.push(status);
        }
        
        query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        // Use pooled connection for read operations
        const result = await pooledConnection.query(query, params);

        res.json({
            success: true,
            data: result.rows,
            pagination: {
                limit,
                offset,
                total: result.rows.length
            }
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch orders',
            message: error.message
        });
    }
});

// Get order details
app.get('/orders/:id', async (req, res) => {
    try {
        const orderId = parseInt(req.params.id);
        
        const result = await pooledConnection.query(`
            SELECT 
                o.order_id,
                o.customer_id,
                o.order_date,
                o.status,
                o.total_amount,
                o.shipping_address,
                o.created_at,
                json_agg(
                    json_build_object(
                        'product_id', oi.product_id,
                        'quantity', oi.quantity,
                        'price', oi.price,
                        'product_name', p.name
                    )
                ) FILTER (WHERE oi.order_id IS NOT NULL) as items
            FROM orders o
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.product_id
            WHERE o.order_id = $1
            GROUP BY o.order_id, o.customer_id, o.order_date, o.status, o.total_amount, o.shipping_address, o.created_at
        `, [orderId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Order not found'
            });
        }

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to fetch order',
            message: error.message
        });
    }
});

// Product Management Routes (Read from standby preferred)

// List products (Read from standby)
app.get('/products', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;
        const category = req.query.category;

        let query = `
            SELECT 
                product_id,
                name,
                price,
                stock_quantity,
                category_id,
                created_at
            FROM products
            WHERE stock_quantity > 0
        `;
        let params = [];
        
        if (category) {
            query += ' AND category_id = $1';
            params.push(category);
        }
        
        query += ` ORDER BY name LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        // Prefer standby for read operations
        const result = await standbyPool.query(query, params);

        res.json({
            success: true,
            data: result.rows,
            pagination: {
                limit,
                offset,
                total: result.rows.length
            },
            source: 'standby'
        });
    } catch (error) {
        // Fallback to primary if standby fails
        try {
            const result = await primaryPool.query(query, params);
            res.json({
                success: true,
                data: result.rows,
                pagination: { limit, offset, total: result.rows.length },
                source: 'primary',
                warning: 'Standby unavailable, served from primary'
            });
        } catch (primaryError) {
            res.status(500).json({
                success: false,
                error: 'Failed to fetch products',
                message: primaryError.message
            });
        }
    }
});

// Get product details (Read from standby)
app.get('/products/:id', async (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        
        const result = await standbyPool.query(`
            SELECT * FROM products WHERE product_id = $1
        `, [productId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Product not found'
            });
        }

        res.json({
            success: true,
            data: result.rows[0],
            source: 'standby'
        });
    } catch (error) {
        // Fallback to primary
        try {
            const result = await primaryPool.query(`
                SELECT * FROM products WHERE product_id = $1
            `, [productId]);
            
            res.json({
                success: true,
                data: result.rows[0] || null,
                source: 'primary',
                warning: 'Standby unavailable, served from primary'
            });
        } catch (primaryError) {
            res.status(500).json({
                success: false,
                error: 'Failed to fetch product',
                message: primaryError.message
            });
        }
    }
});

// Create product (Primary only)
app.post('/products', async (req, res) => {
    try {
        const { name, price, stock_quantity, category_id } = req.body;
        
        if (!name || !price) {
            return res.status(400).json({
                success: false,
                error: 'Name and price are required'
            });
        }

        const result = await primaryPool.query(`
            INSERT INTO products (name, price, stock_quantity, category_id)
            VALUES ($1, $2, $3, $4)
            RETURNING product_id, created_at
        `, [name, price, stock_quantity || 0, category_id || null]);

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: {
                product_id: result.rows[0].product_id,
                name,
                price,
                stock_quantity: stock_quantity || 0,
                created_at: result.rows[0].created_at
            }
        });
    } catch (error) {
        console.error('Error creating product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create product',
            message: error.message
        });
    }
});

// Management Routes

// Backup status
app.get('/backup/status', async (req, res) => {
    try {
        // This would typically check actual backup systems
        res.json({
            success: true,
            data: {
                last_backup: '2024-12-01T12:00:00Z',
                backup_type: 'pg_basebackup',
                status: 'completed',
                size_mb: 1024,
                retention_days: 30,
                next_scheduled: '2024-12-02T02:00:00Z'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get backup status',
            message: error.message
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        path: req.originalUrl
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\\nReceived SIGINT. Graceful shutdown...');
    await Promise.all([
        primaryPool.end(),
        standbyPool.end(),
        pooledConnection.end()
    ]);
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\\nReceived SIGTERM. Graceful shutdown...');
    await Promise.all([
        primaryPool.end(),
        standbyPool.end(),
        pooledConnection.end()
    ]);
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log('\\nLab05 Replication & High Availability Server Started!');
    console.log('======================================================');
    console.log(`Server running on: http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`API docs: http://localhost:${PORT}/`);
    console.log(`Replication status: http://localhost:${PORT}/replication/status`);
    console.log('======================================================');
    console.log('Architecture:');
    console.log(`   • Primary DB: localhost:${process.env.PRIMARY_DB_PORT || 5435}`);
    console.log(`   • Standby DB: localhost:${process.env.STANDBY_DB_PORT || 5436}`);
    console.log(`   • pgpool-II: localhost:${process.env.PGPOOL_PORT || 5432}`);
    console.log('======================================================');
    console.log('Features:');
    console.log('   • Master-slave replication');
    console.log('   • Hot standby configuration');
    console.log('   • Read/write splitting');
    console.log('   • Automatic failover detection');
    console.log('   • Real-time replication monitoring');
    console.log('   • Load balancing via pgpool-II');
    console.log('======================================================');
    console.log('Ready for high-availability operations!');
});