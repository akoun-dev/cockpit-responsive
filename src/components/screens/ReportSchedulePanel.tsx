import { useState, useEffect } from 'react';
import { Plus, Trash2, Play, Pause, Calendar, FileText, Table, Presentation } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { NAV_ITEMS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface ReportSchedule {
  id: string;
  name: string;
  frequency: string;
  screens: string[];
  format: string;
  recipients: string[];
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
}

const FREQ_LABELS: Record<string, string> = {
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
};

const FORMAT_ICONS: Record<string, React.ReactNode> = {
  pdf: <FileText className="h-4 w-4" />,
  excel: <Table className="h-4 w-4" />,
  pptx: <Presentation className="h-4 w-4" />,
};

export function ReportSchedulePanel() {
  const user = useAppStore((s) => s.user);
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSchedules = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('report_schedules')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setSchedules(data as unknown as ReportSchedule[]);
    setLoading(false);
  };

  useEffect(() => { fetchSchedules(); }, []);

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from('report_schedules').update({ is_active: !current }).eq('id', id);
    setSchedules((prev) => prev.map((s) => s.id === id ? { ...s, is_active: !current } : s));
    toast.success(!current ? 'Rapport activé' : 'Rapport désactivé');
  };

  const deleteSchedule = async (id: string) => {
    await supabase.from('report_schedules').delete().eq('id', id);
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    toast.success('Rapport supprimé');
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Rapports automatisés</CardTitle>
        <NewScheduleDialog userId={user?.id} onCreated={fetchSchedules} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground py-4">Chargement...</p>
        ) : schedules.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            Aucun rapport programmé. Créez-en un pour recevoir des rapports automatiques.
          </p>
        ) : (
          <div className="space-y-3">
            {schedules.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{s.name}</p>
                    <Badge variant={s.is_active ? 'default' : 'secondary'} className="text-xs">
                      {s.is_active ? 'Actif' : 'Inactif'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {FREQ_LABELS[s.frequency] || s.frequency}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      {FORMAT_ICONS[s.format]}
                      {s.format.toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {s.screens.length} module{s.screens.length > 1 ? 's' : ''}
                    </span>
                    {s.recipients.length > 0 && (
                      <span className="text-xs text-muted-foreground">
                        → {s.recipients.length} destinataire{s.recipients.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Switch
                    checked={s.is_active}
                    onCheckedChange={() => toggleActive(s.id, s.is_active)}
                  />
                  <Button variant="ghost" size="icon" onClick={() => deleteSchedule(s.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function NewScheduleDialog({ userId, onCreated }: { userId?: string; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState('weekly');
  const [format, setFormat] = useState('pdf');
  const [selectedScreens, setSelectedScreens] = useState<string[]>(['accueil']);
  const [recipients, setRecipients] = useState('');
  const [saving, setSaving] = useState(false);

  const availableScreens = NAV_ITEMS.filter((n) =>
    ['accueil', 'gouvernance', 'finance', 'operationnel', 'rh', 'risque', 'pta', 'projets'].includes(n.id)
  );

  const toggleScreen = (id: string) => {
    setSelectedScreens((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    if (!userId || !name.trim()) return;
    setSaving(true);
    const recipientList = recipients
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);

    const { error } = await supabase.from('report_schedules').insert({
      user_id: userId,
      name: name.trim(),
      frequency,
      format,
      screens: selectedScreens,
      recipients: recipientList,
    });

    setSaving(false);
    if (error) {
      toast.error('Erreur: ' + error.message);
      return;
    }
    toast.success('Rapport programmé créé');
    setName('');
    setRecipients('');
    setSelectedScreens(['accueil']);
    onCreated();
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Nouveau
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nouveau rapport automatisé</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs">Nom du rapport</Label>
            <Input
              placeholder="Rapport hebdomadaire DG"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Fréquence</Label>
              <Select value={frequency} onValueChange={setFrequency}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Quotidien</SelectItem>
                  <SelectItem value="weekly">Hebdomadaire</SelectItem>
                  <SelectItem value="monthly">Mensuel</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="pptx">PowerPoint</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs">Modules à inclure</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {availableScreens.map((s) => (
                <Badge
                  key={s.id}
                  variant={selectedScreens.includes(s.id) ? 'default' : 'outline'}
                  className="cursor-pointer text-xs"
                  onClick={() => toggleScreen(s.id)}
                >
                  {s.label}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-xs">Destinataires (emails séparés par des virgules)</Label>
            <Input
              placeholder="dg@ansut.ci, pmo@ansut.ci"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="sm">Annuler</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button size="sm" onClick={handleCreate} disabled={!name.trim() || saving}>
              {saving ? 'Création...' : 'Créer'}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
