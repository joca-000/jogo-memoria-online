/**
 * Uma carta do tabuleiro.
 */
export class Carta {
    constructor(id, simbolo) {
        this.id = id;
        this.simbolo = simbolo;
        this.virada = false;
        this.encontrada = false;
        this.donoId = null; // id do jogador que encontrou o par
    }

    virar() {
        this.virada = true;
    }

    desvirar() {
        this.virada = false;
    }

    podeSerEscolhida() {
        return !this.virada && !this.encontrada;
    }

    formaParCom(outra) {
        return this.id !== outra.id && this.simbolo === outra.simbolo;
    }

    marcarComoEncontrada(jogadorId) {
        this.encontrada = true;
        this.virada = true;
        this.donoId = jogadorId;
    }

    /**
     * Versão enviada aos navegadores. O símbolo só vai junto se a carta
     * estiver à mostra: assim ninguém descobre as cartas olhando a rede.
     */
    paraJson() {
        const visivel = this.virada || this.encontrada;
        return {
            id: this.id,
            simbolo: visivel ? this.simbolo : null,
            virada: this.virada,
            encontrada: this.encontrada,
            donoId: this.donoId
        };
    }
}
