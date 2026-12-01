import { useState } from "react";
import RodapeServidor from "./RodapeServidor.jsx";

/**
 * Página inicial: o jogador digita o nome e entra na sala.
 * Mostra se dá para entrar agora (partida em andamento, sala cheia...).
 */
export default function TelaInicial({ conectado, estado, recusa, nomeServidor, aoEntrar }) {
    const [nome, setNome] = useState("");

    let situacao = null;   // texto explicando a situação da sala
    let podeEntrar = false;

    if (!conectado || !estado) {
        situacao = "Conectando ao servidor... confira se o backend está ligado.";
    } else if (estado.fase === "jogando") {
        situacao = "Tem uma partida em andamento. Aguarde ela terminar para entrar.";
    } else if (estado.fase === "fim") {
        situacao = "A partida acabou de terminar. Aguarde o anfitrião abrir uma nova.";
    } else if (estado.jogadores.length >= estado.maxJogadores) {
        situacao = "A sala está cheia (máximo de 4 jogadores).";
    } else {
        podeEntrar = true;
    }

    const enviarFormulario = evento => {
        evento.preventDefault();
        if (podeEntrar) aoEntrar(nome);
    };

    return (
        <main className="tela-centralizada">
            <div className="painel-inicio">
                <header className="cabecalho-inicio">
                    <div className="logo" aria-hidden="true">
                        <span className="logo-carta">?</span>
                        <span className="logo-carta logo-carta-virada">🍓</span>
                    </div>
                    <h1>Jogo da Memória</h1>
                    <p className="subtitulo">Online: cada um no seu computador!</p>
                </header>

                <form onSubmit={enviarFormulario}>
                    <label className="rotulo" htmlFor="campo-nome">Seu nome</label>
                    <input
                        id="campo-nome"
                        className="campo-texto"
                        type="text"
                        maxLength={15}
                        autoComplete="off"
                        placeholder="Como quer ser chamado?"
                        value={nome}
                        onChange={evento => setNome(evento.target.value)}
                        disabled={!podeEntrar}
                        autoFocus
                    />
                    {recusa && podeEntrar && <p className="msg-erro" role="alert">{recusa}</p>}

                    {estado && estado.fase === "aguardando" && estado.jogadores.length > 0 && (
                        <div className="quem-esta">
                            <span>Na sala ({estado.jogadores.length}/{estado.maxJogadores}):</span>
                            <ul className="lista-mini">
                                {estado.jogadores.map(jogador => (
                                    <li key={jogador.id} className={`cor-jogador-${jogador.cor}`}>
                                        <span className="bolinha" /> {jogador.nome}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {situacao && <p className="situacao-sala">{situacao}</p>}

                    <button type="submit" className="botao botao-principal botao-largo" disabled={!podeEntrar}>
                        Entrar na sala
                    </button>
                </form>

                <RodapeServidor conectado={conectado} nomeServidor={nomeServidor} />
            </div>
        </main>
    );
}
