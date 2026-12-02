import { api } from '../api/client';
import type {
    SensorAmbientePatchRequest,
    SensorAmbienteRequest,
    SensorAmbienteResponse,
    SensorPacientePatchRequest,
    SensorPacienteRequest,
    SensorPacienteResponse,
} from '../types/sensor';

export const sensorService = {
    // Sensores de Ambiente (Leito)
    async listarPorLeito(numeroLeito: number): Promise<SensorAmbienteResponse[]> {
        const { data } = await api.get<SensorAmbienteResponse[]>(
            `/leitos/${numeroLeito}/sensores`
        );
        return data;
    },

    async detalharSensorAmbiente(
        numeroLeito: number,
        idSensor: number
    ): Promise<SensorAmbienteResponse> {
        const { data } = await api.get<SensorAmbienteResponse>(
            `/leitos/${numeroLeito}/sensores/${idSensor}`
        );
        return data;
    },

    async cadastrarSensorAmbiente(
        numeroLeito: number,
        payload: SensorAmbienteRequest
    ): Promise<SensorAmbienteResponse> {
        const { data } = await api.post<SensorAmbienteResponse>(
            `/leitos/${numeroLeito}/sensores`,
            payload
        );
        return data;
    },

    async atualizarSensorAmbienteTotal(
        numeroLeito: number,
        idSensor: number,
        payload: SensorAmbienteRequest
    ): Promise<SensorAmbienteResponse> {
        const { data } = await api.put<SensorAmbienteResponse>(
            `/leitos/${numeroLeito}/sensores/${idSensor}`,
            payload
        );
        return data;
    },

    async atualizarSensorAmbienteParcial(
        numeroLeito: number,
        idSensor: number,
        payload: SensorAmbientePatchRequest
    ): Promise<SensorAmbienteResponse> {
        const { data } = await api.patch<SensorAmbienteResponse>(
            `/leitos/${numeroLeito}/sensores/${idSensor}`,
            payload
        );
        return data;
    },

    async removerSensorAmbiente(
        numeroLeito: number,
        idSensor: number
    ): Promise<void> {
        await api.delete(`/leitos/${numeroLeito}/sensores/${idSensor}`);
    },

    // Sensores de Paciente
    async listarPorPaciente(
        idPaciente: number
    ): Promise<SensorPacienteResponse[]> {
        const { data } = await api.get<SensorPacienteResponse[]>(
            `/pacientes/${idPaciente}/sensores`
        );
        return data;
    },

    async detalharSensorPaciente(
        idPaciente: number,
        idSensor: number
    ): Promise<SensorPacienteResponse> {
        const { data } = await api.get<SensorPacienteResponse>(
            `/pacientes/${idPaciente}/sensores/${idSensor}`
        );
        return data;
    },

    async cadastrarSensorPaciente(
        idPaciente: number,
        payload: SensorPacienteRequest
    ): Promise<SensorPacienteResponse> {
        const { data } = await api.post<SensorPacienteResponse>(
            `/pacientes/${idPaciente}/sensores`,
            payload
        );
        return data;
    },

    async atualizarSensorPacienteTotal(
        idPaciente: number,
        idSensor: number,
        payload: SensorPacienteRequest
    ): Promise<SensorPacienteResponse> {
        const { data } = await api.put<SensorPacienteResponse>(
            `/pacientes/${idPaciente}/sensores/${idSensor}`,
            payload
        );
        return data;
    },

    async atualizarSensorPacienteParcial(
        idPaciente: number,
        idSensor: number,
        payload: SensorPacientePatchRequest
    ): Promise<SensorPacienteResponse> {
        const { data } = await api.patch<SensorPacienteResponse>(
            `/pacientes/${idPaciente}/sensores/${idSensor}`,
            payload
        );
        return data;
    },

    async removerSensorPaciente(
        idPaciente: number,
        idSensor: number
    ): Promise<void> {
        await api.delete(`/pacientes/${idPaciente}/sensores/${idSensor}`);
    },
};