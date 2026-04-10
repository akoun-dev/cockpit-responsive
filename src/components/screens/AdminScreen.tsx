import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AdminDataManager } from './admin/AdminDataManager';
import { DIRECTIONS, NAV_ITEMS } from '@/lib/constants';
import type { ScreenId } from '@/types';
import { KpiCoverageTab } from './admin/KpiCoverageTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Save, UserPlus, KeyRound, Database, BarChart3 } from 'lucide-react';
import { DataImport } from './DataImport';
import { SyncStatusPanel } from './dashboard/SyncStatusPanel';

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  direction: string | null;
  screens_access: string[];
}

const ROLES = ['dg', 'pmo', 'ct', 'admin'] as const;
const ASSIGNABLE_SCREENS = NAV_ITEMS.filter((n) => n.id !== 'admin');

export function AdminScreen() {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [edited, setEdited] = useState<Record<string, Partial<ProfileRow>>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    full_name: '', email: '', password: '', role: 'ct' as string,
    direction: '' as string, screens_access: ['accueil'] as string[],
  });

  const [resetOpen, setResetOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<{ id: string; name: string } | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const fetchProfiles = async () => {
    const { data } = await supabase
      .from('users_profiles')
      .select('id, full_name, email, role, direction, screens_access')
      .order('full_name');
    if (data) setProfiles(data);
    setLoading(false);
  };

  useEffect(() => { fetchProfiles(); }, []);

  const getEdited = (id: string): ProfileRow => {
    const base = profiles.find((p) => p.id === id)!;
    return { ...base, ...edited[id] };
  };

  const patch = (id: string, partial: Partial<ProfileRow>) => {
    setEdited((prev) => ({ ...prev, [id]: { ...prev[id], ...partial } }));
  };

  const save = async (id: string) => {
    const row = getEdited(id);
    setSaving(id);
    const { error } = await supabase
      .from('users_profiles')
      .update({ role: row.role, direction: row.direction, screens_access: row.screens_access })
      .eq('id', id);
    setSaving(null);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`${row.full_name} mis à jour.`);
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...edited[id] } : p)));
      setEdited((prev) => { const next = { ...prev }; delete next[id]; return next; });
    }
  };

  const toggleScreen = (id: string, screenId: ScreenId) => {
    const current = getEdited(id).screens_access;
    const next = current.includes(screenId)
      ? current.filter((s) => s !== screenId)
      : [...current, screenId];
    patch(id, { screens_access: next });
  };

  const toggleNewScreen = (screenId: string) => {
    setNewUser((prev) => ({
      ...prev,
      screens_access: prev.screens_access.includes(screenId)
        ? prev.screens_access.filter((s) => s !== screenId)
        : [...prev.screens_access, screenId],
    }));
  };

  const handleCreate = async () => {
    if (!newUser.full_name || !newUser.email || !newUser.password) {
      toast.error('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    setCreating(true);
    const { data, error } = await supabase.functions.invoke('manage-users', {
      body: {
        action: 'create',
        email: newUser.email,
        password: newUser.password,
        full_name: newUser.full_name,
        role: newUser.role,
        direction: newUser.direction || null,
        screens_access: newUser.screens_access,
      },
    });
    setCreating(false);

    if (error || data?.error) {
      toast.error(data?.error || error?.message);
    } else {
      toast.success(`${newUser.full_name} a été ajouté.`);
      setCreateOpen(false);
      setNewUser({ full_name: '', email: '', password: '', role: 'ct', direction: '', screens_access: ['accueil'] });
      fetchProfiles();
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || !resetPassword) return;
    setResetting(true);
    const { data, error } = await supabase.functions.invoke('manage-users', {
      body: { action: 'reset-password', user_id: resetTarget.id, password: resetPassword },
    });
    setResetting(false);

    if (error || data?.error) {
      toast.error(data?.error || error?.message);
    } else {
      toast.success(`Mot de passe de ${resetTarget.name} mis à jour.`);
      setResetOpen(false);
      setResetPassword('');
      setResetTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Administration</h1>
        <p className="text-sm text-muted-foreground">Gestion des utilisateurs, données de référence et imports.</p>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="data" className="gap-1.5">
            <Database className="h-3.5 w-3.5" /> Données
          </TabsTrigger>
          <TabsTrigger value="import">Import de données</TabsTrigger>
          <TabsTrigger value="sync">Syncs D365</TabsTrigger>
          <TabsTrigger value="kpi-coverage" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Couverture KPIs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <div className="mb-4 flex justify-end">
            <Button onClick={() => setCreateOpen(true)}>
              <UserPlus className="h-4 w-4 mr-2" /> Nouvel utilisateur
            </Button>
          </div>

          <div className="rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-32">Rôle</TableHead>
                  <TableHead className="w-36">Direction</TableHead>
                  <TableHead>Écrans accessibles</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((profile) => {
                  const row = getEdited(profile.id);
                  const isDirty = !!edited[profile.id];
                  return (
                    <TableRow key={profile.id}>
                      <TableCell className="font-medium">{profile.full_name}</TableCell>
                      <TableCell className="text-muted-foreground">{profile.email}</TableCell>
                      <TableCell>
                        <Select value={row.role} onValueChange={(v) => patch(profile.id, { role: v })}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ROLES.map((r) => <SelectItem key={r} value={r}>{r.toUpperCase()}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Select value={row.direction ?? '__none__'} onValueChange={(v) => patch(profile.id, { direction: v === '__none__' ? null : v })}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">—</SelectItem>
                            {DIRECTIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          {ASSIGNABLE_SCREENS.map((nav) => (
                            <label key={nav.id} className="flex items-center gap-1 text-xs cursor-pointer">
                              <Checkbox checked={row.screens_access.includes(nav.id)} onCheckedChange={() => toggleScreen(profile.id, nav.id)} />
                              {nav.label}
                            </label>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" disabled={!isDirty || saving === profile.id} onClick={() => save(profile.id)} title="Sauvegarder">
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => { setResetTarget({ id: profile.id, name: profile.full_name }); setResetOpen(true); }} title="Réinitialiser le mot de passe">
                            <KeyRound className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="data"><AdminDataManager /></TabsContent>
        <TabsContent value="import"><DataImport /></TabsContent>
        <TabsContent value="sync"><SyncStatusPanel /></TabsContent>
        <TabsContent value="kpi-coverage"><KpiCoverageTab /></TabsContent>
      </Tabs>

      {/* Create user dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouvel utilisateur</DialogTitle>
            <DialogDescription>Créer un nouveau compte utilisateur.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nom complet *</Label>
              <Input value={newUser.full_name} onChange={(e) => setNewUser((p) => ({ ...p, full_name: e.target.value }))} placeholder="Prénom Nom" />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input type="email" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} placeholder="email@example.com" />
            </div>
            <div className="space-y-2">
              <Label>Mot de passe *</Label>
              <Input type="password" value={newUser.password} onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))} placeholder="Min. 6 caractères" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Rôle</Label>
                <Select value={newUser.role} onValueChange={(v) => setNewUser((p) => ({ ...p, role: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => <SelectItem key={r} value={r}>{r.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Direction</Label>
                <Select value={newUser.direction || '__none__'} onValueChange={(v) => setNewUser((p) => ({ ...p, direction: v === '__none__' ? '' : v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">—</SelectItem>
                    {DIRECTIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Écrans accessibles</Label>
              <div className="flex flex-wrap gap-2 rounded-md border p-3">
                {ASSIGNABLE_SCREENS.map((nav) => (
                  <label key={nav.id} className="flex items-center gap-1 text-xs cursor-pointer">
                    <Checkbox checked={newUser.screens_access.includes(nav.id)} onCheckedChange={() => toggleNewScreen(nav.id)} />
                    {nav.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Annuler</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? 'Création...' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password dialog */}
      <Dialog open={resetOpen} onOpenChange={(open) => { setResetOpen(open); if (!open) { setResetPassword(''); setResetTarget(null); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Réinitialiser le mot de passe</DialogTitle>
            <DialogDescription>{resetTarget?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Nouveau mot de passe</Label>
            <Input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="Min. 6 caractères" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Annuler</Button>
            <Button onClick={handleResetPassword} disabled={resetting || !resetPassword}>
              {resetting ? 'En cours...' : 'Réinitialiser'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
