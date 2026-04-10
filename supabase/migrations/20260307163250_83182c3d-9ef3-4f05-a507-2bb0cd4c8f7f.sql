CREATE TABLE public.user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  theme text NOT NULL DEFAULT 'auto',
  accent_color text NOT NULL DEFAULT 'blue',
  language text NOT NULL DEFAULT 'fr',
  notif_alertes_critiques boolean NOT NULL DEFAULT true,
  notif_approbations boolean NOT NULL DEFAULT true,
  notif_mises_a_jour boolean NOT NULL DEFAULT true,
  notif_newsletters boolean NOT NULL DEFAULT false,
  notif_email boolean NOT NULL DEFAULT true,
  notif_sms boolean NOT NULL DEFAULT true,
  notif_push boolean NOT NULL DEFAULT true,
  default_screen text NOT NULL DEFAULT 'accueil',
  date_format text NOT NULL DEFAULT 'DD/MM/YYYY',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own" ON public.user_preferences FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "users_insert_own" ON public.user_preferences FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "users_update_own" ON public.user_preferences FOR UPDATE USING (user_id = auth.uid());