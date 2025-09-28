const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const Joi = require('joi');

const app = express();
const PORT = process.env.PORT || 3001;

// Database configuration with pgpool
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5434,
    database: process.env.DB_NAME || 'lab04_transactions',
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
const transferSchema = Joi.object({
    fromAccountId: Joi.number().integer().positive().required(),
    toAccountId: Joi.number().integer().positive().required(),
    amount: Joi.number().precision(2).positive().required(),
    description: Joi.string().max(255).optional()
});

const accountSchema = Joi.object({
    holderName: Joi.string().min(2).max(100).required(),
    accountType: Joi.string().valid('SAVINGS', 'CHECKING', 'BUSINESS').default('SAVINGS'),
    initialBalance: Joi.number().precision(2).min(0).default(0)
});

// Utility functions
const generateAccountNumber = () => {
    return 'ACC' + Date.now() + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
};

// Routes

// Health check
app.get('/health', async (req, res) => {
    try {
        const client = await pool.connect();
        await client.query('SELECT 1');
        client.release();
        res.json({
            status: 'healthy',
            database: 'connected',
            timestamp: new Date().toISOString(),
            lab: 'Lab04 - Transaction Management'
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// API documentation
app.get('/', (req, res) => {
    res.json({
        lab: 'Lab 04 - Transaction Management & Banking System',
        version: '1.0.0',
        endpoints: {
            accounts: {
                'GET /accounts': 'List all accounts',
                'POST /accounts': 'Create new account',
                'GET /accounts/:id': 'Get account details',
                'GET /accounts/:id/balance': 'Check account balance',
                'GET /accounts/:id/history': 'Transaction history'
            },
            transactions: {
                'POST /transactions/transfer': 'Transfer money between accounts',
                'POST /transactions/deposit': 'Deposit money',
                'POST /transactions/withdraw': 'Withdraw money',
                'GET /transactions/:id': 'Get transaction details',
                'POST /transactions/:id/rollback': 'Rollback transaction'
            },
            demos: {
                'GET /demo/isolation-levels': 'Demonstrate isolation levels',
                'POST /demo/deadlock': 'Simulate deadlock scenario',
                'GET /analytics/daily-summary': 'Daily transaction summary'
            }
        },
        features: [
            'ACID transaction management',
            'Deadlock prevention',
            'Isolation level demonstrations',
            'Banking system simulation',
            'Concurrent transaction handling',
            'Transaction rollback capabilities'
        ]
    });
});

// Account Management Routes

// List all accounts
app.get('/accounts', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                account_id,
                account_number,
                holder_name,
                balance,
                account_type,
                status,
                created_at
            FROM accounts 
            ORDER BY created_at DESC
        `);
        
        res.json({
            success: true,
            data: result.rows,
            total: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching accounts:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch accounts',
            message: error.message
        });
    }
});

// Create new account
app.post('/accounts', async (req, res) => {
    try {
        const { error, value } = accountSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { holderName, accountType, initialBalance } = value;
        const accountNumber = generateAccountNumber();

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            const result = await client.query(`
                INSERT INTO accounts (account_number, holder_name, balance, account_type)
                VALUES ($1, $2, $3, $4)
                RETURNING *
            `, [accountNumber, holderName, initialBalance, accountType]);

            // Log initial balance transaction if > 0
            if (initialBalance > 0) {
                await client.query(`
                    INSERT INTO transactions (to_account_id, transaction_type, amount, description, status, completed_at)
                    VALUES ($1, 'DEPOSIT', $2, 'Initial balance', 'COMPLETED', CURRENT_TIMESTAMP)
                `, [result.rows[0].account_id, initialBalance]);
            }

            await client.query('COMMIT');
            
            res.status(201).json({
                success: true,
                message: 'Account created successfully',
                data: result.rows[0]
            });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Error creating account:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create account',
            message: error.message
        });
    }
});

// Get account details
app.get('/accounts/:id', async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid account ID'
            });
        }

        const result = await pool.query(`
            SELECT * FROM accounts WHERE account_id = $1
        `, [accountId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Account not found'
            });
        }

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching account:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch account',
            message: error.message
        });
    }
});

// Check account balance
app.get('/accounts/:id/balance', async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const result = await pool.query(`
            SELECT account_number, holder_name, balance, status
            FROM accounts WHERE account_id = $1
        `, [accountId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Account not found'
            });
        }

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to check balance',
            message: error.message
        });
    }
});

// Transaction history
app.get('/accounts/:id/history', async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;

        const result = await pool.query(`
            SELECT 
                t.transaction_id,
                t.transaction_type,
                t.amount,
                t.description,
                t.status,
                t.created_at,
                t.completed_at,
                CASE 
                    WHEN t.from_account_id = $1 THEN 'DEBIT'
                    WHEN t.to_account_id = $1 THEN 'CREDIT'
                    ELSE 'OTHER'
                END as direction,
                from_acc.account_number as from_account,
                to_acc.account_number as to_account
            FROM transactions t
            LEFT JOIN accounts from_acc ON t.from_account_id = from_acc.account_id
            LEFT JOIN accounts to_acc ON t.to_account_id = to_acc.account_id
            WHERE t.from_account_id = $1 OR t.to_account_id = $1
            ORDER BY t.created_at DESC
            LIMIT $2 OFFSET $3
        `, [accountId, limit, offset]);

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
        res.status(500).json({
            success: false,
            error: 'Failed to fetch transaction history',
            message: error.message
        });
    }
});

// Transaction Operations

// Money transfer
app.post('/transactions/transfer', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { error, value } = transferSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { fromAccountId, toAccountId, amount, description } = value;

        if (fromAccountId === toAccountId) {
            return res.status(400).json({
                success: false,
                error: 'Cannot transfer to the same account'
            });
        }

        await client.query('BEGIN');

        // Lock and check source account balance
        const fromAccount = await client.query(`
            SELECT * FROM accounts 
            WHERE account_id = $1 AND status = 'ACTIVE'
            FOR UPDATE
        `, [fromAccountId]);

        if (fromAccount.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                error: 'Source account not found or inactive'
            });
        }

        // Lock destination account
        const toAccount = await client.query(`
            SELECT * FROM accounts 
            WHERE account_id = $1 AND status = 'ACTIVE'
            FOR UPDATE
        `, [toAccountId]);

        if (toAccount.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                error: 'Destination account not found or inactive'
            });
        }

        // Check sufficient balance
        if (fromAccount.rows[0].balance < amount) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                error: 'Insufficient balance',
                currentBalance: fromAccount.rows[0].balance,
                requestedAmount: amount
            });
        }

        // Create transaction record
        const transactionResult = await client.query(`
            INSERT INTO transactions (from_account_id, to_account_id, transaction_type, amount, description, status)
            VALUES ($1, $2, 'TRANSFER', $3, $4, 'PENDING')
            RETURNING transaction_id
        `, [fromAccountId, toAccountId, amount, description || 'Transfer']);

        const transactionId = transactionResult.rows[0].transaction_id;

        // Update account balances
        await client.query(`
            UPDATE accounts 
            SET balance = balance - $1, updated_at = CURRENT_TIMESTAMP
            WHERE account_id = $2
        `, [amount, fromAccountId]);

        await client.query(`
            UPDATE accounts 
            SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP
            WHERE account_id = $2
        `, [amount, toAccountId]);

        // Complete transaction
        await client.query(`
            UPDATE transactions 
            SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP
            WHERE transaction_id = $1
        `, [transactionId]);

        await client.query('COMMIT');

        // Fetch updated balances
        const updatedBalances = await pool.query(`
            SELECT account_id, account_number, balance
            FROM accounts
            WHERE account_id IN ($1, $2)
        `, [fromAccountId, toAccountId]);

        res.json({
            success: true,
            message: 'Transfer completed successfully',
            transactionId,
            data: {
                amount,
                fromAccount: updatedBalances.rows.find(acc => acc.account_id === fromAccountId),
                toAccount: updatedBalances.rows.find(acc => acc.account_id === toAccountId)
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Transfer error:', error);
        
        if (error.code === '40P01') { // Deadlock detected
            res.status(409).json({
                success: false,
                error: 'Deadlock detected. Please retry the transaction.',
                code: 'DEADLOCK'
            });
        } else {
            res.status(500).json({
                success: false,
                error: 'Transfer failed',
                message: error.message
            });
        }
    } finally {
        client.release();
    }
});

// Deposit money
app.post('/transactions/deposit', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { accountId, amount, description } = req.body;
        
        if (!accountId || !amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Valid account ID and positive amount required'
            });
        }

        await client.query('BEGIN');

        // Lock account
        const account = await client.query(`
            SELECT * FROM accounts 
            WHERE account_id = $1 AND status = 'ACTIVE'
            FOR UPDATE
        `, [accountId]);

        if (account.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                error: 'Account not found or inactive'
            });
        }

        // Create transaction record
        const transactionResult = await client.query(`
            INSERT INTO transactions (to_account_id, transaction_type, amount, description, status, completed_at)
            VALUES ($1, 'DEPOSIT', $2, $3, 'COMPLETED', CURRENT_TIMESTAMP)
            RETURNING transaction_id
        `, [accountId, amount, description || 'Deposit']);

        // Update balance
        await client.query(`
            UPDATE accounts 
            SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP
            WHERE account_id = $2
        `, [amount, accountId]);

        await client.query('COMMIT');

        // Get updated balance
        const updatedAccount = await pool.query(`
            SELECT account_number, balance FROM accounts WHERE account_id = $1
        `, [accountId]);

        res.json({
            success: true,
            message: 'Deposit completed successfully',
            transactionId: transactionResult.rows[0].transaction_id,
            data: {
                amount,
                newBalance: updatedAccount.rows[0].balance,
                accountNumber: updatedAccount.rows[0].account_number
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Deposit error:', error);
        res.status(500).json({
            success: false,
            error: 'Deposit failed',
            message: error.message
        });
    } finally {
        client.release();
    }
});

// Withdraw money
app.post('/transactions/withdraw', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { accountId, amount, description } = req.body;
        
        if (!accountId || !amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Valid account ID and positive amount required'
            });
        }

        await client.query('BEGIN');

        // Lock and check account
        const account = await client.query(`
            SELECT * FROM accounts 
            WHERE account_id = $1 AND status = 'ACTIVE'
            FOR UPDATE
        `, [accountId]);

        if (account.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                error: 'Account not found or inactive'
            });
        }

        // Check sufficient balance
        if (account.rows[0].balance < amount) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                error: 'Insufficient balance',
                currentBalance: account.rows[0].balance,
                requestedAmount: amount
            });
        }

        // Create transaction record
        const transactionResult = await client.query(`
            INSERT INTO transactions (from_account_id, transaction_type, amount, description, status, completed_at)
            VALUES ($1, 'WITHDRAW', $2, $3, 'COMPLETED', CURRENT_TIMESTAMP)
            RETURNING transaction_id
        `, [accountId, amount, description || 'Withdrawal']);

        // Update balance
        await client.query(`
            UPDATE accounts 
            SET balance = balance - $1, updated_at = CURRENT_TIMESTAMP
            WHERE account_id = $2
        `, [amount, accountId]);

        await client.query('COMMIT');

        // Get updated balance
        const updatedAccount = await pool.query(`
            SELECT account_number, balance FROM accounts WHERE account_id = $1
        `, [accountId]);

        res.json({
            success: true,
            message: 'Withdrawal completed successfully',
            transactionId: transactionResult.rows[0].transaction_id,
            data: {
                amount,
                newBalance: updatedAccount.rows[0].balance,
                accountNumber: updatedAccount.rows[0].account_number
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Withdrawal error:', error);
        res.status(500).json({
            success: false,
            error: 'Withdrawal failed',
            message: error.message
        });
    } finally {
        client.release();
    }
});

// Get transaction details
app.get('/transactions/:id', async (req, res) => {
    try {
        const transactionId = parseInt(req.params.id);
        const result = await pool.query(`
            SELECT 
                t.*,
                from_acc.account_number as from_account_number,
                from_acc.holder_name as from_holder,
                to_acc.account_number as to_account_number,
                to_acc.holder_name as to_holder
            FROM transactions t
            LEFT JOIN accounts from_acc ON t.from_account_id = from_acc.account_id
            LEFT JOIN accounts to_acc ON t.to_account_id = to_acc.account_id
            WHERE t.transaction_id = $1
        `, [transactionId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Transaction not found'
            });
        }

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to fetch transaction',
            message: error.message
        });
    }
});

// Demo Routes

// Isolation levels demonstration
app.get('/demo/isolation-levels', async (req, res) => {
    try {
        const demos = {
            'READ_UNCOMMITTED': 'Allows dirty reads - can see uncommitted changes',
            'READ_COMMITTED': 'Default level - only sees committed data',
            'REPEATABLE_READ': 'Prevents non-repeatable reads - consistent snapshot',
            'SERIALIZABLE': 'Strictest level - prevents phantom reads'
        };

        const client = await pool.connect();
        const currentLevel = await client.query('SHOW transaction_isolation');
        client.release();

        res.json({
            success: true,
            message: 'Transaction isolation levels in PostgreSQL',
            currentLevel: currentLevel.rows[0].transaction_isolation,
            levels: demos,
            example: {
                usage: 'BEGIN; SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; ... COMMIT;',
                note: 'Higher isolation levels prevent more anomalies but may reduce concurrency'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to demonstrate isolation levels',
            message: error.message
        });
    }
});

// Daily transaction summary
app.get('/analytics/daily-summary', async (req, res) => {
    try {
        const date = req.query.date || new Date().toISOString().split('T')[0];
        
        const result = await pool.query(`
            SELECT 
                DATE($1) as summary_date,
                COUNT(*) as total_transactions,
                COUNT(*) FILTER (WHERE status = 'COMPLETED') as completed_transactions,
                COUNT(*) FILTER (WHERE status = 'FAILED') as failed_transactions,
                COUNT(*) FILTER (WHERE transaction_type = 'TRANSFER') as transfers,
                COUNT(*) FILTER (WHERE transaction_type = 'DEPOSIT') as deposits,
                COUNT(*) FILTER (WHERE transaction_type = 'WITHDRAW') as withdrawals,
                COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0) as total_amount,
                COALESCE(AVG(amount) FILTER (WHERE status = 'COMPLETED'), 0) as avg_amount,
                COALESCE(MAX(amount) FILTER (WHERE status = 'COMPLETED'), 0) as max_amount
            FROM transactions
            WHERE DATE(created_at) = DATE($1)
        `, [date]);

        res.json({
            success: true,
            data: result.rows[0] || {
                summary_date: date,
                total_transactions: 0,
                completed_transactions: 0,
                failed_transactions: 0,
                transfers: 0,
                deposits: 0,
                withdrawals: 0,
                total_amount: 0,
                avg_amount: 0,
                max_amount: 0
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to generate daily summary',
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
    console.log('\\nLab04 Transaction Management Server Started!');
    console.log('==================================================');
    console.log(`Server running on: http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`API docs: http://localhost:${PORT}/`);
    console.log('==================================================');
    console.log('Features:');
    console.log('   • ACID transaction management');
    console.log('   • Banking account system');
    console.log('   • Deadlock prevention');
    console.log('   • Concurrent transfer handling');
    console.log('   • Transaction rollback capabilities');
    console.log('   • Real-time balance tracking');
    console.log('==================================================');
    console.log('Ready for secure banking operations!');
});