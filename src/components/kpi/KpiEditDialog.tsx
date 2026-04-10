import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { KpiValue, KpiStatus } from '@/types';

interface KpiEditDialogProps {
  kpi: KpiValue | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const STATUS_OPTIONS: { value: KpiStatus; label: string }[] = [
  { value: 'green', label: '🟢 Vert' },
  { value: 'orange', label: '🟠 Orange' },
  { value: 'red', label: '🔴 Rouge' },
  { value: 'neutral', label: '⚪ Neutre' },
];

export function KpiEditDialog({ kpi, open, onOpenChange, onSaved }: KpiEditDialogProps) {
  const [saving, setSaving] = useState(false);
  const [valueNum, setValueNum] = useState('');
  const [valueText, setValueText] = useState('');
  const [targetNum, setTargetNum] = useState('');
  const [status, setStatus] = useState<KpiStatus>('neutral');
  const [notes, setNotes] = useState('');

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && kpi) {
      setValueNum(kpi.valueNum?.toString() ?? '');
      setValueText(kpi.valueText ?? '');
      setTargetNum(kpi.targetNum?.toString() ?? '');
      setStatus(kpi.status);
      setNotes(kpi.notes ?? '');
    }
    onOpenChange(isOpen);
  };

  const handleSave = async () => {
    if (!kpi) return;
    setSaving(true);

    const { error } = await supabase
      .from('kpi_values')
      .update({
        value_num: valueNum ? parseFloat(valueNum) : null,
        value_text: valueText || null,
        target_num: targetNum ? parseFloat(targetNum) : null,
        status,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', kpi.id);

    setSaving(false);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('KPI mis à jour');
      onOpenChange(false);
      onSaved();
    }
  };

  if (!kpi) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Modifier le KPI</DialogTitle>
          <p className="text-sm text-muted-foreground">{kpi.kpiLabel}</p>
          <p className="text-xs text-muted-foreground font-mono">{kpi.kpiCode}</p>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Valeur numérique</Label>
              <Input type="number" value={valueNum} onChange={(e) => setValueNum(e.target.value)} placeholder="—" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Cible</Label>
              <Input type="number" value={targetNum} onChange={(e) => setTargetNum(e.target.value)} placeholder="—" className="mt-1" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Valeur texte</Label>
            <Input value={valueText} onChange={(e) => setValueText(e.target.value)} placeholder="—" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Statut</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as KpiStatus)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes optionnelles…" className="mt-1" rows={2} />
          </div>
          {kpi.unit && <p className="text-xs text-muted-foreground">Unité : {kpi.unit}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
