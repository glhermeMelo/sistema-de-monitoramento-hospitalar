package br.edu.ufersa.smh.coap;

import br.edu.ufersa.smh.leitura.LeituraPacienteService;
import br.edu.ufersa.smh.leitura.dto.LeituraPacienteDTO;
import br.edu.ufersa.smh.leitura.dto.LeituraPacienteResponse;
import br.edu.ufersa.smh.paciente.exception.PacienteNaoEncontradoException;
import br.edu.ufersa.smh.sensor.SensorPacienteRepository;
import br.edu.ufersa.smh.sensor.exception.SensorNaoEncontradoException;
import br.edu.ufersa.smh.sensor.model.SensorPaciente;
import org.eclipse.californium.core.CoapResource;
import org.eclipse.californium.core.coap.CoAP;
import org.eclipse.californium.core.server.resources.CoapExchange;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class LeituraPacienteCoapResource extends CoapResource {
    private final LeituraPacienteService leituraPacienteService;
    private final SensorPacienteRepository sensorPacienteRepository;
    private final ObjectMapper objectMapper;

    public LeituraPacienteCoapResource(LeituraPacienteService leituraPacienteService,
                                       SensorPacienteRepository sensorPacienteRepository,
                                       ObjectMapper objectMapper) {
        super("paciente");
        this.leituraPacienteService = leituraPacienteService;
        this.sensorPacienteRepository = sensorPacienteRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void handlePOST(CoapExchange exchange) {
        LeituraPacienteDTO dto;
        try {
            dto = objectMapper.readValue(exchange.getRequestText(), LeituraPacienteDTO.class);
        } catch (Exception e) {
            exchange.respond(CoAP.ResponseCode.BAD_REQUEST, "JSON inválido");
            return;
        }

        if (dto == null || dto.idSensor() == null) {
            exchange.respond(CoAP.ResponseCode.BAD_REQUEST, "idSensor é obrigatório");
            return;
        }

        try {
            SensorPaciente sensor = sensorPacienteRepository.findById(dto.idSensor())
                    .orElseThrow(() -> new SensorNaoEncontradoException("Sensor "  + dto.idSensor() + " não encontrado!"));

            LeituraPacienteResponse resposta = leituraPacienteService
                    .cadastrarLeituraPaciente(sensor.getIdPaciente(), dto);

            exchange.respond(CoAP.ResponseCode.CREATED,
                    objectMapper.writeValueAsString(resposta));
        } catch (SensorNaoEncontradoException | PacienteNaoEncontradoException e) {
            System.err.println("Falha ao processar leitura CoAP do sensor: " + e.getMessage());
            exchange.respond(CoAP.ResponseCode.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            System.err.println("[COAP-PACIENTE] Erro inesperado: " + e);
            exchange.respond(CoAP.ResponseCode.INTERNAL_SERVER_ERROR, "erro interno");
        }
    }
}
