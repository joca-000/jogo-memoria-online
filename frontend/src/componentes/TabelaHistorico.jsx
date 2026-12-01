/**
 * Tabela (TABLE) das últimas jogadas. O servidor guarda só as 8 mais recentes:
 * a cada jogada uma linha nova entra no topo e a mais antiga sai.
 */
export default function TabelaHistorico({ historico, jogadoresPorId }) {
    return (
        <>
            <table className="tabela-historico">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Jogador</th>
                        <th>Cartas</th>
                        <th>Resultado</th>
                    </tr>
                </thead>
                <tbody>
                    {historico.map(jogada => {
                        const jogador = jogadoresPorId[jogada.jogadorId];
                        return (
                            <tr key={jogada.numero}>
                                <td>{jogada.numero}</td>
                                <td className={`celula-jogador cor-jogador-${jogador?.cor ?? 0}`}>{jogador?.nome}</td>
                                <td>{jogada.simbolos.join(" ")}</td>
                                <td className={jogada.acertou ? "resultado-acerto" : "resultado-erro"}>
                                    {jogada.acertou ? "Par!" : "Errou"}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            {historico.length === 0 && <p className="texto-vazio">Nenhuma jogada ainda.</p>}
        </>
    );
}
