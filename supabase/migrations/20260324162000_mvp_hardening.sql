-- MVP hardening migration:
-- - Make bootstrap inserts idempotent
-- - Improve signup trigger to persist selected charity metadata
-- - Add proof verification and storage management policies
-- - Add practical indexes for common dashboard/admin queries

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'winners_draw_user_match_unique'
  ) THEN
    ALTER TABLE public.winners
      ADD CONSTRAINT winners_draw_user_match_unique UNIQUE (draw_id, user_id, match_type);
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  meta_charity_id uuid;
  meta_charity_percentage integer;
BEGIN
  meta_charity_id := NULLIF(NEW.raw_user_meta_data->>'selected_charity_id', '')::uuid;
  meta_charity_percentage := COALESCE(NULLIF(NEW.raw_user_meta_data->>'charity_percentage', '')::integer, 10);

  INSERT INTO public.profiles (user_id, email, full_name, selected_charity_id, charity_percentage)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    meta_charity_id,
    GREATEST(10, LEAST(100, meta_charity_percentage))
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Allow admins to review and manage proof rows.
DROP POLICY IF EXISTS "Admins can view all proofs" ON public.winner_proofs;
CREATE POLICY "Admins can manage all proofs"
  ON public.winner_proofs
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Storage bucket bootstrap should be idempotent.
INSERT INTO storage.buckets (id, name, public)
VALUES ('winner-proofs', 'winner-proofs', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can upload proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own proofs storage" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all proofs storage" ON storage.objects;

CREATE POLICY "Users can upload own winner proofs"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'winner-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own winner proofs"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'winner-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update own winner proofs"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'winner-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own winner proofs"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'winner-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admins can manage all winner proofs"
  ON storage.objects
  FOR ALL
  USING (bucket_id = 'winner-proofs' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'winner-proofs' AND public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_scores_user_played_at_desc
  ON public.scores (user_id, played_at DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_subscriptions_status_user
  ON public.subscriptions (status, user_id);

CREATE INDEX IF NOT EXISTS idx_winners_draw_user
  ON public.winners (draw_id, user_id);

CREATE INDEX IF NOT EXISTS idx_winner_proofs_winner
  ON public.winner_proofs (winner_id);
