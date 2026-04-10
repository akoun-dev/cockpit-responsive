import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Mail, Phone, Calendar, Building2, Briefcase, Hash, Users, MapPin, User } from 'lucide-react';
import { differenceInYears, differenceInMonths, parseISO } from 'date-fns';
import { PhotoUploadButton } from './PhotoUploadButton';

interface Employee {
  id: string;
  full_name: string;
  matricule: string;
  gender: string;
  direction: string;
  department: string | null;
  service: string | null;
  position: string | null;
  status: string | null;
  program_mtnd: string | null;
  hire_date: string | null;
  email: string | null;
  phone: string | null;
  photo_url: string | null;
}

interface EmployeeDetailDialogProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getInitials(name: string) {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function computeSeniority(hireDate: string | null): string {
  if (!hireDate) return '—';
  const start = parseISO(hireDate);
  const years = differenceInYears(new Date(), start);
  const months = differenceInMonths(new Date(), start) % 12;
  if (years > 0) return `${years} an${years > 1 ? 's' : ''}${months > 0 ? ` ${months} mois` : ''}`;
  return `${months} mois`;
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value || '—'}</p>
      </div>
    </div>
  );
}

export function EmployeeDetailDialog({ employee, open, onOpenChange }: EmployeeDetailDialogProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  if (!employee) return null;

  const isActive = employee.status === 'actif';
  const displayPhoto = photoUrl || employee.photo_url;
  const genderLabel = employee.gender === 'F' ? 'Femme' : employee.gender === 'M' ? 'Homme' : employee.gender;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setPhotoUrl(null); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              {displayPhoto && <AvatarImage src={displayPhoto} alt={employee.full_name} />}
              <AvatarFallback className="text-xl bg-primary/10 text-primary">
                {getInitials(employee.full_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="text-xl">{employee.full_name}</DialogTitle>
              <p className="text-sm text-muted-foreground">{employee.position || '—'}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={isActive ? 'default' : 'secondary'} className={isActive ? 'bg-emerald-500/15 text-emerald-700 border-emerald-200' : ''}>
                  {employee.status || 'inconnu'}
                </Badge>
                <span className="text-xs text-muted-foreground">#{employee.matricule}</span>
              </div>
              <div className="mt-2">
                <PhotoUploadButton employeeId={employee.id} onSuccess={setPhotoUrl} />
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-4">
          <InfoRow icon={Building2} label="Direction" value={employee.direction} />
          <InfoRow icon={Users} label="Département" value={employee.department} />
          <InfoRow icon={MapPin} label="Service" value={employee.service} />
          <InfoRow icon={Briefcase} label="Programme MTND" value={employee.program_mtnd} />
          <InfoRow icon={User} label="Genre" value={genderLabel} />
          <InfoRow icon={Mail} label="Email" value={employee.email} />
          <InfoRow icon={Phone} label="Téléphone" value={employee.phone} />
          <InfoRow icon={Calendar} label="Date d'embauche" value={employee.hire_date ? new Date(employee.hire_date).toLocaleDateString('fr-FR') : null} />
          <InfoRow icon={Hash} label="Ancienneté" value={computeSeniority(employee.hire_date)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
