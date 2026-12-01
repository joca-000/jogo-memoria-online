const NIVEIS = [
    { pares: 6, nome: "Fácil" },
    { pares: 8, nome: "Médio" },
    { pares: 12, nome: "Difícil" }
];

/**
 * Sala de espera: lista de jogadores (atualizada ao vivo) e configuração da partida.
 * Só o anfitrião escolhe a dificuldade e inicia.
 */
export default function SalaEspera({ estado, meuId, enviar, aoSair }) {
    const souAnfitriao = estado.anfitriaoId === meuId;
    const anfitriao = estado.jogadores.find(jogador => jogador.id === estado.anfitriaoId);
    const jogadoresSuficientes = estado.jogadores.length >= 2;

    return (
        <main className="tela-centralizada">
            <div className="painel-inicio">
                <header className="cabecalho-inicio">
                    <h1>Sala de espera</h1>
                    <p className="subtitulo">
                        {estado.jogadores.length} de {estado.maxJogadores} jogadores
                    </p>
                </header>

                <section className="secao">
                    <h2>Jogadores</h2>
                    <ul className="lista-jogadores">
                        {estado.jogadores.map(jogador => (
                            <li key={jogador.id} className={`item-jogador cor-jogador-${jogador.cor}`}>
                                <span className="bolinha" />
                                <span className="nome-jogador">{jogador.nome}</span>
                                {jogador.id === meuId && <span className="etiqueta-voce">você</span>}
                                {jogador.id === estado.anfitriaoId && <span className="etiqueta-anfitriao">anfitrião</span>}
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="secao">
                    <h2>Dificuldade</h2>
                    <div className="opcoes-nivel">
                        {NIVEIS.map(nivel => (
                            <label key={nivel.pares} className="opcao-nivel">
                                <input
                                    type="radio"
                                    name="pares"
                                    value={nivel.pares}
                                    checked={estado.numeroPares === nivel.pares}
                                    disabled={!souAnfitriao}
                                    onChange={() => enviar({ tipo: "configurar", pares: nivel.pares })}
                                />
                                <span>
                                    <strong>{nivel.nome}</strong>
                                    <small>{nivel.pares} pares</small>
                                </span>
                            </label>
                        ))}
                    </div>
                </section>

                {souAnfitriao ? (
                    <>
                        <button
                            type="button"
                            className="botao botao-principal botao-largo"
                            disabled={!jogadoresSuficientes}
                            onClick={() => enviar({ tipo: "iniciar" })}
                        >
                            Iniciar partida
                        </button>
                        {!jogadoresSuficientes && (
                            <p className="situacao-sala">Esperando pelo menos mais um jogador entrar...</p>
                        )}
                    </>
                ) : (
                    <p className="situacao-sala aguardando">
                        Aguardando {anfitriao?.nome} iniciar a partida...
                    </p>
                )}

                <button type="button" className="botao botao-secundario botao-largo botao-sair" onClick={aoSair}>
                    Sair da sala
                </button>
            </div>
        </main>
    );
}
