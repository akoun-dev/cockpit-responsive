import { Treemap, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Project {
  id: string;
  name: string;
  budget: number | null;
  programme?: { code: string; name: string } | null;
}

const PROGRAMME_COLORS: Record<string, string> = {
  AU: '#3b82f6',
  UU: '#10b981',
  GI: '#f59e0b',
  CNU: '#8b5cf6',
};

function fmt(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} Mrd`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(0)} M`;
  return n.toLocaleString('fr-FR');
}

export function ProjectTreemap({ projects }: { projects: Project[] }) {
  const grouped = projects.reduce<Record<string, { name: string; children: { name: string; size: number }[] }>>(
    (acc, p) => {
      const code = p.programme?.code ?? 'Autre';
      const progName = p.programme?.name ?? 'Autre';
      if (!acc[code]) acc[code] = { name: progName, children: [] };
      acc[code].children.push({ name: p.name, size: p.budget ?? 0 });
      return acc;
    },
    {}
  );

  const data = Object.entries(grouped).map(([code, g]) => ({
    name: g.name,
    children: g.children.filter((c) => c.size > 0),
    fill: PROGRAMME_COLORS[code] ?? '#6b7280',
  }));

  const CustomContent = (props: any) => {
    const { x, y, width, height, name, depth } = props;
    if (width < 30 || height < 20) return null;

    return (
      <g>
        <rect x={x} y={y} width={width} height={height} rx={3} fill={depth === 1 ? props.fill ?? '#6b7280' : `${props.fill ?? '#6b7280'}cc`} stroke="hsl(var(--background))" strokeWidth={2} />
        {width > 60 && height > 30 && (
          <text x={x + 6} y={y + 16} fill="#fff" fontSize={depth === 1 ? 11 : 10} fontWeight={depth === 1 ? 700 : 400}>
            {name && name.length > Math.floor(width / 7) ? name.slice(0, Math.floor(width / 7)) + '…' : name}
          </text>
        )}
      </g>
    );
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="rounded-lg border bg-popover p-2 text-xs shadow-md">
        <p className="font-semibold">{d?.name}</p>
        {d?.size != null && <p className="text-muted-foreground">{fmt(d.size)} FCFA</p>}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Répartition budgétaire par programme</CardTitle>
        <div className="flex gap-3 flex-wrap">
          {Object.entries(PROGRAMME_COLORS).map(([code, color]) => (
            <div key={code} className="flex items-center gap-1 text-xs text-muted-foreground">
              <span className="h-3 w-3 rounded" style={{ backgroundColor: color }} />
              {code}
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <Treemap data={data} dataKey="size" nameKey="name" content={<CustomContent />}>
            <Tooltip content={<CustomTooltip />} />
          </Treemap>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
