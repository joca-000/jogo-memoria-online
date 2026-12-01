/**
 * Teste automático do protocolo do jogo.
 * Roda o MESMO roteiro contra qualquer um dos backends, para provar que os dois
 * se comportam igual.
 *
 *   node testes/teste-protocolo.mjs ws://localhost:3001/jogo   (Node.js)
 *   node testes/teste-protocolo.mjs ws://localhost:8080/jogo   (Java)
 *
 * Requer Node.js 22 ou mais novo (usa o WebSocket nativo do Node).
 */

const URL = process.argv[2] || "ws://localhost:3001/jogo";
let verificacoes = 0;

function confere(condicao, descricao) {
    verificacoes++;
    if (!condicao) {
        throw new Error(`FALHOU: ${descricao}`);
    }
}

function igual(obtido, esperado, descricao) {
    confere(
        JSON.stringify(obtido) === JSON.stringify(esperado),
        `${descricao} (esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(obtido)})`
    );
}

const pausa = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Um "navegador" falso conectado ao servidor. */
class Cliente {
    constructor(rotulo) {
        this.rotulo = rotulo;
        this.mensagens = [];
        this.ouvintes = [];
        this.estado = null;
        this.id = null;
    }

    async conectar() {
        this.ws = new WebSocket(URL);
        this.ws.onmessage = evento => {
            const mensagem = JSON.parse(evento.data);
            if (mensagem.tipo === "estado") this.estado = mensagem.estado;
            if (mensagem.tipo === "bemVindo") this.id = mensagem.jogadorId;
            this.mensagens.push(mensagem);
            this.ouvintes.forEach(ouvinte => ouvinte());
        };
        await new Promise((ok, falha) => {
            this.ws.onopen = ok;
            this.ws.onerror = () => falha(new Error(`Não conectou em ${URL}`));
        });
        await this.esperar(m => m.tipo === "estado", 0);
        return this;
    }

    /** Espera uma mensagem (a partir da posição "desde") que satisfaça o filtro. */
    esperar(filtro, desde, tempo = 4000) {
        return new Promise((ok, falha) => {
            const verificar = () => {
                for (let i = desde; i < this.mensagens.length; i++) {
                    if (filtro(this.mensagens[i])) {
                        limpar();
                        ok(this.mensagens[i]);
                        return true;
                    }
                }
                return false;
            };
            const limpar = () => {
                clearTimeout(relogio);
                this.ouvintes = this.ouvintes.filter(o => o !== verificar);
            };
            const relogio = setTimeout(() => {
                limpar();
                falha(new Error(`${this.rotulo}: tempo esgotado esperando mensagem`));
            }, tempo);
            if (!verificar()) this.ouvintes.push(verificar);
        });
    }

    enviar(mensagem) {
        const desde = this.mensagens.length;
        this.ws.send(typeof mensagem === "string" ? mensagem : JSON.stringify(mensagem));
        return desde;
    }

    /** Envia uma ação e espera um estado que satisfaça a condição. */
    async acao(mensagem, condicao) {
        const desde = this.enviar(mensagem);
        const resposta = await this.esperar(
            m => m.tipo === "erro" || m.tipo === "recusado" || (m.tipo === "estado" && condicao(m.estado)),
            desde
        );
        if (resposta.tipo !== "estado") {
            throw new Error(`${this.rotulo}: resposta inesperada ${JSON.stringify(resposta)}`);
        }
        return resposta.estado;
    }

    /** Envia uma ação que deve ser recusada com a mensagem informada. */
    async acaoInvalida(mensagem, tipoEsperado, textoEsperado) {
        const desde = this.enviar(mensagem);
        const resposta = await this.esperar(m => m.tipo === "erro" || m.tipo === "recusado", desde);
        igual([resposta.tipo, resposta.mensagem], [tipoEsperado, textoEsperado],
            `${this.rotulo} ${JSON.stringify(mensagem)}`);
    }

    async entrar(nome) {
        const desde = this.enviar({ tipo: "entrar", nome });
        const resposta = await this.esperar(m => m.tipo === "bemVindo" || m.tipo === "recusado", desde);
        if (resposta.tipo !== "bemVindo") throw new Error(`${nome} recusado: ${resposta.mensagem}`);
        await this.esperar(m => m.tipo === "estado" && m.estado.jogadores.some(j => j.id === this.id), desde);
        return this.id;
    }

    fechar() {
        this.ws.close();
    }
}

/* ===================== Roteiro ===================== */

const CHAVES_ESTADO = [
    "anfitriaoId", "bloqueado", "cartas", "cartasErradas", "colunas", "fase", "historico",
    "jogadores", "maxJogadores", "motivoFim", "numeroPares", "paresEncontrados", "partida",
    "vencedores", "vezDe"
];

async function roteiro() {
    console.log(`Testando ${URL}\n`);

    // 1. Quem conecta já recebe o estado, mesmo sem entrar
    const ana = await new Cliente("Ana").conectar();
    igual(Object.keys(ana.estado).sort(), CHAVES_ESTADO, "campos do estado");
    igual(ana.estado.fase, "aguardando", "fase inicial");
    igual(ana.estado.jogadores, [], "sala começa vazia");
    igual(ana.estado.numeroPares, 8, "dificuldade padrão");
    console.log("✓ conexão e estado inicial");

    // 2. Entrada e validação de nomes
    await ana.entrar("Ana");
    igual(ana.estado.anfitriaoId, ana.id, "primeiro a entrar é o anfitrião");
    igual(ana.estado.jogadores[0], { id: ana.id, nome: "Ana", cor: 0, pontos: 0, conectado: true }, "dados do jogador");

    const beto = await new Cliente("Beto").conectar();
    await beto.acaoInvalida({ tipo: "entrar", nome: "ana" }, "recusado", "Já existe um jogador com esse nome.");
    await beto.acaoInvalida({ tipo: "entrar", nome: "   " }, "recusado", "Digite seu nome.");
    await beto.acaoInvalida({ tipo: "entrar", nome: "NomeMuitoGrandeDemais" }, "recusado", "O nome pode ter no máximo 15 caracteres.");
    await beto.acaoInvalida({ tipo: "configurar", pares: 6 }, "erro", "Entre na sala primeiro.");
    await beto.entrar("  Beto  ");
    igual(beto.estado.jogadores.map(j => [j.nome, j.cor]), [["Ana", 0], ["Beto", 1]], "nomes aparados e cores");
    await ana.acaoInvalida({ tipo: "entrar", nome: "Outra" }, "recusado", "Você já está na sala.");
    console.log("✓ entrada e validação de nomes");

    // 3. Só o anfitrião configura e inicia
    await beto.acaoInvalida({ tipo: "configurar", pares: 6 }, "erro", "Só o anfitrião pode fazer isso.");
    await ana.acaoInvalida({ tipo: "configurar", pares: 7 }, "erro", "Dificuldade inválida.");
    await ana.acaoInvalida({ tipo: "configurar", pares: "6" }, "erro", "Dificuldade inválida.");
    let estado = await ana.acao({ tipo: "configurar", pares: 6 }, e => e.numeroPares === 6);
    igual(estado.colunas, 4, "colunas para 6 pares");
    await beto.acaoInvalida({ tipo: "iniciar" }, "erro", "Só o anfitrião pode fazer isso.");
    await ana.acaoInvalida({ tipo: "escolherCarta", id: 0 }, "erro", "A partida não está em andamento.");
    console.log("✓ permissões do anfitrião");

    // 4. Início da partida
    estado = await ana.acao({ tipo: "iniciar" }, e => e.fase === "jogando");
    igual(estado.cartas.length, 12, "12 cartas para 6 pares");
    confere(estado.cartas.every(c => c.simbolo === null && !c.virada), "cartas escondidas (sem símbolo)");
    igual(estado.vezDe, ana.id, "primeiro jogador começa");
    igual(estado.partida, 1, "número da partida");
    await ana.acaoInvalida({ tipo: "iniciar" }, "erro", "A partida já começou.");
    await ana.acaoInvalida({ tipo: "configurar", pares: 8 }, "erro", "Só dá para mudar a dificuldade antes da partida.");

    const caio = await new Cliente("Caio").conectar();
    await caio.acaoInvalida({ tipo: "entrar", nome: "Caio" }, "recusado", "Já tem uma partida em andamento. Aguarde ela terminar.");
    igual(caio.estado.fase, "jogando", "quem está de fora vê a partida em andamento");
    console.log("✓ início da partida");

    // 5. Regras de jogada
    await beto.acaoInvalida({ tipo: "escolherCarta", id: 0 }, "erro", "Não é a sua vez.");
    await ana.acaoInvalida({ tipo: "escolherCarta", id: 99 }, "erro", "Carta inválida.");
    await ana.acaoInvalida({ tipo: "escolherCarta", id: "0" }, "erro", "Carta inválida.");
    estado = await ana.acao({ tipo: "escolherCarta", id: 0 }, e => e.cartas[0].virada);
    confere(typeof estado.cartas[0].simbolo === "string", "carta virada mostra o símbolo");
    confere(estado.cartas[1].simbolo === null, "as outras continuam escondidas");
    await ana.acaoInvalida({ tipo: "escolherCarta", id: 0 }, "erro", "Essa carta já está virada.");
    console.log("✓ regras de jogada");

    // 6. Partida completa com jogadores "de memória perfeita"
    const clientes = [ana, beto];
    const conhecidas = new Map(); // id da carta -> símbolo
    let testouBloqueio = false;
    let testouPassarVez = false;

    const registrar = e => e.cartas.forEach(c => {
        if (c.simbolo !== null) conhecidas.set(c.id, c.simbolo);
    });
    registrar(estado);

    const escolher = async (cliente, id) => {
        const novo = await cliente.acao({ tipo: "escolherCarta", id }, e => e.cartas[id].virada);
        registrar(novo);
        return novo;
    };

    // Lê sempre o estado de quem acabou de agir: as mensagens podem chegar
    // a cada cliente em momentos ligeiramente diferentes
    let fonte = ana;
    while (true) {
        estado = fonte.estado;
        if (estado.fase === "fim") break;
        if (estado.bloqueado) {
            await pausa(50);
            continue;
        }
        const daVez = clientes.find(c => c.id === estado.vezDe);
        fonte = daVez;
        const naMesa = estado.cartas.filter(c => !c.encontrada);
        const viradas = naMesa.filter(c => c.virada);

        // Primeira carta (pode já estar virada, como a carta 0 acima)
        let primeira = viradas[0]?.id;
        if (primeira === undefined) {
            const parConhecido = acharParConhecido(naMesa, conhecidas);
            primeira = parConhecido ? parConhecido[0] : naMesa.find(c => !conhecidas.has(c.id)).id;
            estado = await escolher(daVez, primeira);
        }

        // Segunda carta: o par, se já foi visto; senão, uma desconhecida
        const simbolo = conhecidas.get(primeira);
        const restantes = estado.cartas.filter(c => !c.encontrada && c.id !== primeira);
        const par = restantes.find(c => conhecidas.get(c.id) === simbolo);
        const segunda = par ? par.id : (restantes.find(c => !conhecidas.has(c.id)) ?? restantes[0]).id;
        estado = await escolher(daVez, segunda);

        if (estado.bloqueado) {
            igual([...estado.cartasErradas].sort((a, b) => a - b), [primeira, segunda].sort((a, b) => a - b), "cartas erradas marcadas");
            if (!testouBloqueio) {
                testouBloqueio = true;
                const outra = estado.cartas.find(c => !c.virada && !c.encontrada);
                await daVez.acaoInvalida({ tipo: "escolherCarta", id: outra.id }, "erro", "Aguarde as cartas desvirarem.");
            }
            const depois = await daVez.esperar(m => m.tipo === "estado" && !m.estado.bloqueado, daVez.mensagens.length);
            confere(!depois.estado.cartas[primeira].virada && !depois.estado.cartas[segunda].virada, "cartas erradas desviram");
            confere(depois.estado.vezDe !== daVez.id, "errou: passa a vez");
            igual(depois.estado.cartasErradas, [], "lista de erradas limpa");
            testouPassarVez = true;
        } else {
            igual(estado.cartas[primeira].donoId, daVez.id, "par fica com quem achou");
            if (estado.fase !== "fim") igual(estado.vezDe, daVez.id, "acertou: joga de novo");
        }
    }

    confere(testouBloqueio && testouPassarVez, "houve pelo menos um erro na partida");
    igual(estado.fase, "fim", "partida terminou");
    igual(estado.motivoFim, "completo", "motivo do fim");
    igual(estado.vezDe, null, "ninguém joga depois do fim");
    confere(estado.cartas.every(c => c.encontrada && c.simbolo !== null), "todas as cartas encontradas");
    igual(estado.jogadores.reduce((s, j) => s + j.pontos, 0), 6, "soma dos pontos = número de pares");
    igual(estado.paresEncontrados.length, 6, "lista de pares completa");
    confere(estado.historico.length <= 8, "histórico com no máximo 8 jogadas");
    confere(estado.historico[0].numero > estado.historico[1].numero, "histórico do mais novo para o mais velho");
    const maior = Math.max(...estado.jogadores.map(j => j.pontos));
    igual(estado.vencedores, estado.jogadores.filter(j => j.pontos === maior).map(j => j.id), "vencedores");
    console.log(`✓ partida completa (placar ${estado.jogadores.map(j => `${j.nome} ${j.pontos}`).join(" x ")})`);

    // 7. Nova partida
    await beto.acaoInvalida({ tipo: "novaPartida" }, "erro", "Só o anfitrião pode fazer isso.");
    await caio.acaoInvalida({ tipo: "entrar", nome: "Caio" }, "recusado", "A partida acabou de terminar. Aguarde o anfitrião abrir uma nova.");
    estado = await ana.acao({ tipo: "novaPartida" }, e => e.fase === "aguardando");
    confere(estado.jogadores.every(j => j.pontos === 0), "pontos zerados");
    igual(estado.cartas, [], "sem cartas na sala de espera");
    igual(estado.numeroPares, 6, "dificuldade mantida");
    await caio.entrar("Caio");
    const dani = await new Cliente("Dani").conectar();
    await dani.entrar("Dani");
    const edu = await new Cliente("Edu").conectar();
    await edu.acaoInvalida({ tipo: "entrar", nome: "Edu" }, "recusado", "A sala está cheia (máximo de 4 jogadores).");
    console.log("✓ nova partida e sala cheia");

    // 8. Saída na sala de espera: libera a vaga e a cor
    estado = await dani.acao({ tipo: "sair" }, e => e.jogadores.length === 3);
    await edu.entrar("Edu");
    igual(edu.estado.jogadores.map(j => [j.nome, j.cor]), [["Ana", 0], ["Beto", 1], ["Caio", 2], ["Edu", 3]], "Edu pega a cor livre");
    estado = await edu.acao({ tipo: "sair" }, e => e.jogadores.length === 3);
    dani.fechar();
    edu.fechar();
    console.log("✓ saída na sala de espera");

    // 9. Queda de conexão durante a partida
    estado = await ana.acao({ tipo: "iniciar" }, e => e.fase === "jogando");
    igual(estado.partida, 2, "segunda partida");
    igual(estado.vezDe, ana.id, "Ana começa");
    ana.fechar(); // Ana cai na própria vez
    estado = (await beto.esperar(m => m.tipo === "estado" && m.estado.jogadores[0].conectado === false, beto.mensagens.length)).estado;
    igual(estado.anfitriaoId, beto.id, "anfitrião passa para o próximo");
    igual(estado.vezDe, beto.id, "vez passa para o próximo conectado");
    igual(estado.fase, "jogando", "partida continua com 2 jogadores");

    caio.fechar(); // sobra só o Beto
    estado = (await beto.esperar(m => m.tipo === "estado" && m.estado.fase === "fim", beto.mensagens.length)).estado;
    igual(estado.motivoFim, "abandono", "partida encerrada por abandono");
    console.log("✓ queda de conexão durante a partida");

    // 10. Nova partida remove quem saiu
    estado = await beto.acao({ tipo: "novaPartida" }, e => e.fase === "aguardando");
    igual(estado.jogadores.map(j => j.nome), ["Beto"], "só quem está conectado continua");

    // 11. Mensagens malformadas
    await beto.acaoInvalida("isso não é json", "erro", "Mensagem inválida.");
    // "ping" não tem resposta: a próxima mensagem que chega é a do comando seguinte
    beto.enviar({ tipo: "ping" });
    await beto.acaoInvalida("[1, 2]", "erro", "Mensagem inválida.");
    await beto.acaoInvalida("{}", "erro", "Ação desconhecida.");
    await beto.acaoInvalida({ tipo: "voar" }, "erro", "Ação desconhecida.");
    console.log("✓ mensagens inválidas");

    // 12. Último jogador sai: sala volta ao zero
    beto.fechar();
    await pausa(300);
    const observador = await new Cliente("Observador").conectar();
    igual([observador.estado.jogadores.length, observador.estado.fase, observador.estado.numeroPares], [0, "aguardando", 8], "sala resetada");
    observador.fechar();
    console.log("✓ sala reinicia quando todos saem");
}

/** Procura, entre as cartas da mesa, duas já vistas com o mesmo símbolo. */
function acharParConhecido(naMesa, conhecidas) {
    const vistos = new Map(); // símbolo -> id da carta
    for (const carta of naMesa) {
        const simbolo = conhecidas.get(carta.id);
        if (simbolo === undefined) continue;
        if (vistos.has(simbolo)) return [vistos.get(simbolo), carta.id];
        vistos.set(simbolo, carta.id);
    }
    return null;
}

roteiro()
    .then(() => {
        console.log(`\nTUDO CERTO: ${verificacoes} verificações passaram em ${URL}`);
        process.exit(0);
    })
    .catch(erro => {
        console.error(`\n${erro.message}`);
        process.exit(1);
    });
