import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

interface Props {
  riskId: string | null;
  riskReference: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RiskActionFormDialog({ riskId, riskReference, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    responsible_name: '',
    due_date: '',
    budget_allocated: '',
    priority: 'medium',
    action_type: 'preventive',
  });

  const update = (field: string, value: string) => setForm(f => ({ ...f, [field]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!riskId || !form.title.trim()) return;
    setSubmitting(true);

    // Generate reference
    const { count } = await supabase
      .from('risk_actions')
      .select('id', { count: 'exact', head: true });
    const ref = `ACT-${String((count ?? 0) + 1).padStart(3, '0')}`;

    const { error } = await supabase.from('risk_actions').insert({
      risk_id: riskId,
      reference: ref,
      title: form.title.trim(),
      description: form.description.trim() || null,
      responsible_name: form.responsible_name.trim() || null,
      due_date: form.due_date || null,
      budget_allocated: form.budget_allocated ? Number(form.budget_allocated) : null,
      priority: form.priority,
      action_type: form.action_type,
      status: 'planned',
      progress: 0,
    });

    if (error) {
      toast.error('Erreur lors de la création');
    } else {
      toast.success(`Action ${ref} créée`);
      queryClient.invalidateQueries({ queryKey: ['risk_actions'] });
      setForm({ title: '', description: '', responsible_name: '', due_date: '', budget_allocated: '', priority: 'medium', action_type: 'preventive' });
      onOpenChange(false);
    }
    setSubmitting(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nouvelle action — Risque {riskReference}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Titre *</Label>
            <Input value={form.title} onChange={e => update('title', e.target.value)} placeholder="Titre de l'action" required />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={e => update('description', e.target.value)} placeholder="Description détaillée…" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Responsable</Label>
              <Input value={form.responsible_name} onChange={e => update('responsible_name', e.target.value)} placeholder="Nom du responsable" />
            </div>
            <div>
              <Label>Échéance</Label>
              <Input type="date" value={form.due_date} onChange={e => update('due_date', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Budget (FCFA)</Label>
              <Input type="number" value={form.budget_allocated} onChange={e => update('budget_allocated', e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>Priorité</Label>
              <Select value={form.priority} onValueChange={v => update('priority', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critique</SelectItem>
                  <SelectItem value="high">Haute</SelectItem>
                  <SelectItem value="medium">Moyenne</SelectItem>
                  <SelectItem value="low">Basse</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.action_type} onValueChange={v => update('action_type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="preventive">Préventive</SelectItem>
                  <SelectItem value="corrective">Corrective</SelectItem>
                  <SelectItem value="detective">Détective</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit" disabled={submitting || !form.title.trim()}>
              {submitting ? 'Création…' : 'Créer l\'action'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
