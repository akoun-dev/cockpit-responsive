import { useEffect, useState, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DIRECTIONS } from '@/lib/constants';
import { Upload, Download, Search, FileText, ArrowUpDown, ArrowUp, ArrowDown, RotateCcw, CalendarIcon, X, Trash2 } from 'lucide-react';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface DocRow {
  id: string;
  title: string;
  file_name: string;
  bucket_path: string;
  direction: string | null;
  category: string | null;
  tags: string[];
  created_at: string;
}

type SortField = 'title' | 'direction' | 'category' | 'created_at';
const CATEGORIES = ['general', 'rapport', 'contrat', 'procès-verbal', 'note', 'présentation'] as const;

export function GedScreen() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [deletingDoc, setDeletingDoc] = useState<DocRow | null>(null);
  const [search, setSearch] = useState('');
  const [filterDir, setFilterDir] = useState<string>('all');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [upTitle, setUpTitle] = useState('');
  const [upDir, setUpDir] = useState<string>('');
  const [upCat, setUpCat] = useState<string>('general');
  const [upTags, setUpTags] = useState('');

  const fetchDocs = async () => {
    const { data } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setDocs(data as DocRow[]);
    setLoading(false);
  };

  useEffect(() => { fetchDocs(); }, []);

  const handleUpload = async () => {
    const file = selectedFile;
    if (!file || !upTitle) {
      toast.error('Titre et fichier requis.');
      return;
    }

    setUploading(true);
    const path = `${Date.now()}_${file.name}`;

    const { error: storageErr } = await supabase.storage.from('documents').upload(path, file);
    if (storageErr) {
      toast.error(storageErr.message);
      setUploading(false);
      return;
    }

    const tags = upTags.split(',').map(t => t.trim()).filter(Boolean);

    const { error: dbErr } = await supabase.from('documents').insert({
      title: upTitle, file_name: file.name, bucket_path: path,
      direction: upDir || null, category: upCat, tags,
    });

    setUploading(false);
    if (dbErr) {
      toast.error(dbErr.message);
    } else {
      toast.success('Document ajouté');
      setUpTitle(''); setUpTags(''); setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = '';
      fetchDocs();
    }
  };

  const handleDownload = async (doc: DocRow) => {
    const { data, error } = await supabase.storage.from('documents').download(doc.bucket_path);
    if (error || !data) { toast.error('Impossible de télécharger.'); return; }
    const url = URL.createObjectURL(data);
    const a = document.createElement('a'); a.href = url; a.download = doc.file_name; a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    if (!deletingDoc) return;
    const { error: storageErr } = await supabase.storage.from('documents').remove([deletingDoc.bucket_path]);
    if (storageErr) { toast.error(storageErr.message); setDeletingDoc(null); return; }
    const { error: dbErr } = await supabase.from('documents').delete().eq('id', deletingDoc.id);
    if (dbErr) { toast.error(dbErr.message); } else { toast.success('Document supprimé'); fetchDocs(); }
    setDeletingDoc(null);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) { setSortOrder(o => o === 'asc' ? 'desc' : 'asc'); }
    else { setSortField(field); setSortOrder('asc'); }
  };

  const resetFilters = () => {
    setSearch(''); setFilterDir('all'); setFilterCat('all');
    setDateFrom(undefined); setDateTo(undefined);
    setSortField('created_at'); setSortOrder('desc');
  };

  const hasActiveFilters = search || filterDir !== 'all' || filterCat !== 'all' || dateFrom || dateTo;

  const result = useMemo(() => {
    let list = docs.filter((d) => {
      if (filterDir !== 'all' && d.direction !== filterDir) return false;
      if (filterCat !== 'all' && d.category !== filterCat) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!d.title.toLowerCase().includes(q) && !d.file_name.toLowerCase().includes(q) && !d.tags?.some(t => t.toLowerCase().includes(q))) return false;
      }
      if (dateFrom && new Date(d.created_at) < dateFrom) return false;
      if (dateTo) { const end = new Date(dateTo); end.setHours(23, 59, 59, 999); if (new Date(d.created_at) > end) return false; }
      return true;
    });
    list.sort((a, b) => {
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''), 'fr', { numeric: true });
      return sortOrder === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [docs, filterDir, filterCat, search, dateFrom, dateTo, sortField, sortOrder]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40" />;
    return sortOrder === 'asc' ? <ArrowUp className="h-3 w-3 ml-1" /> : <ArrowDown className="h-3 w-3 ml-1" />;
  };

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader moduleId="ged" moduleLabel="Gestion Électronique des Documents" moduleIcon={<FileText className="h-5 w-5 text-primary" />} moduleSummary="Upload, recherche et gestion documentaire" />

      <Card>
        <CardHeader><CardTitle className="text-lg">Ajouter un document</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input placeholder="Titre du document" value={upTitle} onChange={(e) => setUpTitle(e.target.value)} />
            <Select value={upDir} onValueChange={setUpDir}>
              <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Direction" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes</SelectItem>
                {DIRECTIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={upCat} onValueChange={setUpCat}>
              <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Catégorie" /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input placeholder="Tags (séparés par virgule)" value={upTags} onChange={(e) => setUpTags(e.target.value)} className="text-xs" />
          </div>

          <div
            className={cn(
              "mt-3 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors",
              dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50",
              selectedFile && "border-primary/40 bg-primary/5"
            )}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => { e.preventDefault(); setDragActive(false); const file = e.dataTransfer.files?.[0]; if (file) setSelectedFile(file); }}
            onClick={() => fileRef.current?.click()}
          >
            <input ref={fileRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setSelectedFile(f); }} />
            {selectedFile ? (
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">{selectedFile.name}</span>
                <button type="button" className="rounded-full p-0.5 hover:bg-muted" onClick={(e) => { e.stopPropagation(); setSelectedFile(null); if (fileRef.current) fileRef.current.value = ''; }}>
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            ) : (
              <><Upload className="h-8 w-8 text-muted-foreground" /><p className="text-sm text-muted-foreground">Glissez un fichier ici ou <span className="text-primary font-medium">cliquez pour sélectionner</span></p></>
            )}
          </div>

          <div className="mt-3 flex justify-end">
            <Button size="sm" onClick={handleUpload} disabled={uploading}>
              <Upload className="mr-1 h-4 w-4" />{uploading ? 'Upload…' : 'Ajouter'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Rechercher par titre, fichier ou tags…" className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterDir} onValueChange={setFilterDir}>
          <SelectTrigger className="w-36 h-9 text-xs"><SelectValue placeholder="Direction" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            {DIRECTIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="w-36 h-9 text-xs"><SelectValue placeholder="Catégorie" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("w-36 justify-start text-xs font-normal", !dateFrom && "text-muted-foreground")}>
              <CalendarIcon className="mr-1 h-3.5 w-3.5" />{dateFrom ? format(dateFrom, 'dd/MM/yyyy') : 'Date début'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" locale={fr} />
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("w-36 justify-start text-xs font-normal", !dateTo && "text-muted-foreground")}>
              <CalendarIcon className="mr-1 h-3.5 w-3.5" />{dateTo ? format(dateTo, 'dd/MM/yyyy') : 'Date fin'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" locale={fr} />
          </PopoverContent>
        </Popover>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs">
            <RotateCcw className="mr-1 h-3.5 w-3.5" /> Réinitialiser
          </Button>
        )}
      </div>

      <div className="text-sm text-muted-foreground">
        {result.length} document{result.length > 1 ? 's' : ''} trouvé{result.length > 1 ? 's' : ''}
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-8"><div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
          ) : result.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">Aucun document trouvé.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort('title')}>
                    <div className="flex items-center">Document <SortIcon field="title" /></div>
                  </TableHead>
                  <TableHead className="w-24 cursor-pointer select-none" onClick={() => handleSort('direction')}>
                    <div className="flex items-center">Direction <SortIcon field="direction" /></div>
                  </TableHead>
                  <TableHead className="w-28 cursor-pointer select-none" onClick={() => handleSort('category')}>
                    <div className="flex items-center">Catégorie <SortIcon field="category" /></div>
                  </TableHead>
                  <TableHead className="w-28 cursor-pointer select-none" onClick={() => handleSort('created_at')}>
                    <div className="flex items-center">Date <SortIcon field="created_at" /></div>
                  </TableHead>
                  <TableHead className="w-16" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div>
                          <p className="text-sm font-medium">{d.title}</p>
                          <p className="text-xs text-muted-foreground">{d.file_name}</p>
                          {d.tags?.length > 0 && (
                            <div className="flex gap-1 mt-0.5 flex-wrap">
                              {d.tags.map((t, i) => <Badge key={i} variant="secondary" className="text-xs px-1.5 py-0">{t}</Badge>)}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">{d.direction ?? '—'}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{d.category}</Badge></TableCell>
                    <TableCell className="text-xs">{new Date(d.created_at).toLocaleDateString('fr-FR')}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => handleDownload(d)}><Download className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeletingDoc(d)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deletingDoc} onOpenChange={(open) => !open && setDeletingDoc(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce document ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le fichier « {deletingDoc?.title} » sera supprimé définitivement du stockage et de la base de données.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
