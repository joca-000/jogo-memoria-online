import { Jogador } from "./Jogador.js";
import { Tabuleiro } from "./Tabuleiro.js";
import { ErroJogo } from "./ErroJogo.js";

/**
 * Controle central do jogo: regras, pontuação e "passar a vez".
 *
 * Fases:
 *  - "aguardando": sala de espera; jogadores entram e o anfitrião escolhe a dificuldade
 *  - "jogando":    partida em andamento
 *  - "fim":        partida terminou; o anfitrião pode abrir uma nova
 *
 * Esta classe não sabe nada de rede: quem chama (Sala) é que envia o estado aos navegadores.
 */
export class Jogo {
    static MIN_JOGADORES = 2;
    static MAX_JOGADORES = 4;
    static PARES_PERMITIDOS = [6, 8, 12];
    static PARES_PADRAO = 8;
    static TAMANHO_MAX_NOME = 15;
    static MAX_HISTORICO = 8;
    static TEMPO_MOSTRAR_ERRO = 1100; // ms com as cartas erradas à mostra

    /**
     * @param {() => void} aoMudarSozinho chamado quando o estado muda sem ação de ninguém
     *                                    (quando as cartas erradas desviram)
     */
    constructor(aoMudarSozinho = () => {}) {
        this.aoMudarSozinho = aoMudarSozinho;
        this.proximoIdJogador = 1; // nunca reinicia: cada conexão ganha um id novo
        this.temporizador = null;
        this.resetarSala();
    }

    resetarSala() {
        this.numeroPartida = 0;
        this.jogadores = [];
        this.anfitriaoId = null;
        this.numeroPares = Jogo.PARES_PADRAO;
        this.fase = "aguardando";
        this.limparPartida();
    }

    limparPartida() {
        clearTimeout(this.temporizador);
        this.temporizador = null;
        this.tabuleiro = null;
        this.indiceVez = -1;
        this.selecionadas = [];
        this.cartasErradas = [];
        this.bloqueado = false;
        this.historico = [];
        this.paresEncontrados = [];
        this.numeroJogada = 0;
        this.vencedores = [];
        this.motivoFim = null;
    }

    /* ---------------- Consultas ---------------- */

    get jogadorDaVez() {
        return this.indiceVez >= 0 ? this.jogadores[this.indiceVez] : null;
    }

    obterJogador(id) {
        return this.jogadores.find(jogador => jogador.id === id) ?? null;
    }

    jogadoresConectados() {
        return this.jogadores.filter(jogador => jogador.conectado);
    }

    exigirAnfitriao(jogadorId) {
        if (jogadorId !== this.anfitriaoId) {
            throw new ErroJogo("Só o anfitrião pode fazer isso.");
        }
    }

    /* ---------------- Sala de espera ---------------- */

    adicionarJogador(nomeRecebido) {
        if (this.fase === "jogando") {
            throw new ErroJogo("Já tem uma partida em andamento. Aguarde ela terminar.");
        }
        if (this.fase === "fim") {
            throw new ErroJogo("A partida acabou de terminar. Aguarde o anfitrião abrir uma nova.");
        }
        if (this.jogadores.length >= Jogo.MAX_JOGADORES) {
            throw new ErroJogo("A sala está cheia (máximo de 4 jogadores).");
        }

        const nome = typeof nomeRecebido === "string" ? nomeRecebido.trim() : "";
        if (nome.length === 0) {
            throw new ErroJogo("Digite seu nome.");
        }
        if (nome.length > Jogo.TAMANHO_MAX_NOME) {
            throw new ErroJogo("O nome pode ter no máximo 15 caracteres.");
        }
        const nomeRepetido = this.jogadores.some(j => j.nome.toLowerCase() === nome.toLowerCase());
        if (nomeRepetido) {
            throw new ErroJogo("Já existe um jogador com esse nome.");
        }

        // Cada jogador ganha a primeira cor livre (0 a 3)
        let cor = 0;
        while (this.jogadores.some(j => j.cor === cor)) {
            cor++;
        }

        const jogador = new Jogador(this.proximoIdJogador++, nome, cor);
        this.jogadores.push(jogador);
        if (this.anfitriaoId === null) {
            this.anfitriaoId = jogador.id;
        }
        return jogador;
    }

    /** Jogador saiu ou a conexão caiu. */
    removerJogador(jogadorId) {
        const jogador = this.obterJogador(jogadorId);
        if (!jogador) return;

        if (this.fase === "aguardando") {
            this.jogadores = this.jogadores.filter(j => j.id !== jogadorId);
        } else {
            jogador.conectado = false; // continua no placar até a partida acabar
        }

        const conectados = this.jogadoresConectados();
        if (conectados.length === 0) {
            this.resetarSala();
            return;
        }
        if (this.anfitriaoId === jogadorId) {
            this.anfitriaoId = conectados[0].id;
        }

        if (this.fase === "jogando") {
            if (conectados.length < Jogo.MIN_JOGADORES) {
                this.finalizar("abandono");
            } else if (this.jogadorDaVez.id === jogadorId && !this.bloqueado) {
                // Saiu na própria vez: desvira o que ele tinha virado e passa a vez
                this.selecionadas.forEach(carta => carta.desvirar());
                this.selecionadas = [];
                this.passarVez();
            }
            // Se estava "bloqueado", o temporizador desvira as cartas e passa a vez
        }
    }

    configurar(jogadorId, pares) {
        this.exigirAnfitriao(jogadorId);
        if (this.fase !== "aguardando") {
            throw new ErroJogo("Só dá para mudar a dificuldade antes da partida.");
        }
        if (!Jogo.PARES_PERMITIDOS.includes(pares)) {
            throw new ErroJogo("Dificuldade inválida.");
        }
        this.numeroPares = pares;
    }

    iniciar(jogadorId) {
        this.exigirAnfitriao(jogadorId);
        if (this.fase !== "aguardando") {
            throw new ErroJogo("A partida já começou.");
        }
        if (this.jogadores.length < Jogo.MIN_JOGADORES) {
            throw new ErroJogo("São necessários pelo menos 2 jogadores.");
        }
        this.limparPartida();
        this.numeroPartida++;
        this.tabuleiro = new Tabuleiro(this.numeroPares);
        this.jogadores.forEach(jogador => jogador.zerar());
        this.indiceVez = 0;
        this.fase = "jogando";
    }

    /* ---------------- Partida ---------------- */

    escolherCarta(jogadorId, idCarta) {
        if (this.fase !== "jogando") {
            throw new ErroJogo("A partida não está em andamento.");
        }
        if (this.jogadorDaVez.id !== jogadorId) {
            throw new ErroJogo("Não é a sua vez.");
        }
        if (this.bloqueado) {
            throw new ErroJogo("Aguarde as cartas desvirarem.");
        }
        const carta = Number.isInteger(idCarta) ? this.tabuleiro.obterCarta(idCarta) : null;
        if (!carta) {
            throw new ErroJogo("Carta inválida.");
        }
        if (!carta.podeSerEscolhida()) {
            throw new ErroJogo("Essa carta já está virada.");
        }

        carta.virar();
        this.selecionadas.push(carta);
        if (this.selecionadas.length === 2) {
            this.avaliarJogada();
        }
    }

    avaliarJogada() {
        const [primeira, segunda] = this.selecionadas;
        const jogador = this.jogadorDaVez;
        const acertou = primeira.formaParCom(segunda);

        this.numeroJogada++;
        this.historico.unshift({
            numero: this.numeroJogada,
            jogadorId: jogador.id,
            simbolos: [primeira.simbolo, segunda.simbolo],
            acertou
        });
        if (this.historico.length > Jogo.MAX_HISTORICO) {
            this.historico.pop();
        }

        if (acertou) {
            primeira.marcarComoEncontrada(jogador.id);
            segunda.marcarComoEncontrada(jogador.id);
            jogador.marcarPonto();
            this.paresEncontrados.unshift({ simbolo: primeira.simbolo, jogadorId: jogador.id });
            this.selecionadas = [];
            // Quem acerta joga de novo
            if (this.tabuleiro.todasEncontradas()) {
                this.finalizar("completo");
            }
        } else {
            this.bloqueado = true;
            this.cartasErradas = [primeira.id, segunda.id];
            this.temporizador = setTimeout(() => {
                this.desvirarErradas();
                this.aoMudarSozinho();
            }, Jogo.TEMPO_MOSTRAR_ERRO);
        }
    }

    desvirarErradas() {
        this.temporizador = null;
        this.selecionadas.forEach(carta => carta.desvirar());
        this.selecionadas = [];
        this.cartasErradas = [];
        this.bloqueado = false;
        if (this.fase === "jogando") {
            this.passarVez();
        }
    }

    /** Passa para o próximo jogador conectado. */
    passarVez() {
        const total = this.jogadores.length;
        for (let passo = 1; passo <= total; passo++) {
            const indice = (this.indiceVez + passo) % total;
            if (this.jogadores[indice].conectado) {
                this.indiceVez = indice;
                return;
            }
        }
    }

    finalizar(motivo) {
        clearTimeout(this.temporizador);
        this.temporizador = null;
        this.selecionadas.forEach(carta => {
            if (!carta.encontrada) carta.desvirar();
        });
        this.selecionadas = [];
        this.cartasErradas = [];
        this.bloqueado = false;
        this.indiceVez = -1;
        this.fase = "fim";
        this.motivoFim = motivo;

        const maior = Math.max(...this.jogadores.map(jogador => jogador.pontos));
        this.vencedores = this.jogadores
            .filter(jogador => jogador.pontos === maior)
            .map(jogador => jogador.id);
    }

    novaPartida(jogadorId) {
        this.exigirAnfitriao(jogadorId);
        if (this.fase !== "fim") {
            throw new ErroJogo("A partida ainda não terminou.");
        }
        this.jogadores = this.jogadoresConectados();
        this.jogadores.forEach(jogador => jogador.zerar());
        this.limparPartida();
        this.fase = "aguardando";
    }

    /* ---------------- Estado enviado aos navegadores ---------------- */

    estado() {
        return {
            fase: this.fase,
            partida: this.numeroPartida,
            anfitriaoId: this.anfitriaoId,
            numeroPares: this.numeroPares,
            colunas: this.tabuleiro ? this.tabuleiro.colunas : Tabuleiro.COLUNAS_POR_PARES[this.numeroPares],
            maxJogadores: Jogo.MAX_JOGADORES,
            jogadores: this.jogadores.map(jogador => jogador.paraJson()),
            vezDe: this.jogadorDaVez ? this.jogadorDaVez.id : null,
            bloqueado: this.bloqueado,
            cartas: this.tabuleiro ? this.tabuleiro.cartas.map(carta => carta.paraJson()) : [],
            cartasErradas: [...this.cartasErradas],
            historico: this.historico.map(jogada => ({ ...jogada, simbolos: [...jogada.simbolos] })),
            paresEncontrados: this.paresEncontrados.map(par => ({ ...par })),
            vencedores: [...this.vencedores],
            motivoFim: this.motivoFim
        };
    }
}
