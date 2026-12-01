import { useCallback, useEffect, useRef, useState } from "react";
import { ClienteJogo } from "./ClienteJogo.js";

/**
 * Hook que mantém a conexão com o backend e guarda, em estado do React,
 * tudo o que o servidor manda. A tela é só um "desenho" desse estado.
 */
export function useServidorJogo(url) {
    const [conectado, setConectado] = useState(false);
    const [estado, setEstado] = useState(null);       // estado do jogo vindo do servidor
    const [meuId, setMeuId] = useState(null);         // id que o servidor me deu ao entrar
    const [recusa, setRecusa] = useState(null);       // motivo de não ter conseguido entrar
    const [erro, setErro] = useState(null);           // { mensagem, chave } de uma ação inválida
    const [nomeServidor, setNomeServidor] = useState(null); // "node" ou "java"
    const cliente = useRef(null);

    useEffect(() => {
        const novoCliente = new ClienteJogo(url, {
            aoConectar: () => {
                setConectado(true);
                descobrirServidor(url).then(setNomeServidor);
            },
            aoDesconectar: () => {
                setConectado(false);
                setEstado(null);
                setMeuId(null);
                setNomeServidor(null);
            },
            aoReceber: mensagem => {
                switch (mensagem.tipo) {
                    case "estado":
                        setEstado(mensagem.estado);
                        break;
                    case "bemVindo":
                        setMeuId(mensagem.jogadorId);
                        setRecusa(null);
                        break;
                    case "recusado":
                        setRecusa(mensagem.mensagem);
                        break;
                    case "erro":
                        setErro({ mensagem: mensagem.mensagem, chave: Date.now() });
                        break;
                    default:
                        break;
                }
            }
        });
        novoCliente.conectar();
        cliente.current = novoCliente;
        return () => novoCliente.encerrar();
    }, [url]);

    const enviar = useCallback(mensagem => cliente.current?.enviar(mensagem), []);

    const sair = useCallback(() => {
        cliente.current?.enviar({ tipo: "sair" });
        setMeuId(null);
    }, []);

    return { conectado, estado, meuId, recusa, erro, nomeServidor, enviar, sair };
}

/** Pergunta à rota HTTP "/" do backend qual servidor está respondendo. */
async function descobrirServidor(urlWebSocket) {
    try {
        const urlHttp = urlWebSocket.replace(/^ws/, "http").replace(/\/jogo$/, "/");
        const resposta = await fetch(urlHttp);
        const dados = await resposta.json();
        return dados.servidor;
    } catch {
        return null;
    }
}
