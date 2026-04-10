import { useAppStore } from '@/stores/useAppStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Shield, Bell, Palette, SlidersHorizontal, Globe, HelpCircle, Camera, Monitor, Moon, Sun, LogOut, FileBarChart } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { ReportSchedulePanel } from './ReportSchedulePanel';

type Section = 'profile' | 'security' | 'notifications' | 'preferences' | 'reports' | 'theme' | 'language' | 'help';

const SECTIONS: { key: Section; label: string; icon: React.ReactNode }[] = [
  { key: 'profile', label: 'Profil', icon: <User className="h-4 w-4" /> },
  { key: 'security', label: 'Sécurité', icon: <Shield className="h-4 w-4" /> },
  { key: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { key: 'preferences', label: 'Préférences', icon: <SlidersHorizontal className="h-4 w-4" /> },
  { key: 'reports', label: 'Rapports auto', icon: <FileBarChart className="h-4 w-4" /> },
  { key: 'theme', label: 'Thème', icon: <Palette className="h-4 w-4" /> },
  { key: 'language', label: 'Langue', icon: <Globe className="h-4 w-4" /> },
  { key: 'help', label: 'Aide & Support', icon: <HelpCircle className="h-4 w-4" /> },
];

const NOTIF_FIELDS = [
  { key: 'notif_alertes_critiques' as const, label: 'Alertes critiques' },
  { key: 'notif_approbations' as const, label: 'Approbations requises' },
  { key: 'notif_mises_a_jour' as const, label: 'Mises à jour système' },
  { key: 'notif_newsletters' as const, label: 'Newsletters' },
  { key: 'notif_email' as const, label: 'Notifications par email' },
  { key: 'notif_sms' as const, label: 'Notifications par SMS' },
  { key: 'notif_push' as const, label: 'Notifications push' },
];

export function ParametresScreen() {
  const [section, setSection] = useState<Section>('profile');
  const user = useAppStore((s) => s.user);
  const { prefs, loading, updatePrefs } = useUserPreferences();

  const initials = user?.fullName
    ? user.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <SlidersHorizontal className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-52 shrink-0 hidden md:block">
          <nav className="space-y-1">
            {SECTIONS.map((s) => (
              <button
                key={s.key}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors text-left',
                  section === s.key
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
                onClick={() => setSection(s.key)}
              >
                {s.icon}
                {s.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 max-w-2xl space-y-6">
          {/* Mobile section selector */}
          <div className="flex gap-2 flex-wrap md:hidden">
            {SECTIONS.map((s) => (
              <Button
                key={s.key}
                size="sm"
                variant={section === s.key ? 'default' : 'outline'}
                onClick={() => setSection(s.key)}
                className="gap-1.5"
              >
                {s.icon}
                {s.label}
              </Button>
            ))}
          </div>

          {section === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Profil Utilisateur</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 text-lg">
                    <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-foreground">{user?.fullName || 'Utilisateur'}</p>
                    <p className="text-sm text-muted-foreground">{user?.role || 'N/A'}</p>
                    <Button size="sm" variant="outline" className="mt-2 gap-1.5">
                      <Camera className="h-3.5 w-3.5" />
                      Changer photo
                    </Button>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Nom complet</Label>
                    <Input value={user?.fullName || ''} readOnly className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <Input value={user?.email || ''} readOnly className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Rôle</Label>
                    <div className="mt-1">
                      <Badge variant="secondary" className="text-sm">{user?.role || 'N/A'}</Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Direction</Label>
                    <Input value={user?.direction || 'N/A'} readOnly className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Téléphone</Label>
                    <Input value="+225 XX XX XX XX" readOnly className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Fuseau horaire</Label>
                    <Input value="GMT+0 (Abidjan)" readOnly className="mt-1" />
                  </div>
                </div>
                <Button variant="outline" className="mt-2">Modifier profil</Button>
              </CardContent>
            </Card>
          )}

          {section === 'security' && (
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-lg">Mot de passe</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">Dernier changement : 15/01/2026</p>
                  <Button size="sm" variant="outline">Changer le mot de passe</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-lg">Authentification à deux facteurs (2FA)</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Statut : Activée</p>
                      <p className="text-xs text-muted-foreground">Méthode : SMS</p>
                    </div>
                    <Switch checked={true} />
                  </div>
                  <Button size="sm" variant="outline">Changer méthode</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-lg">Sessions actives</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">Chrome — Windows</p>
                          <p className="text-xs text-muted-foreground">Session actuelle</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">Active</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">Safari — iPhone</p>
                          <p className="text-xs text-muted-foreground">Dernière activité : il y a 2h</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">Active</Badge>
                    </div>
                  </div>
                  <Button size="sm" variant="destructive" className="gap-1.5">
                    <LogOut className="h-3.5 w-3.5" />
                    Déconnecter toutes les sessions
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {section === 'notifications' && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Préférences de notifications</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {loading ? (
                  Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between py-1">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-5 w-9 rounded-full" />
                    </div>
                  ))
                ) : (
                  NOTIF_FIELDS.map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between py-1">
                      <Label className="text-sm">{label}</Label>
                      <Switch
                        checked={prefs[key]}
                        onCheckedChange={(v) => {
                          updatePrefs({ [key]: v });
                          toast.success('Préférence enregistrée');
                        }}
                      />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {section === 'preferences' && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Préférences d'affichage</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {loading ? (
                  <Skeleton className="h-20 w-full" />
                ) : (
                  <>
                    <div>
                      <Label className="text-sm">Dashboard par défaut</Label>
                      <p className="text-xs text-muted-foreground mt-1">L'écran affiché à la connexion</p>
                      <Input value={prefs.default_screen} readOnly className="mt-2 max-w-xs" />
                    </div>
                    <div>
                      <Label className="text-sm">Format de date</Label>
                      <Input value={prefs.date_format} readOnly className="mt-2 max-w-xs" />
                    </div>
                    <div>
                      <Label className="text-sm">Devise</Label>
                      <Input value="FCFA" readOnly className="mt-2 max-w-xs" />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {section === 'reports' && <ReportSchedulePanel />}

          {section === 'theme' && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Apparence</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                {loading ? (
                  <Skeleton className="h-24 w-full" />
                ) : (
                  <>
                    <div>
                      <Label className="text-sm mb-3 block">Thème</Label>
                      <div className="flex gap-2">
                        {([
                          { key: 'light', label: 'Clair', icon: <Sun className="h-4 w-4" /> },
                          { key: 'dark', label: 'Sombre', icon: <Moon className="h-4 w-4" /> },
                          { key: 'auto', label: 'Auto', icon: <Monitor className="h-4 w-4" /> },
                        ] as const).map((t) => (
                          <Button
                            key={t.key}
                            variant={prefs.theme === t.key ? 'default' : 'outline'}
                            size="sm"
                            className="gap-1.5"
                            onClick={() => {
                              updatePrefs({ theme: t.key });
                              toast.success('Thème enregistré');
                            }}
                          >
                            {t.icon}
                            {t.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm mb-3 block">Couleur d'accent</Label>
                      <div className="flex gap-3">
                        {[
                          { key: 'blue', color: 'bg-blue-600' },
                          { key: 'green', color: 'bg-green-600' },
                          { key: 'red', color: 'bg-red-600' },
                          { key: 'purple', color: 'bg-purple-600' },
                          { key: 'orange', color: 'bg-orange-600' },
                        ].map((c) => (
                          <button
                            key={c.key}
                            className={cn(
                              'h-8 w-8 rounded-full transition-all',
                              c.color,
                              prefs.accent_color === c.key
                                ? 'ring-2 ring-offset-2 ring-foreground scale-110'
                                : 'opacity-60 hover:opacity-100'
                            )}
                            onClick={() => {
                              updatePrefs({ accent_color: c.key });
                              toast.success('Couleur enregistrée');
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {section === 'language' && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Langue</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm">Langue de l'interface</Label>
                  <div className="flex gap-2 mt-2">
                    <Button
                      variant={prefs.language === 'fr' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        updatePrefs({ language: 'fr' });
                        toast.success('Langue enregistrée');
                      }}
                    >
                      Français
                    </Button>
                    <Button variant="outline" size="sm" disabled>English (bientôt)</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {section === 'help' && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Aide & Support</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Pour toute question, consultez le Knowledge Hub ou contactez l'équipe support.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">Consulter le Knowledge Hub</Button>
                  <Button variant="outline" size="sm">Contacter le support</Button>
                </div>
                <Separator />
                <div>
                  <p className="text-xs text-muted-foreground">Version : 2.0.0 — Février 2026</p>
                  <p className="text-xs text-muted-foreground">Cockpit ANSUT — Système de pilotage</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
