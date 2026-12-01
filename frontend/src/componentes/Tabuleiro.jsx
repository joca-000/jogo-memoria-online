import Carta from "./Carta.jsx";

/**
 * Grade de cartas. O número de colunas vem do servidor e vira uma variável CSS.
 */
export default function Tabuleiro({ partida, cartas, colunas, cartasErradas, jogadoresPorId, podeJogar, aoEscolher }) {
    return (
        <div className={`tabuleiro ${podeJogar ? "" : "esperando"}`} style={{ "--colunas": colunas }}>
            {cartas.map((carta, posicao) => (
                <Carta
                    // A chave inclui o número da partida: numa partida nova as cartas são
                    // recriadas e a animação de "distribuir" roda outra vez
                    key={`${partida}-${carta.id}`}
                    carta={carta}
                    posicao={posicao}
                    errou={cartasErradas.includes(carta.id)}
                    dono={carta.donoId !== null ? jogadoresPorId[carta.donoId] : null}
                    podeJogar={podeJogar}
                    aoEscolher={aoEscolher}
                />
            ))}
        </div>
    );
}
