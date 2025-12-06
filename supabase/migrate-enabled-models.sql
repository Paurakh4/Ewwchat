-- Migrate existing enabled models to available_models table
-- Run this after creating the available_models table

INSERT INTO available_models (
    model_id,
    name,
    description,
    context_length,
    pricing_prompt,
    pricing_completion,
    display_order,
    created_at,
    updated_at
)
SELECT
    model_id,
    name,
    description,
    context_length,
    pricing_prompt,
    pricing_completion,
    COALESCE(display_order, 0),
    created_at,
    updated_at
FROM admin_models
WHERE is_enabled = true
ON CONFLICT (model_id) DO NOTHING;