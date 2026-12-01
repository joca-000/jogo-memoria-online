/**
 * Conexão WebSocket com o backend (Node.js ou Java, tanto faz:
 * os dois falam exatamente o mesmo protocolo).
 *
 * Reconecta sozinho se o servidor cair ou ainda não tiver sido ligado.
 */
export class ClienteJogo {
    static TEMPO_RECONEXAO = 2000;
    static TEMPO_PING = 25000; // na nuvem, conexões sem tráfego são derrubadas

    /**
     * @param {string} url
     * @param {{ aoConectar: Function, aoDesconectar: Function, aoReceber: Function }} ouvintes
     */
    constructor(url, ouvintes) {
        this.url = url;
        this.ouvintes = ouvintes;
        this.socket = null;
        this.encerrado = false;
        this.temporizador = null;
    }

    conectar() {
        if (this.encerrado) return;
        this.socket = new WebSocket(this.url);

        this.socket.onopen = () => {
            this.ping = setInterval(() => this.enviar({ tipo: "ping" }), ClienteJogo.TEMPO_PING);
            this.ouvintes.aoConectar();
        };

        this.socket.onmessage = evento => {
            try {
                this.ouvintes.aoReceber(JSON.parse(evento.data));
            } catch (erro) {
                console.error("Mensagem do servidor ilegível", erro);
            }
        };

        this.socket.onclose = () => {
            clearInterval(this.ping);
            this.ouvintes.aoDesconectar();
            if (!this.encerrado) {
                this.temporizador = setTimeout(() => this.conectar(), ClienteJogo.TEMPO_RECONEXAO);
            }
        };
    }

    enviar(mensagem) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(mensagem));
        }
    }

    encerrar() {
        this.encerrado = true;
        clearTimeout(this.temporizador);
        if (this.socket) this.socket.close();
    }
}
