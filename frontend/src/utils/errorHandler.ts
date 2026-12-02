import axios from 'axios';

interface CampoInvalido {
    campo: string;
    mensagem: string;
}

interface ProblemDetailResponse {
    title?: string;
    detail?: string;
    erros?: CampoInvalido[];
    message?: string;
}

export function extrairMensagemErro(
    error: unknown,
    fallback = 'Ocorreu um erro inesperado. Tente novamente.'
): string {
    if (!axios.isAxiosError(error)) {
        return fallback;
    }

    if (!error.response) {
        return 'Não foi possível conectar ao servidor. Verifique se o backend está rodando na porta 8080.';
    }

    const data = error.response.data as ProblemDetailResponse | undefined;

    if (data?.erros && Array.isArray(data.erros) && data.erros.length > 0) {
        return data.erros.map((e) => e.mensagem).join(' • ');
    }

    if (data?.detail) {
        return data.detail;
    }

    if (data?.message) {
        return data.message;
    }

    if (error.response.status === 401) {
        return 'Usuário ou senha inválidos, ou sessão expirada.';
    }

    if (error.response.status === 403) {
        return 'Você não tem permissão para realizar esta ação.';
    }

    return fallback;
}