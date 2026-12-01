import { URL_SERVIDOR } from "./config.js";
import { useServidorJogo } from "./rede/useServidorJogo.js";
import TelaInicial from "./componentes/TelaInicial.jsx";
import SalaEspera from "./componentes/SalaEspera.jsx";
import TelaJogo from "./componentes/TelaJogo.jsx";
import AvisoErro from "./componentes/AvisoErro.jsx";

/**
 * Escolhe qual tela mostrar a partir do estado que vem do servidor:
 *  - ainda não entrei na sala      → TelaInicial
 *  - entrei e a partida não começou → SalaEspera
 *  - partida em andamento ou fim    → TelaJogo
 */
export default function App() {
    const servidor = useServidorJogo(URL_SERVIDOR);
    const { conectado, estado, meuId, enviar, sair } = servidor;

    const eu = estado?.jogadores.find(jogador => jogador.id === meuId) ?? null;

    let tela;
    if (!conectado || !estado || !eu) {
        tela = (
            <TelaInicial
                conectado={conectado}
                estado={estado}
                recusa={servidor.recusa}
                nomeServidor={servidor.nomeServidor}
                aoEntrar={nome => enviar({ tipo: "entrar", nome })}
            />
        );
    } else if (estado.fase === "aguardando") {
        tela = <SalaEspera estado={estado} meuId={meuId} enviar={enviar} aoSair={sair} />;
    } else {
        tela = <TelaJogo estado={estado} meuId={meuId} enviar={enviar} aoSair={sair} />;
    }

    return (
        <>
            {tela}
            <AvisoErro erro={servidor.erro} />
        </>
    );
}
