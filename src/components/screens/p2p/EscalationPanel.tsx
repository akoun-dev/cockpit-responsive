import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Trash2, Users, History, Settings, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';

type EscalationRecipient = Tables<'p2p_escalation_recipients'>;
type Escalation = Tables<'p2p_escalations'>;

const LEVELS = ['N1', 'N2', 'N3'] as const;
const LEVEL_LABELS: Record<string, string> = { N1: 'Chef de service', N2: 'Directeur', N3: 'DG' };
const DEFAULT_DELAYS: Record<string, number> = { N1: 48, N2: 72, N3: 96 };

export function EscalationPanel() {
  const queryClient = useQueryClient();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newRecipient, setNewRecipient] = useState({ level: 'N1', name: '', phone: '', email: '', direction: '', role: '' });

  const { data: recipients = [] } = useQuery({
    queryKey: ['p2p_escalation_recipients'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('p2p_escalation_recipients')
        .select('*')
        .order('level');
      if (error) throw error;
      return data as EscalationRecipient[];
    },
  });

  const { data: escalations = [] } = useQuery({
    queryKey: ['p2p_escalations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('p2p_escalations')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Escalation[];
    },
  });

  async function addRecipient() {
    if (!newRecipient.name.trim()) return;
    const { error } = await supabase.from('p2p_escalation_recipients').insert({
      level: newRecipient.level,
      name: newRecipient.name.trim(),
      phone: newRecipient.phone.trim() || null,
      email: newRecipient.email.trim() || null,
      direction: newRecipient.direction.trim() || null,
      role: newRecipient.role.trim() || null,
    });
    if (error) { toast.error('Erreur'); return; }
    toast.success('Destinataire ajouté');
    setNewRecipient({ level: 'N1', name: '', phone: '', email: '', direction: '', role: '' });
    setAddDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ['p2p_escalation_recipients'] });
  }

  async function toggleActive(id: string, active: boolean) {
    await supabase.from('p2p_escalation_recipients').update({ active }).eq('id', id);
    queryClient.invalidateQueries({ queryKey: ['p2p_escalation_recipients'] });
  }

  async function deleteRecipient(id: string) {
    await supabase.from('p2p_escalation_recipients').delete().eq('id', id);
    toast.success('Destinataire supprimé');
    queryClient.invalidateQueries({ queryKey: ['p2p_escalation_recipients'] });
  }

  async function resolveEscalation(id: string) {
    await supabase.from('p2p_escalations').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', id);
    toast.success('Escalade résolue');
    queryClient.invalidateQueries({ queryKey: ['p2p_escalations'] });
  }

  const activeCount = escalations.filter((e) => e.status === 'active').length;
  const resolvedCount = escalations.filter((e) => e.status === 'resolved').length;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Total escalades</p>
          <p className="text-2xl font-bold">{escalations.length}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Actives</p>
          <p className="text-2xl font-bold text-destructive">{activeCount}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Résolues</p>
          <p className="text-2xl font-bold text-emerald-600">{resolvedCount}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Destinataires</p>
          <p className="text-2xl font-bold">{recipients.length}</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="rules">
        <TabsList>
          <TabsTrigger value="rules"><Settings className="h-4 w-4 mr-1" />Règles</TabsTrigger>
          <TabsTrigger value="recipients"><Users className="h-4 w-4 mr-1" />Destinataires</TabsTrigger>
          <TabsTrigger value="history"><History className="h-4 w-4 mr-1" />Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="rules">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {LEVELS.map(level => (
              <Card key={level}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Badge variant="outline">{level}</Badge>
                    {LEVEL_LABELS[level]}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground mb-2">Délai d'escalade</p>
                  <p className="text-2xl font-bold">{DEFAULT_DELAYS[level]}h</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {recipients.filter((r) => r.level === level && r.active).length} destinataire(s) actif(s)
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="recipients">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Destinataires des escalades</CardTitle>
                <Button size="sm" onClick={() => setAddDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" />Ajouter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Niveau</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Téléphone</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Actif</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recipients.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell><Badge variant="outline" className="text-xs">{r.level}</Badge></TableCell>
                      <TableCell className="text-xs font-medium">{r.name}</TableCell>
                      <TableCell className="text-xs">{r.phone ?? '—'}</TableCell>
                      <TableCell className="text-xs">{r.email ?? '—'}</TableCell>
                      <TableCell className="text-xs">{r.direction ?? '—'}</TableCell>
                      <TableCell className="text-xs">{r.role ?? '—'}</TableCell>
                      <TableCell>
                        <Switch checked={r.active} onCheckedChange={(v) => toggleActive(r.id, v)} />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => deleteRecipient(r.id)}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {recipients.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Aucun destinataire configuré</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Historique des escalades</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Niveau</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {escalations.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="text-xs">
                        {(() => { try { return format(new Date(e.created_at), 'dd/MM/yy HH:mm', { locale: fr }); } catch { return e.created_at; } })()}
                      </TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{e.level}</Badge></TableCell>
                      <TableCell className="text-xs max-w-[300px] truncate">{e.message ?? '—'}</TableCell>
                      <TableCell>
                        <Badge variant={e.status === 'active' ? 'destructive' : 'default'} className="text-xs">
                          {e.status === 'active' ? 'Active' : 'Résolue'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {e.status === 'active' && (
                          <Button variant="ghost" size="sm" onClick={() => resolveEscalation(e.id)}>
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {escalations.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">Aucune escalade enregistrée</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add recipient dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Ajouter un destinataire</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Niveau d'escalade</Label>
              <Select value={newRecipient.level} onValueChange={v => setNewRecipient(r => ({ ...r, level: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map(l => <SelectItem key={l} value={l}>{l} — {LEVEL_LABELS[l]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Nom *</Label>
              <Input value={newRecipient.name} onChange={e => setNewRecipient(r => ({ ...r, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Téléphone</Label><Input value={newRecipient.phone} onChange={e => setNewRecipient(r => ({ ...r, phone: e.target.value }))} placeholder="+225 XX XX XX XX" /></div>
              <div><Label>Email</Label><Input value={newRecipient.email} onChange={e => setNewRecipient(r => ({ ...r, email: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Direction</Label><Input value={newRecipient.direction} onChange={e => setNewRecipient(r => ({ ...r, direction: e.target.value }))} /></div>
              <div><Label>Rôle</Label><Input value={newRecipient.role} onChange={e => setNewRecipient(r => ({ ...r, role: e.target.value }))} /></div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Annuler</Button>
              <Button onClick={addRecipient} disabled={!newRecipient.name.trim()}>Créer</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
