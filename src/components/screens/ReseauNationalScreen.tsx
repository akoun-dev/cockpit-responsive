import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MapPin, Radio, Maximize2, Minimize2, Wifi, Cable } from 'lucide-react';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { MapContainer, TileLayer, Marker, Polyline, Circle, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Tables } from '@/integrations/supabase/types';

type GeoSite = Tables<'geo_sites'>;
type GeoSegment = Tables<'geo_backbone_segments'>;
type GeoCoverage = Tables<'geo_coverage_zones'>;

// Fix default marker icon
// @ts-expect-error Leaflet internals
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const STATUS_COLORS: Record<string, string> = {
  operationnel: '#22c55e',
  en_deploiement: '#f59e0b',
  planifie: '#94a3b8',
  maintenance: '#ef4444',
};

const STATUS_LABELS: Record<string, string> = {
  operationnel: 'Opérationnel',
  en_deploiement: 'En construction',
  planifie: 'Planifié',
  maintenance: 'Maintenance',
};

function createIcon(color: string, pulse = false) {
  const animation = pulse ? 'animation:pulse-ring 1.5s ease-out infinite;' : '';
  const ring = pulse
    ? `<div style="position:absolute;top:-6px;left:-6px;width:26px;height:26px;border-radius:50%;border:2px solid ${color};opacity:.6;${animation}"></div>`
    : '';
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="position:relative">${ring}<div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div></div>`,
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

export function ReseauNationalScreen() {
  const [sites, setSites] = useState<GeoSite[]>([]);
  const [segments, setSegments] = useState<GeoSegment[]>([]);
  const [zones, setZones] = useState<GeoCoverage[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRegion, setFilterRegion] = useState('all');
  const [filterTech, setFilterTech] = useState('all');

  const fetchData = useCallback(async () => {
    const invoke = (route: string) =>
      supabase.functions.invoke('cartographie-api', { body: { route, input: {} } });
    const [s, b, z] = await Promise.all([invoke('sites'), invoke('segments'), invoke('coverage')]);
    if (s.data?.result?.data) setSites(s.data.result.data);
    if (b.data?.result?.data) setSegments(b.data.result.data);
    if (z.data?.result?.data) setZones(z.data.result.data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isFullscreen]);

  // Derived data
  const regions = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => set.add(s.region));
    zones.forEach((z) => set.add(z.region));
    return Array.from(set).sort();
  }, [sites, zones]);

  const technologies = useMemo(() => {
    const set = new Set<string>();
    zones.forEach((z) => { if (z.technologie) set.add(z.technologie); });
    return Array.from(set).sort();
  }, [zones]);

  const filteredSites = useMemo(() => {
    let result = sites;
    if (filterStatus !== 'all') result = result.filter((s) => s.status === filterStatus);
    if (filterRegion !== 'all') result = result.filter((s) => s.region === filterRegion);
    return result;
  }, [sites, filterStatus, filterRegion]);

  const filteredZones = useMemo(() => {
    let result = zones;
    if (filterRegion !== 'all') result = result.filter((z) => z.region === filterRegion);
    if (filterTech !== 'all') result = result.filter((z) => z.technologie === filterTech);
    return result;
  }, [zones, filterRegion, filterTech]);

  const zonesBlanches = useMemo(() => filteredZones.filter((z) => z.type === 'zone_blanche'), [filteredZones]);
  const coverageZones = useMemo(() => filteredZones.filter((z) => z.type !== 'zone_blanche'), [filteredZones]);

  // KPIs
  const sitesActifs = useMemo(() => sites.filter((s) => s.status === 'operationnel').length, [sites]);
  const backboneKm = useMemo(() => Math.round(segments.reduce((sum, s) => sum + (Number(s.distance_km) || 0), 0)), [segments]);
  const totalZonesBlanches = useMemo(() => zones.filter((z) => z.type === 'zone_blanche').length, [zones]);
  const populationCouverte = useMemo(() => {
    const total = coverageZones.reduce((sum, z) => sum + (z.population || 0), 0);
    return total >= 1_000_000 ? `${(total / 1_000_000).toFixed(1)}M` : total >= 1_000 ? `${(total / 1_000).toFixed(0)}K` : `${total}`;
  }, [coverageZones]);

  // Region stats
  const regionStats = useMemo(() => {
    const map = new Map<string, { sites: number; coverage: number; pop: number }>();
    sites.forEach((s) => {
      const entry = map.get(s.region) || { sites: 0, coverage: 0, pop: 0 };
      entry.sites++;
      map.set(s.region, entry);
    });
    zones.forEach((z) => {
      const entry = map.get(z.region) || { sites: 0, coverage: 0, pop: 0 };
      if (z.type !== 'zone_blanche') {
        entry.coverage++;
        entry.pop += z.population || 0;
      }
      map.set(z.region, entry);
    });
    return Array.from(map.entries())
      .map(([region, data]) => ({ region, ...data }))
      .sort((a, b) => b.sites - a.sites);
  }, [sites, zones]);

  if (loading) {
    return (
      <div className="space-y-4">
        <ModuleCockpitHeader moduleId="reseau_national" moduleLabel="Réseau National RNHD" moduleIcon={<Cable className="h-6 w-6" />} moduleSummary="Cartographie du réseau haut débit national" />
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Sites actifs', value: sitesActifs, icon: MapPin, color: 'text-green-500' },
    { label: 'Backbone (km)', value: backboneKm.toLocaleString(), icon: Cable, color: 'text-blue-500' },
    { label: 'Zones blanches', value: totalZonesBlanches, icon: Radio, color: 'text-red-500' },
    { label: 'Pop. couverte', value: populationCouverte, icon: Wifi, color: 'text-amber-500' },
  ];

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}</style>

      <ModuleCockpitHeader
        moduleId="reseau_national"
        moduleLabel="Réseau National RNHD"
        moduleIcon={<Cable className="h-6 w-6" />}
        moduleSummary="Couverture, zones blanches et sites en construction"
      />

      {/* KPI Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <Card key={k.label} className="border-border/50">
            <CardContent className="flex items-center gap-3 p-4">
              <k.icon className={`h-8 w-8 ${k.color}`} />
              <div>
                <p className="text-2xl font-bold text-foreground">{k.value}</p>
                <p className="text-xs text-muted-foreground">{k.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterRegion} onValueChange={setFilterRegion}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Région" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes régions</SelectItem>
            {regions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterTech} onValueChange={setFilterTech}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Technologie" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes technologies</SelectItem>
            {technologies.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>

        <div className="ml-auto">
          <Button variant="outline" size="sm" onClick={() => setIsFullscreen((p) => !p)}>
            {isFullscreen ? <Minimize2 className="mr-1 h-4 w-4" /> : <Maximize2 className="mr-1 h-4 w-4" />}
            {isFullscreen ? 'Réduire' : 'Plein écran'}
          </Button>
        </div>
      </div>

      {/* Map */}
      <div className={isFullscreen ? 'fixed inset-0 z-50 bg-background' : ''}>
        {isFullscreen && (
          <Button
            variant="secondary"
            size="sm"
            className="absolute top-4 right-4 z-[1000]"
            onClick={() => setIsFullscreen(false)}
          >
            <Minimize2 className="mr-1 h-4 w-4" /> Quitter
          </Button>
        )}
        <div className={isFullscreen ? 'h-screen' : 'h-[70vh] rounded-lg overflow-hidden border'}>
          <MapContainer
            center={[7.54, -5.55]}
            zoom={7}
            className="h-full w-full"
            style={{ background: 'hsl(var(--muted))' }}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            />
            <FitBounds sites={filteredSites} segments={segments} />

            {/* Backbone segments */}
            {segments.map((seg) => (
              <Polyline
                key={seg.id}
                positions={[
                  [Number(seg.start_lat), Number(seg.start_lng)],
                  [Number(seg.end_lat), Number(seg.end_lng)],
                ]}
                pathOptions={{
                  color: seg.status === 'operationnel' ? '#22c55e' : '#94a3b8',
                  weight: 3,
                  dashArray: seg.status === 'operationnel' ? undefined : '8 6',
                  opacity: 0.8,
                }}
              >
                <Popup>
                  <strong>{seg.name}</strong><br />
                  {seg.start_point_name} → {seg.end_point_name}<br />
                  {seg.distance_km && `${seg.distance_km} km`}
                  {seg.capacite_gbps && ` · ${seg.capacite_gbps} Gbps`}
                </Popup>
              </Polyline>
            ))}

            {/* Coverage zones */}
            {coverageZones.map((z) => (
              <Circle
                key={z.id}
                center={[Number(z.lat), Number(z.lng)]}
                radius={(z.radius_km || 5) * 1000}
                pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.12, weight: 1 }}
              >
                <Popup>
                  <strong>{z.name}</strong><br />
                  {z.technologie && `${z.technologie} · `}{z.region}<br />
                  Pop: {(z.population || 0).toLocaleString()}
                </Popup>
              </Circle>
            ))}

            {/* Zones blanches */}
            {zonesBlanches.map((z) => (
              <Circle
                key={z.id}
                center={[Number(z.lat), Number(z.lng)]}
                radius={(z.radius_km || 10) * 1000}
                pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.2, weight: 2, dashArray: '6 4' }}
              >
                <Popup>
                  <strong>Zone blanche: {z.name}</strong><br />
                  {z.region}<br />
                  Pop. non couverte: {(z.population || 0).toLocaleString()}
                </Popup>
              </Circle>
            ))}

            {/* Sites */}
            {filteredSites.map((site) => (
              <Marker
                key={site.id}
                position={[Number(site.lat), Number(site.lng)]}
                icon={createIcon(STATUS_COLORS[site.status || 'planifie'] || '#94a3b8', site.status === 'en_deploiement')}
              >
                <Popup>
                  <strong>{site.name}</strong><br />
                  {site.type} · {site.region}<br />
                  Statut: {STATUS_LABELS[site.status || ''] || site.status}
                  {site.operateur && <><br />Opérateur: {site.operateur}</>}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Legend + Region Stats */}
      <div className="grid md:grid-cols-[240px_1fr] gap-4">
        {/* Legend */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <p className="text-sm font-semibold text-foreground">Légende</p>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 text-xs">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: STATUS_COLORS[k] }} />
                <span className="text-muted-foreground">{v}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-dashed" style={{ borderColor: '#ef4444' }} />
              <span className="text-muted-foreground">Zone blanche</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-block h-0.5 w-6" style={{ background: '#22c55e' }} />
              <span className="text-muted-foreground">Backbone fibre</span>
            </div>
          </CardContent>
        </Card>

        {/* Region stats table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Région</TableHead>
                  <TableHead className="text-right">Sites</TableHead>
                  <TableHead className="text-right">Zones couvertes</TableHead>
                  <TableHead className="text-right">Population</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regionStats.map((r) => (
                  <TableRow key={r.region}>
                    <TableCell className="font-medium">{r.region}</TableCell>
                    <TableCell className="text-right">{r.sites}</TableCell>
                    <TableCell className="text-right">{r.coverage}</TableCell>
                    <TableCell className="text-right">{r.pop.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {regionStats.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      Aucune donnée régionale
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default ReseauNationalScreen;
