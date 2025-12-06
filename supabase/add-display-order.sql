-- Add missing display_order column to admin_models table
-- Run this in Supabase SQL Editor

ALTER TABLE admin_models 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Update existing rows to have sequential display_order
UPDATE admin_models 
SET display_order = 0 
WHERE display_order IS NULL;
