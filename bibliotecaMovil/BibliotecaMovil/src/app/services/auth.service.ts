import { Injectable } from '@angular/core';
import { CapacitorHttp } from '@capacitor/core';
import { defer, from, tap, timeout } from 'rxjs';
import type { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface LoginResponse {
  username?: string;
  login?: string;
  message?: string;
  jwt?: string;
  token?: string;
  access_token?: string;
  otherParams?: { token?: string; jwt?: string };
  status?: boolean;
  fecha?: string;
  cedula?: string;
  user?: string;
  roles?: string[];
  menus?: string[];
  telefonos?: string[] | null;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly authUrl = `${environment.apiUrl}/auth`;

  getToken(): string {
    if (typeof sessionStorage !== 'undefined') {
      const sToken = sessionStorage.getItem('token');
      if (sToken) return sToken;
    }
    if (typeof localStorage !== 'undefined') {
      const lToken = localStorage.getItem('token');
      if (lToken) return lToken;
    }
    return '';
  }

  getUserName(): string {
    if (typeof sessionStorage !== 'undefined') {
      const sUser = sessionStorage.getItem('username')?.trim();
      if (sUser) return sUser;
    }
    if (typeof localStorage !== 'undefined') {
      const lUser = localStorage.getItem('username')?.trim();
      if (lUser) return lUser;
    }
    return '';
  }

  logout(): void {
    const keys = ['token', 'username', 'fullName', 'roles', 'menus'];
    for (const key of keys) {
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    }
  }

  login(login: string, passwd: string): Observable<LoginResponse> {
    return defer(() => {
      const options = {
        url: `${this.authUrl}/login`,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        data: { login, passwd },
        connectTimeout: 15_000,
        readTimeout: 15_000,
      };

      return from(
        CapacitorHttp.post(options).then((response) => response.data as LoginResponse),
      );
    }).pipe(
      timeout({ first: 15_000 }),
      tap((res) => {
        if (res?.status !== false) {
          const token =
            res.jwt ??
            res.token ??
            res.access_token ??
            res.otherParams?.token ??
            res.otherParams?.jwt;
          if (token) {
            sessionStorage.setItem('token', token);
            localStorage.setItem('token', token);
          }

          const username = (res.username ?? res.login ?? login).trim();
          if (username) {
            sessionStorage.setItem('username', username.toLowerCase());
            localStorage.setItem('username', username.toLowerCase());
          }

          if (res.user) {
            sessionStorage.setItem('fullName', res.user);
            localStorage.setItem('fullName', res.user);
          }
          if (res.roles) {
            sessionStorage.setItem('roles', JSON.stringify(res.roles));
            localStorage.setItem('roles', JSON.stringify(res.roles));
          }
          if (res.menus) {
            sessionStorage.setItem('menus', JSON.stringify(res.menus));
            localStorage.setItem('menus', JSON.stringify(res.menus));
          }
        }
      }),
    );
  }
}