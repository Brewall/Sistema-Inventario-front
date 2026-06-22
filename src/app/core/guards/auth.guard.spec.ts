import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', ['isLoggedIn', 'getRole']);
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });
  });

  function runGuard(routeData?: Record<string, unknown>): boolean {
    const route = new ActivatedRouteSnapshot();
    route.data = routeData ?? {};
    return TestBed.runInInjectionContext(() => authGuard(route, {} as never)) as boolean;
  }

  it('permite acceso cuando el usuario tiene sesion', () => {
    authServiceSpy.isLoggedIn.and.returnValue(true);
    authServiceSpy.getRole.and.returnValue('ADMIN');

    expect(runGuard()).toBeTrue();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('redirige a login cuando no hay sesion', () => {
    authServiceSpy.isLoggedIn.and.returnValue(false);

    expect(runGuard()).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('bloquea rutas con roles cuando el usuario no cumple el rol requerido', () => {
    authServiceSpy.isLoggedIn.and.returnValue(true);
    authServiceSpy.getRole.and.returnValue('USER');

    expect(runGuard({ roles: ['ADMIN'] })).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard/pedidos']);
  });
});
