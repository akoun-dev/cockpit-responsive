import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, Save, Search, Download } from 'lucide-react';
import { toast } from 'sonner';

function exportCsv(columns: ColumnDef[], data: Record<string, unknown>[], title: string) {
  const visibleCols = columns.filter(c => !c.hidden);
  const header = visibleCols.map(c => c.label).join(',');
  const rows = data.map(row => visibleCols.map(c => {
    const v = row[c.key];
    const s = v === null || v === undefined ? '' : String(v);
    return s.includes(',') ? `"${s}"` : s;
  }).join(','));
  const csv = [header, ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/\s+/g, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success('Export CSV téléchargé');
}

export interface ColumnDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'date';
  options?: { value: string; label: string }[];
  required?: boolean;
  defaultValue?: string | number;
  hidden?: boolean; // hide from table but show in form
  truncate?: boolean;
}

interface GenericDataTableProps {
  title: string;
  tableName: string;
  columns: ColumnDef[];
  data: Record<string, unknown>[];
  loading: boolean;
  onRefresh: () => void;
  canDelete?: boolean;
  orderBy?: string;
}

export function GenericDataTable({
  title, tableName, columns, data, loading, onRefresh, canDelete = false,
}: GenericDataTableProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const visibleColumns = columns.filter((c) => !c.hidden);

  const filteredData = search.trim()
    ? data.filter(row => visibleColumns.some(c => {
        const v = row[c.key];
        return v !== null && v !== undefined && String(v).toLowerCase().includes(search.toLowerCase());
      }))
    : data;

  const openCreate = () => {
    const defaults: Record<string, unknown> = {};
    columns.forEach((c) => {
      if (c.defaultValue !== undefined) defaults[c.key] = c.defaultValue;
    });
    setFormData(defaults);
    setEditingRow(null);
    setDialogOpen(true);
  };

  const openEdit = (row: Record<string, unknown>) => {
    setFormData({ ...row });
    setEditingRow(row);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    // Validate required fields
    for (const col of columns) {
      if (col.required && !formData[col.key]) {
        toast.error(`Le champ "${col.label}" est requis.`);
        return;
      }
    }

    setSaving(true);
    const payload: Record<string, unknown> = {};
    columns.forEach((c) => {
      if (formData[c.key] !== undefined) payload[c.key] = formData[c.key];
    });

    let error;
    if (editingRow) {
      // tableName is dynamic (runtime string) — cast is required here
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (supabase.from(tableName as any) as any).update(payload).eq('id', editingRow.id);
      error = res.error;
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (supabase.from(tableName as any) as any).insert(payload);
      error = res.error;
    }

    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(editingRow ? 'Enregistrement mis à jour' : 'Enregistrement créé');
      setDialogOpen(false);
      onRefresh();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cet enregistrement ?')) return;
    const { error } = await (supabase.from(tableName as any) as any).delete().eq('id', id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Supprimé');
      onRefresh();
    }
  };

  const renderValue = (row: Record<string, unknown>, col: ColumnDef) => {
    const val = row[col.key];
    if (val === null || val === undefined) return <span className="text-muted-foreground">—</span>;
    if (col.type === 'select' && col.options) {
      const opt = col.options.find((o) => o.value === val);
      return <Badge variant="outline" className="text-xs">{opt?.label ?? String(val)}</Badge>;
    }
    const str = String(val);
    if (col.truncate && str.length > 60) return str.substring(0, 60) + '…';
    return str;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-10 flex justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            <div className="flex gap-2 items-center">
              <Badge variant="secondary" className="text-xs">{filteredData.length} / {data.length}</Badge>
              <Button size="sm" variant="outline" onClick={() => exportCsv(columns, filteredData, title)}>
                <Download className="h-3.5 w-3.5 mr-1" /> CSV
              </Button>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
              </Button>
            </div>
          </div>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Rechercher…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-8 text-xs"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {visibleColumns.map((c) => (
                    <TableHead key={c.key} className="text-xs">{c.label}</TableHead>
                  ))}
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={visibleColumns.length + 1} className="text-center text-sm text-muted-foreground py-8">
                      {search ? 'Aucun résultat' : 'Aucun enregistrement'}
                    </TableCell>
                  </TableRow>
                ) : filteredData.map((row) => (
                  <TableRow key={String(row.id)}>
                    {visibleColumns.map((c) => (
                      <TableCell key={c.key} className="text-xs">
                        {renderValue(row, c)}
                      </TableCell>
                    ))}
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(row)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {canDelete && (
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => handleDelete(String(row.id))}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRow ? 'Modifier' : 'Ajouter'} — {title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {columns.map((col) => (
              <div key={col.key} className="space-y-1.5">
                <Label className="text-xs">
                  {col.label} {col.required && <span className="text-destructive">*</span>}
                </Label>
                {col.type === 'select' && col.options ? (
                  <Select
                    value={String(formData[col.key] ?? '')}
                    onValueChange={(v) => setFormData((p) => ({ ...p, [col.key]: v }))}
                  >
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {col.options.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : col.type === 'textarea' ? (
                  <Textarea
                    value={String(formData[col.key] ?? '')}
                    onChange={(e) => setFormData((p) => ({ ...p, [col.key]: e.target.value }))}
                    rows={3}
                  />
                ) : col.type === 'number' ? (
                  <Input
                    type="number"
                    value={String(formData[col.key] ?? '')}
                    onChange={(e) => setFormData((p) => ({ ...p, [col.key]: e.target.value ? Number(e.target.value) : null }))}
                  />
                ) : col.type === 'date' ? (
                  <Input
                    type="date"
                    value={String(formData[col.key] ?? '')}
                    onChange={(e) => setFormData((p) => ({ ...p, [col.key]: e.target.value }))}
                  />
                ) : (
                  <Input
                    value={String(formData[col.key] ?? '')}
                    onChange={(e) => setFormData((p) => ({ ...p, [col.key]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4 mr-1" />
              {saving ? 'En cours...' : editingRow ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
