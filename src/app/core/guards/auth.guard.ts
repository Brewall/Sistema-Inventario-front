import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

function hasAnyRequiredRole(route: ActivatedRouteSnapshot, authService: AuthService): boolean {
  const requiredRoles = route.data?.['roles'] as string[] | undefined;
  if (!requiredRoles || requiredRoles.length === 0) {
    return true;
  }

  const currentRole = authService.getRole();
  return !!currentRole && requiredRoles.includes(currentRole);
}

export const authGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    router.navigate(['/login']);
    return false;
  }

  if (!hasAnyRequiredRole(route, authService)) {
    router.navigate(['/dashboard/pedidos']);
    return false;
  }

  return true;
};
