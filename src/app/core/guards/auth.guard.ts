import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from '../stores/session.store';

export const authGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  if (session.tipou() > 0) return true;
  return router.createUrlTree(['/Login']);
};

export const adminGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  if (session.isAdmin()) return true;
  return router.createUrlTree(['/Login']);
};

export const doctorGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  if (session.isDoctor()) return true;
  return router.createUrlTree(['/LoginD']);
};
