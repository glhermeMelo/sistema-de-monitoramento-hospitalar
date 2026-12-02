
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Login } from '../pages/Login';
import { Dashboard } from '../pages/Dashboard';
import { Pacientes } from '../pages/Pacientes';
import { PacienteDetalhes } from '../pages/PacienteDetalhes';
import { Leitos } from '../pages/Leitos';
import { Usuarios } from '../pages/Usuarios';
import { Manutencao } from '../pages/manutencao';
import { AppLayout } from '../components/AppLayout';
import { PrivateRoute, getHomeRouteByRole } from './PrivateRoute';
import { authService } from '../services/authService';

function DefaultRedirect() {
    const usuario = authService.getUsuarioLogado();

    if (!usuario) {
        return <Navigate to="/login" replace />;
    }

    return <Navigate to={getHomeRouteByRole(usuario.role)} replace />;
}

export function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route element={<PrivateRoute />}>
                    <Route element={<AppLayout />}>
                        {/* Rotas Clínicas */}
                        <Route
                            element={
                                <PrivateRoute
                                    allowedRoles={['ADMIN', 'MEDICO', 'ENFERMAGEM']}
                                />
                            }
                        >
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/pacientes" element={<Pacientes />} />
                            <Route path="/pacientes/:id" element={<PacienteDetalhes />} />
                        </Route>

                        {/* Leitos */}
                        <Route
                            element={
                                <PrivateRoute
                                    allowedRoles={[
                                        'ADMIN',
                                        'MEDICO',
                                        'ENFERMAGEM',
                                        'MANUTENCAO',
                                    ]}
                                />
                            }
                        >
                            <Route path="/leitos" element={<Leitos />} />
                        </Route>

                        {/* Administração */}
                        <Route element={<PrivateRoute allowedRoles={['ADMIN']} />}>
                            <Route path="/usuarios" element={<Usuarios />} />
                        </Route>

                        {/* Manutenção */}
                        <Route
                            element={
                                <PrivateRoute allowedRoles={['ADMIN', 'MANUTENCAO']} />
                            }
                        >
                            <Route
                                path="/manutencao"
                                element={<Manutencao />}
                            />
                        </Route>
                    </Route>
                </Route>

                <Route path="*" element={<DefaultRedirect />} />
            </Routes>
        </BrowserRouter>
    );
}
