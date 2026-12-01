import { Jogo } from "./classes/Jogo.js";
import { ErroJogo } from "./classes/ErroJogo.js";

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
export class Sala {
    constructor() {
        this.jogo = new Jogo(() => this.transmitirEstado());
        this.conexoes = new Map(); // conexão -> id do jogador (ou null se só está olhando)
    }

    conectar(conexao) {
        this.conexoes.set(conexao, null);
        conexao.on("message", dados => this.receber(conexao, dados));
        conexao.on("close", () => this.desconectar(conexao));
        conexao.on("error", () => this.desconectar(conexao));
        this.enviar(conexao, { tipo: "estado", estado: this.jogo.estado() });
    }

    desconectar(conexao) {
        if (!this.conexoes.has(conexao)) return;
        const jogadorId = this.conexoes.get(conexao);
        this.conexoes.delete(conexao);
        if (jogadorId !== null) {
            this.jogo.removerJogador(jogadorId);
            this.transmitirEstado();
        }
    }

    receber(conexao, dados) {
        let mensagem;
        try {
            mensagem = JSON.parse(String(dados));
        } catch {
            this.enviar(conexao, { tipo: "erro", mensagem: "Mensagem inválida." });
            return;
        }
        if (mensagem === null || typeof mensagem !== "object" || Array.isArray(mensagem)) {
            this.enviar(conexao, { tipo: "erro", mensagem: "Mensagem inválida." });
            return;
        }

        // "ping" só mantém a conexão viva (na nuvem, conexões paradas são derrubadas)
        if (mensagem.tipo === "ping") return;

        const jogadorId = this.conexoes.get(conexao);
        try {
            switch (mensagem.tipo) {
                case "entrar": {
                    if (jogadorId !== null) {
                        throw new ErroJogo("Você já está na sala.");
                    }
                    const jogador = this.jogo.adicionarJogador(mensagem.nome);
                    this.conexoes.set(conexao, jogador.id);
                    this.enviar(conexao, { tipo: "bemVindo", jogadorId: jogador.id });
                    break;
                }
                case "configurar":
                    this.jogo.configurar(this.exigirJogador(jogadorId), mensagem.pares);
                    break;
                case "iniciar":
                    this.jogo.iniciar(this.exigirJogador(jogadorId));
                    break;
                case "escolherCarta":
                    this.jogo.escolherCarta(this.exigirJogador(jogadorId), mensagem.id);
                    break;
                case "novaPartida":
                    this.jogo.novaPartida(this.exigirJogador(jogadorId));
                    break;
                case "sair":
                    if (jogadorId !== null) {
                        this.conexoes.set(conexao, null);
                        this.jogo.removerJogador(jogadorId);
                    }
                    break;
                default:
                    throw new ErroJogo("Ação desconhecida.");
            }
            this.transmitirEstado();
        } catch (erro) {
            if (erro instanceof ErroJogo) {
                const tipo = mensagem.tipo === "entrar" ? "recusado" : "erro";
                this.enviar(conexao, { tipo, mensagem: erro.message });
            } else {
                console.error(erro);
                this.enviar(conexao, { tipo: "erro", mensagem: "Erro interno no servidor." });
            }
        }
    }

    exigirJogador(jogadorId) {
        if (jogadorId === null) {
            throw new ErroJogo("Entre na sala primeiro.");
        }
        return jogadorId;
    }

    enviar(conexao, mensagem) {
        if (conexao.readyState === conexao.OPEN) {
            conexao.send(JSON.stringify(mensagem));
        }
    }

    /** Envia o estado atual para todos que estão conectados (jogadores e quem está esperando). */
    transmitirEstado() {
        const texto = JSON.stringify({ tipo: "estado", estado: this.jogo.estado() });
        for (const conexao of this.conexoes.keys()) {
            if (conexao.readyState === conexao.OPEN) {
                conexao.send(texto);
            }
        }
    }
}
