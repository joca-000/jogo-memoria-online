/**
 * Uma carta. A aparência (virada, errou, encontrada, cor do dono) é toda
 * definida por classes CSS escolhidas a partir do estado da carta.
 */
export default function Carta({ carta, posicao, errou, dono, podeJogar, aoEscolher }) {
    const mostrando = carta.virada || carta.encontrada;
    const clicavel = podeJogar && !mostrando;

    const classes = [
        "carta",
        "distribuindo",
        carta.virada && !carta.encontrada ? "virada" : "",
        carta.encontrada ? "encontrada" : "",
        dono ? `cor-jogador-${dono.cor}` : "",
        errou ? "errou" : ""
    ].join(" ");

    return (
        <button
            type="button"
            className={classes}
            style={{ animationDelay: `${posicao * 40}ms` }}
            disabled={!clicavel}
            aria-label={mostrando ? `Carta ${carta.simbolo}` : "Carta virada para baixo"}
            onClick={() => aoEscolher(carta.id)}
        >
            <span className="carta-interna">
                <span className="face face-verso">?</span>
                <span className="face face-frente">{carta.simbolo}</span>
            </span>
        </button>
    );
}
