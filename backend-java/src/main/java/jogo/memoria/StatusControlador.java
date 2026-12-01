package jogo.memoria;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Rota HTTP simples só para conferir se o servidor está no ar.
 */
@RestController
@CrossOrigin(origins = "*")
public class StatusControlador {

    @GetMapping("/")
    public Map<String, String> status() {
        Map<String, String> resposta = new LinkedHashMap<>();
        resposta.put("servidor", "java");
        resposta.put("status", "ok");
        return resposta;
    }
}
