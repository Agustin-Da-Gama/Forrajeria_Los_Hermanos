import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { STORE_CONFIG } from '@/data/storeConfig';
import {
  isFirebaseConfigured,
  sendFirebasePasswordReset,
  signInFirebaseAdmin,
} from '@/lib/firebase';
import { useCatalogStore } from '@/store/catalogStore';
import { resolveProductImageUrl } from '@/utils/format';

interface AdminLoginProps {
  onBackToStore: () => void;
  onAuthenticated: () => void;
}

export function AdminLogin({ onBackToStore, onAuthenticated }: AdminLoginProps) {
  const settings = useCatalogStore((s) => s.settings);
  const loginLocalAdmin = useCatalogStore((s) => s.loginLocalAdmin);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const storeName = settings.storeName || STORE_CONFIG.storeName;
  const cityShort = settings.cityShort || STORE_CONFIG.cityShort;
  const logoSrc = resolveProductImageUrl(settings.logoUrl || '/imagenes/logo.jpeg');

  const handlePasswordKeyEvent = (e: KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Ingresá tu correo o usuario y tu contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      if (isFirebaseConfigured) {
        await signInFirebaseAdmin(trimmedEmail, password);
        onAuthenticated();
      } else {
        const result = loginLocalAdmin(trimmedEmail, password);
        if (!result.ok) {
          setErrorMessage(result.error || 'Correo o contraseña incorrectos');
          return;
        }
        onAuthenticated();
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('permisos')
          ? err.message
          : 'Correo o contraseña incorrectos';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Escribí primero tu correo electrónico para enviarte el enlace de recuperación.');
      return;
    }

    setSendingReset(true);
    try {
      await sendFirebasePasswordReset(trimmedEmail);
      setInfoMessage(
        `Enviamos un correo de recuperación a ${trimmedEmail}. Revisá tu bandeja de entrada o spam.`
      );
    } catch {
      setErrorMessage('No se pudo enviar el correo de recuperación. Verificá la dirección ingresada.');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="min-h-screen bg-alabaster text-charcoal flex flex-col justify-center items-center px-3 sm:px-6 py-6 sm:py-10 relative overflow-hidden">
      {/* Decorative subtle top agro bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-agro via-agro-800 to-transparent opacity-15 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-4xl bg-surface border border-border rounded-3xl shadow-card-hover overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Brand Panel */}
        <aside className="md:col-span-5 relative bg-agro text-white p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
          <img
            src="/imagenes/local-stock-deposito.jpeg"
            alt={storeName}
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-agro-900/90 via-agro/85 to-agro-900/95"
          />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={logoSrc}
                alt={storeName}
                className="w-14 h-14 rounded-full object-cover border-2 border-limeleaf bg-white shadow-md shrink-0"
              />
              <div className="min-w-0">
                <span className="font-display font-extrabold text-base sm:text-lg text-white block leading-tight truncate">
                  {storeName}
                </span>
                <span className="text-xs text-limeleaf-100 block truncate">
                  {cityShort}
                </span>
              </div>
            </div>

            <div className="hidden md:block pt-3 space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-agro-900 bg-limeleaf px-2.5 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                Gestión del catálogo
              </span>
              <h2 className="font-display font-extrabold text-2xl text-white leading-snug">
                Control total de precios, stock y fotos
              </h2>
              <p className="text-xs text-agro-100 leading-relaxed">
                Actualizá valores por unidad o porcentaje masivo, subí fotos directo desde el celular y descargá la lista en PDF al instante.
              </p>
            </div>
          </div>

          <div className="relative z-10 hidden md:flex flex-col gap-2 pt-6 border-t border-white/15 text-xs text-agro-100">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-limeleaf shrink-0" />
              Sincronización en tiempo real con la tienda
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-limeleaf shrink-0" />
              Lista de precios en PDF lista para compartir
            </span>
          </div>
        </aside>

        {/* Right Login Form */}
        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between bg-surface">
          <div>
            <div className="mb-6 space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-agro bg-agro-50 border border-agro/20 px-2.5 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                Acceso privado
              </span>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-charcoal">
                Administración del Catálogo
              </h1>
              <p className="text-xs sm:text-sm text-slate-body">
                Ingresá con tus credenciales de administrador para continuar.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-display font-bold uppercase tracking-wide text-charcoal mb-1.5"
                >
                  {isFirebaseConfigured ? 'Correo electrónico' : 'Usuario o correo electrónico'}
                </label>
                <input
                  id="admin-email"
                  type={isFirebaseConfigured ? 'email' : 'text'}
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isFirebaseConfigured ? 'correo@tucomercio.com' : 'usuario@tucomercio.com'}
                  className="w-full h-11 px-3.5 rounded-xl bg-alabaster border border-border text-[16px] sm:text-sm text-charcoal placeholder:text-slate-body/60 focus:outline-none focus:border-agro focus:bg-white focus:ring-2 focus:ring-agro/15 transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-display font-bold uppercase tracking-wide text-charcoal"
                  >
                    Contraseña
                  </label>
                  {isFirebaseConfigured && (
                    <button
                      type="button"
                      disabled={sendingReset}
                      onClick={handlePasswordReset}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-agro hover:text-agro-800 hover:underline disabled:opacity-60"
                    >
                      <KeyRound className="w-3 h-3" />
                      {sendingReset ? 'Enviando...' : '¿Olvidaste tu contraseña?'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={handlePasswordKeyEvent}
                    onKeyUp={handlePasswordKeyEvent}
                    onBlur={() => setCapsLockOn(false)}
                    placeholder="Ingresá tu contraseña"
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-alabaster border border-border text-[16px] sm:text-sm text-charcoal placeholder:text-slate-body/60 focus:outline-none focus:border-agro focus:bg-white focus:ring-2 focus:ring-agro/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-body hover:text-charcoal hover:bg-border/40 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {capsLockOn && (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-wheat-700">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Bloq Mayús activado
                  </p>
                )}
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="text-xs sm:text-sm font-medium text-semantic-error bg-semantic-error/10 border border-semantic-error/25 rounded-xl px-3.5 py-2.5"
                >
                  {errorMessage}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="text-xs sm:text-sm font-medium text-agro bg-agro-50 border border-agro/25 rounded-xl px-3.5 py-2.5 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-touch w-full h-11 rounded-xl bg-terracotta hover:bg-terracotta-700 disabled:opacity-60 text-white font-display font-bold text-sm gap-2 shadow-sm"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'Verificando acceso...' : 'Ingresar al panel'}
              </button>
            </form>

            {!isFirebaseConfigured && (
              <div className="mt-5 p-3 rounded-xl bg-alabaster border border-border text-xs text-slate-body leading-relaxed">
                <strong className="text-charcoal font-semibold">Modo local activo:</strong> los
                cambios se guardan en este navegador hasta conectar Firebase en{' '}
                <code className="text-charcoal font-mono">.env.local</code>.
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-border flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-body">
              {isFirebaseConfigured ? 'Autenticación segura con Firebase' : 'Entorno local'}
            </span>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:border-agro bg-alabaster hover:bg-white text-xs sm:text-sm font-display font-semibold text-charcoal hover:text-agro transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver a la tienda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
