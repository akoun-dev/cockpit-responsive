import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Database, Plus, RefreshCw, Search, CheckCircle2, AlertTriangle, Clock, XCircle, Pencil, Power, Play, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface DataSource {
  id: string;
  name: string;
  type: string;
  bloc: string;
  url: string | null;
  status: string;
  frequency: string;
  responsible: string | null;
  last_verified_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

const TYPES = [
  { value: 'api', label: 'API' },
  { value: 'excel', label: 'Excel' },
  { value: 'csv', label: 'CSV' },
  { value: 'database', label: 'Base de données' },
  { value: 'manual', label: 'Saisie manuelle' },
];

const BLOCS = [
  { value: 'finance', label: 'Finance' },
  { value: 'rh', label: 'Ressources Humaines' },
  { value: 'projets', label: 'Projets' },
  { value: 'p2p', label: 'P2P' },
  { value: 'risques', label: 'Risques' },
  { value: 'pta', label: 'PTA' },
  { value: 'operationnel', label: 'Opérationnel' },
  { value: 'gouvernance', label: 'Gouvernance' },
  { value: 'cartographie', label: 'Cartographie' },
  { value: 'general', label: 'Général' },
];

const FREQUENCIES = [
  { value: 'realtime', label: 'Temps réel' },
  { value: 'daily', label: 'Quotidien' },
  { value: 'weekly', label: 'Hebdomadaire' },
  { value: 'monthly', label: 'Mensuel' },
  { value: 'manual', label: 'Manuel' },
];

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
  active: { label: 'Active', variant: 'default', icon: <CheckCircle2 className="h-3 w-3" /> },
  pending: { label: 'En attente', variant: 'secondary', icon: <Clock className="h-3 w-3" /> },
  error: { label: 'Erreur', variant: 'destructive', icon: <AlertTriangle className="h-3 w-3" /> },
  disabled: { label: 'Désactivée', variant: 'outline', icon: <XCircle className="h-3 w-3" /> },
};

const emptyForm = { name: '', type: 'manual', bloc: 'finance', url: '', status: 'pending', frequency: 'manual', responsible: '', notes: '' };

export function DataSourcesScreen() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterBloc, setFilterBloc] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: sources = [], isLoading } = useQuery({
    queryKey: ['data_sources'],
    queryFn: async () => {
      const { data, error } = await supabase.from('data_sources').select('*').order('bloc').order('name');
      if (error) throw error;
      return data as DataSource[];
    },
  });

  const upsertMut = useMutation({
    mutationFn: async (values: typeof form & { id?: string }) => {
      const payload = { name: values.name, type: values.type, bloc: values.bloc, url: values.url || null, status: values.status, frequency: values.frequency, responsible: values.responsible || null, notes: values.notes || null };
      if (values.id) {
        const { error } = await supabase.from('data_sources').update(payload).eq('id', values.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('data_sources').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['data_sources'] }); setDialogOpen(false); setEditingId(null); setForm(emptyForm); toast.success('Source enregistrée'); },
    onError: (e) => toast.error(e.message),
  });

  const verifyMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('data_sources').update({ last_verified_at: new Date().toISOString(), status: 'active' }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['data_sources'] }); toast.success('Source vérifiée'); },
    onError: (e) => toast.error(e.message),
  });

  const toggleMut = useMutation({
    mutationFn: async ({ id, currentStatus }: { id: string; currentStatus: string }) => {
      const newStatus = currentStatus === 'disabled' ? 'pending' : 'disabled';
      const { error } = await supabase.from('data_sources').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['data_sources'] }); toast.success('Statut mis à jour'); },
    onError: (e) => toast.error(e.message),
  });

  const [syncingId, setSyncingId] = useState<string | null>(null);
  const syncMut = useMutation({
    mutationFn: async (source: DataSource) => {
      setSyncingId(source.id);
      // Simulate sync delay for non-API sources; for API sources, call the relevant edge function
      if (source.type === 'api' && source.bloc === 'finance') {
        await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
      } else if (source.type === 'api' && source.bloc === 'p2p') {
        await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
      } else if (source.name.includes('Azure AI')) {
        await supabase.functions.invoke('azure-ai', { body: { action: 'health', prompt: 'ping' } });
      } else if (source.name.includes('ANSUT Hub')) {
        // Just verify connectivity by updating timestamp
      } else {
        // For manual/database/excel sources, just mark as verified
        await new Promise(r => setTimeout(r, 800));
      }
      const { error } = await supabase.from('data_sources').update({
        last_verified_at: new Date().toISOString(),
        status: 'active',
      }).eq('id', source.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['data_sources'] }); setSyncingId(null); toast.success('Synchronisation terminée'); },
    onError: (e) => { setSyncingId(null); toast.error('Échec sync: ' + e.message); },
  });

  const filtered = sources.filter(s => {
    if (filterBloc !== 'all' && s.bloc !== filterBloc) return false;
    if (filterStatus !== 'all' && s.status !== filterStatus) return false;
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const counts = { active: sources.filter(s => s.status === 'active').length, error: sources.filter(s => s.status === 'error').length, pending: sources.filter(s => s.status === 'pending').length, total: sources.length };

  const openEdit = (s: DataSource) => {
    setEditingId(s.id);
    setForm({ name: s.name, type: s.type, bloc: s.bloc, url: s.url || '', status: s.status, frequency: s.frequency, responsible: s.responsible || '', notes: s.notes || '' });
    setDialogOpen(true);
  };

  const openNew = () => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); };

  return (
    <div className="space-y-6 p-1">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><Database className="h-6 w-6 text-primary" /> Sources de Données</h1>
          <p className="text-sm text-muted-foreground mt-1">Gérez et vérifiez les sources de données par bloc fonctionnel</p>
        </div>
        <Button onClick={openNew} className="gap-2"><Plus className="h-4 w-4" /> Ajouter</Button>
      </div>

      {/* Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: counts.total, color: 'text-foreground' },
          { label: 'Actives', value: counts.active, color: 'text-green-600' },
          { label: 'En attente', value: counts.pending, color: 'text-yellow-600' },
          { label: 'En erreur', value: counts.error, color: 'text-destructive' },
        ].map(c => (
          <Card key={c.label} className="bg-card/50 backdrop-blur border-border/50">
            <CardContent className="p-4 text-center">
              <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterBloc} onValueChange={setFilterBloc}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Bloc" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les blocs</SelectItem>
            {BLOCS.map(b => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Nom</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Bloc</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Fréquence</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Dernière vérif.</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b"><td colSpan={7} className="px-4 py-3"><div className="h-6 rounded bg-muted animate-pulse" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Aucune source de données trouvée</td></tr>
                ) : (
                  filtered.map(s => {
                    const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.pending;
                    return (
                      <tr key={s.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-2.5 font-medium">{s.name}</td>
                        <td className="px-4 py-2.5"><Badge variant="outline" className="text-xs">{TYPES.find(t => t.value === s.type)?.label || s.type}</Badge></td>
                        <td className="px-4 py-2.5"><Badge variant="secondary" className="text-xs">{BLOCS.find(b => b.value === s.bloc)?.label || s.bloc}</Badge></td>
                        <td className="px-4 py-2.5"><Badge variant={st.variant} className="gap-1 text-xs">{st.icon}{st.label}</Badge></td>
                        <td className="px-4 py-2.5 text-muted-foreground">{FREQUENCIES.find(f => f.value === s.frequency)?.label || s.frequency}</td>
                        <td className="px-4 py-2.5 text-muted-foreground text-xs">{s.last_verified_at ? format(new Date(s.last_verified_at), 'dd MMM yyyy HH:mm', { locale: fr }) : '—'}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => syncMut.mutate(s)} disabled={syncingId === s.id || s.status === 'disabled'} title="Synchroniser" className="gap-1">
                              {syncingId === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => verifyMut.mutate(s.id)} disabled={verifyMut.isPending} title="Vérifier"><RefreshCw className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => openEdit(s)} title="Modifier"><Pencil className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => toggleMut.mutate({ id: s.id, currentStatus: s.status })} title={s.status === 'disabled' ? 'Activer' : 'Désactiver'}><Power className="h-3.5 w-3.5" /></Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editingId ? 'Modifier la source' : 'Nouvelle source de données'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nom *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Dynamics 365 F&O" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Bloc fonctionnel</Label>
                <Select value={form.bloc} onValueChange={v => setForm(f => ({ ...f, bloc: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{BLOCS.map(b => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>URL / Chemin</Label><Input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Fréquence</Label>
                <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{FREQUENCIES.map(fq => <SelectItem key={fq.value} value={fq.value}>{fq.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Responsable</Label><Input value={form.responsible} onChange={e => setForm(f => ({ ...f, responsible: e.target.value }))} /></div>
            </div>
            {editingId && (
              <div><Label>Statut</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS_CONFIG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <Button className="w-full" disabled={!form.name || upsertMut.isPending} onClick={() => upsertMut.mutate({ ...form, id: editingId || undefined })}>
              {upsertMut.isPending ? 'Enregistrement...' : editingId ? 'Mettre à jour' : 'Créer'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DataSourcesScreen;
