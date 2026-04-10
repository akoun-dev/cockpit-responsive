import { ExternalLink, FileText, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface DocLink {
  label: string;
  url: string;
  type: 'sharepoint' | 'teams' | 'onedrive' | 'other';
}

const MODULE_DOC_LINKS: Record<string, DocLink[]> = {
  accueil: [
    { label: 'Rapports de synthèse', url: '#sharepoint-rapports', type: 'sharepoint' },
    { label: 'Fichiers de données', url: '#onedrive-data', type: 'onedrive' },
  ],
  gouvernance: [
    { label: 'PV Conseil d\'Administration', url: '#sharepoint-ca', type: 'sharepoint' },
    { label: 'États financiers', url: '#sharepoint-etats-fin', type: 'sharepoint' },
    { label: 'Dossiers AG', url: '#teams-ag', type: 'teams' },
  ],
  finance: [
    { label: 'États financiers OHADA', url: '#sharepoint-ohada', type: 'sharepoint' },
    { label: 'Rapports budget', url: '#sharepoint-budget', type: 'sharepoint' },
    { label: 'Fichiers D365', url: '#onedrive-d365', type: 'onedrive' },
  ],
  operationnel: [
    { label: 'Rapports projets', url: '#sharepoint-projets', type: 'sharepoint' },
    { label: 'Contrats opérateurs (PDF)', url: '#sharepoint-contrats', type: 'sharepoint' },
    { label: 'Fichiers techniques', url: '#teams-tech', type: 'teams' },
  ],
  rh: [
    { label: 'Documents RH', url: '#sharepoint-rh', type: 'sharepoint' },
    { label: 'Plan de formation', url: '#onedrive-formation', type: 'onedrive' },
  ],
  risque: [
    { label: 'Registre des risques', url: '#sharepoint-risques', type: 'sharepoint' },
    { label: 'Plans d\'actions', url: '#teams-actions', type: 'teams' },
  ],
  pta: [
    { label: 'Documents PTA', url: '#sharepoint-pta', type: 'sharepoint' },
    { label: 'Suivi objectifs', url: '#onedrive-objectifs', type: 'onedrive' },
  ],
};

const TYPE_ICONS: Record<string, string> = {
  sharepoint: '📁',
  teams: '💬',
  onedrive: '☁️',
  other: '📄',
};

interface ExternalDocLinksProps {
  moduleId: string;
}

export function ExternalDocLinks({ moduleId }: ExternalDocLinksProps) {
  const links = MODULE_DOC_LINKS[moduleId] ?? [];
  if (links.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
          <FolderOpen className="h-3.5 w-3.5" />
          Documents
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {links.map((link, i) => (
          <DropdownMenuItem key={i} asChild>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 cursor-pointer"
            >
              <span className="text-sm">{TYPE_ICONS[link.type]}</span>
              <span className="flex-1 text-sm">{link.label}</span>
              <ExternalLink className="h-3 w-3 text-muted-foreground" />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
