import { lazy, Suspense } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ModuleCockpitHeader } from '@/components/screens/dashboard/ModuleCockpitHeader';
import { Database, FileEdit, Upload, RefreshCw } from 'lucide-react';
import { AdminDataManager } from './admin/AdminDataManager';

const DataEntryScreen = lazy(() => import('./DataEntryScreen').then(m => ({ default: m.DataEntryScreen })));
const DataImport = lazy(() => import('./DataImport').then(m => ({ default: m.DataImport })));
const SyncStatusPanel = lazy(() => import('./dashboard/SyncStatusPanel').then(m => ({ default: m.SyncStatusPanel })));

function TabFallback() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

export function DataHubScreen() {
  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="data_hub"
        moduleLabel="Centre de Données"
        moduleIcon={<Database className="h-5 w-5" />}
        moduleSummary="Rectification, saisie, import et synchronisation des données du cockpit"
      />

      <Tabs defaultValue="rectification" className="space-y-4">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="rectification" className="gap-1.5 text-xs">
            <Database className="h-3.5 w-3.5" /> Rectification
          </TabsTrigger>
          <TabsTrigger value="saisie" className="gap-1.5 text-xs">
            <FileEdit className="h-3.5 w-3.5" /> Saisie Manuelle
          </TabsTrigger>
          <TabsTrigger value="import" className="gap-1.5 text-xs">
            <Upload className="h-3.5 w-3.5" /> Import / Export
          </TabsTrigger>
          <TabsTrigger value="sync" className="gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Synchronisation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rectification">
          <AdminDataManager />
        </TabsContent>

        <TabsContent value="saisie">
          <Suspense fallback={<TabFallback />}>
            <DataEntryScreen />
          </Suspense>
        </TabsContent>

        <TabsContent value="import">
          <Suspense fallback={<TabFallback />}>
            <DataImport />
          </Suspense>
        </TabsContent>

        <TabsContent value="sync">
          <Suspense fallback={<TabFallback />}>
            <SyncStatusPanel />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default DataHubScreen;
