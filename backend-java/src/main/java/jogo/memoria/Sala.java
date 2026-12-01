package jogo.memoria;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jogo.memoria.classes.ErroJogo;
import jogo.memoria.classes.Jogador;
import jogo.memoria.classes.Jogo;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * A sala única do jogo: liga as conexões WebSocket ao Jogo.
 *
 * Mensagens que o navegador envia (JSON):
 *   { tipo: "entrar", nome }          { tipo: "configurar", pares }
 *   { tipo: "iniciar" }               { tipo: "escolherCarta", id }
 *   { tipo: "novaPartida" }           { tipo: "sair" }
 *   { tipo: "ping" }                  (só mantém a conexão viva; não tem resposta)
 *
 * Mensagens que o servidor envia:
 *   { tipo: "estado", estado }        para todos, a cada mudança
 *   { tipo: "bemVindo", jogadorId }   para quem acabou de entrar
 *   { tipo: "recusado", mensagem }    quando a entrada é negada
 *   { tipo: "erro", mensagem }        quando uma ação é inválida
 */
@Component
public class Sala extends TextWebSocketHandler {

    /** Uma conexão aberta e o id do jogador dela (null se só está olhando). */
    private static class Conexao {
        final WebSocketSession sessao;
        Integer jogadorId = null;

        Conexao(WebSocketSession sessao) {
            this.sessao = sessao;
        }
    }

    private final ObjectMapper json = new ObjectMapper();
    private final Jogo jogo = new Jogo(this::transmitirEstado);
    private final Map<String, Conexao> conexoes = new LinkedHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession sessao) {
        // O "decorator" deixa enviar mensagens com segurança a partir de várias threads
        WebSocketSession segura = new ConcurrentWebSocketSessionDecorator(sessao, 5000, 512 * 1024);
        synchronized (jogo) {
            Conexao conexao = new Conexao(segura);
            conexoes.put(sessao.getId(), conexao);
            enviar(conexao, Map.of("tipo", "estado", "estado", jogo.estado()));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession sessao, CloseStatus status) {
        desconectar(sessao);
    }

    @Override
    public void handleTransportError(WebSocketSession sessao, Throwable erro) {
        desconectar(sessao);
    }

    private void desconectar(WebSocketSession sessao) {
        synchronized (jogo) {
            Conexao conexao = conexoes.remove(sessao.getId());
            if (conexao != null && conexao.jogadorId != null) {
                jogo.removerJogador(conexao.jogadorId);
                transmitirEstado();
            }
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession sessao, TextMessage texto) {
        synchronized (jogo) {
            Conexao conexao = conexoes.get(sessao.getId());
            if (conexao == null) return;

            JsonNode mensagem;
            try {
                mensagem = json.readTree(texto.getPayload());
            } catch (IOException e) {
                mensagem = null;
            }
            if (mensagem == null || !mensagem.isObject()) {
                enviar(conexao, Map.of("tipo", "erro", "mensagem", "Mensagem inválida."));
                return;
            }

            String tipo = textoOuNull(mensagem.get("tipo"));
            // "ping" só mantém a conexão viva (na nuvem, conexões paradas são derrubadas)
            if ("ping".equals(tipo)) return;

            Integer jogadorId = conexao.jogadorId;
            try {
                switch (tipo == null ? "" : tipo) {
                    case "entrar" -> {
                        if (jogadorId != null) {
                            throw new ErroJogo("Você já está na sala.");
                        }
                        Jogador jogador = jogo.adicionarJogador(textoOuNull(mensagem.get("nome")));
                        conexao.jogadorId = jogador.getId();
                        enviar(conexao, Map.of("tipo", "bemVindo", "jogadorId", jogador.getId()));
                    }
                    case "configurar" -> jogo.configurar(exigirJogador(jogadorId), inteiroOuNull(mensagem.get("pares")));
                    case "iniciar" -> jogo.iniciar(exigirJogador(jogadorId));
                    case "escolherCarta" -> jogo.escolherCarta(exigirJogador(jogadorId), inteiroOuNull(mensagem.get("id")));
                    case "novaPartida" -> jogo.novaPartida(exigirJogador(jogadorId));
                    case "sair" -> {
                        if (jogadorId != null) {
                            conexao.jogadorId = null;
                            jogo.removerJogador(jogadorId);
                        }
                    }
                    default -> throw new ErroJogo("Ação desconhecida.");
                }
                transmitirEstado();
            } catch (ErroJogo erro) {
                String tipoResposta = "entrar".equals(tipo) ? "recusado" : "erro";
                enviar(conexao, Map.of("tipo", tipoResposta, "mensagem", erro.getMessage()));
            } catch (RuntimeException erro) {
                erro.printStackTrace();
                enviar(conexao, Map.of("tipo", "erro", "mensagem", "Erro interno no servidor."));
            }
        }
    }

    private int exigirJogador(Integer jogadorId) {
        if (jogadorId == null) {
            throw new ErroJogo("Entre na sala primeiro.");
        }
        return jogadorId;
    }

    private static String textoOuNull(JsonNode valor) {
        return valor != null && valor.isTextual() ? valor.textValue() : null;
    }

    private static Integer inteiroOuNull(JsonNode valor) {
        return valor != null && valor.isIntegralNumber() && valor.canConvertToInt() ? valor.intValue() : null;
    }

    private void enviar(Conexao conexao, Map<String, Object> mensagem) {
        try {
            if (conexao.sessao.isOpen()) {
                conexao.sessao.sendMessage(new TextMessage(json.writeValueAsString(mensagem)));
            }
        } catch (IOException | IllegalStateException e) {
            // conexão caiu no meio do envio; o afterConnectionClosed cuida do resto
        }
    }

    /** Envia o estado atual para todos que estão conectados (jogadores e quem está esperando). */
    private void transmitirEstado() {
        synchronized (jogo) {
            Map<String, Object> mensagem = Map.of("tipo", "estado", "estado", jogo.estado());
            for (Conexao conexao : conexoes.values()) {
                enviar(conexao, mensagem);
            }
        }
    }
}
