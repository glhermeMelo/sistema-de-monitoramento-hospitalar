import { Navigate, Outlet } from 'react-router-dom';
import { authService } from '../services/authService';
import type { CargoUsuario } from '../types/usuario';

interface PrivateRouteProps {
    allowedRoles?: CargoUsuario[];
}

export function getHomeRouteByRole(role?: CargoUsuario): string {
    switch (role) {
        case 'MANUTENCAO':
            return '/leitos';
        case 'ADMIN':
        case 'MEDICO':
        case 'ENFERMAGEM':
        default:
            return '/dashboard';
    }
}

export function PrivateRoute({ allowedRoles }: PrivateRouteProps) {
    const usuario = authService.getUsuarioLogado();

    if (!usuario) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(usuario.role)) {
        return <Navigate to={getHomeRouteByRole(usuario.role)} replace />;
    }

    return <Outlet />;
}