-- Keep one unresolved or successful publish attempt per suggestion.
-- Failed attempts have publish_error set and may be retried; in-flight and
-- successful attempts keep publish_error NULL and block duplicate sends.
CREATE UNIQUE INDEX IF NOT EXISTS uq_published_replies_open_suggestion
  ON public.published_replies (ai_suggestion_id)
  WHERE ai_suggestion_id IS NOT NULL AND publish_error IS NULL;

COMMENT ON TABLE public.published_replies IS
  'Audit trail of approved reply publish attempts and their outcomes.';
