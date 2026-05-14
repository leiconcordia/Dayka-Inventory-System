import { useState, type FormEvent } from 'react';
import { LogIn } from 'lucide-react';

type LoginProps = {
  onLogin: () => void;
};

const AUTH_USERNAME = 'admin';
const AUTH_PASSWORD = 'admin123';

export function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    const isValid = username.trim() === AUTH_USERNAME && password === AUTH_PASSWORD;

    if (!isValid) {
      setError('Invalid username or password.');
      setLoading(false);
      return;
    }

    sessionStorage.setItem('dayka-bakeshop-authenticated', 'true');
    onLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.9),_rgba(245,245,245,0.96)_40%,_rgba(232,232,232,1))] p-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card/95 shadow-2xl shadow-black/10 overflow-hidden">
        <div className="px-8 pt-10 pb-6 text-center border-b border-border/60 bg-gradient-to-b from-white to-muted/40">
          <div className="mx-auto mb-5 flex items-center justify-center">
            <div className="rounded-2xl bg-white p-3 shadow-sm border border-border">
              <img src="/src/imports/image.png" alt="Dayka Bakeshop" className="h-20 w-auto" />
            </div>
          </div>
          <h1 className="text-3xl">Inventory System</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to manage the bakeshop inventory.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-8 py-8">
          <label className="block space-y-2">
            <span className="text-sm">Username</span>
            <input
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="w-full rounded-xl border border-border bg-input-background px-4 py-3 outline-none transition focus:ring-2 focus:ring-ring"
              placeholder="Enter username"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-border bg-input-background px-4 py-3 outline-none transition focus:ring-2 focus:ring-ring"
              placeholder="Enter password"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary px-4 py-3 text-primary-foreground flex items-center justify-center gap-2 transition hover:opacity-90 disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}