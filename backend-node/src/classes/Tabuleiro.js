import { Carta } from "./Carta.js";

/**
 * O conjunto de cartas embaralhadas de uma partida.
 */
export class Tabuleiro {
    static SIMBOLOS = [
        "🍎", "🍌", "🍇", "🍓", "🍒", "🍍", "🥝", "🍉", "🥥",
        "🍑", "🍋", "🥕", "🌽", "🍄", "🥑", "🍔", "🍕", "🧁"
    ];

    static COLUNAS_POR_PARES = { 6: 4, 8: 4, 12: 6 };

    constructor(numeroPares) {
        this.numeroPares = numeroPares;
        const simbolos = Tabuleiro.embaralhar([...Tabuleiro.SIMBOLOS]).slice(0, numeroPares);
        const duplicados = Tabuleiro.embaralhar([...simbolos, ...simbolos]);
        this.cartas = duplicados.map((simbolo, indice) => new Carta(indice, simbolo));
    }

    get colunas() {
        return Tabuleiro.COLUNAS_POR_PARES[this.numeroPares] ?? 4;
    }

    obterCarta(id) {
        return this.cartas[id] ?? null;
    }

    todasEncontradas() {
        return this.cartas.every(carta => carta.encontrada);
    }

    /** Embaralhamento de Fisher-Yates. */
    static embaralhar(lista) {
        for (let i = lista.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lista[i], lista[j]] = [lista[j], lista[i]];
        }
        return lista;
    }
}
