import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  ChevronDown,
  ChevronRight,
  Building2,
  FolderOpen,
  Layers,
  Users,
  Minus,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { OrgEmployeeListDialog, type OrgNodePath } from '@/components/screens/rh/OrgEmployeeListDialog';

interface OrgNode {
  label: string;
  level: 'direction' | 'department' | 'service';
  count: number;
  activeCount: number;
  path: OrgNodePath;
  children: OrgNode[];
}

function buildTree(
  employees: Array<{
    direction: string;
    department: string | null;
    service: string | null;
    status: string | null;
  }>
): OrgNode[] {
  const dirMap = new Map<
    string,
    Map<string, Map<string, { total: number; active: number }>>
  >();

  for (const e of employees) {
    const dir = e.direction || 'Non défini';
    const dep = e.department || 'Non défini';
    const svc = e.service || 'Non défini';
    const isActive = e.status === 'actif';

    if (!dirMap.has(dir)) dirMap.set(dir, new Map());
    const depMap = dirMap.get(dir)!;
    if (!depMap.has(dep)) depMap.set(dep, new Map());
    const svcMap = depMap.get(dep)!;
    if (!svcMap.has(svc)) svcMap.set(svc, { total: 0, active: 0 });
    const c = svcMap.get(svc)!;
    c.total++;
    if (isActive) c.active++;
  }

  const tree: OrgNode[] = [];

  for (const [dir, depMap] of Array.from(dirMap.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  )) {
    let dirTotal = 0;
    let dirActive = 0;
    const depNodes: OrgNode[] = [];

    for (const [dep, svcMap] of Array.from(depMap.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    )) {
      let depTotal = 0;
      let depActive = 0;
      const svcNodes: OrgNode[] = [];

      for (const [svc, counts] of Array.from(svcMap.entries()).sort((a, b) =>
        a[0].localeCompare(b[0])
      )) {
        svcNodes.push({
          label: svc,
          level: 'service',
          count: counts.total,
          activeCount: counts.active,
          path: { direction: dir, department: dep, service: svc },
          children: [],
        });
        depTotal += counts.total;
        depActive += counts.active;
      }

      depNodes.push({
        label: dep,
        level: 'department',
        count: depTotal,
        activeCount: depActive,
        path: { direction: dir, department: dep },
        children: svcNodes,
      });
      dirTotal += depTotal;
      dirActive += depActive;
    }

    tree.push({
      label: dir,
      level: 'direction',
      count: dirTotal,
      activeCount: dirActive,
      path: { direction: dir },
      children: depNodes,
    });
  }

  return tree;
}

const levelConfig = {
  direction: {
    icon: Building2,
    bg: 'bg-primary/10',
    text: 'text-primary',
    border: 'border-primary/20',
    label: 'Direction',
  },
  department: {
    icon: FolderOpen,
    bg: 'bg-accent/60',
    text: 'text-accent-foreground',
    border: 'border-accent',
    label: 'Département',
  },
  service: {
    icon: Layers,
    bg: 'bg-muted',
    text: 'text-muted-foreground',
    border: 'border-border',
    label: 'Service',
  },
};

function OrgTreeNode({
  node,
  expanded,
  onToggle,
  onShowEmployees,
}: {
  node: OrgNode;
  expanded: Set<string>;
  onToggle: (key: string) => void;
  onShowEmployees: (node: OrgNode) => void;
}) {
  const hasChildren = node.children.length > 0;
  const key = `${node.level}:${node.label}`;
  const isOpen = expanded.has(key);
  const cfg = levelConfig[node.level];
  const Icon = cfg.icon;

  const indents: Record<string, string> = {
    direction: 'ml-0',
    department: 'ml-6',
    service: 'ml-12',
  };

  return (
    <div>
      <div
        className={cn(
          'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all hover:shadow-sm',
          cfg.border,
          cfg.bg,
          indents[node.level]
        )}
        onClick={() => hasChildren && onToggle(key)}
      >
        {hasChildren ? (
          isOpen ? (
            <ChevronDown className={cn('h-4 w-4 shrink-0', cfg.text)} />
          ) : (
            <ChevronRight className={cn('h-4 w-4 shrink-0', cfg.text)} />
          )
        ) : (
          <span className="w-4" />
        )}
        <Icon className={cn('h-5 w-5 shrink-0', cfg.text)} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate">{node.label}</p>
          <p className="text-xs text-muted-foreground">{cfg.label}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="secondary" className="text-xs gap-1">
            <Users className="h-3 w-3" />
            {node.count}
          </Badge>
          {node.activeCount < node.count && (
            <Badge
              variant="outline"
              className="text-xs text-emerald-600 border-emerald-200"
            >
              {node.activeCount} actifs
            </Badge>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Voir les employés"
            onClick={(e) => { e.stopPropagation(); onShowEmployees(node); }}
          >
            <Users className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {isOpen &&
        hasChildren &&
        node.children.map((child) => (
          <OrgTreeNode
            key={`${child.level}:${child.label}`}
            node={child}
            expanded={expanded}
            onToggle={onToggle}
            onShowEmployees={onShowEmployees}
          />
        ))}
    </div>
  );
}

export function RhOrganigrammeTab() {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedNode, setSelectedNode] = useState<OrgNode | null>(null);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees-orgchart'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, matricule, gender, direction, department, service, position, status, program_mtnd, hire_date, email, phone, photo_url');
      if (error) throw error;
      return data;
    },
  });

  const activeEmployees = useMemo(() => employees.filter(e => e.status === 'actif'), [employees]);
  const tree = useMemo(() => buildTree(activeEmployees), [activeEmployees]);

  const allKeys = useMemo(() => {
    const keys = new Set<string>();
    function walk(nodes: OrgNode[]) {
      for (const n of nodes) {
        if (n.children.length > 0) {
          keys.add(`${n.level}:${n.label}`);
          walk(n.children);
        }
      }
    }
    walk(tree);
    return keys;
  }, [tree]);

  const toggle = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = () => setExpanded(new Set(allKeys));
  const collapseAll = () => setExpanded(new Set());

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Aucun employé trouvé pour construire l'organigramme.
      </div>
    );
  }

  // Summary stats
  const totalDirs = tree.length;
  const totalDeps = tree.reduce((s, d) => s + d.children.length, 0);
  const totalSvcs = tree.reduce(
    (s, d) => s + d.children.reduce((s2, dep) => s2 + dep.children.length, 0),
    0
  );
  const totalEmps = tree.reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Directions', value: totalDirs, icon: Building2 },
          { label: 'Départements', value: totalDeps, icon: FolderOpen },
          { label: 'Services', value: totalSvcs, icon: Layers },
          { label: 'Employés', value: totalEmps, icon: Users },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={expandAll}>
          <Plus className="h-4 w-4 mr-1" /> Tout déplier
        </Button>
        <Button variant="outline" size="sm" onClick={collapseAll}>
          <Minus className="h-4 w-4 mr-1" /> Tout replier
        </Button>
      </div>

      {/* Tree */}
      <div className="space-y-1">
        {tree.map((node) => (
          <OrgTreeNode
            key={`${node.level}:${node.label}`}
            node={node}
            expanded={expanded}
            onToggle={toggle}
            onShowEmployees={setSelectedNode}
          />
        ))}
      </div>

      <OrgEmployeeListDialog
        open={!!selectedNode}
        onOpenChange={(o) => { if (!o) setSelectedNode(null); }}
        nodeLabel={selectedNode?.label || ''}
        nodeLevel={selectedNode?.level || ''}
        path={selectedNode?.path || { direction: '' }}
        employees={employees}
      />
    </div>
  );
}
