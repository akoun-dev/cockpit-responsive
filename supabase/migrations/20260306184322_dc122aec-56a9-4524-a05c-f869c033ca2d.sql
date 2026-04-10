
CREATE TABLE public.vendor_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher text NOT NULL,
  vendor_account text NOT NULL,
  vendor_name text,
  trans_date date,
  due_date date,
  amount numeric DEFAULT 0,
  currency_code text DEFAULT 'XOF',
  invoice_ref text,
  purchase_order_ref text,
  trans_type text,
  is_closed boolean DEFAULT false,
  description text,
  offset_voucher text,
  d365_data_area text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(voucher, vendor_account)
);

ALTER TABLE public.vendor_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.vendor_transactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.vendor_transactions FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.vendor_transactions FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.vendor_transactions FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

CREATE TRIGGER update_vendor_transactions_updated_at BEFORE UPDATE ON public.vendor_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
