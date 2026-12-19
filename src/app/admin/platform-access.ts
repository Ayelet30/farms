import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { FirebaseApp, getApp, initializeApp } from 'firebase/app';
import { Auth, initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';

type Context = { session: string; expiresAt: number };

@Injectable({ providedIn: 'root' })
export class PlatformAccess {
  private readonly router = inject(Router);
  private app?: FirebaseApp;
  private auth?: Auth;
  private current?: Context;
  private timer?: ReturnType<typeof setTimeout>;
  private renewal?: ReturnType<typeof setInterval>;
  private generation = 0;

  private async invoke<T>(name: string, body: object): Promise<T> {
    if (!this.app) throw new Error('נדרשת כניסה לניהול הפלטפורמה');
    const fn = httpsCallable<object,T>(getFunctions(this.app,'us-central1'),name);
    return (await fn(body)).data;
  }

  async enter(email: string, password: string) {
    if (!this.app) {
      this.app = initializeApp(getApp().options, 'platform-console');
      this.auth = initializeAuth(this.app, {persistence: inMemoryPersistence});
    }
    await this.close();
    const version = ++this.generation;
    const auth = this.auth!;
    try {
      // Separate in-memory Firebase instance, never change the farm's persisted user.
      await signInWithEmailAndPassword(auth,email,password);
      const {challenge} = await this.invoke<{challenge: string}>('platformAdminSession',{action:'begin'});
      // Firebase auth_time has one-second resolution. A token refresh is insufficient.
      await new Promise(resolve => setTimeout(resolve, 1200));
      if (version !== this.generation) throw new Error();
      await signInWithEmailAndPassword(auth,email,password);
      const context = await this.invoke<Context>('platformAdminSession',{action:'activate',challenge});
      if (version !== this.generation || !context.session || !(context.expiresAt > Date.now())) throw new Error();
      this.current = context;
      // Revalidate even while the financial screen is idle. Never extend its expiry.
      this.renewal = setInterval(async () => {
        if (!await this.check() && this.current === context) this.lock();
      }, 60_000);
      this.timer = setTimeout(() => this.lock(),context.expiresAt-Date.now());
    } catch {
      if (version === this.generation) await this.close();
      throw new Error('הכניסה לניהול הפלטפורמה נכשלה. יש לבדוק את פרטי הכניסה ואת ההרשאה.');
    }
  }

  async call<T>(name: string, payload: object): Promise<T> {
    const active = this.current;
    if (!active || active.expiresAt <= Date.now()) {
      if (active) this.lock();
      throw new Error('נדרשת כניסה לניהול הפלטפורמה');
    }
    try {
      const result = await this.invoke<T>(name,{...payload, platformSession:active.session});
      if (this.current !== active || active.expiresAt <= Date.now()) throw new Error('הקשר הניהול השתנה');
      return result;
    } catch (e: any) {
      if (this.current === active && ['functions/unauthenticated','functions/permission-denied',
          'functions/unavailable'].includes(e.code)) this.lock();
      throw e;
    }
  }

  async check() {
    if (!this.current) return false;
    try {
      await this.call('platformAdminSession',{action:'check'});
      return true;
    } catch { return false; }
  }

  private lock() {
    void this.close();
    void this.router.navigateByUrl('/platform/login',{replaceUrl:true});
  }

  private closing: Promise<void> = Promise.resolve();
  close(): Promise<void> {
    const active = this.current;
    ++this.generation;
    this.current = undefined;
    clearTimeout(this.timer);
    clearInterval(this.renewal);
    this.closing = this.closing.then(async () => {
      if (active) {
        try { await this.invoke('platformAdminSession',{action:'end', platformSession:active.session}); }
        catch { /* No offline authority. The server also enforces the absolute expiry. */ }
      }
      if (this.auth) await signOut(this.auth).catch(() => undefined);
    });
    return this.closing;
  }
}

export const platformGuard: CanActivateFn = async () => {
  const access = inject(PlatformAccess);
  const router = inject(Router);
  return await access.check() || router.parseUrl('/platform/login');
};
