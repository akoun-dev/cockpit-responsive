import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

type GeoSite = Tables<'geo_sites'>;

const CATEGORIES = [
  { value: 'datacenter', label: 'Data Center' },
  { value: 'infrastructure_fibre', label: 'Infrastructure Fibre' },
  { value: 'infrastructure_radio', label: 'Infrastructure Radio' },
  { value: 'site_acces', label: "Site d'accès / POP" },
  { value: 'administration', label: 'Administration' },
];

const STATUSES = [
  { value: 'actif', label: 'Actif' },
  { value: 'inactif', label: 'Inactif' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'planifie', label: 'Planifié' },
];

interface SiteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  site?: GeoSite | null;
  defaultLat?: number;
  defaultLng?: number;
  onSaved: () => void;
}

export function SiteFormDialog({ open, onOpenChange, site, defaultLat, defaultLng, onSaved }: SiteFormDialogProps) {
  const isEdit = !!site;
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('datacenter');
  const [type, setType] = useState('');
  const [region, setRegion] = useState('');
  const [ville, setVille] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [operateur, setOperateur] = useState('');
  const [capacite, setCapacite] = useState('');
  const [status, setStatus] = useState('actif');

  useEffect(() => {
    if (site) {
      setName(site.name);
      setCode(site.code);
      setCategory(site.category);
      setType(site.type);
      setRegion(site.region);
      setVille(site.ville);
      setLat(String(site.lat));
      setLng(String(site.lng));
      setOperateur(site.operateur ?? '');
      setCapacite(site.capacite ?? '');
      setStatus(site.status ?? 'actif');
    } else {
      setName('');
      setCode('');
      setCategory('datacenter');
      setType('');
      setRegion('');
      setVille('');
      setLat(defaultLat != null ? String(defaultLat.toFixed(6)) : '');
      setLng(defaultLng != null ? String(defaultLng.toFixed(6)) : '');
      setOperateur('');
      setCapacite('');
      setStatus('actif');
    }
  }, [site, defaultLat, defaultLng, open]);

  // Reverse geocode via Nominatim
  useEffect(() => {
    const latN = parseFloat(lat);
    const lngN = parseFloat(lng);
    if (!isNaN(latN) && !isNaN(lngN) && latN >= 4 && latN <= 10.7 && lngN >= -8.6 && lngN <= -2.5 && !isEdit) {
      const controller = new AbortController();
      fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latN}&lon=${lngN}&format=json&accept-language=fr`, { signal: controller.signal })
        .then(r => r.json())
        .then(data => {
          const addr = data?.address;
          if (addr) {
            if (!ville && (addr.city || addr.town || addr.village)) setVille(addr.city || addr.town || addr.village);
            if (!region && addr.state) setRegion(addr.state);
          }
        })
        .catch(() => {});
      return () => controller.abort();
    }
  }, [lat, lng]);

  const validate = () => {
    if (!name.trim() || !code.trim() || !type.trim() || !region.trim() || !ville.trim()) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return false;
    }
    const latN = parseFloat(lat);
    const lngN = parseFloat(lng);
    if (isNaN(latN) || latN < 4 || latN > 10.7) {
      toast.error('Latitude invalide (4.0 – 10.7 pour la Côte d\'Ivoire)');
      return false;
    }
    if (isNaN(lngN) || lngN < -8.6 || lngN > -2.5) {
      toast.error('Longitude invalide (-8.6 – -2.5 pour la Côte d\'Ivoire)');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: name.trim(),
      code: code.trim(),
      category,
      type: type.trim(),
      region: region.trim(),
      ville: ville.trim(),
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      operateur: operateur.trim() || null,
      capacite: capacite.trim() || null,
      status,
    };

    try {
      if (isEdit) {
        const { error } = await supabase.from('geo_sites').update(payload).eq('id', site!.id);
        if (error) throw error;
        toast.success('Site mis à jour');
      } else {
        const { error } = await supabase.from('geo_sites').insert(payload);
        if (error) throw error;
        toast.success('Site créé');
      }
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message ?? 'Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!site) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('geo_sites').delete().eq('id', site.id);
      if (error) throw error;
      toast.success('Site supprimé');
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message ?? 'Erreur lors de la suppression');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Modifier le site' : 'Ajouter un site'}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Site Abidjan Central" />
            </div>
            <div className="space-y-1.5">
              <Label>Code *</Label>
              <Input value={code} onChange={e => setCode(e.target.value)} placeholder="SITE-001" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Catégorie *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Type *</Label>
              <Input value={type} onChange={e => setType(e.target.value)} placeholder="NRO, POP, Rural..." />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Latitude *</Label>
              <Input type="number" step="any" value={lat} onChange={e => setLat(e.target.value)} placeholder="5.3364" />
            </div>
            <div className="space-y-1.5">
              <Label>Longitude *</Label>
              <Input type="number" step="any" value={lng} onChange={e => setLng(e.target.value)} placeholder="-4.0383" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Région *</Label>
              <Input value={region} onChange={e => setRegion(e.target.value)} placeholder="Lagunes" />
            </div>
            <div className="space-y-1.5">
              <Label>Ville *</Label>
              <Input value={ville} onChange={e => setVille(e.target.value)} placeholder="Abidjan" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Opérateur</Label>
              <Input value={operateur} onChange={e => setOperateur(e.target.value)} placeholder="Orange CI" />
            </div>
            <div className="space-y-1.5">
              <Label>Capacité</Label>
              <Input value={capacite} onChange={e => setCapacite(e.target.value)} placeholder="500 Mbps" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Statut</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
          {isEdit ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" disabled={deleting}>
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1" />}
                  Supprimer
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer ce site ?</AlertDialogTitle>
                  <AlertDialogDescription>Cette action est irréversible. Le site « {site?.name} » sera définitivement supprimé.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Supprimer</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : <div />}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              {isEdit ? 'Enregistrer' : 'Créer'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
