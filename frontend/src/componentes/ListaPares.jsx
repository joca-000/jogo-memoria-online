/**
 * Lista (UL) dos pares encontrados: ganha um item a cada par e esvazia numa nova partida.
 */
export default function ListaPares({ pares, jogadoresPorId }) {
    if (pares.length === 0) {
        return <p className="texto-vazio">Nenhum par ainda.</p>;
    }
    return (
        <ul className="lista-pares">
            {pares.map(par => {
                const jogador = jogadoresPorId[par.jogadorId];
                return (
                    <li key={par.simbolo} className={`cor-jogador-${jogador?.cor ?? 0}`}>
                        <span className="simbolo-par">{par.simbolo}</span>
                        <span>{jogador?.nome}</span>
                    </li>
                );
            })}
        </ul>
    );
}
