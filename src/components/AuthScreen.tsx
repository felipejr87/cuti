import { useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import './AuthScreen.css';

type Mode = 'login' | 'signup';

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'sem conexão com a internet — verifique sua rede e tente de novo';
  }
  if (lower.includes('invalid login credentials')) {
    return 'e-mail ou senha incorretos';
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'já existe uma conta com esse e-mail — tenta entrar em vez de criar uma nova';
  }
  if (lower.includes('password') && lower.includes('6 characters')) {
    return 'a senha precisa ter pelo menos 6 caracteres';
  }
  return 'não foi possível completar a ação, tenta de novo';
}

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } =
      mode === 'signup'
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName || email.split('@')[0] } },
          })
        : await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (error) setError(translateAuthError(error.message));
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <h1 className="auth-title">Cuti</h1>
        <p className="auth-tagline">Seu Cuti, o companheiro digital que te conhece de verdade.</p>
        <p className="auth-subtitle">
          {mode === 'login' ? 'Entrar na sua conta' : 'Criar conta'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label className="auth-field">
              <span>Nome</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
              />
            </label>
          )}
          <label className="auth-field">
            <span>E-mail</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="auth-field">
            <span>Senha</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button
          type="button"
          className="auth-toggle"
          onClick={() => {
            setError(null);
            setMode(mode === 'login' ? 'signup' : 'login');
          }}
        >
          {mode === 'login' ? 'Não tem conta? Criar uma' : 'Já tem conta? Entrar'}
        </button>
      </div>
    </div>
  );
}
