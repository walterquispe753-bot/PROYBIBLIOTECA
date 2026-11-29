import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { tap, timeout } from 'rxjs';

import { environment } from '../../environments/environment';

export interface LoginResponse {
  username?: string;
  login?: string;
  message?: string;
  jwt?: string;
  token?: string;
  access_token?: string;
  status?: boolean;
  user?: string;
  roles?: string[];
  menus?: string[];
  otherParams?: {
    token?: string;
    jwt?: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authUrl = `${environment.apiUrl}/auth`;
  private readonly sessionKeys = ['token', 'username', 'fullName', 'roles', 'menus'] as const;

  logout(): void {
    const storages = [
      typeof localStorage === 'undefined' ? null : localStorage,
      typeof sessionStorage === 'undefined' ? null : sessionStorage,
    ];

    for (const storage of storages) {
      for (const key of this.sessionKeys) {
        storage?.removeItem(key);
      }
    }
  }

  login(login: string, passwd: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authUrl}/login`, { login, passwd }).pipe(
      timeout({ first: 15_000 }),
      tap((res) => {
        if (res.status === false) {
          return;
        }

        const token =
          res.jwt ??
          res.token ??
          res.access_token ??
          res.otherParams?.token ??
          res.otherParams?.jwt;

        const username = (res.username ?? res.login ?? login).trim().toLowerCase();

        this.saveSessionItem('token', token);
        this.saveSessionItem('username', username || undefined);
        this.saveSessionItem('fullName', res.user);
        this.saveSessionItem('roles', res.roles ? JSON.stringify(res.roles) : undefined);
        this.saveSessionItem('menus', res.menus ? JSON.stringify(res.menus) : undefined);
      }),
    );
  }

  private saveSessionItem(key: (typeof this.sessionKeys)[number], value?: string): void {
    if (typeof localStorage === 'undefined' || !value) {
      return;
    }
    localStorage.setItem(key, value);
  }
}