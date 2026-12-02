import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    User,
    Thermometer,
    Activity,
    Droplet,
    Clock,
    ChevronRight,
    Loader2,
    RefreshCw,
} from 'lucide-react';
import { pacienteService } from '../services/pacienteService';
import {
    leituraService,
    type LeituraPacienteResponse,
} from '../services/leituraService';
import { extrairMensagemErro } from '../utils/errorHandler';
import type { PacienteResponse } from '../types/paciente';

type MetricaGrafico = 'temperaturaCorporal' | 'bpm' | 'spo2';
type StatusClinicoPaciente = 'Estável' | 'Atenção' | 'Crítico' | 'Sem leituras';

function calcularIdade(dataNascimento: string): number {
    if (!dataNascimento) return 0;
    const hoje = new Date();
    const iso = dataNascimento.includes('/')
        ? dataNascimento.split('/').reverse().join('-')
        : dataNascimento;
    const nasc = new Date(iso);
    if (Number.isNaN(nasc.getTime())) return 0;

    let idade = hoje.getFullYear() - nasc.getFullYear();
    const m = hoje.getMonth() - nasc.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) {
        idade--;
    }
    return idade;
}

function formatarDataNascimento(data: string): string {
    if (!data) return '-';
    if (data.includes('/')) return data;
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
}

export function PacienteDetalhes() {
    const { id } = useParams<{ id: string }>();
    const [paciente, setPaciente] = useState<PacienteResponse | null>(null);
    const [leituras, setLeituras] = useState<LeituraPacienteResponse[]>([]);
    const [metrica, setMetrica] = useState<MetricaGrafico>('temperaturaCorporal');
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    async function carregarDados(silencioso = false) {
        if (!id) return;
        const numericId = Number(id);
        if (!silencioso) {
            setLoading(true);
            setErro('');
        }

        try {
            const [dadosPaciente, listaLeituras] = await Promise.all([
                pacienteService.detalhar(numericId),
                leituraService.listarPorPaciente(numericId),
            ]);

            setPaciente(dadosPaciente);
            // Garante ordenação cronológica pela dataLeitura
            const ordenadas = [...listaLeituras].sort(
                (a, b) =>
                    new Date(a.dataLeitura).getTime() -
                    new Date(b.dataLeitura).getTime()
            );
            setLeituras(ordenadas);
        } catch (err) {
            if (!silencioso) {
                setErro(
                    extrairMensagemErro(
                        err,
                        'Não foi possível carregar os dados do paciente.'
                    )
                );
            }
        } finally {
            if (!silencioso) {
                setLoading(false);
            }
        }
    }

    useEffect(() => {
        carregarDados();
        // Atualiza leituras automaticamente a cada 5 segundos
        const interval = setInterval(() => carregarDados(true), 5000);
        return () => clearInterval(interval);
    }, [id]);

    const ultimaLeitura = leituras[leituras.length - 1];

    const statusAtual: StatusClinicoPaciente = useMemo(() => {
        if (!ultimaLeitura) return 'Sem leituras';

        const temp = ultimaLeitura.temperaturaCorporal;
        const spo2 = ultimaLeitura.spo2;
        const bpm = ultimaLeitura.bpm;

        if (
            (temp !== null && temp !== undefined && (temp >= 38.5 || temp < 35.0)) ||
            (spo2 !== null && spo2 !== undefined && spo2 < 90) ||
            (bpm !== null && bpm !== undefined && (bpm > 120 || bpm < 45))
        ) {
            return 'Crítico';
        }
        if (
            (temp !== null && temp !== undefined && temp >= 37.6) ||
            (spo2 !== null && spo2 !== undefined && spo2 < 95) ||
            (bpm !== null && bpm !== undefined && (bpm > 100 || bpm < 55))
        ) {
            return 'Atenção';
        }
        return 'Estável';
    }, [ultimaLeitura]);

    const pontosGrafico = useMemo(() => {
        const ultimas = leituras.slice(-12);
        return ultimas
            .filter((l) => l[metrica] !== null && l[metrica] !== undefined)
            .map((l) => ({
                hora: new Date(l.dataLeitura).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                }),
                valor: Number(l[metrica]),
            }));
    }, [leituras, metrica]);

    const configMetrica: Record<
        MetricaGrafico,
        { label: string; unidade: string; min: number; max: number; cor: string }
    > = {
        temperaturaCorporal: {
            label: 'Temperatura (°C)',
            unidade: '°C',
            min: 35,
            max: 41,
            cor: '#DC2626',
        },
        bpm: {
            label: 'Frequência Cardíaca (bpm)',
            unidade: ' bpm',
            min: 40,
            max: 150,
            cor: '#0E9F9E',
        },
        spo2: {
            label: 'Saturação O₂ (%)',
            unidade: '%',
            min: 85,
            max: 100,
            cor: '#2563EB',
        },
    };

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#0E9F9E]" />
                Carregando prontuário do paciente...
            </div>
        );
    }

    if (erro || !paciente) {
        return (
            <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-xs">
                <p className="text-sm font-medium text-red-600">
                    {erro || 'Paciente não encontrado.'}
                </p>
                <Link
                    to="/pacientes"
                    className="mt-3 inline-block text-sm font-semibold text-[#0E9F9E] hover:underline"
                >
                    Voltar para Pacientes
                </Link>
            </div>
        );
    }

    const { min, max, unidade, cor } = configMetrica[metrica];
    const width = 760;
    const height = 220;

    const svgPoints = pontosGrafico.map((p, idx) => {
        const x =
            pontosGrafico.length > 1
                ? 45 + (idx / (pontosGrafico.length - 1)) * (width - 80)
                : width / 2;
        const clamped = Math.min(max, Math.max(min, p.valor));
        const y = height - 30 - ((clamped - min) / (max - min)) * (height - 55);
        return { ...p, x, y };
    });

    const polylinePoints = svgPoints.map((p) => `${p.x},${p.y}`).join(' ');

    const badgeStatusStyles: Record<StatusClinicoPaciente, string> = {
        Crítico: 'bg-red-100 text-red-600',
        Atenção: 'bg-amber-50 text-amber-600',
        Estável: 'bg-emerald-50 text-emerald-600',
        'Sem leituras': 'bg-slate-100 text-slate-500',
    };

    const avatarStatusStyles: Record<StatusClinicoPaciente, string> = {
        Crítico: 'bg-red-50 text-red-500',
        Atenção: 'bg-amber-50 text-amber-500',
        Estável: 'bg-[#0E9F9E]/10 text-[#0E9F9E]',
        'Sem leituras': 'bg-slate-100 text-slate-400',
    };

    return (
        <div className="space-y-6">
            {/* Cabeçalho + Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Pacientes</h1>
                    <nav className="mt-1 flex items-center gap-1.5 text-xs font-medium">
                        <Link to="/pacientes" className="text-slate-400 hover:text-slate-600">
                            Pacientes
                        </Link>
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-semibold text-[#0E9F9E]">{paciente.nome}</span>
                    </nav>
                </div>

                <button
                    onClick={() => carregarDados()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Atualizar leituras
                </button>
            </div>

            {/* Card Principal do Paciente */}
            <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center gap-5">
                    <div
                        className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${avatarStatusStyles[statusAtual]}`}
                    >
                        <User className="h-7 w-7" />
                    </div>

                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h2 className="text-xl font-bold text-slate-900">
                                {paciente.nome}
                            </h2>
                            <span
                                className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${badgeStatusStyles[statusAtual]}`}
                            >
                                {statusAtual === 'Sem leituras'
                                    ? 'Aguardando sensor'
                                    : `Estado ${statusAtual}`}
                            </span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                            <span>
                                Prontuário:{' '}
                                <strong className="text-slate-800">
                                    #{paciente.idPaciente}
                                </strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span>
                                Nascimento:{' '}
                                <strong className="text-slate-800">
                                    {formatarDataNascimento(paciente.dataNascimento)} (
                                    {calcularIdade(paciente.dataNascimento)} anos)
                                </strong>
                            </span>
                            {ultimaLeitura && (
                                <>
                                    <span className="text-slate-300">|</span>
                                    <span>
                                        Sensor ativo:{' '}
                                        <strong className="text-[#143B59]">
                                            #{ultimaLeitura.idSensor}
                                        </strong>
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 4 Cards de Sinais Vitais */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
                        <Thermometer className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Temperatura</p>
                        <p className="text-lg font-bold text-slate-900">
                            {ultimaLeitura?.temperaturaCorporal !== undefined &&
                            ultimaLeitura?.temperaturaCorporal !== null
                                ? `${ultimaLeitura.temperaturaCorporal.toFixed(1)} °C`
                                : '-- °C'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                        <Activity className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Freq. cardíaca</p>
                        <p className="text-lg font-bold text-slate-900">
                            {ultimaLeitura?.bpm !== undefined &&
                            ultimaLeitura?.bpm !== null
                                ? `${ultimaLeitura.bpm} bpm`
                                : '-- bpm'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                        <Droplet className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Saturação O₂</p>
                        <p className="text-lg font-bold text-slate-900">
                            {ultimaLeitura?.spo2 !== undefined &&
                            ultimaLeitura?.spo2 !== null
                                ? `${ultimaLeitura.spo2.toFixed(0)} %`
                                : '-- %'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                        <Clock className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Última leitura</p>
                        <p className="text-lg font-bold text-slate-900">
                            {ultimaLeitura?.dataLeitura
                                ? new Date(ultimaLeitura.dataLeitura).toLocaleTimeString(
                                    'pt-BR',
                                    { hour: '2-digit', minute: '2-digit', second: '2-digit' }
                                )
                                : 'Sem registros'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Gráfico de Histórico de Sinais Vitais */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">
                            Histórico de sinais vitais
                        </h3>
                        <p className="text-xs text-slate-400">
                            Evolução recente registrada pelo sensor do paciente (atualiza a cada 5s)
                        </p>
                    </div>

                    <select
                        value={metrica}
                        onChange={(e) => setMetrica(e.target.value as MetricaGrafico)}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-[#0E9F9E] focus:outline-none"
                    >
                        <option value="temperaturaCorporal">Temperatura (°C)</option>
                        <option value="bpm">Frequência Cardíaca (bpm)</option>
                        <option value="spo2">Saturação O₂ (%)</option>
                    </select>
                </div>

                {pontosGrafico.length === 0 ? (
                    <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center">
                        <p className="text-sm font-medium text-slate-600">
                            Nenhuma leitura registrada para este paciente ainda.
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Assim que o sensor enviar dados via CoAP, o gráfico será exibido aqui automaticamente.
                        </p>
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">
                        <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full">
                            {[0, 0.33, 0.66, 1].map((step, i) => {
                                const y = height - 30 - step * (height - 55);
                                const val = (min + step * (max - min)).toFixed(
                                    metrica === 'temperaturaCorporal' ? 1 : 0
                                );
                                return (
                                    <g key={i}>
                                        <line
                                            x1={45}
                                            y1={y}
                                            x2={width - 20}
                                            y2={y}
                                            stroke="#F1F5F9"
                                            strokeDasharray="4 4"
                                        />
                                        <text x={4} y={y + 4} fontSize="10" fill="#94A3B8">
                                            {val}
                                            {unidade}
                                        </text>
                                    </g>
                                );
                            })}

                            {svgPoints.length > 1 && (
                                <polyline
                                    fill="none"
                                    stroke={cor}
                                    strokeWidth="2.5"
                                    points={polylinePoints}
                                />
                            )}

                            {svgPoints.map((p, idx) => (
                                <g key={idx}>
                                    <circle cx={p.x} cy={p.y} r="4" fill={cor} />
                                    <text
                                        x={p.x}
                                        y={height - 8}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fill="#94A3B8"
                                    >
                                        {p.hora}
                                    </text>
                                </g>
                            ))}
                        </svg>
                    </div>
                )}
            </div>
        </div>
    );
}