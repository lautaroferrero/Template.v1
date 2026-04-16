import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { BehaviorSubject, Observable } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { ApiConfig } from '@config/api.config';
import { SecurityConfig } from '@config/security.config';

interface JwtPayload {
  sub: string;
  email: string;
  exp: number;
  [key: string]: unknown;
}

export interface CurrentUser {
  id: string;
  email: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
}

class AuthService {
  private readonly _currentUser$ = new BehaviorSubject<CurrentUser | null>(null);
  readonly currentUser$: Observable<CurrentUser | null> = this._currentUser$.asObservable();

  readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: ApiConfig.baseUrl,
      timeout: ApiConfig.timeout,
      headers: { ...SecurityConfig.securityHeaders },
    });

    this.http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      const token = this.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.http.interceptors.response.use(
      (response: AxiosResponse) => response,
      async (error) => {
        if (error.response?.status === 401) {
          const refreshed = await this.tryRefreshToken();
          if (refreshed) {
            return this.http.request(error.config);
          }
          this.logout();
        }
        return Promise.reject(error);
      }
    );

    this.loadUserFromStorage();
  }

  login(credentials: LoginRequest): Observable<CurrentUser> {
    return new Observable((observer) => {
      this.http
        .post<LoginResponse>('/api/auth/login', credentials)
        .then(({ data }) => {
          localStorage.setItem(SecurityConfig.jwt.accessTokenKey, data.accessToken);
          localStorage.setItem(SecurityConfig.jwt.refreshTokenKey, data.refreshToken);
          const user = this.extractUser(data.accessToken);
          this._currentUser$.next(user);
          observer.next(user);
          observer.complete();
        })
        .catch((err) => observer.error(err));
    });
  }

  logout(): void {
    localStorage.removeItem(SecurityConfig.jwt.accessTokenKey);
    localStorage.removeItem(SecurityConfig.jwt.refreshTokenKey);
    this._currentUser$.next(null);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(SecurityConfig.jwt.accessTokenKey);
  }

  isTokenExpired(): boolean {
    const token = this.getAccessToken();
    if (!token) return true;
    try {
      const { exp } = jwtDecode<JwtPayload>(token);
      const bufferMs = SecurityConfig.jwt.bufferMinutes * 60 * 1000;
      return Date.now() >= exp * 1000 - bufferMs;
    } catch {
      return true;
    }
  }

  private extractUser(token: string): CurrentUser {
    const payload = jwtDecode<JwtPayload>(token);
    return { id: payload.sub, email: payload.email };
  }

  private loadUserFromStorage(): void {
    const token = this.getAccessToken();
    if (token && !this.isTokenExpired()) {
      this._currentUser$.next(this.extractUser(token));
    }
  }

  private async tryRefreshToken(): Promise<boolean> {
    const refreshToken = localStorage.getItem(SecurityConfig.jwt.refreshTokenKey);
    if (!refreshToken) return false;
    try {
      const { data } = await this.http.post<LoginResponse>('/api/auth/refresh', { refreshToken });
      localStorage.setItem(SecurityConfig.jwt.accessTokenKey, data.accessToken);
      localStorage.setItem(SecurityConfig.jwt.refreshTokenKey, data.refreshToken);
      this._currentUser$.next(this.extractUser(data.accessToken));
      return true;
    } catch {
      return false;
    }
  }
}

export const authService = new AuthService();
