import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { tap, from, defer } from 'rxjs';
import { CapacitorHttp } from '@capacitor/core'; 
import { environment } from '../../environments/environment';

export interface LoginResponse {
  username?: string;
  login?: string;
  message?: string;
  jwt?: string;
  token?: string;
  access_token?: string;
  otherParams?: { token?: string; jwt?: string; };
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

  logout(): void {
    const keys = ['token', 'username', 'fullName', 'roles', 'menus'];
    sessionStorage.clear(); // Más rápido y limpio
  }

  login(login: string, passwd: string): Observable<LoginResponse> {
    return defer(() => {
      const options = {
        url: `${this.authUrl}/login`,
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'ngrok-skip-browser-warning': 'true' // <-- IMPORTANTE
        },
        data: { login, passwd } 
      };

      return from(
        CapacitorHttp.post(options).then(response => response.data as LoginResponse)
      );
    }).pipe(
      tap((res) => {
        if (res?.status !== false) {
          const token = res.jwt ?? res.token ?? res.access_token ?? res.otherParams?.token ?? res.otherParams?.jwt;
          if (token) sessionStorage.setItem('token', token);

          const username = (res.username ?? res.login ?? login).trim();
          if (username) sessionStorage.setItem('username', username.toLowerCase());
          
          if (res.user) sessionStorage.setItem('fullName', res.user);
          if (res.roles) sessionStorage.setItem('roles', JSON.stringify(res.roles));
          if (res.menus) sessionStorage.setItem('menus', JSON.stringify(res.menus));
        }
      })
    );
  }
}