CREATE TABLE public.screen_layouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  screen_id text NOT NULL,
  tab_id text NOT NULL DEFAULT 'default',
  item_order text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, screen_id, tab_id)
);

ALTER TABLE public.screen_layouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_layouts" ON public.screen_layouts
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "users_insert_own_layouts" ON public.screen_layouts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_update_own_layouts" ON public.screen_layouts
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());