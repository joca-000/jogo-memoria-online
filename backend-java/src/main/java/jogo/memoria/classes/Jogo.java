package jogo.memoria.classes;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/**
 * Controle central do jogo: regras, pontuação e "passar a vez".
 *
 * Fases:
 *  - "aguardando": sala de espera; jogadores entram e o anfitrião escolhe a dificuldade
 *  - "jogando":    partida em andamento
 *  - "fim":        partida terminou; o anfitrião pode abrir uma nova
 *
 * Esta classe não sabe nada de rede: quem chama (Sala) é que envia o estado aos navegadores.
 * Como o Spring atende cada conexão em uma thread, todo acesso ao jogo é feito
 * dentro de "synchronized (jogo)".
 */
public class Jogo {
    public static final int MIN_JOGADORES = 2;
    public static final int MAX_JOGADORES = 4;
    public static final List<Integer> PARES_PERMITIDOS = List.of(6, 8, 12);
    public static final int PARES_PADRAO = 8;
    public static final int TAMANHO_MAX_NOME = 15;
    public static final int MAX_HISTORICO = 8;
    public static final long TEMPO_MOSTRAR_ERRO = 1100; // ms com as cartas erradas à mostra

    private final Runnable aoMudarSozinho;
    private final ScheduledExecutorService agendador = Executors.newSingleThreadScheduledExecutor();
    private ScheduledFuture<?> temporizador = null;
    private int geracaoTemporizador = 0; // invalida temporizadores antigos

    private int proximoIdJogador = 1; // nunca reinicia: cada conexão ganha um id novo
    private int numeroPartida;
    private List<Jogador> jogadores;
    private Integer anfitriaoId;
    private int numeroPares;
    private String fase;

    private Tabuleiro tabuleiro;
    private int indiceVez;
    private List<Carta> selecionadas;
    private List<Integer> cartasErradas;
    private boolean bloqueado;
    private List<Map<String, Object>> historico;
    private List<Map<String, Object>> paresEncontrados;
    private int numeroJogada;
    private List<Integer> vencedores;
    private String motivoFim;

    /**
     * @param aoMudarSozinho chamado quando o estado muda sem ação de ninguém
     *                       (quando as cartas erradas desviram)
     */
    public Jogo(Runnable aoMudarSozinho) {
        this.aoMudarSozinho = aoMudarSozinho;
        resetarSala();
    }

    private void resetarSala() {
        numeroPartida = 0;
        jogadores = new ArrayList<>();
        anfitriaoId = null;
        numeroPares = PARES_PADRAO;
        fase = "aguardando";
        limparPartida();
    }

    private void limparPartida() {
        cancelarTemporizador();
        tabuleiro = null;
        indiceVez = -1;
        selecionadas = new ArrayList<>();
        cartasErradas = new ArrayList<>();
        bloqueado = false;
        historico = new ArrayList<>();
        paresEncontrados = new ArrayList<>();
        numeroJogada = 0;
        vencedores = new ArrayList<>();
        motivoFim = null;
    }

    private void cancelarTemporizador() {
        geracaoTemporizador++;
        if (temporizador != null) {
            temporizador.cancel(false);
            temporizador = null;
        }
    }

    /* ---------------- Consultas ---------------- */

    private Jogador jogadorDaVez() {
        return indiceVez >= 0 ? jogadores.get(indiceVez) : null;
    }

    private Jogador obterJogador(int id) {
        return jogadores.stream().filter(j -> j.getId() == id).findFirst().orElse(null);
    }

    private List<Jogador> jogadoresConectados() {
        return jogadores.stream().filter(Jogador::isConectado).toList();
    }

    private void exigirAnfitriao(int jogadorId) {
        if (anfitriaoId == null || jogadorId != anfitriaoId) {
            throw new ErroJogo("Só o anfitrião pode fazer isso.");
        }
    }

    /* ---------------- Sala de espera ---------------- */

    public synchronized Jogador adicionarJogador(String nomeRecebido) {
        if (fase.equals("jogando")) {
            throw new ErroJogo("Já tem uma partida em andamento. Aguarde ela terminar.");
        }
        if (fase.equals("fim")) {
            throw new ErroJogo("A partida acabou de terminar. Aguarde o anfitrião abrir uma nova.");
        }
        if (jogadores.size() >= MAX_JOGADORES) {
            throw new ErroJogo("A sala está cheia (máximo de 4 jogadores).");
        }

        String nome = nomeRecebido == null ? "" : nomeRecebido.strip();
        if (nome.isEmpty()) {
            throw new ErroJogo("Digite seu nome.");
        }
        if (nome.length() > TAMANHO_MAX_NOME) {
            throw new ErroJogo("O nome pode ter no máximo 15 caracteres.");
        }
        String nomeMinusculo = nome.toLowerCase(Locale.ROOT);
        boolean nomeRepetido = jogadores.stream()
            .anyMatch(j -> j.getNome().toLowerCase(Locale.ROOT).equals(nomeMinusculo));
        if (nomeRepetido) {
            throw new ErroJogo("Já existe um jogador com esse nome.");
        }

        // Cada jogador ganha a primeira cor livre (0 a 3)
        int cor = 0;
        while (corEmUso(cor)) {
            cor++;
        }

        Jogador jogador = new Jogador(proximoIdJogador++, nome, cor);
        jogadores.add(jogador);
        if (anfitriaoId == null) {
            anfitriaoId = jogador.getId();
        }
        return jogador;
    }

    private boolean corEmUso(int cor) {
        return jogadores.stream().anyMatch(j -> j.getCor() == cor);
    }

    /** Jogador saiu ou a conexão caiu. */
    public synchronized void removerJogador(int jogadorId) {
        Jogador jogador = obterJogador(jogadorId);
        if (jogador == null) return;

        if (fase.equals("aguardando")) {
            jogadores.remove(jogador);
        } else {
            jogador.setConectado(false); // continua no placar até a partida acabar
        }

        List<Jogador> conectados = jogadoresConectados();
        if (conectados.isEmpty()) {
            resetarSala();
            return;
        }
        if (anfitriaoId != null && anfitriaoId == jogadorId) {
            anfitriaoId = conectados.get(0).getId();
        }

        if (fase.equals("jogando")) {
            if (conectados.size() < MIN_JOGADORES) {
                finalizar("abandono");
            } else if (jogadorDaVez().getId() == jogadorId && !bloqueado) {
                // Saiu na própria vez: desvira o que ele tinha virado e passa a vez
                selecionadas.forEach(Carta::desvirar);
                selecionadas.clear();
                passarVez();
            }
            // Se estava "bloqueado", o temporizador desvira as cartas e passa a vez
        }
    }

    public synchronized void configurar(int jogadorId, Integer pares) {
        exigirAnfitriao(jogadorId);
        if (!fase.equals("aguardando")) {
            throw new ErroJogo("Só dá para mudar a dificuldade antes da partida.");
        }
        if (pares == null || !PARES_PERMITIDOS.contains(pares)) {
            throw new ErroJogo("Dificuldade inválida.");
        }
        numeroPares = pares;
    }

    public synchronized void iniciar(int jogadorId) {
        exigirAnfitriao(jogadorId);
        if (!fase.equals("aguardando")) {
            throw new ErroJogo("A partida já começou.");
        }
        if (jogadores.size() < MIN_JOGADORES) {
            throw new ErroJogo("São necessários pelo menos 2 jogadores.");
        }
        limparPartida();
        numeroPartida++;
        tabuleiro = new Tabuleiro(numeroPares);
        jogadores.forEach(Jogador::zerar);
        indiceVez = 0;
        fase = "jogando";
    }

    /* ---------------- Partida ---------------- */

    public synchronized void escolherCarta(int jogadorId, Integer idCarta) {
        if (!fase.equals("jogando")) {
            throw new ErroJogo("A partida não está em andamento.");
        }
        if (jogadorDaVez().getId() != jogadorId) {
            throw new ErroJogo("Não é a sua vez.");
        }
        if (bloqueado) {
            throw new ErroJogo("Aguarde as cartas desvirarem.");
        }
        Carta carta = idCarta == null ? null : tabuleiro.obterCarta(idCarta);
        if (carta == null) {
            throw new ErroJogo("Carta inválida.");
        }
        if (!carta.podeSerEscolhida()) {
            throw new ErroJogo("Essa carta já está virada.");
        }

        carta.virar();
        selecionadas.add(carta);
        if (selecionadas.size() == 2) {
            avaliarJogada();
        }
    }

    private void avaliarJogada() {
        Carta primeira = selecionadas.get(0);
        Carta segunda = selecionadas.get(1);
        Jogador jogador = jogadorDaVez();
        boolean acertou = primeira.formaParCom(segunda);

        numeroJogada++;
        Map<String, Object> jogada = new LinkedHashMap<>();
        jogada.put("numero", numeroJogada);
        jogada.put("jogadorId", jogador.getId());
        jogada.put("simbolos", List.of(primeira.getSimbolo(), segunda.getSimbolo()));
        jogada.put("acertou", acertou);
        historico.add(0, jogada);
        if (historico.size() > MAX_HISTORICO) {
            historico.remove(historico.size() - 1);
        }

        if (acertou) {
            primeira.marcarComoEncontrada(jogador.getId());
            segunda.marcarComoEncontrada(jogador.getId());
            jogador.marcarPonto();
            Map<String, Object> par = new LinkedHashMap<>();
            par.put("simbolo", primeira.getSimbolo());
            par.put("jogadorId", jogador.getId());
            paresEncontrados.add(0, par);
            selecionadas.clear();
            // Quem acerta joga de novo
            if (tabuleiro.todasEncontradas()) {
                finalizar("completo");
            }
        } else {
            bloqueado = true;
            cartasErradas = new ArrayList<>(List.of(primeira.getId(), segunda.getId()));
            int geracao = ++geracaoTemporizador;
            temporizador = agendador.schedule(() -> {
                synchronized (this) {
                    if (geracao != geracaoTemporizador) return; // partida mudou nesse meio-tempo
                    desvirarErradas();
                    aoMudarSozinho.run();
                }
            }, TEMPO_MOSTRAR_ERRO, TimeUnit.MILLISECONDS);
        }
    }

    private void desvirarErradas() {
        temporizador = null;
        selecionadas.forEach(Carta::desvirar);
        selecionadas.clear();
        cartasErradas = new ArrayList<>();
        bloqueado = false;
        if (fase.equals("jogando")) {
            passarVez();
        }
    }

    /** Passa para o próximo jogador conectado. */
    private void passarVez() {
        int total = jogadores.size();
        for (int passo = 1; passo <= total; passo++) {
            int indice = (indiceVez + passo) % total;
            if (jogadores.get(indice).isConectado()) {
                indiceVez = indice;
                return;
            }
        }
    }

    private void finalizar(String motivo) {
        cancelarTemporizador();
        selecionadas.forEach(carta -> {
            if (!carta.isEncontrada()) carta.desvirar();
        });
        selecionadas.clear();
        cartasErradas = new ArrayList<>();
        bloqueado = false;
        indiceVez = -1;
        fase = "fim";
        motivoFim = motivo;

        int maior = jogadores.stream().mapToInt(Jogador::getPontos).max().orElse(0);
        vencedores = jogadores.stream()
            .filter(j -> j.getPontos() == maior)
            .map(Jogador::getId)
            .toList();
    }

    public synchronized void novaPartida(int jogadorId) {
        exigirAnfitriao(jogadorId);
        if (!fase.equals("fim")) {
            throw new ErroJogo("A partida ainda não terminou.");
        }
        jogadores = new ArrayList<>(jogadoresConectados());
        jogadores.forEach(Jogador::zerar);
        limparPartida();
        fase = "aguardando";
    }

    /* ---------------- Estado enviado aos navegadores ---------------- */

    public synchronized Map<String, Object> estado() {
        Jogador daVez = jogadorDaVez();
        Map<String, Object> estado = new LinkedHashMap<>();
        estado.put("fase", fase);
        estado.put("partida", numeroPartida);
        estado.put("anfitriaoId", anfitriaoId);
        estado.put("numeroPares", numeroPares);
        estado.put("colunas", tabuleiro != null ? tabuleiro.getColunas() : Tabuleiro.COLUNAS_POR_PARES.get(numeroPares));
        estado.put("maxJogadores", MAX_JOGADORES);
        estado.put("jogadores", jogadores.stream().map(Jogador::paraJson).toList());
        estado.put("vezDe", daVez != null ? daVez.getId() : null);
        estado.put("bloqueado", bloqueado);
        estado.put("cartas", tabuleiro != null ? tabuleiro.getCartas().stream().map(Carta::paraJson).toList() : List.of());
        estado.put("cartasErradas", new ArrayList<>(cartasErradas));
        estado.put("historico", new ArrayList<>(historico));
        estado.put("paresEncontrados", new ArrayList<>(paresEncontrados));
        estado.put("vencedores", new ArrayList<>(vencedores));
        estado.put("motivoFim", motivoFim);
        return estado;
    }
}
