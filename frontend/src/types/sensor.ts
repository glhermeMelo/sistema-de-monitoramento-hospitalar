export type TipoSensor = 'PACIENTE' | 'LEITO';

export interface SensorAmbienteResponse {
    idSensor: number;
    numeroLeito: number;
    intervaloLeitura: number;
    tipo: TipoSensor;
    pinosSdaScl: number;
    pinoAnalogico: number;
}

export interface SensorAmbienteRequest {
    intervaloLeitura: number;
    pinosSdaScl: number;
    pinoAnalogico: number;
}

export interface SensorAmbientePatchRequest {
    intervaloLeitura?: number;
    pinosSdaScl?: number;
    pinoAnalogico?: number;
}

export interface SensorPacienteResponse {
    idSensor: number;
    idPaciente: number;
    intervaloLeitura: number;
    tipo: TipoSensor;
    pinosI2c: number;
    pinosOneWire: number;
}

export interface SensorPacienteRequest {
    intervaloLeitura: number;
    pinosI2c: number;
    pinosOneWire: number;
}

export interface SensorPacientePatchRequest {
    intervaloLeitura?: number;
    pinosI2c?: number;
    pinosOneWire?: number;
}