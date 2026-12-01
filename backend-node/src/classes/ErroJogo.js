/**
 * Erro de regra do jogo (ex.: "Não é a sua vez."). A mensagem é mostrada ao jogador.
 */
export class ErroJogo extends Error {
    constructor(mensagem) {
        super(mensagem);
        this.name = "ErroJogo";
    }
}
