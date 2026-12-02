export type StatusManutencao = 'AGENDADA' | 'EM_ANDAMENTO' | 'ATRASADA' | 'CONCLUIDA';
export type TipoManutencao = 'PREVENTIVA' | 'CORRETIVA' | 'CALIBRACAO';

export interface Manutencao {
    id: number;
    equipamento: string;
    patrimonio: string;
    tipo: TipoManutencao;
    descricao: string;
    setor: string;
    local: string;
    dataPrevista: string; // yyyy-MM-dd
    responsavel: string;
    status: StatusManutencao;
    observacoes: string | null;
}

export type ManutencaoForm = Omit<Manutencao, 'id'>;

export interface ManutencaoResumo {
    atrasadas: number;
    emAndamento: number;
    agendadas: number;
    concluidas: number;
}

export interface Pagina<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    number: number;
}

export interface FiltrosManutencao {
    busca: string;
    setor: string;
    status: StatusManutencao | '';
    page: number;
    size: number;
}

export const SETORES = ['UTI', 'Ala A', 'Ala B', 'Ala C'];

export const TIPOS: { value: TipoManutencao; label: string }[] = [
    { value: 'PREVENTIVA', label: 'Preventiva' },
    { value: 'CORRETIVA', label: 'Corretiva' },
    { value: 'CALIBRACAO', label: 'Calibração' },
];

export const STATUS_INFO: Record<StatusManutencao, { label: string; cor: 'red' | 'amb' | 'blue' | 'grn' }> = {
    ATRASADA: { label: 'Atrasada', cor: 'red' },
    EM_ANDAMENTO: { label: 'Em andamento', cor: 'amb' },
    AGENDADA: { label: 'Agendada', cor: 'blue' },
    CONCLUIDA: { label: 'Concluída', cor: 'grn' },
};