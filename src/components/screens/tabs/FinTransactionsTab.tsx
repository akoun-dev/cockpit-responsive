import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, TrendingDown, TrendingUp, Clock, CheckCircle2 } from 'lucide-react';

function formatAmount(v: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'decimal', maximumFractionDigits: 0 }).format(v);
}

export function FinTransactionsTab() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['vendor-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendor_transactions')
        .select('*')
        .order('trans_date', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return transactions.filter(t => {
      if (statusFilter === 'open' && t.is_closed) return false;
      if (statusFilter === 'closed' && !t.is_closed) return false;
      if (q && ![t.voucher, t.vendor_account, t.vendor_name, t.invoice_ref, t.purchase_order_ref, t.description]
        .some(f => f?.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [transactions, search, statusFilter]);

  // Stats
  const stats = useMemo(() => {
    const total = transactions.length;
    const open = transactions.filter(t => !t.is_closed).length;
    const closed = transactions.filter(t => t.is_closed).length;
    const totalAmount = transactions.reduce((s, t) => s + Math.abs(Number(t.amount || 0)), 0);
    const openAmount = transactions.filter(t => !t.is_closed).reduce((s, t) => s + Math.abs(Number(t.amount || 0)), 0);
    return { total, open, closed, totalAmount, openAmount };
  }, [transactions]);

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}</div>;
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Aucune transaction fournisseur. Lancez la synchronisation D365 → Finance depuis le bouton en haut.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <TrendingDown className="h-4 w-4" /> Total transactions
            </div>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Clock className="h-4 w-4" /> Ouvertes
            </div>
            <p className="text-2xl font-bold text-orange-600">{stats.open}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <CheckCircle2 className="h-4 w-4" /> Lettrées
            </div>
            <p className="text-2xl font-bold text-emerald-600">{stats.closed}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <TrendingUp className="h-4 w-4" /> Montant ouvert
            </div>
            <p className="text-lg font-bold">{formatAmount(stats.openAmount)} <span className="text-xs text-muted-foreground">FCFA</span></p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par pièce, fournisseur, facture, BC…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            <SelectItem value="open">Ouvertes</SelectItem>
            <SelectItem value="closed">Lettrées</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-muted-foreground">{filtered.length} transaction{filtered.length > 1 ? 's' : ''}</p>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-auto max-h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pièce</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>Facture</TableHead>
                  <TableHead>BC</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.slice(0, 200).map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">{t.voucher}</TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm truncate max-w-[180px]">{t.vendor_name || t.vendor_account}</p>
                        <p className="text-xs text-muted-foreground">{t.vendor_account}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">{t.trans_date ? new Date(t.trans_date).toLocaleDateString('fr-FR') : '—'}</TableCell>
                    <TableCell className="text-xs">{t.due_date ? new Date(t.due_date).toLocaleDateString('fr-FR') : '—'}</TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <span className={Number(t.amount) < 0 ? 'text-red-600' : ''}>
                        {formatAmount(Number(t.amount))}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-mono">{t.invoice_ref || '—'}</TableCell>
                    <TableCell className="text-xs font-mono">{t.purchase_order_ref || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={t.is_closed ? 'default' : 'outline'}
                        className={t.is_closed ? 'bg-emerald-500/15 text-emerald-700 border-emerald-200 text-xs' : 'text-xs'}>
                        {t.is_closed ? 'Lettré' : 'Ouvert'}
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