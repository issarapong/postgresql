-- Lab04: Transaction Management & Banking System Database Schema
-- PostgreSQL 18 Advanced Transaction Features

-- Create database
-- CREATE DATABASE lab04_transactions;
-- \c lab04_transactions;

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Drop existing tables if they exist (for reset purposes)
DROP TABLE IF EXISTS transaction_logs CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;

-- Accounts table with comprehensive banking features
CREATE TABLE accounts (
    account_id SERIAL PRIMARY KEY,
    account_number VARCHAR(20) UNIQUE NOT NULL,
    holder_name VARCHAR(100) NOT NULL,
    balance DECIMAL(15,2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
    account_type VARCHAR(20) DEFAULT 'SAVINGS' CHECK (account_type IN ('SAVINGS', 'CHECKING', 'BUSINESS', 'INVESTMENT')),
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'CLOSED')),
    daily_transfer_limit DECIMAL(15,2) DEFAULT 50000.00,
    overdraft_limit DECIMAL(15,2) DEFAULT 0.00,
    interest_rate DECIMAL(5,4) DEFAULT 0.0200, -- 2% annual interest
    last_interest_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    version INTEGER DEFAULT 1 -- For optimistic locking
);

-- Transactions table with detailed tracking
CREATE TABLE transactions (
    transaction_id SERIAL PRIMARY KEY,
    transaction_uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    from_account_id INTEGER REFERENCES accounts(account_id),
    to_account_id INTEGER REFERENCES accounts(account_id),
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('TRANSFER', 'DEPOSIT', 'WITHDRAW', 'INTEREST', 'FEE')),
    amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
    fee_amount DECIMAL(15,2) DEFAULT 0.00,
    exchange_rate DECIMAL(10,6) DEFAULT 1.000000,
    currency_code VARCHAR(3) DEFAULT 'USD',
    reference_number VARCHAR(50) UNIQUE,
    description TEXT,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'ROLLED_BACK', 'CANCELLED')),
    failure_reason TEXT,
    priority INTEGER DEFAULT 5 CHECK (priority BETWEEN 1 AND 10), -- 1=highest, 10=lowest
    scheduled_at TIMESTAMP,
    processing_started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) DEFAULT 'system',
    
    -- Constraints
    CONSTRAINT valid_transfer_accounts CHECK (
        (transaction_type != 'TRANSFER') OR (from_account_id != to_account_id)
    ),
    CONSTRAINT valid_account_assignment CHECK (
        (transaction_type = 'DEPOSIT' AND from_account_id IS NULL AND to_account_id IS NOT NULL) OR
        (transaction_type = 'WITHDRAW' AND from_account_id IS NOT NULL AND to_account_id IS NULL) OR
        (transaction_type = 'TRANSFER' AND from_account_id IS NOT NULL AND to_account_id IS NOT NULL) OR
        (transaction_type IN ('INTEREST', 'FEE'))
    )
);

-- Transaction logs for audit trail
CREATE TABLE transaction_logs (
    log_id SERIAL PRIMARY KEY,
    transaction_id INTEGER REFERENCES transactions(transaction_id),
    event_type VARCHAR(50) NOT NULL, -- CREATED, PROCESSING, COMPLETED, FAILED, ROLLED_BACK
    event_data JSONB,
    previous_status VARCHAR(20),
    new_status VARCHAR(20),
    error_message TEXT,
    performed_by VARCHAR(50) DEFAULT 'system',
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    client_ip VARCHAR(45),
    user_agent TEXT
);

-- Indexes for performance optimization
CREATE INDEX idx_accounts_number ON accounts(account_number);
CREATE INDEX idx_accounts_status ON accounts(status) WHERE status = 'ACTIVE';
CREATE INDEX idx_accounts_type ON accounts(account_type);
CREATE INDEX idx_accounts_balance ON accounts(balance);

CREATE INDEX idx_transactions_from_account ON transactions(from_account_id);
CREATE INDEX idx_transactions_to_account ON transactions(to_account_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_completed_at ON transactions(completed_at);
CREATE INDEX idx_transactions_reference ON transactions(reference_number);

-- Composite indexes for common queries
CREATE INDEX idx_transactions_account_date ON transactions(from_account_id, created_at) 
    WHERE status IN ('COMPLETED', 'PROCESSING');
CREATE INDEX idx_transactions_account_status ON transactions(to_account_id, status);

-- GIN index for JSONB data in logs
CREATE INDEX idx_transaction_logs_data ON transaction_logs USING GIN(event_data);
CREATE INDEX idx_transaction_logs_transaction ON transaction_logs(transaction_id);

-- Create trigger for updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_accounts_updated_at 
    BEFORE UPDATE ON accounts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate reference numbers
CREATE OR REPLACE FUNCTION generate_reference_number()
RETURNS TEXT AS $$
BEGIN
    RETURN 'TXN' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || 
           LPAD(nextval('transactions_transaction_id_seq')::TEXT, 8, '0');
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate reference numbers
CREATE OR REPLACE FUNCTION set_transaction_reference()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.reference_number IS NULL THEN
        NEW.reference_number = generate_reference_number();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_transaction_reference_trigger
    BEFORE INSERT ON transactions
    FOR EACH ROW EXECUTE FUNCTION set_transaction_reference();

-- Function to log transaction events
CREATE OR REPLACE FUNCTION log_transaction_event()
RETURNS TRIGGER AS $$
BEGIN
    -- Log status changes
    IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
        INSERT INTO transaction_logs (
            transaction_id, 
            event_type, 
            previous_status, 
            new_status,
            event_data
        ) VALUES (
            NEW.transaction_id,
            'STATUS_CHANGE',
            OLD.status,
            NEW.status,
            jsonb_build_object(
                'amount', NEW.amount,
                'transaction_type', NEW.transaction_type,
                'from_account_id', NEW.from_account_id,
                'to_account_id', NEW.to_account_id
            )
        );
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO transaction_logs (
            transaction_id, 
            event_type, 
            new_status,
            event_data
        ) VALUES (
            NEW.transaction_id,
            'CREATED',
            NEW.status,
            jsonb_build_object(
                'amount', NEW.amount,
                'transaction_type', NEW.transaction_type,
                'from_account_id', NEW.from_account_id,
                'to_account_id', NEW.to_account_id,
                'reference_number', NEW.reference_number
            )
        );
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER log_transaction_events
    AFTER INSERT OR UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION log_transaction_event();

-- Views for common queries

-- Active accounts with current balances
CREATE OR REPLACE VIEW active_accounts AS
SELECT 
    account_id,
    account_number,
    holder_name,
    balance,
    account_type,
    daily_transfer_limit,
    overdraft_limit,
    created_at,
    updated_at
FROM accounts 
WHERE status = 'ACTIVE';

-- Recent transactions view
CREATE OR REPLACE VIEW recent_transactions AS
SELECT 
    t.transaction_id,
    t.reference_number,
    t.transaction_type,
    t.amount,
    t.status,
    t.created_at,
    t.completed_at,
    from_acc.account_number as from_account,
    from_acc.holder_name as from_holder,
    to_acc.account_number as to_account,
    to_acc.holder_name as to_holder,
    t.description
FROM transactions t
LEFT JOIN accounts from_acc ON t.from_account_id = from_acc.account_id
LEFT JOIN accounts to_acc ON t.to_account_id = to_acc.account_id
WHERE t.created_at >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY t.created_at DESC;

-- Account summary view
CREATE OR REPLACE VIEW account_summary AS
SELECT 
    a.account_id,
    a.account_number,
    a.holder_name,
    a.balance,
    a.account_type,
    COUNT(t.transaction_id) as total_transactions,
    COUNT(t.transaction_id) FILTER (WHERE t.status = 'COMPLETED') as completed_transactions,
    COALESCE(SUM(t.amount) FILTER (WHERE t.status = 'COMPLETED' AND t.to_account_id = a.account_id), 0) as total_credits,
    COALESCE(SUM(t.amount) FILTER (WHERE t.status = 'COMPLETED' AND t.from_account_id = a.account_id), 0) as total_debits,
    MAX(t.created_at) as last_transaction_date
FROM accounts a
LEFT JOIN transactions t ON (t.from_account_id = a.account_id OR t.to_account_id = a.account_id)
WHERE a.status = 'ACTIVE'
GROUP BY a.account_id, a.account_number, a.holder_name, a.balance, a.account_type;

-- Insert sample data
INSERT INTO accounts (account_number, holder_name, balance, account_type, daily_transfer_limit) VALUES
('ACC20241201001', 'John Doe', 15000.00, 'CHECKING', 10000.00),
('ACC20241201002', 'Jane Smith', 25000.00, 'SAVINGS', 5000.00),
('ACC20241201003', 'Bob Johnson', 8500.50, 'CHECKING', 7500.00),
('ACC20241201004', 'Alice Brown', 50000.00, 'BUSINESS', 100000.00),
('ACC20241201005', 'Charlie Wilson', 1200.75, 'SAVINGS', 2000.00),
('ACC20241201006', 'Diana Davis', 30000.00, 'INVESTMENT', 25000.00),
('ACC20241201007', 'Eva Martinez', 5500.25, 'CHECKING', 5000.00),
('ACC20241201008', 'Frank Garcia', 75000.00, 'BUSINESS', 150000.00);

-- Insert sample transactions
INSERT INTO transactions (from_account_id, to_account_id, transaction_type, amount, description, status, completed_at) VALUES
(1, 2, 'TRANSFER', 500.00, 'Payment for services', 'COMPLETED', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(3, 1, 'TRANSFER', 1000.00, 'Loan repayment', 'COMPLETED', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(4, NULL, 'WITHDRAW', 2500.00, 'Business expense', 'COMPLETED', CURRENT_TIMESTAMP - INTERVAL '3 hours'),
(NULL, 5, 'DEPOSIT', 800.00, 'Salary deposit', 'COMPLETED', CURRENT_TIMESTAMP - INTERVAL '1 hour'),
(6, 7, 'TRANSFER', 1500.00, 'Investment return', 'COMPLETED', CURRENT_TIMESTAMP - INTERVAL '30 minutes');

-- Create stored procedures for common operations

-- Procedure for safe money transfer
CREATE OR REPLACE FUNCTION transfer_money(
    p_from_account_id INTEGER,
    p_to_account_id INTEGER,
    p_amount DECIMAL(15,2),
    p_description TEXT DEFAULT NULL
) RETURNS TABLE (
    success BOOLEAN,
    transaction_id INTEGER,
    message TEXT
) AS $$
DECLARE
    v_transaction_id INTEGER;
    v_from_balance DECIMAL(15,2);
    v_daily_limit DECIMAL(15,2);
    v_daily_total DECIMAL(15,2);
BEGIN
    -- Validate inputs
    IF p_from_account_id = p_to_account_id THEN
        RETURN QUERY SELECT FALSE, NULL::INTEGER, 'Cannot transfer to the same account'::TEXT;
        RETURN;
    END IF;
    
    IF p_amount <= 0 THEN
        RETURN QUERY SELECT FALSE, NULL::INTEGER, 'Amount must be positive'::TEXT;
        RETURN;
    END IF;
    
    -- Begin transaction with explicit locking
    BEGIN
        -- Lock accounts in consistent order to prevent deadlocks
        IF p_from_account_id < p_to_account_id THEN
            PERFORM * FROM accounts WHERE account_id = p_from_account_id FOR UPDATE;
            PERFORM * FROM accounts WHERE account_id = p_to_account_id FOR UPDATE;
        ELSE
            PERFORM * FROM accounts WHERE account_id = p_to_account_id FOR UPDATE;
            PERFORM * FROM accounts WHERE account_id = p_from_account_id FOR UPDATE;
        END IF;
        
        -- Check source account
        SELECT balance, daily_transfer_limit INTO v_from_balance, v_daily_limit
        FROM accounts 
        WHERE account_id = p_from_account_id AND status = 'ACTIVE';
        
        IF NOT FOUND THEN
            RETURN QUERY SELECT FALSE, NULL::INTEGER, 'Source account not found or inactive'::TEXT;
            RETURN;
        END IF;
        
        -- Check destination account
        IF NOT EXISTS (SELECT 1 FROM accounts WHERE account_id = p_to_account_id AND status = 'ACTIVE') THEN
            RETURN QUERY SELECT FALSE, NULL::INTEGER, 'Destination account not found or inactive'::TEXT;
            RETURN;
        END IF;
        
        -- Check sufficient balance
        IF v_from_balance < p_amount THEN
            RETURN QUERY SELECT FALSE, NULL::INTEGER, 'Insufficient balance'::TEXT;
            RETURN;
        END IF;
        
        -- Check daily transfer limit
        SELECT COALESCE(SUM(amount), 0) INTO v_daily_total
        FROM transactions
        WHERE from_account_id = p_from_account_id
          AND DATE(created_at) = CURRENT_DATE
          AND status IN ('COMPLETED', 'PROCESSING')
          AND transaction_type = 'TRANSFER';
        
        IF v_daily_total + p_amount > v_daily_limit THEN
            RETURN QUERY SELECT FALSE, NULL::INTEGER, 'Daily transfer limit exceeded'::TEXT;
            RETURN;
        END IF;
        
        -- Create transaction record
        INSERT INTO transactions (from_account_id, to_account_id, transaction_type, amount, description, status)
        VALUES (p_from_account_id, p_to_account_id, 'TRANSFER', p_amount, p_description, 'PROCESSING')
        RETURNING transaction_id INTO v_transaction_id;
        
        -- Update balances
        UPDATE accounts SET balance = balance - p_amount, version = version + 1
        WHERE account_id = p_from_account_id;
        
        UPDATE accounts SET balance = balance + p_amount, version = version + 1
        WHERE account_id = p_to_account_id;
        
        -- Complete transaction
        UPDATE transactions 
        SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP
        WHERE transaction_id = v_transaction_id;
        
        RETURN QUERY SELECT TRUE, v_transaction_id, 'Transfer completed successfully'::TEXT;
        
    EXCEPTION WHEN OTHERS THEN
        -- Update transaction status to failed
        IF v_transaction_id IS NOT NULL THEN
            UPDATE transactions 
            SET status = 'FAILED', failure_reason = SQLERRM
            WHERE transaction_id = v_transaction_id;
        END IF;
        
        RETURN QUERY SELECT FALSE, v_transaction_id, SQLERRM::TEXT;
    END;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate account statistics
CREATE OR REPLACE FUNCTION get_account_statistics(p_account_id INTEGER)
RETURNS TABLE (
    account_id INTEGER,
    account_number VARCHAR(20),
    current_balance DECIMAL(15,2),
    total_transactions BIGINT,
    total_credits DECIMAL(15,2),
    total_debits DECIMAL(15,2),
    avg_transaction_amount DECIMAL(15,2),
    largest_transaction DECIMAL(15,2),
    last_transaction_date TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        a.account_id,
        a.account_number,
        a.balance as current_balance,
        COUNT(t.transaction_id) as total_transactions,
        COALESCE(SUM(t.amount) FILTER (WHERE t.to_account_id = a.account_id AND t.status = 'COMPLETED'), 0) as total_credits,
        COALESCE(SUM(t.amount) FILTER (WHERE t.from_account_id = a.account_id AND t.status = 'COMPLETED'), 0) as total_debits,
        COALESCE(AVG(t.amount) FILTER (WHERE t.status = 'COMPLETED'), 0) as avg_transaction_amount,
        COALESCE(MAX(t.amount) FILTER (WHERE t.status = 'COMPLETED'), 0) as largest_transaction,
        MAX(t.created_at) as last_transaction_date
    FROM accounts a
    LEFT JOIN transactions t ON (t.from_account_id = a.account_id OR t.to_account_id = a.account_id)
    WHERE a.account_id = p_account_id
    GROUP BY a.account_id, a.account_number, a.balance;
END;
$$ LANGUAGE plpgsql;

-- Create sequence for batch processing
CREATE SEQUENCE IF NOT EXISTS batch_process_seq START 1;

COMMIT;