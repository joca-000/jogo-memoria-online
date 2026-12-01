const NOMES = { node: "Node.js", java: "Java / Spring Boot" };

/** Mostra a qual backend a página está conectada. */
export default function RodapeServidor({ conectado, nomeServidor }) {
    return (
        <p className={`rodape-servidor ${conectado ? "online" : "offline"}`}>
            <span className="bolinha-status" />
            {conectado
                ? `Conectado ao servidor ${NOMES[nomeServidor] ?? ""}`
                : "Procurando o servidor..."}
        </p>
    );
}
