import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Target, Lock, Loader2, ArrowRight, Eye, EyeOff, Zap } from 'lucide-react';

interface AuthViewProps {
  initialMode?: 'login' | 'register';
  onOfflineLogin?: () => void;
}

export default function AuthView({ initialMode = 'login', onOfflineLogin }: AuthViewProps) {
  // Check URL parameters for mode
  const urlParams = new URLSearchParams(window.location.search);
  const urlMode = urlParams.get('mode') === 'register' ? 'register' : 'login';
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(urlMode === 'login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsLogin(urlMode === 'login');
  }, [urlMode]);

  const handleGoogleLogin = async () => {
    setError(null);
    setMessage(null);
    setGoogleLoading(true);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
        scopes: 'https://www.googleapis.com/auth/calendar.events',
      },
    });

    if (error) {
      setError(error.message);
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setMessage('Cadastro realizado! Verifique seu e-mail para confirmar a conta (se necessário).');
      }
    } catch (err: any) {
      setError(err.message || 'Ocorreu um erro durante a autenticação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070d] text-zinc-100 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 font-sans relative overflow-hidden selection:bg-indigo-500 selection:text-white">
      {/* Background Subtle Mesh & Grid Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 30%, rgba(99, 102, 241, 0.15), transparent 70%), 
                            radial-gradient(circle at 50% 80%, rgba(168, 85, 247, 0.1), transparent 70%),
                            linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)`,
          backgroundSize: '100% 100%, 100% 100%, 32px 32px, 32px 32px'
        }}
      />

      {/* App Logo & Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center z-10 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
            <Target className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white font-syne">
            Organiza <span className="text-indigo-400">Hub</span>
          </h1>
        </div>
        <p className="mt-3 text-center text-sm text-zinc-400">
          Organiza Hub é a sua aplicação pessoal para gerir tarefas, notas, hábitos e calendário, com sugestões geradas por inteligência artificial.
        </p>
      </div>

      {/* Main Card */}
      <div className="w-full sm:max-w-[420px] z-10">
        <div className="bg-[#11111a]/90 backdrop-blur-xl rounded-2xl border border-zinc-800/80 shadow-2xl shadow-black/80 overflow-hidden">

          {/* Top Tabs (Entrar / Criar conta) */}
          <div className="grid grid-cols-2 border-b border-zinc-800/60 bg-[#0d0d15]/50 text-sm font-medium">
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(null); setMessage(null); }}
              className={`py-3.5 text-center transition-all relative ${isLogin
                  ? 'text-indigo-400 font-semibold bg-indigo-500/5'
                  : 'text-zinc-500 hover:text-zinc-300'
                }`}
            >
              Entrar
              {isLogin && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setError(null); setMessage(null); }}
              className={`py-3.5 text-center transition-all relative ${!isLogin
                  ? 'text-indigo-400 font-semibold bg-indigo-500/5'
                  : 'text-zinc-500 hover:text-zinc-300'
                }`}
            >
              Criar conta
              {!isLogin && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
              )}
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <p className="text-center text-sm text-zinc-400">
              {isLogin ? 'Entre na sua conta para continuar.' : 'Crie sua conta para começar.'}
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* E-mail Field */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  E-mail
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400 text-sm font-medium">
                    @
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-9 pr-3.5 py-2.5 bg-[#090910] border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                    placeholder="nome@exemplo.com"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-medium text-zinc-300">
                    Senha
                  </label>
                  {isLogin && (
                    <a href="#forgot" onClick={(e) => { e.preventDefault(); setMessage('Entre em contato com o suporte para redefinir sua senha.'); }} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                      Esqueceu?
                    </a>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-zinc-500" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-9 pr-10 py-2.5 bg-[#090910] border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-950/40 border border-red-900/50 p-3">
                  <p className="text-xs text-red-300 leading-normal">{error}</p>
                </div>
              )}

              {message && (
                <div className="rounded-xl bg-emerald-950/40 border border-emerald-900/50 p-3">
                  <p className="text-xs text-emerald-300 leading-normal">{message}</p>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-600/25 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {isLogin ? 'Acessar Sistema' : 'Criar Conta'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-zinc-800/80" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-semibold">
                <span className="px-3 bg-[#11111a] text-zinc-500">
                  OU CONTINUAR COM
                </span>
              </div>
            </div>

            {/* Google Login Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full flex justify-center items-center gap-2.5 py-2.5 px-4 border border-zinc-800 rounded-xl text-xs font-medium text-zinc-200 bg-[#161622] hover:bg-[#1c1c2b] active:scale-[0.99] disabled:opacity-70 transition-all"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3c-7.5 0-14 4.2-17.7 10.4z" />
                  <path fill="#4CAF50" d="M24 45c5.5 0 10.4-1.9 14.3-5.1l-6.6-5.6c-2.1 1.5-4.8 2.5-7.7 2.5-5.2 0-9.6-3.3-11.3-8l-6.6 5.1C9.9 40.6 16.4 45 24 45z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.6l6.6 5.6C41.4 36 45 30.5 45 24c0-1.4-.1-2.4-.4-3.5z" />
                </svg>
              )}
              Google Account
            </button>

            {/* Dev Offline Bypass Button */}
            {onOfflineLogin && (
              <button
                type="button"
                onClick={onOfflineLogin}
                className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-indigo-900/50 rounded-xl text-xs font-semibold text-indigo-400 bg-indigo-950/20 hover:bg-indigo-950/40 active:scale-[0.99] transition-all"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Modo Offline (Admin23)
              </button>
            )}

            {/* Footer Links */}
            <div className="pt-2 text-center text-xs text-zinc-500 leading-relaxed space-x-4">
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 hover:underline hover:text-indigo-300 transition-colors"
              >
                Política de Privacidade
              </a>
              <span className="text-zinc-700">|</span>
              <a
                href="/terms-of-service"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 hover:underline hover:text-indigo-300 transition-colors"
              >
                Termos de Serviço
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
