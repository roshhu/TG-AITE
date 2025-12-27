-- Add new columns to volunteers table
ALTER TABLE volunteers
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS dob date,
ADD COLUMN IF NOT EXISTS age integer,
ADD COLUMN IF NOT EXISTS experience text,
ADD COLUMN IF NOT EXISTS state text,
ADD COLUMN IF NOT EXISTS possibility text,
ADD COLUMN IF NOT EXISTS option_1 text,
ADD COLUMN IF NOT EXISTS option_2 text;

-- Create error log table for imports
CREATE TABLE IF NOT EXISTS import_logs (
    log_id bigint generated always as identity primary key,
    record_data jsonb,
    error_message text,
    created_at timestamptz default now()
);
