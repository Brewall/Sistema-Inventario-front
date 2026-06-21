import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface LoginResponse {
  token: string;
  userId: number;
  email: string;
  rol: string;
  refreshToken: string;
}

export interface RefreshResponse {
  token: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  login(credentials: { email: string; password: string }): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, credentials).pipe(
      tap((response) => this.setSession(response))
    );
  }

  register(userData: { nombre: string; apellido: string; email: string; password: string }): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/auth/register`, userData);
  }

  refreshAccessToken(): Observable<string> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No hay refresh token disponible');
    }

    return this.http.post<RefreshResponse>(`${this.apiUrl}/auth/refresh`, { refreshToken }).pipe(
      tap((response) => {
        localStorage.setItem('token', response.token);
      }),
      map((response) => response.token)
    );
  }

  logoutRequest(): Observable<void> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.logout();
      return of(void 0);
    }

    return this.http.post<void>(`${this.apiUrl}/auth/logout`, { refreshToken }).pipe(
      tap(() => this.logout()),
      catchError(() => {
        this.logout();
        return of(void 0);
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('rol');
    localStorage.removeItem('refreshToken');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    return !!token && !this.isTokenExpired(token);
  }

  getUserId(): number | null {
    const storedUserId = localStorage.getItem('userId');
    if (storedUserId) {
      const parsedUserId = Number(storedUserId);
      return Number.isFinite(parsedUserId) ? parsedUserId : null;
    }

    const token = this.getToken();
    if (!token) return null;
    try {
      const payload = this.decodeToken(token);
      const idVal = payload?.['userId'] ?? payload?.['id'];
      const parsedUserId = Number(idVal);
      return Number.isFinite(parsedUserId) ? parsedUserId : null;
    } catch {
      return null;
    }
  }

  getRole(): string | null {
    const storedRole = localStorage.getItem('rol');
    if (storedRole) {
      return storedRole;
    }

    const token = this.getToken();
    if (!token) return null;
    try {
      const payload = this.decodeToken(token);
      const role = payload?.['rol'];
      return typeof role === 'string' ? role : null;
    } catch {
      return null;
    }
  }

  private setSession(response: LoginResponse): void {
    localStorage.setItem('token', response.token);
    localStorage.setItem('userId', String(response.userId));
    localStorage.setItem('rol', response.rol);
    localStorage.setItem('refreshToken', response.refreshToken);
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = this.decodeToken(token);
      const exp = payload?.['exp'];
      if (!exp) {
        return false;
      }
      return Date.now() >= Number(exp) * 1000;
    } catch {
      return true;
    }
  }

  private decodeToken(token: string): Record<string, unknown> {
    return JSON.parse(atob(token.split('.')[1]));
  }
}
