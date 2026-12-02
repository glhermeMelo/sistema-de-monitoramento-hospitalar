

import {
    useEffect,
    useState,
    type FormEvent,
    type ReactNode,
} from 'react';

import {
    Search,
    Plus,
    SquarePen,
    Trash2,
    X,
    AlertTriangle,
    Loader2,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
} from 'lucide-react';

import { manutencaoService } from '../services/manutencaoService';

import type {
    Manutencao,
    ManutencaoForm,
    StatusManutencao,
    TipoManutencao,
    ManutencaoResumo,
    FiltrosManutencao,
} from '../types/manutencao';

import {
    SETORES,
    TIPOS,
    STATUS_INFO,
} from '../types/manutencao';

const ITENS_POR_PAGINA = 7;

const inputCls =
    'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-[#0E9F9E] focus:outline-none';

const labelCls = 'mb-1 block text-xs font-medium text-slate-600';

function Overlay({
                     children,
                     maxW = 'max-w-2xl',
                 }: {
    children: ReactNode;
    maxW?: string;
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className={`w-full ${maxW} max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl`}>
                {children}
            </div>
        </div>
    );
}

function formatarData(data: string) {
    if (!data) return '—';

    const partes = data.split('-');

    if (partes.length !== 3) return data;

    const [ano, mes, dia] = partes;

    return `${dia}/${mes}/${ano}`;
}

const statusClasses: Record<StatusManutencao, string> = {
    ATRASADA: 'bg-red-100 text-red-600',
    EM_ANDAMENTO: 'bg-amber-50 text-amber-600',
    AGENDADA: 'bg-blue-50 text-blue-600',
    CONCLUIDA: 'bg-emerald-50 text-emerald-600',
};

export function Manutencao() {
    const [itens, setItens] = useState<Manutencao[]>([]);

    const [resumo, setResumo] = useState<ManutencaoResumo>({
        atrasadas: 0,
        emAndamento: 0,
        agendadas: 0,
        concluidas: 0,
    });

    const [loading, setLoading] = useState(true);
    const [erroCarga, setErroCarga] = useState('');

    const [busca, setBusca] = useState('');
    const [setorFiltro, setSetorFiltro] = useState('');
    const [statusFiltro, setStatusFiltro] = useState<StatusManutencao | ''>('');

    const [pagina, setPagina] = useState(0);
    const [totalPaginas, setTotalPaginas] = useState(0);
    const [totalElementos, setTotalElementos] = useState(0);

    const [modalAberto, setModalAberto] = useState(false);
    const [emEdicao, setEmEdicao] = useState<Manutencao | null>(null);
    const [paraExcluir, setParaExcluir] = useState<Manutencao | null>(null);

    const [salvando, setSalvando] = useState(false);
    const [erroForm, setErroForm] = useState('');
    const [erroExclusao, setErroExclusao] = useState('');

    const [form, setForm] = useState<ManutencaoForm>({
        equipamento: '',
        patrimonio: '',
        tipo: 'PREVENTIVA',
        descricao: '',
        setor: '',
        local: '',
        dataPrevista: '',
        responsavel: '',
        status: 'AGENDADA',
        observacoes: null,
    });

    async function carregar() {
        setLoading(true);
        setErroCarga('');

        const filtros: FiltrosManutencao = {
            busca,
            setor: setorFiltro,
            status: statusFiltro,
            page: pagina,
            size: ITENS_POR_PAGINA,
        };

        try {
            const resultado = await manutencaoService.listar(filtros);
            const dadosResumo = await manutencaoService.resumo();

            setItens(resultado.content);
            setTotalPaginas(resultado.totalPages);
            setTotalElementos(resultado.totalElements);
            setResumo(dadosResumo);
        } catch (erro) {
            console.error('Erro ao carregar manutenções:', erro);

            setErroCarga(
                'Não foi possível carregar as manutenções. Verifique a conexão com o servidor.'
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        carregar();
    }, [busca, setorFiltro, statusFiltro, pagina]);

    function atualizarCampo<K extends keyof ManutencaoForm>(
        campo: K,
        valor: ManutencaoForm[K]
    ) {
        setForm((anterior) => ({
            ...anterior,
            [campo]: valor,
        }));
    }

    function abrirAdicionar() {
        setEmEdicao(null);

        setForm({
            equipamento: '',
            patrimonio: '',
            tipo: 'PREVENTIVA',
            descricao: '',
            setor: '',
            local: '',
            dataPrevista: '',
            responsavel: '',
            status: 'AGENDADA',
            observacoes: null,
        });

        setErroForm('');
        setModalAberto(true);
    }

    function abrirEditar(m: Manutencao) {
        setEmEdicao(m);

        setForm({
            equipamento: m.equipamento,
            patrimonio: m.patrimonio,
            tipo: m.tipo,
            descricao: m.descricao,
            setor: m.setor,
            local: m.local,
            dataPrevista: m.dataPrevista,
            responsavel: m.responsavel,
            status: m.status,
            observacoes: m.observacoes,
        });

        setErroForm('');
        setModalAberto(true);
    }

    function fecharModal() {
        setModalAberto(false);
        setEmEdicao(null);
        setErroForm('');
    }

    async function handleSalvar(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setSalvando(true);
        setErroForm('');

        try {
            if (emEdicao) {
                await manutencaoService.atualizar(emEdicao.id, form);
            } else {
                await manutencaoService.criar(form);
            }

            fecharModal();

            if (!emEdicao && pagina !== 0) {
                setPagina(0);
            } else {
                await carregar();
            }
        } catch (erro) {
            console.error('Erro ao salvar manutenção:', erro);

            setErroForm(
                'Não foi possível salvar a manutenção. Verifique os dados e a conexão com o servidor.'
            );
        } finally {
            setSalvando(false);
        }
    }

    async function handleExcluir() {
        if (!paraExcluir) return;

        setSalvando(true);
        setErroExclusao('');

        try {
            await manutencaoService.excluir(paraExcluir.id);

            const foiUltimoDaPagina = itens.length === 1 && pagina > 0;

            setParaExcluir(null);

            if (foiUltimoDaPagina) {
                setPagina((p) => p - 1);
            } else {
                await carregar();
            }
        } catch (erro) {
            console.error('Erro ao excluir manutenção:', erro);

            setErroExclusao(
                'Não foi possível excluir a manutenção. Verifique a conexão com o servidor.'
            );
        } finally {
            setSalvando(false);
        }
    }

    function mudarBusca(valor: string) {
        setBusca(valor);
        setPagina(0);
    }

    function mudarSetor(valor: string) {
        setSetorFiltro(valor);
        setPagina(0);
    }

    function mudarStatus(valor: StatusManutencao | '') {
        setStatusFiltro(valor);
        setPagina(0);
    }

    return (
        <div className="space-y-6">

            {/* Título */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-slate-900">
                    Manutenção
                </h1>

                <button
                    onClick={carregar}
                    disabled={loading}
                    title="Atualizar"
                    className="cursor-pointer rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw
                        className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                    />
                </button>
            </div>

            {/* Resumo */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-xs">
                    <p className="text-sm text-slate-500">Atrasadas</p>

                    <p className="mt-2 text-3xl font-bold text-red-600">
                        {resumo.atrasadas}
                    </p>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-xs">
                    <p className="text-sm text-slate-500">Em andamento</p>

                    <p className="mt-2 text-3xl font-bold text-amber-600">
                        {resumo.emAndamento}
                    </p>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
                    <p className="text-sm text-slate-500">Agendadas</p>

                    <p className="mt-2 text-3xl font-bold text-blue-600">
                        {resumo.agendadas}
                    </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                    <p className="text-sm text-slate-500">Concluídas</p>

                    <p className="mt-2 text-3xl font-bold text-emerald-600">
                        {resumo.concluidas}
                    </p>
                </div>
            </div>

            {/* Filtros */}
            <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="flex flex-wrap items-center gap-3">

                    <div className="relative w-60">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />

                        <input
                            type="text"
                            value={busca}
                            onChange={(e) => mudarBusca(e.target.value)}
                            placeholder="Buscar manutenção..."
                            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#0E9F9E] focus:outline-none"
                        />
                    </div>

                    <select
                        value={setorFiltro}
                        onChange={(e) => mudarSetor(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-[#0E9F9E] focus:outline-none"
                    >
                        <option value="">Todos os setores</option>

                        {SETORES.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFiltro}
                        onChange={(e) => mudarStatus(e.target.value as StatusManutencao | '')}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-[#0E9F9E] focus:outline-none"
                    >
                        <option value="">Todos os status</option>

                        {(Object.keys(STATUS_INFO) as StatusManutencao[]).map((s) => (
                            <option key={s} value={s}>
                                {STATUS_INFO[s].label}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    onClick={abrirAdicionar}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E9F9E] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0B8281]"
                >
                    <Plus className="h-4 w-4" />
                    Nova manutenção
                </button>
            </div>

            {/* Erro */}
            {erroCarga && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <span>{erroCarga}</span>

                    <button
                        onClick={carregar}
                        className="cursor-pointer rounded-md border border-red-200 bg-white px-3 py-1 text-xs font-semibold hover:bg-red-100"
                    >
                        Tentar novamente
                    </button>
                </div>
            )}

            {/* Tabela */}
            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">

                {loading ? (
                    <div className="flex h-64 items-center justify-center text-slate-500">
                        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#0E9F9E]" />
                        Carregando manutenções...
                    </div>
                ) : itens.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="text-sm font-medium text-slate-600">
                            Nenhuma manutenção encontrada.
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Clique em “Nova manutenção” para registrar uma.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">

                            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Equipamento</th>
                                <th className="px-5 py-3.5">Patrimônio</th>
                                <th className="px-5 py-3.5">Tipo</th>
                                <th className="px-5 py-3.5">Setor</th>
                                <th className="px-5 py-3.5">Data prevista</th>
                                <th className="px-5 py-3.5">Responsável</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Ações</th>
                            </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">

                            {itens.map((m) => (
                                <tr
                                    key={m.id}
                                    className="transition-colors hover:bg-slate-50/70"
                                >
                                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                                        {m.equipamento}
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-500">
                                        {m.patrimonio}
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-500">
                                        {TIPOS.find((t) => t.value === m.tipo)?.label ?? m.tipo}
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-500">
                                        {m.setor}
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-500">
                                        {formatarData(m.dataPrevista)}
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-500">
                                        {m.responsavel}
                                    </td>

                                    <td className="px-5 py-3.5">
                                            <span
                                                className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${statusClasses[m.status]}`}
                                            >
                                                {STATUS_INFO[m.status].label}
                                            </span>
                                    </td>

                                    <td className="px-5 py-3.5">
                                        <div className="flex items-center justify-end gap-2">

                                            <button
                                                onClick={() => abrirEditar(m)}
                                                title="Editar manutenção"
                                                className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100"
                                            >
                                                <SquarePen className="h-4 w-4" />
                                            </button>

                                            <button
                                                onClick={() => {
                                                    setErroExclusao('');
                                                    setParaExcluir(m);
                                                }}
                                                title="Excluir manutenção"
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-3.5 text-xs text-slate-500">

                    <span>
                        {totalElementos === 0
                            ? 'Nenhuma manutenção'
                            : `Exibindo ${itens.length} de ${totalElementos} manutenções`}
                    </span>

                    <div className="flex items-center gap-2">

                        <button
                            disabled={pagina <= 0 || loading}
                            onClick={() => setPagina((p) => p - 1)}
                            className="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>

                        <span className="rounded-md bg-[#0E9F9E] px-2.5 py-1 font-semibold text-white">
                            {totalPaginas === 0 ? 0 : pagina + 1}
                            {' / '}
                            {totalPaginas}
                        </span>

                        <button
                            disabled={pagina >= totalPaginas - 1 || loading}
                            onClick={() => setPagina((p) => p + 1)}
                            className="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Modal de cadastro e edição */}
            {modalAberto && (
                <Overlay>

                    <div className="mb-1 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">
                            {emEdicao ? 'Editar manutenção' : 'Adicionar manutenção'}
                        </h2>

                        <button
                            onClick={fecharModal}
                            className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <p className="mb-4 text-xs text-slate-500">
                        Informações do equipamento e da manutenção
                    </p>

                    {erroForm && (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                            {erroForm}
                        </div>
                    )}

                    <form onSubmit={handleSalvar} className="space-y-4">

                        {/* Equipamento e patrimônio */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <div>
                                <label className={labelCls}>
                                    Equipamento
                                </label>

                                <input
                                    required
                                    maxLength={255}
                                    value={form.equipamento}
                                    onChange={(e) => atualizarCampo('equipamento', e.target.value)}
                                    placeholder="Ex: Monitor cardíaco"
                                    className={inputCls}
                                />
                            </div>

                            <div>
                                <label className={labelCls}>
                                    Número do patrimônio
                                </label>

                                <input
                                    required
                                    maxLength={100}
                                    value={form.patrimonio}
                                    onChange={(e) => atualizarCampo('patrimonio', e.target.value)}
                                    placeholder="Ex: PAT-001"
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        {/* Tipo e status */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <div>
                                <label className={labelCls}>
                                    Tipo de manutenção
                                </label>

                                <select
                                    required
                                    value={form.tipo}
                                    onChange={(e) => atualizarCampo('tipo', e.target.value as TipoManutencao)}
                                    className={inputCls}
                                >
                                    {TIPOS.map((t) => (
                                        <option key={t.value} value={t.value}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={labelCls}>
                                    Status
                                </label>

                                <select
                                    required
                                    value={form.status}
                                    onChange={(e) => atualizarCampo('status', e.target.value as StatusManutencao)}
                                    className={inputCls}
                                >
                                    {(Object.keys(STATUS_INFO) as StatusManutencao[]).map((s) => (
                                        <option key={s} value={s}>
                                            {STATUS_INFO[s].label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Setor e local */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <div>
                                <label className={labelCls}>
                                    Setor
                                </label>

                                <select
                                    required
                                    value={form.setor}
                                    onChange={(e) => atualizarCampo('setor', e.target.value)}
                                    className={inputCls}
                                >
                                    <option value="">
                                        Selecione um setor
                                    </option>

                                    {SETORES.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={labelCls}>
                                    Local
                                </label>

                                <input
                                    required
                                    maxLength={255}
                                    value={form.local}
                                    onChange={(e) => atualizarCampo('local', e.target.value)}
                                    placeholder="Ex: Sala 03"
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        {/* Data e responsável */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <div>
                                <label className={labelCls}>
                                    Data prevista
                                </label>

                                <input
                                    required
                                    type="date"
                                    value={form.dataPrevista}
                                    onChange={(e) => atualizarCampo('dataPrevista', e.target.value)}
                                    className={inputCls}
                                />
                            </div>

                            <div>
                                <label className={labelCls}>
                                    Responsável
                                </label>

                                <input
                                    required
                                    maxLength={255}
                                    value={form.responsavel}
                                    onChange={(e) => atualizarCampo('responsavel', e.target.value)}
                                    placeholder="Nome do responsável"
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        {/* Descrição */}
                        <div>
                            <label className={labelCls}>
                                Descrição
                            </label>

                            <textarea
                                required
                                rows={3}
                                maxLength={255}
                                value={form.descricao}
                                onChange={(e) => atualizarCampo('descricao', e.target.value)}
                                placeholder="Descreva a manutenção..."
                                className={`${inputCls} resize-none`}
                            />
                        </div>

                        {/* Observações */}
                        <div>
                            <label className={labelCls}>
                                Observações
                            </label>

                            <textarea
                                rows={3}
                                maxLength={1000}
                                value={form.observacoes ?? ''}
                                onChange={(e) => atualizarCampo('observacoes', e.target.value || null)}
                                placeholder="Observações adicionais..."
                                className={`${inputCls} resize-none`}
                            />
                        </div>

                        {/* Botões */}
                        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">

                            <button
                                type="button"
                                onClick={fecharModal}
                                className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                disabled={salvando}
                                className="cursor-pointer rounded-lg bg-[#071422] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0D1F33] disabled:opacity-60"
                            >
                                {salvando
                                    ? 'Salvando...'
                                    : emEdicao
                                        ? 'Salvar alterações'
                                        : 'Cadastrar manutenção'}
                            </button>
                        </div>
                    </form>
                </Overlay>
            )}

            {/* Modal de exclusão */}
            {paraExcluir && (
                <Overlay maxW="max-w-md">

                    <div className="text-center">

                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <Trash2 className="h-5 w-5" />
                        </div>

                        <h2 className="text-lg font-bold text-slate-900">
                            Excluir manutenção
                        </h2>

                        <p className="mt-1 text-sm text-slate-600">
                            Tem certeza que deseja excluir a manutenção do equipamento{' '}
                            <strong className="text-slate-900">
                                {paraExcluir.equipamento}
                            </strong>
                            ?
                        </p>

                        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-red-50 p-3.5 text-left text-xs text-red-700">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

                            <span>
                                Esta ação não pode ser desfeita. O registro será removido permanentemente.
                            </span>
                        </div>

                        {erroExclusao && (
                            <div className="mt-3 rounded-lg border border-red-300 bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
                                {erroExclusao}
                            </div>
                        )}

                        <div className="mt-6 flex justify-center gap-3">

                            <button
                                onClick={() => setParaExcluir(null)}
                                className="cursor-pointer rounded-lg border border-slate-200 px-5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                            >
                                Cancelar
                            </button>

                            <button
                                onClick={handleExcluir}
                                disabled={salvando}
                                className="cursor-pointer rounded-lg bg-[#DC2626] px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                {salvando ? 'Excluindo...' : 'Excluir'}
                            </button>
                        </div>
                    </div>
                </Overlay>
            )}
        </div>
    );
}
