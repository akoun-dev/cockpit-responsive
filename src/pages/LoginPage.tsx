import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import logoAnsut from '@/assets/logo-ansut.jpg';

const LoginPage = () => {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    const { error: loginError } = await signIn(email, password);
    setLoading(false);
    if (loginError) {
      setError(loginError);
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleLogin();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-8 p-8 animate-fade-in">
        <div className="flex flex-col items-center space-y-4">
          <img src={logoAnsut} alt="Logo ANSUT" className="h-24 w-auto object-contain" />
          <div className="text-center">
            <h1 className="text-xl font-semibold text-foreground">Cockpit de Pilotage DG</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Connectez-vous pour accéder au tableau de bord
            </p>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
          <div className="space-y-2">
            <Label htmlFor="email">Adresse email</Label>
            <Input
              id="email"
              type="email"
              placeholder="nom@ansut.ci"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Mot de passe</Label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                Mot de passe oublié ?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button className="w-full" onClick={handleLogin} disabled={loading || !email || !password}>
            {loading ? 'Connexion...' : 'Se connecter'}
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Confidentiel — Usage interne ANSUT
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
