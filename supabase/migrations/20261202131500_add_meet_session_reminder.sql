-- ==============================================================================
-- Add reminder tracking column to meet_sessions (additive, production-safe)
-- ==============================================================================

ALTER TABLE public.meet_sessions
  ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_meet_sessions_pending_reminder
  ON public.meet_sessions (scheduled_at)
  WHERE status = 'scheduled' AND reminder_sent_at IS NULL;
