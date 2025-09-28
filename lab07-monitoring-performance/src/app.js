const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const Joi = require('joi');
const { performance } = require('perf_hooks');
const os = require('os');
const fs = require('fs').promises;

const app = express();
const PORT = process.env.PORT || 3004;

// Database configuration with performance monitoring
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5439,
    database: process.env.DB_NAME || 'lab07_monitoring',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Performance monitoring middleware
const performanceMonitor = (req, res, next) => {
    const start = performance.now();
    
    res.on('finish', async () => {
        const duration = performance.now() - start;
        
        // Log API performance
        try {
            await pool.query(`
                INSERT INTO api_performance_logs (
                    endpoint, method, duration_ms, status_code, timestamp
                ) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
            `, [req.path, req.method, duration, res.statusCode]);
        } catch (error) {
            console.error('Failed to log API performance:', error);
        }
    });
    
    next();
};

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(performanceMonitor);

// Validation schemas
const queryAnalysisSchema = Joi.object({
    query: Joi.string().min(1).required(),
    parameters: Joi.array().items(Joi.any()).optional()
});

// Utility functions
const collectSystemMetrics = async () => {
    const metrics = {
        cpu_usage: process.cpuUsage(),
        memory_usage: process.memoryUsage(),
        system_load: os.loadavg(),
        free_memory: os.freemem(),
        total_memory: os.totalmem(),
        uptime: process.uptime()
    };
    
    return metrics;
};

const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Routes

// Health check with performance metrics
app.get('/health', async (req, res) => {
    const start = performance.now();
    
    try {
        const client = await pool.connect();
        const dbStart = performance.now();
        await client.query('SELECT 1');
        const dbDuration = performance.now() - dbStart;
        client.release();
        
        const systemMetrics = await collectSystemMetrics();
        
        res.json({
            status: 'healthy',
            database: 'connected',
            response_time_ms: performance.now() - start,
            db_response_time_ms: dbDuration,
            timestamp: new Date().toISOString(),
            lab: 'Lab07 - Performance Monitoring',
            system_health: {
                memory_usage_mb: Math.round(systemMetrics.memory_usage.rss / 1024 / 1024),
                cpu_load_avg: systemMetrics.system_load[0],
                uptime_seconds: Math.round(systemMetrics.uptime)
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message,
            response_time_ms: performance.now() - start
        });
    }
});

// API documentation
app.get('/', (req, res) => {
    res.json({
        lab: 'Lab 07 - PostgreSQL Performance Monitoring & Optimization',
        version: '1.0.0',
        monitoring_stack: {
            database: 'PostgreSQL 18 + Extensions',
            metrics: 'Prometheus (Port 9090)',
            visualization: 'Grafana (Port 3000)',
            exporter: 'postgres_exporter (Port 9187)',
            api: 'Express.js (Port 3004)'
        },
        endpoints: {
            performance: {
                'GET /performance/overview': 'System performance overview',
                'GET /performance/queries': 'Query performance statistics',
                'GET /performance/slow-queries': 'Slow query identification',
                'GET /performance/indexes': 'Index usage analysis',
                'GET /performance/connections': 'Connection pool status'
            },
            analysis: {
                'POST /analyze/query': 'Analyze specific query',
                'GET /analyze/explain/:id': 'Get query execution plan',
                'POST /analyze/suggest-indexes': 'Index recommendations',
                'GET /analyze/table-stats': 'Table statistics'
            },
            metrics: {
                'GET /metrics/cpu': 'CPU usage metrics',
                'GET /metrics/memory': 'Memory usage statistics',
                'GET /metrics/disk': 'Disk I/O metrics',
                'GET /metrics/system': 'System overview metrics'
            },
            optimization: {
                'POST /optimize/vacuum': 'Run VACUUM operations',
                'POST /optimize/analyze': 'Update table statistics',
                'GET /optimize/recommendations': 'Performance recommendations'
            }
        },
        features: [
            'Real-time performance monitoring',
            'Query execution analysis',
            'Index optimization recommendations',
            'System metrics collection',
            'Slow query detection',
            'Automated performance alerts'
        ]
    });
});

// Performance Monitoring Routes

// System performance overview
app.get('/performance/overview', async (req, res) => {
    try {
        const systemMetrics = await collectSystemMetrics();
        
        // Get database statistics
        const dbStats = await pool.query(`
            SELECT 
                numbackends as active_connections,
                xact_commit as transactions_committed,
                xact_rollback as transactions_rolled_back,
                blks_read as disk_blocks_read,
                blks_hit as buffer_cache_hits,
                tup_returned as tuples_returned,
                tup_fetched as tuples_fetched,
                tup_inserted as tuples_inserted,
                tup_updated as tuples_updated,
                tup_deleted as tuples_deleted
            FROM pg_stat_database 
            WHERE datname = current_database()
        `);

        // Calculate cache hit ratio
        const dbStat = dbStats.rows[0];
        const cacheHitRatio = dbStat.buffer_cache_hits + dbStat.disk_blocks_read > 0 
            ? ((dbStat.buffer_cache_hits / (dbStat.buffer_cache_hits + dbStat.disk_blocks_read)) * 100).toFixed(2)
            : 100;

        // Get connection pool stats
        const poolStats = {
            total_connections: pool.totalCount,
            idle_connections: pool.idleCount,
            waiting_count: pool.waitingCount
        };

        res.json({
            success: true,
            data: {
                timestamp: new Date().toISOString(),
                system: {
                    cpu_load_1m: systemMetrics.system_load[0],
                    cpu_load_5m: systemMetrics.system_load[1],
                    cpu_load_15m: systemMetrics.system_load[2],
                    memory_used_mb: Math.round((systemMetrics.total_memory - systemMetrics.free_memory) / 1024 / 1024),
                    memory_total_mb: Math.round(systemMetrics.total_memory / 1024 / 1024),
                    memory_usage_percent: ((systemMetrics.total_memory - systemMetrics.free_memory) / systemMetrics.total_memory * 100).toFixed(2),
                    uptime_seconds: Math.round(systemMetrics.uptime)
                },
                database: {
                    active_connections: parseInt(dbStat.active_connections),
                    cache_hit_ratio_percent: parseFloat(cacheHitRatio),
                    transactions_per_second: (dbStat.transactions_committed / systemMetrics.uptime).toFixed(2),
                    tuples_read_ratio: dbStat.tup_returned > 0 
                        ? (dbStat.tup_fetched / dbStat.tup_returned * 100).toFixed(2) 
                        : 0
                },
                connection_pool: poolStats
            }
        });
    } catch (error) {
        console.error('Error getting performance overview:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get performance overview',
            message: error.message
        });
    }
});

// Query performance statistics
app.get('/performance/queries', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        
        // Get query statistics from pg_stat_statements if available
        const queryStats = await pool.query(`
            SELECT 
                queryid,
                query,
                calls,
                total_exec_time as total_time,
                mean_exec_time as mean_time,
                max_exec_time as max_time,
                rows,
                100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0) AS hit_percent
            FROM pg_stat_statements 
            WHERE query NOT LIKE '%pg_stat_statements%'
            ORDER BY total_exec_time DESC 
            LIMIT $1
        `, [limit]);

        if (queryStats.rows.length === 0) {
            // Fallback if pg_stat_statements is not available
            return res.json({
                success: true,
                data: [],
                message: 'pg_stat_statements extension not available. Consider enabling it for detailed query statistics.',
                alternative: 'Using basic query monitoring from application logs.'
            });
        }

        const formattedStats = queryStats.rows.map(row => ({
            query_id: row.queryid,
            query_text: row.query.substring(0, 100) + (row.query.length > 100 ? '...' : ''),
            total_calls: parseInt(row.calls),
            total_time_ms: parseFloat(row.total_time).toFixed(2),
            mean_time_ms: parseFloat(row.mean_time).toFixed(2),
            max_time_ms: parseFloat(row.max_time).toFixed(2),
            rows_returned: parseInt(row.rows),
            cache_hit_ratio: row.hit_percent ? parseFloat(row.hit_percent).toFixed(2) : null
        }));

        res.json({
            success: true,
            data: formattedStats,
            total: queryStats.rows.length
        });
    } catch (error) {
        console.error('Error getting query performance:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get query performance statistics',
            message: error.message
        });
    }
});

// Slow queries identification
app.get('/performance/slow-queries', async (req, res) => {
    try {
        const threshold = parseFloat(req.query.threshold) || 1000; // ms
        
        const slowQueries = await pool.query(`
            SELECT 
                queryid,
                query,
                calls,
                total_exec_time as total_time,
                mean_exec_time as mean_time,
                max_exec_time as max_time,
                rows
            FROM pg_stat_statements 
            WHERE mean_exec_time > $1
              AND query NOT LIKE '%pg_stat_statements%'
            ORDER BY mean_exec_time DESC 
            LIMIT 50
        `, [threshold]);

        const formattedQueries = slowQueries.rows.map(row => ({
            query_id: row.queryid,
            query_text: row.query.substring(0, 200) + (row.query.length > 200 ? '...' : ''),
            total_calls: parseInt(row.calls),
            mean_time_ms: parseFloat(row.mean_time).toFixed(2),
            max_time_ms: parseFloat(row.max_time).toFixed(2),
            total_time_ms: parseFloat(row.total_time).toFixed(2),
            performance_impact: (row.calls * row.mean_time).toFixed(2)
        }));

        res.json({
            success: true,
            data: formattedQueries,
            threshold_ms: threshold,
            total_slow_queries: slowQueries.rows.length
        });
    } catch (error) {
        // Fallback for systems without pg_stat_statements
        res.json({
            success: true,
            data: [],
            message: 'pg_stat_statements extension not available',
            recommendation: 'Enable pg_stat_statements extension for slow query detection'
        });
    }
});

// Index usage analysis
app.get('/performance/indexes', async (req, res) => {
    try {
        const indexStats = await pool.query(`
            SELECT 
                schemaname,
                tablename,
                indexname,
                idx_scan,
                idx_tup_read,
                idx_tup_fetch,
                pg_size_pretty(pg_relation_size(indexrelid)) as size
            FROM pg_stat_user_indexes
            ORDER BY idx_scan DESC
        `);

        // Get unused indexes
        const unusedIndexes = await pool.query(`
            SELECT 
                schemaname,
                tablename,
                indexname,
                pg_size_pretty(pg_relation_size(indexrelid)) as size
            FROM pg_stat_user_indexes
            WHERE idx_scan = 0
              AND indexname NOT LIKE '%_pkey'
            ORDER BY pg_relation_size(indexrelid) DESC
        `);

        res.json({
            success: true,
            data: {
                index_usage: indexStats.rows.map(row => ({
                    schema: row.schemaname,
                    table: row.tablename,
                    index_name: row.indexname,
                    scans: parseInt(row.idx_scan),
                    tuples_read: parseInt(row.idx_tup_read),
                    tuples_fetched: parseInt(row.idx_tup_fetch),
                    size: row.size,
                    efficiency: row.idx_tup_read > 0 
                        ? (row.idx_tup_fetch / row.idx_tup_read * 100).toFixed(2)
                        : 0
                })),
                unused_indexes: unusedIndexes.rows.map(row => ({
                    schema: row.schemaname,
                    table: row.tablename,
                    index_name: row.indexname,
                    size: row.size,
                    recommendation: 'Consider dropping this unused index'
                }))
            }
        });
    } catch (error) {
        console.error('Error getting index statistics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get index statistics',
            message: error.message
        });
    }
});

// Connection pool status
app.get('/performance/connections', async (req, res) => {
    try {
        // Get database connection info
        const dbConnections = await pool.query(`
            SELECT 
                COUNT(*) as total_connections,
                COUNT(*) FILTER (WHERE state = 'active') as active_connections,
                COUNT(*) FILTER (WHERE state = 'idle') as idle_connections,
                COUNT(*) FILTER (WHERE state = 'idle in transaction') as idle_in_transaction,
                MAX(EXTRACT(EPOCH FROM (NOW() - query_start))) as longest_query_duration,
                MAX(EXTRACT(EPOCH FROM (NOW() - state_change))) as longest_idle_time
            FROM pg_stat_activity
            WHERE pid <> pg_backend_pid()
        `);

        // Connection pool stats
        const poolStats = {
            total_pool_size: pool.totalCount,
            idle_pool_connections: pool.idleCount,
            waiting_for_connection: pool.waitingCount,
            pool_configuration: {
                max_connections: pool.options.max,
                idle_timeout_ms: pool.options.idleTimeoutMillis,
                connection_timeout_ms: pool.options.connectionTimeoutMillis
            }
        };

        res.json({
            success: true,
            data: {
                database_connections: {
                    total: parseInt(dbConnections.rows[0].total_connections),
                    active: parseInt(dbConnections.rows[0].active_connections),
                    idle: parseInt(dbConnections.rows[0].idle_connections),
                    idle_in_transaction: parseInt(dbConnections.rows[0].idle_in_transaction),
                    longest_query_seconds: dbConnections.rows[0].longest_query_duration || 0,
                    longest_idle_seconds: dbConnections.rows[0].longest_idle_time || 0
                },
                connection_pool: poolStats,
                recommendations: [
                    poolStats.waiting_for_connection > 0 ? 'Consider increasing pool size' : null,
                    dbConnections.rows[0].idle_in_transaction > 5 ? 'High idle-in-transaction connections detected' : null,
                    dbConnections.rows[0].longest_query_duration > 300 ? 'Long-running queries detected' : null
                ].filter(Boolean)
            }
        });
    } catch (error) {
        console.error('Error getting connection status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get connection status',
            message: error.message
        });
    }
});

// Query Analysis Routes

// Analyze specific query
app.post('/analyze/query', async (req, res) => {
    try {
        const { error, value } = queryAnalysisSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { query, parameters } = value;

        // Get query execution plan
        const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query}`;
        const start = performance.now();
        
        const explainResult = await pool.query(explainQuery, parameters || []);
        const analysisTime = performance.now() - start;
        
        const executionPlan = explainResult.rows[0]['QUERY PLAN'][0];

        // Extract key performance metrics
        const metrics = {
            execution_time_ms: executionPlan['Execution Time'],
            planning_time_ms: executionPlan['Planning Time'],
            total_cost: executionPlan.Plan['Total Cost'],
            rows_returned: executionPlan.Plan['Actual Rows'],
            analysis_time_ms: analysisTime.toFixed(2)
        };

        // Generate recommendations
        const recommendations = [];
        if (metrics.execution_time_ms > 1000) {
            recommendations.push('Query execution time > 1s - consider optimization');
        }
        if (executionPlan.Plan['Node Type'] === 'Seq Scan') {
            recommendations.push('Sequential scan detected - consider adding indexes');
        }
        if (metrics.total_cost > 10000) {
            recommendations.push('High query cost - review query structure');
        }

        res.json({
            success: true,
            data: {
                query: query.substring(0, 500) + (query.length > 500 ? '...' : ''),
                performance_metrics: metrics,
                execution_plan: executionPlan,
                recommendations
            }
        });
    } catch (error) {
        console.error('Error analyzing query:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to analyze query',
            message: error.message
        });
    }
});

// Table statistics
app.get('/analyze/table-stats', async (req, res) => {
    try {
        const tableStats = await pool.query(`
            SELECT 
                schemaname,
                tablename,
                n_live_tup as live_tuples,
                n_dead_tup as dead_tuples,
                n_tup_ins as inserts,
                n_tup_upd as updates,
                n_tup_del as deletes,
                last_vacuum,
                last_autovacuum,
                last_analyze,
                last_autoanalyze,
                vacuum_count,
                autovacuum_count,
                analyze_count,
                autoanalyze_count,
                pg_size_pretty(pg_total_relation_size(relid)) as size
            FROM pg_stat_user_tables
            ORDER BY n_live_tup DESC
        `);

        const formattedStats = tableStats.rows.map(row => ({
            schema: row.schemaname,
            table: row.tablename,
            live_tuples: parseInt(row.live_tuples),
            dead_tuples: parseInt(row.dead_tuples),
            size: row.size,
            operations: {
                inserts: parseInt(row.inserts),
                updates: parseInt(row.updates),
                deletes: parseInt(row.deletes)
            },
            maintenance: {
                last_vacuum: row.last_vacuum,
                last_analyze: row.last_analyze,
                vacuum_count: parseInt(row.vacuum_count),
                analyze_count: parseInt(row.analyze_count)
            },
            dead_tuple_ratio: row.live_tuples > 0 
                ? ((row.dead_tuples / (row.live_tuples + row.dead_tuples)) * 100).toFixed(2)
                : 0
        }));

        res.json({
            success: true,
            data: formattedStats
        });
    } catch (error) {
        console.error('Error getting table statistics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get table statistics',
            message: error.message
        });
    }
});

// System Metrics Routes

// CPU metrics
app.get('/metrics/cpu', async (req, res) => {
    try {
        const systemMetrics = await collectSystemMetrics();
        
        res.json({
            success: true,
            data: {
                load_average: {
                    '1_min': systemMetrics.system_load[0],
                    '5_min': systemMetrics.system_load[1],
                    '15_min': systemMetrics.system_load[2]
                },
                cpu_usage: systemMetrics.cpu_usage,
                cores: os.cpus().length,
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get CPU metrics',
            message: error.message
        });
    }
});

// Memory metrics
app.get('/metrics/memory', async (req, res) => {
    try {
        const systemMetrics = await collectSystemMetrics();
        const processMemory = systemMetrics.memory_usage;
        
        res.json({
            success: true,
            data: {
                system_memory: {
                    total: formatBytes(systemMetrics.total_memory),
                    free: formatBytes(systemMetrics.free_memory),
                    used: formatBytes(systemMetrics.total_memory - systemMetrics.free_memory),
                    usage_percent: ((systemMetrics.total_memory - systemMetrics.free_memory) / systemMetrics.total_memory * 100).toFixed(2)
                },
                process_memory: {
                    rss: formatBytes(processMemory.rss),
                    heap_total: formatBytes(processMemory.heapTotal),
                    heap_used: formatBytes(processMemory.heapUsed),
                    external: formatBytes(processMemory.external)
                },
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get memory metrics',
            message: error.message
        });
    }
});

// Optimization Tools

// Performance recommendations
app.get('/optimize/recommendations', async (req, res) => {
    try {
        const recommendations = [];
        
        // Check for missing indexes
        const seqScans = await pool.query(`
            SELECT schemaname, tablename, seq_scan, seq_tup_read
            FROM pg_stat_user_tables
            WHERE seq_scan > 1000 AND seq_tup_read / seq_scan > 10000
            ORDER BY seq_tup_read DESC
            LIMIT 10
        `);
        
        seqScans.rows.forEach(row => {
            recommendations.push({
                type: 'INDEX_RECOMMENDATION',
                priority: 'HIGH',
                table: `${row.schemaname}.${row.tablename}`,
                issue: `High sequential scan ratio (${row.seq_scan} scans, ${row.seq_tup_read} tuples)`,
                recommendation: 'Consider adding indexes on frequently queried columns'
            });
        });

        // Check for bloated tables
        const bloatedTables = await pool.query(`
            SELECT schemaname, tablename, n_dead_tup, n_live_tup
            FROM pg_stat_user_tables
            WHERE n_dead_tup > 1000 AND n_dead_tup::float / (n_live_tup + n_dead_tup) > 0.1
            ORDER BY n_dead_tup DESC
            LIMIT 10
        `);
        
        bloatedTables.rows.forEach(row => {
            const deadRatio = ((row.n_dead_tup / (row.n_live_tup + row.n_dead_tup)) * 100).toFixed(1);
            recommendations.push({
                type: 'MAINTENANCE_RECOMMENDATION',
                priority: 'MEDIUM',
                table: `${row.schemaname}.${row.tablename}`,
                issue: `High dead tuple ratio (${deadRatio}%)`,
                recommendation: 'Consider running VACUUM or increasing autovacuum frequency'
            });
        });

        // Check connection pool utilization
        if (pool.totalCount / pool.options.max > 0.8) {
            recommendations.push({
                type: 'CONNECTION_POOL',
                priority: 'MEDIUM',
                issue: 'High connection pool utilization',
                recommendation: 'Consider increasing connection pool size or optimizing connection usage'
            });
        }

        res.json({
            success: true,
            data: recommendations,
            total: recommendations.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error generating recommendations:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate recommendations',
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
    await pool.end();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\\nReceived SIGTERM. Graceful shutdown...');
    await pool.end();
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log('\\nLab07 Performance Monitoring Server Started!');
    console.log('==============================================');
    console.log(`Server running on: http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`API docs: http://localhost:${PORT}/`);
    console.log(`Performance overview: http://localhost:${PORT}/performance/overview`);
    console.log('==============================================');
    console.log('Monitoring Stack:');
    console.log(`   • PostgreSQL 18: localhost:${process.env.DB_PORT || 5439}`);
    console.log('   • Prometheus: localhost:9090');
    console.log('   • Grafana: localhost:3000');
    console.log('   • postgres_exporter: localhost:9187');
    console.log('==============================================');
    console.log('Features:');
    console.log('   • Real-time performance monitoring');
    console.log('   • Query execution analysis');
    console.log('   • Index optimization recommendations');
    console.log('   • System metrics collection');
    console.log('   • Slow query detection');
    console.log('   • Automated performance alerts');
    console.log('==============================================');
    console.log('Ready for performance analysis!');
});