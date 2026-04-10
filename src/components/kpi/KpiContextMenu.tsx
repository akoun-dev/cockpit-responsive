import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { Eye, Download, BarChart3, Copy } from 'lucide-react';
import { toast } from 'sonner';

interface KpiContextMenuProps {
  children: React.ReactNode;
  kpiLabel: string;
  kpiCode: string;
  value?: number | null;
  unit?: string;
  onViewDetail?: () => void;
}

export function KpiContextMenu({
  children,
  kpiLabel,
  kpiCode,
  value,
  unit,
  onViewDetail,
}: KpiContextMenuProps) {
  const handleCopy = () => {
    const text = `${kpiLabel}: ${value !== null && value !== undefined ? value.toLocaleString('fr-FR') : 'N/A'} ${unit || ''}`;
    navigator.clipboard.writeText(text);
    toast.success('Valeur copiée');
  };

  const handleExportCsv = () => {
    const csv = `Code,Label,Valeur,Unité\n${kpiCode},"${kpiLabel}",${value ?? ''},${unit ?? ''}`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${kpiCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('KPI exporté en CSV');
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        {onViewDetail && (
          <ContextMenuItem onClick={onViewDetail}>
            <Eye className="mr-2 h-4 w-4" />
            Voir le détail
          </ContextMenuItem>
        )}
        <ContextMenuItem onClick={handleCopy}>
          <Copy className="mr-2 h-4 w-4" />
          Copier la valeur
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={handleExportCsv}>
          <Download className="mr-2 h-4 w-4" />
          Exporter en CSV
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
