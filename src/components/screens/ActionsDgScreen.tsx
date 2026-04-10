import { ArrowLeft, ListChecks } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { PendingDecisionsBlock } from './dashboard/PendingDecisionsBlock';
import { Button } from '@/components/ui/button';

export function ActionsDgScreen() {
  const { setActiveScreen } = useAppStore();

  return (
    <div className="min-h-screen bg-[#0B132B] text-white -m-6 p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setActiveScreen('accueil')}
          className="text-white/60 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4 mr-1" /> Cockpit
        </Button>
        <div className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-[hsl(25,87%,54%)]" />
          <h1 className="text-xl font-extrabold tracking-tight">Actions DG</h1>
        </div>
      </div>

      <PendingDecisionsBlock />

      <div className="flex justify-center pt-4">
        <Button
          onClick={() => setActiveScreen('historique_decisions')}
          variant="outline"
          className="border-white/20 text-white/70 hover:bg-white/10"
        >
          Voir l'historique complet des décisions
        </Button>
      </div>
    </div>
  );
}
