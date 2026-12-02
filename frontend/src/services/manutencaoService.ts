import { api } from '../api/client';

import type {
    FiltrosManutencao,
    Manutencao,
    ManutencaoForm,
    ManutencaoResumo,
    Pagina,
} from '../types/manutencao';

const BASE = '/manutencoes';

export const manutencaoService = {
    async listar(f: FiltrosManutencao): Promise<Pagina<Manutencao>> {
        const { data } = await api.get<Pagina<Manutencao>>(BASE, {
            params: {
                busca: f.busca || undefined,
                setor: f.setor || undefined,
                status: f.status || undefined,
                page: f.page,
                size: f.size,
            },
        });

        return data;
    },

    async resumo(): Promise<ManutencaoResumo> {
        const { data } = await api.get<ManutencaoResumo>(`${BASE}/resumo`);
        return data;
    },

    async criar(dto: ManutencaoForm): Promise<Manutencao> {
        const { data } = await api.post<Manutencao>(BASE, dto);
        return data;
    },

    async atualizar(
        id: number,
        dto: Partial<ManutencaoForm>
    ): Promise<Manutencao> {
        const { data } = await api.patch<Manutencao>(`${BASE}/${id}`, dto);
        return data;
    },

    async excluir(id: number): Promise<void> {
        await api.delete(`${BASE}/${id}`);
    },
};
