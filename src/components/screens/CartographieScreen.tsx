import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Radio, Wifi, Server, Cable, Globe, Maximize2, Minimize2, Download, Loader2, Pencil, PencilOff, Plus, Map } from 'lucide-react';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { MapContainer, TileLayer, Marker, Polyline, Circle, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { Tables } from '@/integrations/supabase/types';
import { SiteFormDialog } from './cartographie/SiteFormDialog';
import { CoverageFormDialog } from './cartographie/CoverageFormDialog';

type GeoSite = Tables<'geo_sites'>;
type GeoSegment = Tables<'geo_backbone_segments'>;
type GeoCoverage = Tables<'geo_coverage_zones'>;

// Fix default marker icon
// @ts-expect-error Leaflet internals: _getIconUrl is not in type definitions
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const CATEGORY_COLORS: Record<string, string> = {
  datacenter: '#3b82f6',
  infrastructure_fibre: '#22c55e',
  infrastructure_radio: '#f59e0b',
  site_acces: '#f97316',
  administration: '#8b5cf6',
};

const CATEGORY_LABELS: Record<string, string> = {
  datacenter: 'Data Center',
  infrastructure_fibre: 'Infrastructure Fibre',
  infrastructure_radio: 'Infrastructure Radio',
  site_acces: "Site d'accès / POP",
  administration: 'Administration',
};

const TECH_COLORS: Record<string, string> = {
  '4G': '#3b82f6',
  '3G': '#eab308',
  '2G': '#ef4444',
};

const STATUS_COLORS: Record<string, string> = {
  operationnel: '#22c55e',
  en_deploiement: '#f59e0b',
  planifie: '#94a3b8',
  maintenance: '#ef4444',
};

function createColoredIcon(color: string) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    popupAnchor: [0, -10],
  });
}

function FitBounds({ sites, segments }: { sites: GeoSite[]; segments: GeoSegment[] }) {
  const map = useMap();
  useEffect(() => {
    const pts: [number, number][] = [
      ...sites.map((s) => [Number(s.lat), Number(s.lng)] as [number, number]),
      ...segments.flatMap((s) => [
        [Number(s.start_lat), Number(s.start_lng)] as [number, number],
        [Number(s.end_lat), Number(s.end_lng)] as [number, number],
      ]),
    ];
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
  }, [sites, segments, map]);
  return null;
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function CartographieScreen() {
  const { user } = useAuth();
  const canEdit = user && ['dg', 'pmo', 'admin'].includes(user.role);

  const [sites, setSites] = useState<GeoSite[]>([]);
  const [segments, setSegments] = useState<GeoSegment[]>([]);
  const [zones, setZones] = useState<GeoCoverage[]>([]);
  const [stats, setStats] = useState<{ totalSites: number; totalBackboneKm: number; totalPopulationCovered: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const [showSites, setShowSites] = useState(true);
  const [showBackbone, setShowBackbone] = useState(true);
  const [showCoverage, setShowCoverage] = useState(true);
  const [filterRegion, setFilterRegion] = useState('all');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [siteDialogOpen, setSiteDialogOpen] = useState(false);
  const [coverageDialogOpen, setCoverageDialogOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<GeoSite | null>(null);
  const [editingZone, setEditingZone] = useState<GeoCoverage | null>(null);
  const [clickedLat, setClickedLat] = useState<number | undefined>();
  const [clickedLng, setClickedLng] = useState<number | undefined>();

  const toggleFullscreen = useCallback(() => setIsFullscreen((prev) => !prev), []);

  const fetchData = useCallback(async () => {
    const invoke = (route: string, input: Record<string, unknown> = {}) =>
      supabase.functions.invoke('cartographie-api', { body: { route, input } });

    const [s, b, z, st] = await Promise.all([
      invoke('sites'),
      invoke('segments'),
      invoke('coverage'),
      invoke('stats'),
    ]);
    if (s.data?.result?.data) setSites(s.data.result.data);
    if (b.data?.result?.data) setSegments(b.data.result.data);
    if (z.data?.result?.data) setZones(z.data.result.data);
    if (st.data?.result?.data) setStats(st.data.result.data);
    setLoading(false);
  }, []);

  const exportGeoJson = useCallback(async () => {
    setExporting(true);
    try {
      const layers: string[] = [];
      if (showSites) layers.push('sites');
      if (showBackbone) layers.push('segments');
      if (showCoverage) layers.push('coverage');
      if (!layers.length) layers.push('sites', 'segments', 'coverage');

      const input: Record<string, unknown> = { layers };
      if (filterRegion !== 'all') input.region = filterRegion;

      const { data, error } = await supabase.functions.invoke('cartographie-api', {
        body: { route: 'exportGeoJson', input },
      });
      if (error) throw error;

      const geojson = data?.result?.data;
      if (!geojson) throw new Error('Réponse invalide');

      const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cartographie-ansut${filterRegion !== 'all' ? `-${filterRegion}` : ''}.geojson`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export GeoJSON error:', e);
    } finally {
      setExporting(false);
    }
  }, [showSites, showBackbone, showCoverage, filterRegion]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isFullscreen]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const regions = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => set.add(s.region));
    zones.forEach((z) => set.add(z.region));
    return Array.from(set).sort();
  }, [sites, zones]);

  const filteredSites = filterRegion === 'all' ? sites : sites.filter((s) => s.region === filterRegion);
  const filteredZones = filterRegion === 'all' ? zones : zones.filter((z) => z.region === filterRegion);

  const handleMapClick = useCallback(
    (lat: number, lng: number) => {
      if (!editMode) return;
      setEditingSite(null);
      setClickedLat(lat);
      setClickedLng(lng);
      setSiteDialogOpen(true);
    },
    [editMode]
  );

  const handleSiteClick = useCallback(
    (site: GeoSite) => {
      if (!editMode) return;
      setEditingSite(site);
      setClickedLat(undefined);
      setClickedLng(undefined);
      setSiteDialogOpen(true);
    },
    [editMode]
  );

  const handleZoneClick = useCallback(
    (zone: GeoCoverage) => {
      if (!editMode) return;
      setEditingZone(zone);
      setCoverageDialogOpen(true);
    },
    [editMode]
  );

  const handleAddZone = useCallback(() => {
    setEditingZone(null);
    setClickedLat(undefined);
    setClickedLng(undefined);
    setCoverageDialogOpen(true);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="cartographie"
        moduleLabel="Cartographie des Infrastructures"
        moduleIcon={<Map className="h-5 w-5 text-primary" />}
        moduleSummary={`${stats?.totalSites ?? 0} sites · ${stats?.totalBackboneKm?.toFixed(0) ?? 0} km backbone · Côte d'Ivoire`}
      >
        {canEdit && (
          <Button
            variant={editMode ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => setEditMode(!editMode)}
          >
            {editMode ? <PencilOff className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
            {editMode ? 'Quitter édition' : 'Mode Édition'}
          </Button>
        )}
      </ModuleCockpitHeader>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-6 py-4">
          <div className="flex items-center gap-2">
            <Switch id="sw-sites" checked={showSites} onCheckedChange={setShowSites} />
            <Label htmlFor="sw-sites" className="flex items-center gap-1 text-sm">
              <Server className="h-3.5 w-3.5" /> Sites
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="sw-backbone" checked={showBackbone} onCheckedChange={setShowBackbone} />
            <Label htmlFor="sw-backbone" className="flex items-center gap-1 text-sm">
              <Cable className="h-3.5 w-3.5" /> Backbone
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="sw-coverage" checked={showCoverage} onCheckedChange={setShowCoverage} />
            <Label htmlFor="sw-coverage" className="flex items-center gap-1 text-sm">
              <Wifi className="h-3.5 w-3.5" /> Couverture
            </Label>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {editMode && (
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={handleAddZone}>
                <Plus className="h-3.5 w-3.5" /> Zone
              </Button>
            )}
            <Select value={filterRegion} onValueChange={setFilterRegion}>
              <SelectTrigger className="h-8 text-xs w-48">
                <SelectValue placeholder="Toutes les régions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les régions</SelectItem>
                {regions.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={exportGeoJson} disabled={exporting}>
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              GeoJSON
            </Button>
          </div>
        </CardContent>
      </Card>

      {editMode && (
        <div className="rounded-md border border-primary/30 bg-primary/5 px-4 py-2 text-sm text-primary">
          <strong>Mode Édition actif</strong> — Cliquez sur la carte pour ajouter un site, ou cliquez sur un marqueur/zone existant pour le modifier.
        </div>
      )}

      {/* Map */}
      <Card className={isFullscreen ? 'fixed inset-0 z-50 rounded-none border-none bg-background' : 'relative'}>
        <Button
          variant="outline"
          size="icon"
          className="absolute top-3 right-3 z-[1000] h-8 w-8 bg-background/80 backdrop-blur-sm"
          onClick={toggleFullscreen}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
        <CardContent className="p-0 overflow-hidden rounded-lg h-full">
          <MapContainer center={[7.0, -5.5]} zoom={6} className={`${isFullscreen ? 'h-full' : 'h-[500px]'} w-full z-0`} scrollWheelZoom>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitBounds sites={filteredSites} segments={segments} />
            {editMode && <MapClickHandler onMapClick={handleMapClick} />}

            {showSites &&
              filteredSites.map((s) => (
                <Marker
                  key={s.id}
                  position={[Number(s.lat), Number(s.lng)]}
                  icon={createColoredIcon(CATEGORY_COLORS[s.category] ?? '#6b7280')}
                  eventHandlers={editMode ? { click: () => handleSiteClick(s) } : undefined}
                >
                  {!editMode && (
                    <Popup>
                      <div className="text-xs space-y-1 min-w-[180px]">
                        <p className="font-semibold text-sm">{s.name}</p>
                        <p><strong>Code :</strong> {s.code}</p>
                        <p><strong>Catégorie :</strong> {CATEGORY_LABELS[s.category] ?? s.category}</p>
                        <p><strong>Ville :</strong> {s.ville} · {s.region}</p>
                        <p><strong>Statut :</strong> {s.status}</p>
                        {s.capacite && <p><strong>Capacité :</strong> {s.capacite}</p>}
                        {s.operateur && <p><strong>Opérateur :</strong> {s.operateur}</p>}
                      </div>
                    </Popup>
                  )}
                </Marker>
              ))}

            {showBackbone &&
              segments.map((s) => (
                <Polyline
                  key={s.id}
                  positions={[
                    [Number(s.start_lat), Number(s.start_lng)],
                    [Number(s.end_lat), Number(s.end_lng)],
                  ]}
                  pathOptions={{
                    color: STATUS_COLORS[s.status ?? 'operationnel'],
                    weight: 3,
                    dashArray: s.status === 'en_deploiement' ? '8 6' : undefined,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[160px]">
                      <p className="font-semibold text-sm">{s.name}</p>
                      <p><strong>Distance :</strong> {s.distance_km} km</p>
                      <p><strong>Technologie :</strong> {s.technologie}</p>
                      <p><strong>Capacité :</strong> {s.capacite_gbps} Gbps</p>
                      <p><strong>Statut :</strong> {s.status}</p>
                    </div>
                  </Popup>
                </Polyline>
              ))}

            {showCoverage &&
              filteredZones.map((z) => (
                <Circle
                  key={z.id}
                  center={[Number(z.lat), Number(z.lng)]}
                  radius={(z.radius_km ?? 10) * 1000}
                  pathOptions={{
                    color: TECH_COLORS[z.technologie ?? '3G'] ?? '#eab308',
                    fillColor: TECH_COLORS[z.technologie ?? '3G'] ?? '#eab308',
                    fillOpacity: 0.15,
                    weight: 2,
                  }}
                  eventHandlers={editMode ? { click: () => handleZoneClick(z) } : undefined}
                >
                  {!editMode && (
                    <Popup>
                      <div className="text-xs space-y-1 min-w-[160px]">
                        <p className="font-semibold text-sm">{z.name}</p>
                        <p><strong>Région :</strong> {z.region}</p>
                        <p><strong>Technologie :</strong> {z.technologie}</p>
                        <p><strong>Rayon :</strong> {z.radius_km} km</p>
                        <p><strong>Population :</strong> {(z.population ?? 0).toLocaleString('fr-FR')}</p>
                        {z.debit_moyen && <p><strong>Débit moyen :</strong> {z.debit_moyen}</p>}
                      </div>
                    </Popup>
                  )}
                </Circle>
              ))}
          </MapContainer>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-6 text-xs text-muted-foreground">
        <div className="space-y-1">
          <p className="font-semibold text-foreground">Sites</p>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <div key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[k] }} />
              {v}
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-foreground">Backbone</p>
          {Object.entries(STATUS_COLORS).map(([k, c]) => (
            <div key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4" style={{ background: c, borderTop: k === 'en_deploiement' ? '2px dashed' : undefined }} />
              {k.replace('_', ' ')}
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-foreground">Couverture</p>
          {Object.entries(TECH_COLORS).map(([k, c]) => (
            <div key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full border" style={{ background: c, opacity: 0.4 }} />
              {k}
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats?.totalSites ?? sites.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Cable className="h-4 w-4" /> Backbone fibre
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{(stats?.totalBackboneKm ?? 0).toLocaleString('fr-FR')} km</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Globe className="h-4 w-4" /> Population couverte
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{(stats?.totalPopulationCovered ?? 0).toLocaleString('fr-FR')}</p>
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <SiteFormDialog
        open={siteDialogOpen}
        onOpenChange={setSiteDialogOpen}
        site={editingSite}
        defaultLat={clickedLat}
        defaultLng={clickedLng}
        onSaved={fetchData}
      />
      <CoverageFormDialog
        open={coverageDialogOpen}
        onOpenChange={setCoverageDialogOpen}
        zone={editingZone}
        defaultLat={clickedLat}
        defaultLng={clickedLng}
        onSaved={fetchData}
      />
    </div>
  );
}
