import { FileSpreadsheet, FileText, Presentation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { exportToExcel, exportToPdf, exportToPptx } from '@/lib/export-utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { KpiValue } from '@/types';

interface ExportButtonsProps {
  data: KpiValue[];
  screenLabel: string;
}

export function ExportButtons({ data, screenLabel }: ExportButtonsProps) {
  if (!data.length) return null;

  return (
    <div className="flex items-center gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => exportToExcel(data, screenLabel)}
          >
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Exporter en Excel</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => exportToPdf(data, screenLabel)}
          >
            <FileText className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Exporter en PDF</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => exportToPptx(data, screenLabel)}
          >
            <Presentation className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Exporter en PowerPoint</TooltipContent>
      </Tooltip>
    </div>
  );
}
