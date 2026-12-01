/**
 * Janela de fim de jogo com o vencedor e o ranking (OL).
 */
export default function ModalFim({ estado, meuId, jogadoresPorId, enviar, aoSair }) {
    const vencedores = estado.vencedores.map(id => jogadoresPorId[id]);
    const ranking = [...estado.jogadores].sort((a, b) => b.pontos - a.pontos);
    const souAnfitriao = estado.anfitriaoId === meuId;
    const anfitriao = jogadoresPorId[estado.anfitriaoId];

    let titulo;
    if (vencedores.length === 1) {
        titulo = vencedores[0].id === meuId ? "🏆 Você venceu!" : `🏆 ${vencedores[0].nome} venceu!`;
    } else {
        titulo = `🤝 Empate entre ${vencedores.map(j => j.nome).join(" e ")}!`;
    }

    return (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-fim">
            <div className="modal-conteudo">
                <h2 id="titulo-fim">Fim de jogo!</h2>
                <p className="texto-vencedor">{titulo}</p>
                {estado.motivoFim === "abandono" && (
                    <p className="texto-abandono">A partida foi encerrada porque os outros jogadores saíram.</p>
                )}

                <ol className="ranking">
                    {ranking.map(jogador => (
                        <li key={jogador.id} className={`cor-jogador-${jogador.cor}`}>
                            {jogador.nome} — {jogador.pontos} {jogador.pontos === 1 ? "par" : "pares"}
                            {!jogador.conectado && <small className="marca-saiu"> (saiu)</small>}
                        </li>
                    ))}
                </ol>

                <div className="modal-botoes">
                    {souAnfitriao ? (
                        <button type="button" className="botao botao-principal" onClick={() => enviar({ tipo: "novaPartida" })}>
                            Nova partida
                        </button>
                    ) : (
                        <p className="situacao-sala aguardando">Aguardando {anfitriao?.nome} abrir uma nova partida...</p>
                    )}
                    <button type="button" className="botao botao-secundario" onClick={aoSair}>
                        Sair
                    </button>
                </div>
            </div>
        </div>
    );
}
