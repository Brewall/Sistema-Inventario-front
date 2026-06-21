import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, LoginResponse } from './auth.service';
import { environment } from '../../../environments/environment';

function createJwt(payload: Record<string, unknown>): string {
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('guarda la sesion completa al hacer login', () => {
    const response: LoginResponse = {
      token: 'token-123',
      userId: 7,
      email: 'demo@test.com',
      rol: 'ADMIN',
      refreshToken: 'refresh-123'
    };

    service.login({ email: 'demo@test.com', password: 'secret123' }).subscribe();

    const request = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(request.request.method).toBe('POST');
    request.flush(response);

    expect(localStorage.getItem('token')).toBe('token-123');
    expect(localStorage.getItem('userId')).toBe('7');
    expect(localStorage.getItem('rol')).toBe('ADMIN');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-123');
  });

  it('refresca el access token y actualiza localStorage', () => {
    localStorage.setItem('refreshToken', 'refresh-abc');

    let refreshedToken = '';
    service.refreshAccessToken().subscribe((token) => {
      refreshedToken = token;
    });

    const request = httpMock.expectOne(`${environment.apiUrl}/auth/refresh`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ refreshToken: 'refresh-abc' });
    request.flush({ token: 'token-refrescado' });

    expect(refreshedToken).toBe('token-refrescado');
    expect(localStorage.getItem('token')).toBe('token-refrescado');
  });

  it('detecta token expirado como sesion invalida', () => {
    const expiredToken = createJwt({ exp: Math.floor(Date.now() / 1000) - 60, userId: 3, rol: 'USER' });
    localStorage.setItem('token', expiredToken);

    expect(service.isLoggedIn()).toBeFalse();
  });

  it('obtiene userId y rol desde el token si no estan almacenados', () => {
    const token = createJwt({ exp: Math.floor(Date.now() / 1000) + 3600, userId: 12, rol: 'USER' });
    localStorage.setItem('token', token);

    expect(service.getUserId()).toBe(12);
    expect(service.getRole()).toBe('USER');
  });
});
