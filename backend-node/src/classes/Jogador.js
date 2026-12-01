/**
 * Um jogador conectado à sala.
 */
export class Jogador {
    constructor(id, nome, cor) {
        this.id = id;
        this.nome = nome;
        this.cor = cor;          // 0 a 3: define a cor do jogador no front
        this.pontos = 0;
        this.conectado = true;
    }

    marcarPonto() {
        this.pontos++;
    }

    zerar() {
        this.pontos = 0;
    }

    paraJson() {
        return {
            id: this.id,
            nome: this.nome,
            cor: this.cor,
            pontos: this.pontos,
            conectado: this.conectado
        };
    }
}
