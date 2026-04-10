
-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Table: kpi_values
CREATE TABLE public.kpi_values (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  screen text NOT NULL CHECK (screen IN ('accueil','gouvernance','finance','operationnel','rh','risque','pta')),
  category text NOT NULL,
  kpi_code text NOT NULL,
  kpi_label text NOT NULL,
  value_num numeric,
  value_text text,
  unit text NOT NULL DEFAULT '',
  target_num numeric,
  target_text text,
  period_year integer NOT NULL,
  period_quarter integer CHECK (period_quarter BETWEEN 1 AND 4),
  period_month integer CHECK (period_month BETWEEN 1 AND 12),
  direction text,
  status text NOT NULL DEFAULT 'neutral' CHECK (status IN ('green','orange','red','neutral')),
  source text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id),
  notes text,
  UNIQUE (kpi_code, period_year, period_month, direction)
);

-- Table: kpi_alerts
CREATE TABLE public.kpi_alerts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  kpi_code text NOT NULL,
  kpi_label text NOT NULL,
  alert_type text NOT NULL CHECK (alert_type IN ('seuil_depasse','valeur_manquante','echeance_proche','tendance_negative')),
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  target_profile text NOT NULL CHECK (target_profile IN ('dg','pmo','ct','admin'))
);

-- Table: users_profiles
CREATE TABLE public.users_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('dg','pmo','ct','admin')),
  direction text,
  screens_access text[] NOT NULL DEFAULT ARRAY['accueil'::text],
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_kpi_screen_year ON public.kpi_values (screen, period_year);
CREATE INDEX idx_kpi_code ON public.kpi_values (kpi_code);
CREATE INDEX idx_kpi_direction ON public.kpi_values (direction);
CREATE INDEX idx_alerts_unread ON public.kpi_alerts (is_read, target_profile);

-- Enable RLS
ALTER TABLE public.kpi_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_profiles ENABLE ROW LEVEL SECURITY;

-- RLS: users_profiles - users can read/update their own profile
CREATE POLICY "profiles_select_own" ON public.users_profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "profiles_update_own" ON public.users_profiles FOR UPDATE USING (id = auth.uid());

-- Security definer function to check role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users_profiles WHERE id = _user_id
$$;

-- Security definer function to get screens access
CREATE OR REPLACE FUNCTION public.get_user_screens(_user_id uuid)
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT screens_access FROM public.users_profiles WHERE id = _user_id
$$;

-- RLS: kpi_values - read by screen access
CREATE POLICY "kpi_read_by_screen" ON public.kpi_values FOR SELECT
USING (screen = ANY (public.get_user_screens(auth.uid())));

-- RLS: kpi_values - write for pmo/admin only
CREATE POLICY "kpi_write_pmo_admin" ON public.kpi_values FOR INSERT
WITH CHECK (public.get_user_role(auth.uid()) IN ('pmo','admin'));

CREATE POLICY "kpi_update_pmo_admin" ON public.kpi_values FOR UPDATE
USING (public.get_user_role(auth.uid()) IN ('pmo','admin'));

CREATE POLICY "kpi_delete_pmo_admin" ON public.kpi_values FOR DELETE
USING (public.get_user_role(auth.uid()) IN ('pmo','admin'));

-- RLS: kpi_alerts - read own role alerts
CREATE POLICY "alerts_read_own" ON public.kpi_alerts FOR SELECT
USING (target_profile = public.get_user_role(auth.uid()));

-- RLS: kpi_alerts - update own alerts (mark as read)
CREATE POLICY "alerts_update_own" ON public.kpi_alerts FOR UPDATE
USING (target_profile = public.get_user_role(auth.uid()));

-- Trigger for kpi_values updated_at
CREATE TRIGGER update_kpi_values_updated_at
BEFORE UPDATE ON public.kpi_values
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users_profiles (id, full_name, email, role, screens_access)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    'ct',
    ARRAY['accueil']
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
