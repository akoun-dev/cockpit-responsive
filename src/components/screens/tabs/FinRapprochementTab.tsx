import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, LinkIcon, AlertTriangle, CheckCircle2 } from 'lucide-react';

function formatAmount(v: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'decimal', maximumFractionDigits: 0 }).format(v);
}

interface ReconRow {
  bcRef: string;
  invoiceRef: string | null;
  paymentVoucher: string | null;
  vendorName: string;
  invoiceAmount: number;
  paymentAmount: number;
  gap: number;
  status: 'matched' | 'partial' | 'unmatched';
}

export function FinRapprochementTab() {
  const [search, setSearch] = useState('');

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['vendor-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendor_transactions')
        .select('*')
        .order('trans_date', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const reconRows = useMemo<ReconRow[]>(() => {
    const invoices = transactions.filter(t => t.trans_type === 'Invoice');
    const payments = transactions.filter(t => t.trans_type === 'Payment');

    // Group invoices by purchase_order_ref
    const bcMap = new Map<string, typeof invoices>();
    for (const inv of invoices) {
      const bc = inv.purchase_order_ref || `SANS-BC-${inv.voucher}`;
      if (!bcMap.has(bc)) bcMap.set(bc, []);
      bcMap.get(bc)!.push(inv);
    }

    // Match payments to invoices by invoice_ref
    const paymentByInvoice = new Map<string, typeof payments>();
    for (const pay of payments) {
      const ref = pay.invoice_ref || '';
      if (ref) {
        if (!paymentByInvoice.has(ref)) paymentByInvoice.set(ref, []);
        paymentByInvoice.get(ref)!.push(pay);
      }
    }

    const rows: ReconRow[] = [];

    for (const [bcRef, invs] of bcMap.entries()) {
      const invoiceAmount = invs.reduce((s, i) => s + Math.abs(Number(i.amount || 0)), 0);
      const invoiceRefs = invs.map(i => i.invoice_ref).filter(Boolean);

      // Find matching payments
      let paymentAmount = 0;
      const payVouchers: string[] = [];
      for (const ref of invoiceRefs) {
        const matched = paymentByInvoice.get(ref!) ?? [];
        paymentAmount += matched.reduce((s, p) => s + Math.abs(Number(p.amount || 0)), 0);
        payVouchers.push(...matched.map(p => p.voucher));
      }

      const gap = Math.round((invoiceAmount - paymentAmount) * 100) / 100;
      let status: ReconRow['status'] = 'unmatched';
      if (paymentAmount > 0 && Math.abs(gap) < 1) status = 'matched';
      else if (paymentAmount > 0) status = 'partial';

      rows.push({
        bcRef,
        invoiceRef: invoiceRefs.join(', ') || null,
        paymentVoucher: payVouchers.length > 0 ? payVouchers.slice(0, 3).join(', ') : null,
        vendorName: invs[0]?.vendor_name || invs[0]?.vendor_account || 'Inconnu',
        invoiceAmount,
        paymentAmount,
        gap,
        status,
      });
    }

    // Add unmatched payments (no invoice_ref)
    const unmatchedPayments = payments.filter(p => !p.invoice_ref);
    for (const pay of unmatchedPayments) {
      rows.push({
        bcRef: '—',
        invoiceRef: null,
        paymentVoucher: pay.voucher,
        vendorName: pay.vendor_name || pay.vendor_account || 'Inconnu',
        invoiceAmount: 0,
        paymentAmount: Math.abs(Number(pay.amount || 0)),
        gap: -Math.abs(Number(pay.amount || 0)),
        status: 'unmatched',
      });
    }

    return rows;
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return reconRows;
    return reconRows.filter(r =>
      [r.bcRef, r.invoiceRef, r.paymentVoucher, r.vendorName].some(f => f?.toLowerCase().includes(q))
    );
  }, [reconRows, search]);

  const stats = useMemo(() => {
    const matched = reconRows.filter(r => r.status === 'matched').length;
    const partial = reconRows.filter(r => r.status === 'partial').length;
    const unmatched = reconRows.filter(r => r.status === 'unmatched').length;
    const totalGap = reconRows.reduce((s, r) => s + Math.abs(r.gap), 0);
    return { matched, partial, unmatched, total: reconRows.length, totalGap };
  }, [reconRows]);

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}</div>;
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Aucune transaction disponible. Synchronisez les données Finance D365 d'abord.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Rapprochés
            </div>
            <p className="text-2xl font-bold text-emerald-600">{stats.matched}</p>
            <p className="text-xs text-muted-foreground">{stats.total > 0 ? Math.round((stats.matched / stats.total) * 100) : 0}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> Partiels
            </div>
            <p className="text-2xl font-bold text-amber-600">{stats.partial}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <LinkIcon className="h-4 w-4 text-red-600" /> Non rapprochés
            </div>
            <p className="text-2xl font-bold text-red-600">{stats.unmatched}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              Écart total
            </div>
            <p className="text-lg font-bold">{formatAmount(stats.totalGap)} <span className="text-xs text-muted-foreground">FCFA</span></p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher par BC, facture, fournisseur…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <p className="text-xs text-muted-foreground">{filtered.length} ligne{filtered.length > 1 ? 's' : ''} de rapprochement</p>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-auto max-h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bon de commande</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Facture(s)</TableHead>
                  <TableHead>Paiement(s)</TableHead>
                  <TableHead className="text-right">Montant facturé</TableHead>
                  <TableHead className="text-right">Montant payé</TableHead>
                  <TableHead className="text-right">Écart</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.slice(0, 200).map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-xs">{r.bcRef.startsWith('SANS-BC') ? '—' : r.bcRef}</TableCell>
                    <TableCell className="text-sm truncate max-w-[160px]">{r.vendorName}</TableCell>
                    <TableCell className="text-xs font-mono">{r.invoiceRef || '—'}</TableCell>
                    <TableCell className="text-xs font-mono">{r.paymentVoucher || '—'}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatAmount(r.invoiceAmount)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatAmount(r.paymentAmount)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <span className={Math.abs(r.gap) > 0 ? 'text-red-600' : 'text-emerald-600'}>
                        {formatAmount(r.gap)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          r.status === 'matched'
                            ? 'bg-emerald-500/15 text-emerald-700 border-emerald-200 text-xs'
                            : r.status === 'partial'
                            ? 'bg-amber-500/15 text-amber-700 border-amber-200 text-xs'
                            : 'bg-red-500/15 text-red-700 border-red-200 text-xs'
                        }
                      >
                        {r.status === 'matched' ? 'Rapproché' : r.status === 'partial' ? 'Partiel' : 'Non rapproché'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {filtered.length > 200 && (
            <p className="text-xs text-muted-foreground text-center py-2">Affichage limité à 200 lignes sur {filtered.length}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
