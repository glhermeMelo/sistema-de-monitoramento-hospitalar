import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
    Home,
    Users,
    BedDouble,
    UserCog,
    Wrench,
    LogOut,
} from 'lucide-react';
import { Logo } from './Logo';
import { authService } from '../services/authService';
import type { CargoUsuario } from '../types/usuario';

interface MenuItem {
    to: string;
    label: string;
    icon: typeof Home;
    roles: CargoUsuario[];
}

const menuItems: MenuItem[] = [
    {
        to: '/dashboard',
        label: 'Dashboard',
        icon: Home,
        roles: ['ADMIN', 'MEDICO', 'ENFERMAGEM'],
    },
    {
        to: '/pacientes',
        label: 'Pacientes',
        icon: Users,
        roles: ['ADMIN', 'MEDICO', 'ENFERMAGEM'],
    },
    {
        to: '/leitos',
        label: 'Leitos',
        icon: BedDouble,
        roles: ['ADMIN', 'MEDICO', 'ENFERMAGEM', 'MANUTENCAO'],
    },
    {
        to: '/usuarios',
        label: 'Usuários',
        icon: UserCog,
        roles: ['ADMIN'],
    },
    {
        to: '/manutencao',
        label: 'Manutenção',
        icon: Wrench,
        roles: ['ADMIN', 'MANUTENCAO'],
    },
];

const cargoLabelMap: Record<CargoUsuario, string> = {
    ADMIN: 'Administrador',
    MEDICO: 'Médico(a)',
    ENFERMAGEM: 'Enfermagem',
    MANUTENCAO: 'Manutenção',
};

export function AppLayout() {
    const navigate = useNavigate();
    const usuario = authService.getUsuarioLogado();

    const menuFiltrado = menuItems.filter((item) =>
        usuario?.role ? item.roles.includes(usuario.role) : false
    );

    const iniciais = usuario?.login
        ? usuario.login.slice(0, 2).toUpperCase()
        : 'SM';

    const cargoFormatado = usuario?.role
        ? cargoLabelMap[usuario.role] ?? usuario.role
        : 'Equipe Hospitalar';

    function handleLogout() {
        authService.logout();
        navigate('/login');
    }

    return (
        <div className="flex min-h-screen bg-[#F8FAFC]">
            {/* Sidebar */}
            <aside className="flex w-60 shrink-0 flex-col justify-between bg-[#071422] px-4 py-6 text-slate-300">
                <div>
                    <div className="mb-8 px-2">
                        <Logo variant="sidebar" />
                    </div>

                    <nav className="space-y-1.5">
                        {menuFiltrado.map(({ to, label, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                                        isActive
                                            ? 'border-l-4 border-[#0E9F9E] bg-gradient-to-r from-[#0E9F9E]/30 to-transparent text-white'
                                            : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                    }`
                                }
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{label}</span>
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <button
                    onClick={handleLogout}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                    <LogOut className="h-4 w-4" />
                    <span>Sair</span>
                </button>
            </aside>

            {/* Conteúdo Principal */}
            <div className="flex flex-1 flex-col">
                {/* Topbar */}
                <header className="flex h-16 items-center justify-end gap-5 border-b border-slate-100 bg-white px-8">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0E9F9E]/15 text-sm font-bold text-[#0E9F9E]">
                            {iniciais}
                        </div>
                        <div className="leading-tight">
                            <p className="text-sm font-semibold text-slate-800">
                                {usuario?.login ?? 'Usuário Logado'}
                            </p>
                            <p className="text-xs text-slate-400">{cargoFormatado}</p>
                        </div>
                    </div>
                </header>

                {/* Área Dinâmica das Páginas */}
                <main className="flex-1 p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}