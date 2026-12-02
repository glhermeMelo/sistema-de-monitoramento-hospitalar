import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
    Search,
    Plus,
    Trash2,
    X,
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Eye,
    Pencil,
} from 'lucide-react';
import { pacienteService } from '../services/pacienteService';
import { leitoService } from '../services/leitoService';
import { leituraService } from '../services/leituraService';
import { authService } from '../services/authService';
import { extrairMensagemErro } from '../utils/errorHandler';
import type { PacienteResponse } from '../types/paciente';
import type { LeitoResponse } from '../types/leito';

type StatusClinicoPaciente = 'Estável' | 'Atenção' | 'Crítico' | 'Sem leituras';

interface PacienteComLeito extends Omit<PacienteResponse, 'numeroLeito'> {
    setorLeito?: string;
    numeroLeito?: number;
    statusClinico: StatusClinicoPaciente;
}

const statusBadgeStyles: Record<StatusClinicoPaciente, string> = {
    Estável: 'bg-emerald-50 text-emerald-600',
    Atenção: 'bg-amber-50 text-amber-600',
    Crítico: 'bg-red-100 text-red-600',
    'Sem leituras': 'bg-slate-100 text-slate-500',
};

function formatarCPF(valor: string): string {
    const digits = valor.replace(/\D/g, '').slice(0, 11);
    return digits
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function calcularStatusClinico(
    temp?: number,
    bpm?: number,
    spo2?: number
): StatusClinicoPaciente {
    if (temp === undefined && bpm === undefined && spo2 === undefined) {
        return 'Sem leituras';
    }
    if (
        (temp !== undefined && (temp >= 38.5 || temp < 35.0)) ||
        (spo2 !== undefined && spo2 < 90) ||
        (bpm !== undefined && (bpm > 120 || bpm < 45))
    ) {
        return 'Crítico';
    }
    if (
        (temp !== undefined && temp >= 37.6) ||
        (spo2 !== undefined && spo2 < 95) ||
        (bpm !== undefined && (bpm > 100 || bpm < 55))
    ) {
        return 'Atenção';
    }
    return 'Estável';
}

function formatarDataParaBackend(isoDate: string): string {
    if (!isoDate) return '';
    if (isoDate.includes('/')) return isoDate;
    const [ano, mes, dia] = isoDate.split('-');
    return `${dia}/${mes}/${ano}`;
}

function formatarDataExibicao(data: string): string {
    if (!data) return '-';
    if (data.includes('/')) return data;
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
}

export function Pacientes() {
    const usuario = authService.getUsuarioLogado();
    const podeVincularLeito =
        usuario?.role === 'ADMIN' || usuario?.role === 'MANUTENCAO';

    const [pacientes, setPacientes] = useState<PacienteComLeito[]>([]);
    const [todosLeitos, setTodosLeitos] = useState<LeitoResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [erroGeral, setErroGeral] = useState('');

    // Filtros e paginação
    const [busca, setBusca] = useState('');
    const [filtroSetor, setFiltroSetor] = useState<string>('TODOS');
    const [filtroStatus, setFiltroStatus] = useState<string>('TODOS');
    const [paginaAtual, setPaginaAtual] = useState(1);
    const itensPorPagina = 8;

    // Modais
    const [modalNovoAberto, setModalNovoAberto] = useState(false);
    const [pacienteAlocandoLeito, setPacienteAlocandoLeito] =
        useState<PacienteComLeito | null>(null);
    const [pacienteParaExcluir, setPacienteParaExcluir] =
        useState<PacienteComLeito | null>(null);

    // Campos do Cadastro e Alocação
    const [nome, setNome] = useState('');
    const [cpf, setCpf] = useState('');
    const [dataNascimento, setDataNascimento] = useState('');
    const [leitoSelecionado, setLeitoSelecionado] = useState('');
    const [salvando, setSalvando] = useState(false);
    const [erroForm, setErroForm] = useState('');
    const [erroExclusao, setErroExclusao] = useState('');

    async function carregarDados() {
        setLoading(true);
        setErroGeral('');
        try {
            const [listaPacientes, listaLeitos] = await Promise.all([
                pacienteService.listar(),
                leitoService.listar().catch(() => []),
            ]);

            setTodosLeitos(
                [...listaLeitos].sort((a, b) => a.numeroLeito - b.numeroLeito)
            );

            const enriquecidos: PacienteComLeito[] = await Promise.all(
                listaPacientes.map(async (p) => {
                    const leitoVinculado = listaLeitos.find(
                        (l) => l.idPaciente === p.idPaciente
                    );

                    let statusCalculado: StatusClinicoPaciente = 'Sem leituras';
                    try {
                        const leituras = await leituraService.listarPorPaciente(
                            p.idPaciente
                        );
                        const ultima = leituras[leituras.length - 1];
                        statusCalculado = calcularStatusClinico(
                            ultima?.temperaturaCorporal,
                            ultima?.bpm,
                            ultima?.spo2
                        );
                    } catch {
                        statusCalculado = 'Sem leituras';
                    }

                    return {
                        ...p,
                        setorLeito: leitoVinculado?.localizacao,
                        numeroLeito: leitoVinculado?.numeroLeito,
                        statusClinico: statusCalculado,
                    };
                })
            );

            setPacientes(enriquecidos);
        } catch (err) {
            setErroGeral(
                extrairMensagemErro(err, 'Erro ao carregar a lista de pacientes.')
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        carregarDados();
    }, []);

    const leitosLivres = useMemo(
        () => todosLeitos.filter((l) => l.statusLeito === 'LIVRE'),
        [todosLeitos]
    );

    const setoresDisponiveis = useMemo(() => {
        const set = new Set(
            pacientes.map((p) => p.setorLeito).filter((s): s is string => Boolean(s))
        );
        return Array.from(set).sort();
    }, [pacientes]);

    const pacientesFiltrados = useMemo(() => {
        return pacientes.filter((p) => {
            const termo = busca.toLowerCase().trim();
            const matchBusca =
                !termo ||
                p.nome.toLowerCase().includes(termo) ||
                String(p.idPaciente).includes(termo);
            const matchStatus =
                filtroStatus === 'TODOS' || p.statusClinico === filtroStatus;
            const matchSetor =
                filtroSetor === 'TODOS' || p.setorLeito === filtroSetor;
            return matchBusca && matchStatus && matchSetor;
        });
    }, [pacientes, busca, filtroStatus, filtroSetor]);

    const totalPaginas = Math.max(
        1,
        Math.ceil(pacientesFiltrados.length / itensPorPagina)
    );
    const pacientesPaginados = pacientesFiltrados.slice(
        (paginaAtual - 1) * itensPorPagina,
        paginaAtual * itensPorPagina
    );

    function abrirModalNovo() {
        setNome('');
        setCpf('');
        setDataNascimento('');
        setLeitoSelecionado('');
        setErroForm('');
        setModalNovoAberto(true);
    }

    function abrirModalAlocarLeito(paciente: PacienteComLeito) {
        if (!podeVincularLeito) return;
        setErroForm('');
        setPacienteAlocandoLeito(paciente);
        setLeitoSelecionado(paciente.numeroLeito ? String(paciente.numeroLeito) : '');
    }

    async function handleCadastrarPaciente(e: FormEvent) {
        e.preventDefault();
        setErroForm('');

        const cpfLimpo = cpf.replace(/\D/g, '');
        if (cpfLimpo.length !== 11) {
            setErroForm('Informe um CPF válido com 11 dígitos.');
            return;
        }

        setSalvando(true);
        try {
            const pacienteCriado = await pacienteService.cadastrar({
                nome: nome.trim(),
                cpf: cpfLimpo,
                dataNascimento: formatarDataParaBackend(dataNascimento),
            });

            if (leitoSelecionado && podeVincularLeito) {
                const leitoObj = leitosLivres.find(
                    (l) => l.numeroLeito === Number(leitoSelecionado)
                );

                if (leitoObj) {
                    try {
                        await leitoService.atualizarTotal(leitoObj.numeroLeito, {
                            numeroLeito: leitoObj.numeroLeito,
                            localizacao: leitoObj.localizacao,
                            statusLeito: 'OCUPADO',
                            idPaciente: pacienteCriado.idPaciente,
                        });
                    } catch (errLeito) {
                        setErroGeral(
                            extrairMensagemErro(
                                errLeito,
                                'Paciente cadastrado, mas não foi possível vinculá-lo ao leito.'
                            )
                        );
                    }
                }
            }

            setModalNovoAberto(false);
            setPaginaAtual(1);
            await carregarDados();
        } catch (err) {
            setErroForm(extrairMensagemErro(err, 'Erro ao cadastrar paciente.'));
        } finally {
            setSalvando(false);
        }
    }

    async function handleSalvarAlocacaoLeito(e: FormEvent) {
        e.preventDefault();
        if (!pacienteAlocandoLeito) return;
        setErroForm('');
        setSalvando(true);

        const novoNumeroLeito = leitoSelecionado ? Number(leitoSelecionado) : null;
        const antigoNumeroLeito = pacienteAlocandoLeito.numeroLeito ?? null;

        try {
            // 1. Se estava em outro leito antes e mudou ou desocupou, libera o leito anterior
            if (antigoNumeroLeito && antigoNumeroLeito !== novoNumeroLeito) {
                const leitoAntigo = todosLeitos.find(
                    (l) => l.numeroLeito === antigoNumeroLeito
                );
                if (leitoAntigo) {
                    await leitoService.atualizarTotal(leitoAntigo.numeroLeito, {
                        numeroLeito: leitoAntigo.numeroLeito,
                        localizacao: leitoAntigo.localizacao,
                        statusLeito: 'LIVRE',
                        idPaciente: null,
                    });
                }
            }

            // 2. Se escolheu um leito novo, vincula o paciente a ele
            if (novoNumeroLeito && novoNumeroLeito !== antigoNumeroLeito) {
                const leitoNovo = todosLeitos.find(
                    (l) => l.numeroLeito === novoNumeroLeito
                );
                if (leitoNovo) {
                    await leitoService.atualizarTotal(leitoNovo.numeroLeito, {
                        numeroLeito: leitoNovo.numeroLeito,
                        localizacao: leitoNovo.localizacao,
                        statusLeito: 'OCUPADO',
                        idPaciente: pacienteAlocandoLeito.idPaciente,
                    });
                }
            }

            setPacienteAlocandoLeito(null);
            await carregarDados();
        } catch (err) {
            setErroForm(extrairMensagemErro(err, 'Erro ao atualizar leito do paciente.'));
        } finally {
            setSalvando(false);
        }
    }

    async function handleExcluirPaciente() {
        if (!pacienteParaExcluir) return;
        setErroExclusao('');
        setSalvando(true);

        try {
            await pacienteService.remover(pacienteParaExcluir.idPaciente);
            setPacienteParaExcluir(null);
            await carregarDados();
        } catch (err) {
            setErroExclusao(
                extrairMensagemErro(
                    err,
                    'Não foi possível dar alta ao paciente. Verifique se ele ainda está vinculado a um leito ou possui sensores ativos.'
                )
            );
        } finally {
            setSalvando(false);
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Pacientes</h1>
            </div>

            {erroGeral && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {erroGeral}
                </div>
            )}

            {/* Barra de Filtros e Ação */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={busca}
                            onChange={(e) => {
                                setBusca(e.target.value);
                                setPaginaAtual(1);
                            }}
                            placeholder="Buscar paciente ou prontuário..."
                            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#0E9F9E] focus:outline-none"
                        />
                    </div>

                    <select
                        value={filtroSetor}
                        onChange={(e) => {
                            setFiltroSetor(e.target.value);
                            setPaginaAtual(1);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-[#0E9F9E] focus:outline-none"
                    >
                        <option value="TODOS">Todos os setores</option>
                        {setoresDisponiveis.map((setor) => (
                            <option key={setor} value={setor}>
                                {setor}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filtroStatus}
                        onChange={(e) => {
                            setFiltroStatus(e.target.value);
                            setPaginaAtual(1);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-[#0E9F9E] focus:outline-none"
                    >
                        <option value="TODOS">Todos os status</option>
                        <option value="Estável">Estável</option>
                        <option value="Atenção">Atenção</option>
                        <option value="Crítico">Crítico</option>
                        <option value="Sem leituras">Sem leituras</option>
                    </select>
                </div>

                <button
                    onClick={abrirModalNovo}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0e9f9e] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0B8281]"
                >
                    <Plus className="h-4 w-4" />
                    Novo paciente
                </button>
            </div>

            {/* Tabela de Pacientes */}
            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
                {loading ? (
                    <div className="flex h-64 items-center justify-center text-slate-500">
                        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#0e9f9e]" />
                        Carregando pacientes...
                    </div>
                ) : pacientesPaginados.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="text-sm font-medium text-slate-600">
                            Nenhum paciente encontrado.
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Cadastre um novo paciente usando o botão acima.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-6 py-3.5">Prontuário</th>
                                <th className="px-6 py-3.5">Nome</th>
                                <th className="px-6 py-3.5">Nascimento</th>
                                <th className="px-6 py-3.5">Setor / Leito</th>
                                <th className="px-6 py-3.5">Status Clínico</th>
                                <th className="px-6 py-3.5 text-right">Ações</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                            {pacientesPaginados.map((paciente) => (
                                <tr
                                    key={paciente.idPaciente}
                                    className="transition-colors hover:bg-slate-50/70"
                                >
                                    <td className="px-6 py-4 font-semibold text-slate-500">
                                        #{paciente.idPaciente}
                                    </td>
                                    <td className="px-6 py-4 font-semibold text-slate-800">
                                        <Link
                                            to={`/pacientes/${paciente.idPaciente}`}
                                            className="hover:text-[#0e9f9e] hover:underline"
                                        >
                                            {paciente.nome}
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4 text-slate-600">
                                        {formatarDataExibicao(paciente.dataNascimento)}
                                    </td>
                                    <td className="px-6 py-4">
                                        {podeVincularLeito ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    abrirModalAlocarLeito(paciente)
                                                }
                                                title="Clique para alocar, trocar ou liberar leito"
                                                className="group inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-slate-100"
                                            >
                                                {paciente.numeroLeito ? (
                                                    <span className="font-bold text-[#143B59] group-hover:text-[#0E9F9E]">
                                                            Leito{' '}
                                                        {String(
                                                            paciente.numeroLeito
                                                        ).padStart(2, '0')}
                                                        {paciente.setorLeito
                                                            ? ` (${paciente.setorLeito})`
                                                            : ''}
                                                        </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400 underline decoration-dashed underline-offset-4 group-hover:text-[#0E9F9E]">
                                                            Sem leito alocado
                                                        </span>
                                                )}
                                                <Pencil className="h-3 w-3 text-slate-300 opacity-0 transition-opacity group-hover:text-[#0E9F9E] group-hover:opacity-100" />
                                            </button>
                                        ) : paciente.numeroLeito ? (
                                            <span className="font-bold text-[#143B59]">
                                                    Leito{' '}
                                                {String(paciente.numeroLeito).padStart(
                                                    2,
                                                    '0'
                                                )}
                                                {paciente.setorLeito
                                                    ? ` (${paciente.setorLeito})`
                                                    : ''}
                                                </span>
                                        ) : (
                                            <span className="text-xs text-slate-400">
                                                    Sem leito alocado
                                                </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                            <span
                                                className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${
                                                    statusBadgeStyles[paciente.statusClinico]
                                                }`}
                                            >
                                                {paciente.statusClinico}
                                            </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center justify-end gap-2">
                                            <Link
                                                to={`/pacientes/${paciente.idPaciente}`}
                                                title="Visualizar monitoramento"
                                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Link>
                                            <button
                                                onClick={() => {
                                                    setErroExclusao('');
                                                    setPacienteParaExcluir(paciente);
                                                }}
                                                title="Dar alta / Remover paciente"
                                                className="cursor-pointer rounded-lg bg-red-50 p-1.5 text-red-600 transition-colors hover:bg-red-100"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Paginação */}
                <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 text-xs text-slate-500">
                    <span>
                        Exibindo {pacientesPaginados.length} de {pacientesFiltrados.length}{' '}
                        pacientes
                    </span>

                    <div className="flex items-center gap-2">
                        <span>
                            {paginaAtual} de {totalPaginas} páginas
                        </span>
                        <button
                            disabled={paginaAtual <= 1}
                            onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
                            className="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            disabled={paginaAtual >= totalPaginas}
                            onClick={() =>
                                setPaginaAtual((p) => Math.min(totalPaginas, p + 1))
                            }
                            className="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Modal: Novo Paciente */}
            {modalNovoAberto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-900">
                                Cadastrar paciente
                            </h2>
                            <button
                                onClick={() => setModalNovoAberto(false)}
                                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {erroForm && (
                            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                                {erroForm}
                            </div>
                        )}

                        <form onSubmit={handleCadastrarPaciente} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-600">
                                    Nome completo
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={nome}
                                    onChange={(e) => setNome(e.target.value)}
                                    placeholder="Digite o nome completo do paciente"
                                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#0e9f9e] focus:outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-600">
                                        CPF
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={14}
                                        required
                                        value={cpf}
                                        onChange={(e) => setCpf(formatarCPF(e.target.value))}
                                        placeholder="000.000.000-00"
                                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#0e9f9e] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Data de nascimento
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        max={new Date().toISOString().split('T')[0]}
                                        value={dataNascimento}
                                        onChange={(e) => setDataNascimento(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#0e9f9e] focus:outline-none"
                                    />
                                </div>
                            </div>

                            {podeVincularLeito && (
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Alocar em leito disponível (opcional)
                                    </label>
                                    <select
                                        value={leitoSelecionado}
                                        onChange={(e) => setLeitoSelecionado(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-[#0e9f9e] focus:outline-none"
                                    >
                                        <option value="">
                                            Não alocar agora (deixar sem leito)
                                        </option>
                                        {leitosLivres.map((leito) => (
                                            <option
                                                key={leito.numeroLeito}
                                                value={leito.numeroLeito}
                                            >
                                                Leito {String(leito.numeroLeito).padStart(2, '0')} —{' '}
                                                {leito.localizacao}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setModalNovoAberto(false)}
                                    className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={salvando}
                                    className="cursor-pointer rounded-lg bg-[#0E9F9E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B8281] disabled:opacity-60"
                                >
                                    {salvando ? 'Salvando...' : 'Salvar paciente'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Alocar / Trocar / Liberar Leito do Paciente */}
            {pacienteAlocandoLeito && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-900">
                                Gerenciar leito — {pacienteAlocandoLeito.nome}
                            </h2>
                            <button
                                onClick={() => setPacienteAlocandoLeito(null)}
                                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {erroForm && (
                            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                                {erroForm}
                            </div>
                        )}

                        <form onSubmit={handleSalvarAlocacaoLeito} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-600">
                                    Selecione o leito
                                </label>
                                <select
                                    value={leitoSelecionado}
                                    onChange={(e) => setLeitoSelecionado(e.target.value)}
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-[#0e9f9e] focus:outline-none"
                                >
                                    <option value="">Sem leito (desocupar leito atual)</option>
                                    {pacienteAlocandoLeito.numeroLeito && (
                                        <option value={pacienteAlocandoLeito.numeroLeito}>
                                            Leito{' '}
                                            {String(pacienteAlocandoLeito.numeroLeito).padStart(
                                                2,
                                                '0'
                                            )}{' '}
                                            — {pacienteAlocandoLeito.setorLeito} (Atual)
                                        </option>
                                    )}
                                    {leitosLivres.map((leito) => (
                                        <option
                                            key={leito.numeroLeito}
                                            value={leito.numeroLeito}
                                        >
                                            Leito {String(leito.numeroLeito).padStart(2, '0')} —{' '}
                                            {leito.localizacao}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setPacienteAlocandoLeito(null)}
                                    className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={salvando}
                                    className="cursor-pointer rounded-lg bg-[#0E9F9E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B8281] disabled:opacity-60"
                                >
                                    {salvando ? 'Salvando...' : 'Confirmar leito'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Dar Alta / Excluir Paciente */}
            {pacienteParaExcluir && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <Trash2 className="h-5 w-5" />
                        </div>

                        <h2 className="text-lg font-bold text-slate-900">
                            Dar alta / Remover paciente
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Deseja remover o cadastro do paciente{' '}
                            <strong className="text-slate-900">
                                {pacienteParaExcluir.nome}
                            </strong>{' '}
                            (Prontuário #{pacienteParaExcluir.idPaciente})?
                        </p>

                        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-red-50 p-3.5 text-left text-xs text-red-700">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>
                                Antes de remover o paciente, certifique-se de que ele já foi desvinculado do leito e não possui sensores ativos.
                            </span>
                        </div>

                        {erroExclusao && (
                            <div className="mt-3 rounded-lg border border-red-300 bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
                                {erroExclusao}
                            </div>
                        )}

                        <div className="mt-6 flex justify-center gap-3">
                            <button
                                onClick={() => setPacienteParaExcluir(null)}
                                className="cursor-pointer rounded-lg border border-slate-200 px-5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleExcluirPaciente}
                                disabled={salvando}
                                className="cursor-pointer rounded-lg bg-[#DC2626] px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                {salvando ? 'Removendo...' : 'Confirmar alta'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}