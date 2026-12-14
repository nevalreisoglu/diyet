import { describe, expect, it } from 'vitest';
import {
  authErrorMessage,
  checkEmailFormat,
  checkNewPassword,
  checkSignupEmail,
  classifyAuthError,
  FREE_ATTEMPTS,
  nextAttemptState,
  remainingLockSeconds,
  type AttemptState,
} from './authSecurity';

describe('checkEmailFormat', () => {
  it('geçerli adresleri kabul eder ve küçük harfe çevirir', () => {
    expect(checkEmailFormat('  Ayse.Yilmaz+diyet@Gmail.com ')).toMatchObject({ ok: true, email: 'ayse.yilmaz+diyet@gmail.com' });
    expect(checkEmailFormat('a@sirket.com.tr').ok).toBe(true);
    expect(checkEmailFormat('ad_soyad@alt.alan-adi.io').ok).toBe(true);
  });

  it('saçma adresleri reddeder', () => {
    for (const bad of ['', 'asdf', 'asdf@', '@asdf.com', 'a@b', 'a@b.c', 'a b@c.com', 'a@@b.com', 'a@b..com', '.a@b.com', 'a.@b.com', 'a..b@c.com', 'a@-b.com', 'a@b.123', 'a@b,com', 'ayşe@gmail.com']) {
      expect(checkEmailFormat(bad).ok, bad).toBe(false);
    }
  });
});

describe('checkSignupEmail', () => {
  it('geçici adresleri reddeder', () => {
    expect(checkSignupEmail('x@mailinator.com').ok).toBe(false);
    expect(checkSignupEmail('x@sub.yopmail.com').ok).toBe(false);
    expect(checkSignupEmail('test@test.com').ok).toBe(false);
  });

  it('yazım hatasında doğrusunu önerir', () => {
    const r = checkSignupEmail('Neval@gmial.com');
    expect(r.ok).toBe(false);
    expect(r.suggestion).toBe('neval@gmail.com');
  });

  it('gerçek adresleri kabul eder', () => {
    for (const good of ['a@gmail.com', 'a@hotmail.com', 'a@etiya.com', 'a@yahoo.co.uk', 'a@klinik.com.tr']) {
      expect(checkSignupEmail(good).ok, good).toBe(true);
    }
  });
});

describe('checkNewPassword', () => {
  it('zayıf şifreleri reddeder', () => {
    expect(checkNewPassword('abc123')).toMatch(/en az 8/);
    expect(checkNewPassword('abcdefgh')).toMatch(/harf ve bir rakam/);
    expect(checkNewPassword('12345678')).toMatch(/harf ve bir rakam/);
    expect(checkNewPassword('Password123')).toMatch(/yaygın/);
    expect(checkNewPassword('neval2026!', 'neval@gmail.com')).toMatch(/e-posta/);
    expect(checkNewPassword('a1'.repeat(40))).toMatch(/en fazla/);
  });

  it('makul şifreleri kabul eder', () => {
    expect(checkNewPassword('yeşil-elma42', 'neval@gmail.com')).toBeNull();
    expect(checkNewPassword('Kahvalti7Zeytin')).toBeNull();
  });
});

describe('giriş denemesi sınırı', () => {
  const fail = (n: number, start = 1_000_000): AttemptState => {
    let s: AttemptState = { failures: 0, lockedUntil: 0, lastFailure: 0 };
    for (let i = 0; i < n; i++) s = nextAttemptState(s, start + i);
    return s;
  };

  it('ilk denemelerde bekletmez, sonra süreyi katlar ve tavanı aşmaz', () => {
    const now = 1_000_000;
    expect(remainingLockSeconds(fail(FREE_ATTEMPTS - 1, now), now + 10)).toBe(0);
    expect(remainingLockSeconds(fail(FREE_ATTEMPTS, now), now + FREE_ATTEMPTS - 1)).toBe(30);
    expect(remainingLockSeconds(fail(FREE_ATTEMPTS + 1, now), now + FREE_ATTEMPTS)).toBe(60);
    expect(remainingLockSeconds(fail(40, now), now + 39)).toBe(15 * 60);
  });

  it('bir saat sonra sayacı unutur', () => {
    const s = nextAttemptState(fail(8), 1_000_000 + 2 * 60 * 60_000);
    expect(s.failures).toBe(1);
    expect(s.lockedUntil).toBe(0);
  });
});

describe('hata mesajları', () => {
  it('bilinen hataları sınıflandırır', () => {
    expect(classifyAuthError({ message: 'Invalid login credentials' })).toBe('invalid_credentials');
    expect(classifyAuthError({ code: 'user_already_exists', message: 'User already registered' })).toBe('already_registered');
    expect(classifyAuthError({ code: 'weak_password', message: 'Password should be at least 8 characters' })).toBe('weak_password');
    expect(classifyAuthError({ status: 429, message: 'x' })).toBe('rate_limited');
    expect(classifyAuthError({ code: 'over_email_send_rate_limit' })).toBe('rate_limited');
    expect(classifyAuthError({ message: 'Email address "a@b.c" is invalid', code: 'email_address_invalid' })).toBe('invalid_email');
  });

  it('sunucunun ham metnini göstermez', () => {
    const msg = authErrorMessage({ message: 'duplicate key value violates unique constraint "users_pkey"' });
    expect(msg).toBe('Bir hata oluştu. Lütfen biraz sonra yeniden deneyin.');
  });
});
