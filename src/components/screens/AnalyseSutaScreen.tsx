import { ArrowLeft, BrainCircuit } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { AiRecommendations } from './dashboard/AiRecommendations';
import { SutaBriefingCard } from './dashboard/SutaBriefingCard';
import { Button } from '@/components/ui/button';

export function AnalyseSutaScreen() {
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
          <BrainCircuit className="h-5 w-5 text-[hsl(215,65%,58%)]" />
          <h1 className="text-xl font-extrabold tracking-tight">Analyse SUTA</h1>
        </div>
      </div>

      <SutaBriefingCard />
      <AiRecommendations />

      <div className="flex justify-center pt-4">
        <Button
          onClick={() => setActiveScreen('ia_suta')}
          className="bg-[hsl(215,65%,38%)] hover:bg-[hsl(215,65%,45%)] text-white"
        >
          <BrainCircuit className="h-4 w-4 mr-2" /> Ouvrir le copilote IA complet
        </Button>
      </div>
    </div>
  );
}
