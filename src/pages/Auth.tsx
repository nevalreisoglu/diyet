import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Leaf, Mail, Lock, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { KvkkFooterLink } from '@/components/KvkkFooterLink';
import {
  MAX_PASSWORD_LENGTH,
  PASSWORD_HINT,
  authErrorMessage,
  checkEmailFormat,
  checkNewPassword,
  checkSignupEmail,
  classifyAuthError,
  clearAttempts,
  formatWait,
  readAttempts,
  recordFailedAttempt,
  remainingLockSeconds,
} from '@/lib/authSecurity';

const MAX_NAME_LENGTH = 60;

const Auth = () => {
  // Tanıtım sayfasındaki düğmeler kayıt formunu (ve diyetisyen seçimini) hazır açar
  const [isLogin, setIsLogin] = useState(() => new URLSearchParams(window.location.search).get('mode') !== 'signup');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'client' | 'dietitian'>(() => (new URLSearchParams(window.location.search).get('role') === 'dietitian' ? 'dietitian' : 'client'));
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  // Onay bekleyen adres: "onay e-postasını yeniden gönder" düğmesini açar
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(() => remainingLockSeconds(readAttempts(), Date.now()));
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate('/');
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate('/');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Bekleme süresi geri sayımı
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => setLockSeconds(remainingLockSeconds(readAttempts(), Date.now())), 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  const clearMessages = () => {
    setFormError(null);
    setEmailSuggestion(null);
    setUnconfirmedEmail(null);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    const check = checkEmailFormat(email);
    if (!check.ok) {
      setFormError(check.message);
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(check.email, { redirectTo });

      if (error) {
        const kind = classifyAuthError(error);
        // Yalnızca hesap hakkında bilgi vermeyen hatalar gösterilir
        if (kind === 'rate_limited' || kind === 'network' || kind === 'invalid_email' || kind === 'captcha') {
          setFormError(authErrorMessage(error));
          return;
        }
      }

      // Hesap olsa da olmasa da aynı mesaj: adresin kayıtlı olup olmadığı anlaşılmasın
      toast({
        title: 'Gelen kutunuzu kontrol edin',
        description: 'Bu adrese kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderildi. Bağlantı bir süre sonra geçersiz olur.',
      });
      setIsForgotPassword(false);
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!unconfirmedEmail) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: unconfirmedEmail,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) {
        setFormError(authErrorMessage(error));
        return;
      }
      toast({ title: 'Onay e-postası gönderildi', description: 'Gelen kutunuzu ve gereksiz (spam) klasörünü kontrol edin.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (isLogin) {
      const wait = remainingLockSeconds(readAttempts(), Date.now());
      if (wait > 0) {
        setLockSeconds(wait);
        return;
      }
    }

    const emailCheck = isLogin ? checkEmailFormat(email) : checkSignupEmail(email);
    if (!emailCheck.ok) {
      setFormError(emailCheck.message);
      setEmailSuggestion(emailCheck.suggestion ?? null);
      return;
    }
    const cleanEmail = emailCheck.email;

    if (!password) {
      setFormError('Şifrenizi girin.');
      return;
    }

    if (!isLogin) {
      const passwordError = checkNewPassword(password, cleanEmail);
      if (passwordError) {
        setFormError(passwordError);
        return;
      }
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        clearAttempts();
        toast({
          title: 'Hoş geldiniz!',
          description: 'Başarıyla giriş yaptınız.',
        });
      } else {
        const redirectUrl = `${window.location.origin}/`;

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              display_name: displayName.trim().slice(0, MAX_NAME_LENGTH),
              role,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          toast({
            title: 'Hesap oluşturuldu!',
            description: 'Başarıyla kayıt oldunuz.',
          });
        } else {
          // E-posta onayı açıkken: adres zaten kayıtlı olsa da aynı mesaj gösterilir
          toast({
            title: 'E-postanızı onaylayın',
            description: 'Adresinize bir onay bağlantısı gönderdik. Bağlantıya dokunduktan sonra giriş yapabilirsiniz.',
          });
          setPassword('');
          setIsLogin(true);
        }
      }
    } catch (error: unknown) {
      const kind = classifyAuthError(error);

      if (isLogin && kind === 'invalid_credentials') {
        const state = recordFailedAttempt();
        setLockSeconds(remainingLockSeconds(state, Date.now()));
      }
      if (kind === 'email_not_confirmed') {
        setUnconfirmedEmail(cleanEmail);
      }
      setFormError(authErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: () => void) => {
    clearMessages();
    setPassword('');
    next();
  };

  const messages = (
    <>
      {formError && (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <p>{formError}</p>
          {emailSuggestion && (
            <button
              type="button"
              onClick={() => {
                setEmail(emailSuggestion);
                clearMessages();
              }}
              className="mt-1 font-medium underline"
            >
              Evet, {emailSuggestion} olarak düzelt
            </button>
          )}
          {unconfirmedEmail && (
            <button type="button" onClick={handleResendConfirmation} disabled={loading} className="mt-1 font-medium underline">
              Onay e-postasını yeniden gönder
            </button>
          )}
        </div>
      )}
      {isLogin && !isForgotPassword && lockSeconds > 0 && (
        <p role="status" className="rounded-xl border border-border bg-secondary/50 p-3 text-sm text-foreground">
          Çok fazla hatalı deneme yapıldı. {formatWait(lockSeconds)} sonra yeniden deneyebilirsiniz. Şifrenizi hatırlamıyorsanız "Şifremi Unuttum"u kullanın.
        </p>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-background gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in">
          <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-glow">
            <Leaf className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Beslenme Günlüğü</h1>
          <p className="text-muted-foreground mt-2">
            {isForgotPassword
              ? 'Şifrenizi sıfırlayın'
              : isLogin
              ? 'Hesabınıza giriş yapın'
              : 'Yeni hesap oluşturun'}
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-card animate-slide-up">
          {isForgotPassword ? (
            <form onSubmit={handleForgotPassword} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground">
                  E-posta
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@email.com"
                    required
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={254}
                    className="pl-10 bg-background border-input"
                  />
                </div>
              </div>

              {messages}

              <Button
                type="submit"
                className="w-full gradient-primary text-primary-foreground hover:opacity-90"
                disabled={loading}
              >
                {loading ? 'Gönderiliyor...' : 'Sıfırlama Linki Gönder'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label className="text-foreground">Hesap türü</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { value: 'client', label: 'Danışanım', desc: 'Beslenmemi takip edeceğim' },
                      { value: 'dietitian', label: 'Diyetisyenim', desc: 'Danışanlarımı yöneteceğim' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRole(opt.value)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          role === opt.value ? 'border-primary bg-primary/10' : 'border-border bg-background hover:bg-secondary/50'
                        }`}
                      >
                        <p className="text-sm font-medium text-foreground">{opt.label}</p>
                        <p className="text-[11px] text-muted-foreground">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="displayName" className="text-foreground">
                    {role === 'dietitian' ? 'Ad Soyad' : 'Takma ad'}
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="displayName"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={role === 'dietitian' ? 'Adınız Soyadınız' : 'Takma adınız'}
                    autoComplete={role === 'dietitian' ? 'name' : 'nickname'}
                    maxLength={MAX_NAME_LENGTH}
                      className="pl-10 bg-background border-input"
                    />
                  </div>
                  {role !== 'dietitian' && (
                    <p className="text-xs text-muted-foreground">Gerçek adınızı yazmayın; diyetisyeniniz sizi bu takma adla görür.</p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground">
                  E-posta
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@email.com"
                    required
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={254}
                    className="pl-10 bg-background border-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-foreground">
                    Şifre
                  </Label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => switchMode(() => setIsForgotPassword(true))}
                      className="text-xs text-primary hover:underline"
                    >
                      Şifremi Unuttum
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    maxLength={MAX_PASSWORD_LENGTH}
                    className="pl-10 bg-background border-input"
                  />
                </div>
                {!isLogin && <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>}
              </div>

              {messages}

              <Button
                type="submit"
                className="w-full gradient-primary text-primary-foreground hover:opacity-90"
                disabled={loading || (isLogin && lockSeconds > 0)}
              >
                {loading ? 'Yükleniyor...' : isLogin ? 'Giriş Yap' : 'Kayıt Ol'}
              </Button>
            </form>
          )}

          <div className="mt-6 text-center">
            {isForgotPassword ? (
              <button
                type="button"
                onClick={() => switchMode(() => setIsForgotPassword(false))}
                className="text-sm text-primary hover:underline"
              >
                Giriş sayfasına dön
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode(() => setIsLogin(!isLogin))}
                className="text-sm text-primary hover:underline"
              >
                {isLogin
                  ? 'Hesabınız yok mu? Kayıt olun'
                  : 'Zaten hesabınız var mı? Giriş yapın'}
              </button>
            )}
          </div>

          <KvkkFooterLink className="mt-4" />
        </div>
      </div>
    </div>
  );
};

export default Auth;
