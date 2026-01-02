import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError, finalize } from 'rxjs';
import { environment } from '../../environments/environment';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  email: string;
  displayName: string;
  expiresAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/Auth`;
  private readonly USER_KEY = 'user';

  currentUser = signal<LoginResponse | null>(null);
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);
  isAuthenticated = signal<boolean>(false);

  constructor() {
    const savedUser = this.getUser();
    if (savedUser && this.isTokenValid(savedUser)) {
      this.currentUser.set(savedUser);
      this.isAuthenticated.set(true);
    }
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    this.isLoading.set(true);
    this.error.set(null);

    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        this.saveUser(response);
        this.currentUser.set(response);
        this.isAuthenticated.set(true);
      }),
      catchError(err => {
        this.error.set(err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
        return throwError(() => err);
      }),
      finalize(() => {
        this.isLoading.set(false);
      })
    );
  }

  private saveUser(user: LoginResponse): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  getUser(): LoginResponse | null {
    const user = localStorage.getItem(this.USER_KEY);
    return user ? JSON.parse(user) : null;
  }

  getToken(): string | null {
    const user = this.currentUser() || this.getUser();
    return user ? user.token : null;
  }

  private isTokenValid(user: LoginResponse): boolean {
    const expiresAt = new Date(user.expiresAt);
    return expiresAt > new Date();
  }

  isLoggedIn(): boolean {
    const user = this.currentUser() || this.getUser();
    if (!user) return false;
    return this.isTokenValid(user);
  }

  logout(): void {
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
  }
}
