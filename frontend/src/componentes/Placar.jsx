/**
 * Placar com nome e pontos de cada jogador. O jogador da vez ganha a classe "ativo".
 */
export default function Placar({ jogadores, vezDe, meuId }) {
    return (
        <div className="placar">
            {jogadores.map(jogador => {
                const classes = [
                    "placar-jogador",
                    `cor-jogador-${jogador.cor}`,
                    jogador.id === vezDe ? "ativo" : "",
                    jogador.conectado ? "" : "desconectado"
                ].join(" ");

                return (
                    <div key={jogador.id} className={classes}>
                        <span className="bolinha" />
                        <span className="placar-nome" title={jogador.nome}>
                            {jogador.nome}
                            {jogador.id === meuId && <small className="marca-voce"> (você)</small>}
                            {!jogador.conectado && <small className="marca-saiu"> saiu</small>}
                        </span>
                        {/* A chave muda junto com os pontos: o React recria o elemento e a animação "pulsar" roda de novo */}
                        <span key={jogador.pontos} className={`placar-pontos ${jogador.pontos > 0 ? "pulsar" : ""}`}>
                            {jogador.pontos}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
