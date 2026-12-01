import http from "node:http";
import os from "node:os";
import { WebSocketServer } from "ws";
import { Sala } from "./Sala.js";

const PORTA = Number(process.env.PORT) || 3001;

// Rota HTTP simples só para conferir se o servidor está no ar
const servidorHttp = http.createServer((requisicao, resposta) => {
    resposta.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*"
    });
    resposta.end(JSON.stringify({ servidor: "node", status: "ok" }));
});

const sala = new Sala();
const servidorWs = new WebSocketServer({ server: servidorHttp, path: "/jogo" });
servidorWs.on("connection", conexao => sala.conectar(conexao));

servidorHttp.listen(PORTA, "0.0.0.0", () => {
    console.log(`Backend Node.js do Jogo da Memória rodando na porta ${PORTA}`);
    console.log(`WebSocket: ws://localhost:${PORTA}/jogo`);
    for (const ip of enderecosNaRede()) {
        console.log(`Na rede local: ws://${ip}:${PORTA}/jogo`);
    }
});

function enderecosNaRede() {
    return Object.values(os.networkInterfaces())
        .flat()
        .filter(info => info && info.family === "IPv4" && !info.internal)
        .map(info => info.address);
}
