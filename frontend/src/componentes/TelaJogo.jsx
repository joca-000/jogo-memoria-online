import Placar from "./Placar.jsx";
import ListaPares from "./ListaPares.jsx";
import Tabuleiro from "./Tabuleiro.jsx";
import TabelaHistorico from "./TabelaHistorico.jsx";
import ModalFim from "./ModalFim.jsx";

/**
 * Página do jogo. Tudo aqui é desenhado a partir do "estado" enviado pelo servidor;
 * a única coisa que esta tela faz é avisar o servidor quando alguém clica numa carta.
 */
export default function TelaJogo({ estado, meuId, enviar, aoSair }) {
    const jogadoresPorId = Object.fromEntries(estado.jogadores.map(jogador => [jogador.id, jogador]));
    const daVez = jogadoresPorId[estado.vezDe] ?? null;
    const minhaVez = estado.fase === "jogando" && estado.vezDe === meuId;
    const podeJogar = minhaVez && !estado.bloqueado;

    return (
        <>
            <header className="barra-topo">
                <button type="button" className="link-voltar" onClick={aoSair}>← Sair</button>
                <h1>Jogo da Memória</h1>
                <span className="etiqueta-partida">Partida {estado.partida}</span>
            </header>

            <main className="layout-jogo">
                <aside className="coluna-lateral">
                    <section className="cartao-painel">
                        <h2>Placar</h2>
                        <Placar jogadores={estado.jogadores} vezDe={estado.vezDe} meuId={meuId} />
                    </section>

                    <section className="cartao-painel">
                        <h2>
                            Pares encontrados{" "}
                            <span className="etiqueta">{estado.paresEncontrados.length}/{estado.numeroPares}</span>
                        </h2>
                        <ListaPares pares={estado.paresEncontrados} jogadoresPorId={jogadoresPorId} />
                    </section>
                </aside>

                <section className="area-central">
                    <AvisoVez daVez={daVez} minhaVez={minhaVez} bloqueado={estado.bloqueado} fase={estado.fase} />
                    <Tabuleiro
                        partida={estado.partida}
                        cartas={estado.cartas}
                        colunas={estado.colunas}
                        cartasErradas={estado.cartasErradas}
                        jogadoresPorId={jogadoresPorId}
                        podeJogar={podeJogar}
                        aoEscolher={id => enviar({ tipo: "escolherCarta", id })}
                    />
                </section>

                <aside className="coluna-lateral">
                    <section className="cartao-painel">
                        <h2>Últimas jogadas</h2>
                        <TabelaHistorico historico={estado.historico} jogadoresPorId={jogadoresPorId} />
                    </section>
                </aside>
            </main>

            {estado.fase === "fim" && (
                <ModalFim estado={estado} meuId={meuId} jogadoresPorId={jogadoresPorId} enviar={enviar} aoSair={aoSair} />
            )}
        </>
    );
}

/** Faixa "Sua vez!" / "Vez de Fulano", na cor do jogador da vez. */
function AvisoVez({ daVez, minhaVez, bloqueado, fase }) {
    if (fase !== "jogando" || !daVez) {
        return <div className="aviso-vez">Partida encerrada</div>;
    }
    return (
        <div className={`aviso-vez cor-jogador-${daVez.cor} ${minhaVez ? "minha-vez" : ""}`}>
            {minhaVez ? <strong>Sua vez! Escolha duas cartas</strong> : <>Vez de <strong>{daVez.nome}</strong></>}
            {bloqueado && <span className="aviso-errou"> — errou!</span>}
        </div>
    );
}
