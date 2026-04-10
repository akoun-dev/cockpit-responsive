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

type GeoCoverage = Tables<'geo_coverage_zones'>;

const TECHNOLOGIES = ['2G', '3G', '4G'];
const ZONE_TYPES = [
  { value: 'couverte', label: 'Couverte' },
  { value: 'partielle', label: 'Partielle' },
  { value: 'blanche', label: 'Zone blanche' },
];

interface CoverageFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  zone?: GeoCoverage | null;
  defaultLat?: number;
  defaultLng?: number;
  onSaved: () => void;
}

export function CoverageFormDialog({ open, onOpenChange, zone, defaultLat, defaultLng, onSaved }: CoverageFormDialogProps) {
  const isEdit = !!zone;
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [zoneType, setZoneType] = useState('couverte');
  const [technologie, setTechnologie] = useState('3G');
  const [radiusKm, setRadiusKm] = useState('10');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [population, setPopulation] = useState('');
  const [operateur, setOperateur] = useState('');
  const [debitMoyen, setDebitMoyen] = useState('');

  useEffect(() => {
    if (zone) {
      setName(zone.name);
      setRegion(zone.region);
      setZoneType(zone.type);
      setTechnologie(zone.technologie ?? '3G');
      setRadiusKm(String(zone.radius_km));
      setLat(String(zone.lat));
      setLng(String(zone.lng));
      setPopulation(String(zone.population ?? ''));
      setOperateur(zone.operateur ?? '');
      setDebitMoyen(zone.debit_moyen ?? '');
    } else {
      setName('');
      setRegion('');
      setZoneType('couverte');
      setTechnologie('3G');
      setRadiusKm('10');
      setLat(defaultLat != null ? String(defaultLat.toFixed(6)) : '');
      setLng(defaultLng != null ? String(defaultLng.toFixed(6)) : '');
      setPopulation('');
      setOperateur('');
      setDebitMoyen('');
    }
  }, [zone, defaultLat, defaultLng, open]);

  const validate = () => {
    if (!name.trim() || !region.trim()) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return false;
    }
    const latN = parseFloat(lat);
    const lngN = parseFloat(lng);
    if (isNaN(latN) || latN < 4 || latN > 10.7) {
      toast.error('Latitude invalide (4.0 – 10.7)');
      return false;
    }
    if (isNaN(lngN) || lngN < -8.6 || lngN > -2.5) {
      toast.error('Longitude invalide (-8.6 – -2.5)');
      return false;
    }
    const r = parseFloat(radiusKm);
    if (isNaN(r) || r <= 0) {
      toast.error('Le rayon doit être > 0');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: name.trim(),
      region: region.trim(),
      type: zoneType,
      technologie,
      radius_km: parseFloat(radiusKm),
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      population: population ? parseInt(population, 10) : 0,
      operateur: operateur.trim() || null,
      debit_moyen: debitMoyen.trim() || null,
    };

    try {
      if (isEdit) {
        const { error } = await supabase.from('geo_coverage_zones').update(payload).eq('id', zone!.id);
        if (error) throw error;
        toast.success('Zone mise à jour');
      } else {
        const { error } = await supabase.from('geo_coverage_zones').insert(payload);
        if (error) throw error;
        toast.success('Zone créée');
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
    if (!zone) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('geo_coverage_zones').delete().eq('id', zone.id);
      if (error) throw error;
      toast.success('Zone supprimée');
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
          <DialogTitle>{isEdit ? 'Modifier la zone' : 'Ajouter une zone de couverture'}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Zone Abidjan Nord" />
            </div>
            <div className="space-y-1.5">
              <Label>Région *</Label>
              <Input value={region} onChange={e => setRegion(e.target.value)} placeholder="Lagunes" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={zoneType} onValueChange={setZoneType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ZONE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Technologie</Label>
              <Select value={technologie} onValueChange={setTechnologie}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TECHNOLOGIES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Rayon (km) *</Label>
              <Input type="number" step="any" value={radiusKm} onChange={e => setRadiusKm(e.target.value)} />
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

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Population</Label>
              <Input type="number" value={population} onChange={e => setPopulation(e.target.value)} placeholder="50000" />
            </div>
            <div className="space-y-1.5">
              <Label>Opérateur</Label>
              <Input value={operateur} onChange={e => setOperateur(e.target.value)} placeholder="Orange CI" />
            </div>
            <div className="space-y-1.5">
              <Label>Débit moyen</Label>
              <Input value={debitMoyen} onChange={e => setDebitMoyen(e.target.value)} placeholder="15 Mbps" />
            </div>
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
                  <AlertDialogTitle>Supprimer cette zone ?</AlertDialogTitle>
                  <AlertDialogDescription>Cette action est irréversible. La zone « {zone?.name} » sera définitivement supprimée.</AlertDialogDescription>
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
