-- published_replies is an audit table and has no updated_at column.
-- The generic handle_updated_at() trigger therefore causes every audit-row
-- update to fail with: record "new" has no field "updated_at".
DROP TRIGGER IF EXISTS trg_published_replies_updated_at
  ON public.published_replies;
