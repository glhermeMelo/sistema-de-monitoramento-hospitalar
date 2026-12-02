import { api, TOKEN_STORAGE_KEY } from '../api/client';
import type { AuthRequest, AuthResponse } from '../types/auth';
import type { CargoUsuario } from '../types/usuario';

export interface UsuarioLogado {
    login: string;
    role: CargoUsuario;
    exp?: number;
}

function parseJwtPayload(token: string): Record<string, unknown> | null {
    try {
        const base64Url = token.split('.')[1];
        if (!base64Url) return null;
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
}

export const authService = {
    async login(credentials: AuthRequest): Promise<string> {
        const { data } = await api.post<AuthResponse>('/auth/login', credentials);
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        return data.token;
    },

    logout(): void {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
    },

    getToken(): string | null {
        return localStorage.getItem(TOKEN_STORAGE_KEY);
    },

    getUsuarioLogado(): UsuarioLogado | null {
        const token = this.getToken();
        if (!token) return null;

        const payload = parseJwtPayload(token);
        if (!payload || typeof payload.sub !== 'string') return null;

        const exp = typeof payload.exp === 'number' ? payload.exp : undefined;
        if (exp && Date.now() >= exp * 1000) {
            this.logout();
            return null;
        }

        const rawRole = typeof payload.role === 'string' ? payload.role : '';
        const roleLimpa = rawRole.replace(/^ROLE_/, '') as CargoUsuario;

        return {
            login: payload.sub,
            role: roleLimpa,
            exp,
        };
    },

    isAuthenticated(): boolean {
        return this.getUsuarioLogado() !== null;
    },
};