import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { DIRECTIONS } from '@/lib/constants';

interface Programme { id: string; code: string; name: string; }

interface ProjectFormData {
  id?: string;
  code: string;
  name: string;
  description: string;
  direction: string;
  status: string;
  risk_level: string;
  priority: string;
  budget: string;
  start_date: string;
  end_date: string;
  manager: string;
  programme_id: string;
}

const EMPTY: ProjectFormData = {
  code: '', name: '', description: '', direction: '', status: 'planifie',
  risk_level: 'low', priority: 'medium', budget: '', start_date: '', end_date: '', manager: '', programme_id: '',
};

export function ProjectFormDialog({
  open, onOpenChange, programmes, editData, onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  programmes: Programme[];
  editData?: ProjectFormData | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ProjectFormData>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(editData ?? EMPTY); }, [editData, open]);

  const set = (k: keyof ProjectFormData, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Le nom est requis'); return; }
    setSaving(true);
    const payload = {
      code: form.code || null,
      name: form.name,
      description: form.description || null,
      direction: form.direction || null,
      status: form.status,
      risk_level: form.risk_level,
      priority: form.priority,
      budget: form.budget ? Number(form.budget) : 0,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      manager: form.manager || null,
      programme_id: form.programme_id || null,
    };

    let err;
    if (form.id) {
      const { error } = await supabase.from('projects').update(payload).eq('id', form.id);
      err = error;
    } else {
      const { error } = await supabase.from('projects').insert(payload);
      err = error;
    }

    setSaving(false);
    if (err) { toast.error(err.message); return; }
    toast.success(form.id ? 'Projet mis à jour' : 'Projet créé');
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form.id ? 'Modifier le projet' : 'Nouveau projet'}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Code</Label><Input value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="AU.1.3.x" /></div>
            <div><Label className="text-xs">Programme</Label>
              <Select value={form.programme_id} onValueChange={(v) => set('programme_id', v)}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Programme" /></SelectTrigger>
                <SelectContent>{programmes.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}</SelectContent>
              </Select>
            </div>
          </div>
          <div><Label className="text-xs">Nom du projet</Label><Input value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div><Label className="text-xs">Description</Label><Textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label className="text-xs">Direction</Label>
              <Select value={form.direction} onValueChange={(v) => set('direction', v)}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Dir." /></SelectTrigger>
                <SelectContent>{DIRECTIONS.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Statut</Label>
              <Select value={form.status} onValueChange={(v) => set('status', v)}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planifie">Planifié</SelectItem>
                  <SelectItem value="en_cours">En cours</SelectItem>
                  <SelectItem value="suspendu">Suspendu</SelectItem>
                  <SelectItem value="termine">Terminé</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Risque</Label>
              <Select value={form.risk_level} onValueChange={(v) => set('risk_level', v)}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Faible</SelectItem>
                  <SelectItem value="medium">Moyen</SelectItem>
                  <SelectItem value="high">Élevé</SelectItem>
                  <SelectItem value="critical">Critique</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Budget (FCFA)</Label><Input type="number" value={form.budget} onChange={(e) => set('budget', e.target.value)} /></div>
            <div><Label className="text-xs">Responsable</Label><Input value={form.manager} onChange={(e) => set('manager', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Date début</Label><Input type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} /></div>
            <div><Label className="text-xs">Date fin</Label><Input type="date" value={form.end_date} onChange={(e) => set('end_date', e.target.value)} /></div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Enregistrement…' : form.id ? 'Mettre à jour' : 'Créer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
