package jogo.memoria;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/**
 * Registra a sala no endereço ws://servidor:8080/jogo (mesmo caminho do backend Node).
 */
@Configuration
@EnableWebSocket
public class ConfiguracaoWebSocket implements WebSocketConfigurer {

    private final Sala sala;

    public ConfiguracaoWebSocket(Sala sala) {
        this.sala = sala;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registro) {
        // Aceita conexões vindas de qualquer endereço (o front roda em outra porta)
        registro.addHandler(sala, "/jogo").setAllowedOriginPatterns("*");
    }
}
