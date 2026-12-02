import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Users,
    BedDouble,
    Eye,
    AlertTriangle,
    ArrowRight,
    Loader2,
} from 'lucide-react';
import { leitoService } from '../services/leitoService';
import { pacienteService } from '../services/pacienteService';
import { leituraService } from '../services/leituraService';
import { extrairMensagemErro } from '../utils/errorHandler';
import type { LeitoResponse, StatusLeito } from '../types/leito';
import type { PacienteResponse } from '../types/paciente';

type StatusCardLeito = 'Ocupado' | 'Livre' | 'Manutenção';

const statusCardMap: Record<StatusLeito, StatusCardLeito> = {
    OCUPADO: 'Ocupado',
    LIVRE: 'Livre',
    MANUTENCAO: 'Manutenção',
};

const badgeLeitoStyles: Record<StatusCardLeito, string> = {
    Ocupado: 'bg-red-100 text-red-600',
    Livre: 'bg-cyan-50 text-cyan-600',
    Manutenção: 'bg-amber-50 text-amber-600',
};

export function Dashboard() {
    const [leitos, setLeitos] = useState<LeitoResponse[]>([]);
    const [pacientes, setPacientes] = useState<PacienteResponse[]>([]);
    const [pacientesEmAtencao, setPacientesEmAtencao] = useState(0);
    const [pacientesCriticos, setPacientesCriticos] = useState(0);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    async function carregarDadosDashboard() {
        try {
            const [listaLeitos, listaPacientes] = await Promise.all([
                leitoService.listar(),
                pacienteService.listar(),
            ]);

            setLeitos(listaLeitos);
            setPacientes(listaPacientes);

            let atencao = 0;
            let criticos = 0;

            await Promise.all(
                listaPacientes.map(async (p) => {
                    try {
                        const leituras = await leituraService.listarPorPaciente(
                            p.idPaciente
                        );
                        const ultima = leituras[leituras.length - 1];
                        if (!ultima) return;

                        const temp = ultima.temperaturaCorporal;
                        const spo2 = ultima.spo2;
                        const bpm = ultima.bpm;

                        if (
                            (temp !== undefined && (temp >= 38.5 || temp < 35.0)) ||
                            (spo2 !== undefined && spo2 < 90) ||
                            (bpm !== undefined && (bpm > 120 || bpm < 45))
                        ) {
                            criticos++;
                        } else if (
                            (temp !== undefined && temp >= 37.6) ||
                            (spo2 !== undefined && spo2 < 95) ||
                            (bpm !== undefined && (bpm > 100 || bpm < 55))
                        ) {
                            atencao++;
                        }
                    } catch {
                        // ignora erro pontual de leitura
                    }
                })
            );

            setPacientesEmAtencao(atencao);
            setPacientesCriticos(criticos);
            setErro('');
        } catch (err) {
            setErro(
                extrairMensagemErro(
                    err,
                    'Não foi possível carregar os indicadores do dashboard.'
                )
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        carregarDadosDashboard();
        const interval = setInterval(carregarDadosDashboard, 10000);
        return () => clearInterval(interval);
    }, []);

    const totalPacientes = pacientes.length;
    const totalLeitos = leitos.length;
    const leitosOcupados = leitos.filter((l) => l.statusLeito === 'OCUPADO').length;

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center text-slate-500">
                <Loader2 className="mr-2 h-6 w-6 animate-spin text-[#0E9F9E]" />
                Carregando dados do monitoramento...
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            {/* Cabeçalho */}
            <div className="border-b border-slate-200/80 pb-4">
                <h1 className="text-[28px] font-bold tracking-tight text-slate-900">
                    Dashboard
                </h1>
                <p className="mt-0.5 text-sm text-slate-500">
                    Visão geral do monitoramento hospitalar em tempo real
                </p>
            </div>

            {erro && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {erro}
                </div>
            )}

            {/* 4 Cards de KPI */}
            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xs">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0E9F9E] text-white">
                            <Users className="h-8 w-8" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-500">Pacientes</p>
                            <p className="text-4xl leading-tight font-extrabold text-slate-900">
                                {totalPacientes}
                            </p>
                            <p className="text-xs text-slate-400">cadastrados no sistema</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xs">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#367591] text-white">
                            <BedDouble className="h-8 w-8" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-500">
                                Leitos ocupados
                            </p>
                            <p className="text-4xl leading-tight font-extrabold text-slate-900">
                                {leitosOcupados}
                            </p>
                            <p className="text-xs text-slate-400">de {totalLeitos} leitos</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xs">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#E5A50A] text-white">
                            <Eye className="h-8 w-8" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-500">
                                Em observação
                            </p>
                            <p className="text-4xl leading-tight font-extrabold text-slate-900">
                                {pacientesEmAtencao}
                            </p>
                            <p className="text-xs text-slate-400">sinais em atenção</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xs">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-white">
                            <AlertTriangle className="h-8 w-8" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-500">
                                Estado crítico
                            </p>
                            <p className="text-4xl leading-tight font-extrabold text-slate-900">
                                {pacientesCriticos}
                            </p>
                            <p className="text-xs text-slate-400">necessitam atenção imediata</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Status dos Leitos */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                        Status dos leitos
                    </h2>
                    <Link
                        to="/leitos"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E9F9E] hover:underline"
                    >
                        Ver todos os leitos
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {leitos.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                        Nenhum leito cadastrado ainda.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {leitos.map((leito) => {
                            const statusLabel = statusCardMap[leito.statusLeito];
                            const isOcupado = leito.statusLeito === 'OCUPADO';
                            return (
                                <div
                                    key={leito.numeroLeito}
                                    className={`rounded-xl border p-4 transition-all hover:shadow-xs ${
                                        isOcupado
                                            ? 'border-red-200 bg-red-50/40'
                                            : 'border-slate-100 bg-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-base font-bold text-slate-900">
                                            Leito {String(leito.numeroLeito).padStart(2, '0')}
                                        </p>
                                        <span className="text-[11px] text-slate-400">
                                            {leito.localizacao}
                                        </span>
                                    </div>
                                    <p className="mt-1.5 truncate text-sm text-slate-600">
                                        {leito.nomePaciente || ' Sem paciente'}
                                    </p>
                                    <span
                                        className={`mt-3 inline-block rounded-md px-2.5 py-0.5 text-xs font-semibold ${badgeLeitoStyles[statusLabel]}`}
                                    >
                                        {statusLabel}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}