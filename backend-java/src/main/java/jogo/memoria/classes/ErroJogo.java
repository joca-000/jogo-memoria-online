package jogo.memoria.classes;

/**
 * Erro de regra do jogo (ex.: "Não é a sua vez."). A mensagem é mostrada ao jogador.
 */
public class ErroJogo extends RuntimeException {
    public ErroJogo(String mensagem) {
        super(mensagem);
    }
}
