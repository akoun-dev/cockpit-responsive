import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodirMember {
  id: string;
  full_name: string;
  position: string | null;
  direction: string;
  email: string | null;
  photo_url: string | null;
  matricule: string;
}

function sortRank(position: string | null): number {
  if (!position) return 99;
  const p = position.toLowerCase();
  if (p.includes('directeur général') && !p.includes('adjoint')) return 0;
  if (p.includes('directeur général adjoint') || p.includes('dga')) return 1;
  if (p.includes('conseiller technique') || p.includes('conseiller')) return 2;
  if (p.includes('contrôleur') || p.includes('contrôle')) return 3;
  return 10;
}

function getInitials(name: string) {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function isHighlight(position: string | null) {
  if (!position) return false;
  const p = position.toLowerCase();
  return p.includes('directeur général');
}

export function CodirDirectory() {
  const [members, setMembers] = useState<CodirMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('employees')
        .select('id, full_name, position, direction, email, photo_url, matricule')
        .or('position.ilike.%Directeur%,position.ilike.%Conseiller Technique%,position.ilike.%Contrôleur%,position.ilike.%Contrôle%')
        .eq('status', 'actif')
        .order('full_name');

      const sorted = (data ?? []).sort((a, b) => {
        const ra = sortRank(a.position);
        const rb = sortRank(b.position);
        if (ra !== rb) return ra - rb;
        return a.full_name.localeCompare(b.full_name, 'fr');
      });

      setMembers(sorted as CodirMember[]);
      setLoading(false);
    })();
  }, []);

  return (
    <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Users className="h-5 w-5 text-primary" />
          Comité de Direction (CODIR)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 p-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {members.map((m) => {
              const highlight = isHighlight(m.position);
              return (
                <div
                  key={m.id}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl p-4 transition-all',
                    'bg-muted/40 backdrop-blur-sm border',
                    highlight
                      ? 'border-amber-400/60 shadow-[0_0_12px_-2px_hsl(45,90%,60%,0.25)]'
                      : 'border-border/40 hover:border-border'
                  )}
                >
                  <Avatar className={cn('h-16 w-16', highlight && 'ring-2 ring-amber-400/50')}>
                    {m.photo_url && <AvatarImage src={m.photo_url} alt={m.full_name} />}
                    <AvatarFallback className="text-sm bg-primary/10 text-primary font-semibold">
                      {getInitials(m.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-sm font-semibold text-center leading-tight">{m.full_name}</p>
                  <p className="text-xs text-muted-foreground text-center leading-tight line-clamp-2">
                    {m.position || m.direction}
                  </p>
                  <p className="text-xs text-muted-foreground/70 text-center">{m.direction}</p>
                  {m.email && (
                    <a
                      href={`mailto:${m.email}`}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
                    >
                      <Mail className="h-3 w-3" />
                      Email
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
