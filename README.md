# Jogo da Memória Online (Unidade 2)

Versão online do Jogo da Memória da unidade 1: cada jogador joga **no seu próprio computador**.
O **backend** controla tudo (embaralha, valida as jogadas, conta os pontos e passa a vez) e
conversa com os navegadores por **WebSocket**. O **frontend** é feito em **React**, sem manipular o DOM.

Existem **dois backends que fazem exatamente a mesma coisa**:

| Pasta | Tecnologia | Porta | Papel |
|---|---|---|---|
| `backend-node` | Node.js + biblioteca `ws` | 3001 | Backend principal (projeto, 5 pontos) |
| `backend-java` | Java 17+ + Spring Boot 3.5 | 8080 | Segundo backend (substitui a AV1, 3 pontos) |
| `frontend` | React 19 + Vite | 5173 | O mesmo código para os dois backends |

---

## 1. Instalar o que falta (Windows, uma vez só)

1. **Node.js**: baixe a versão **LTS** em <https://nodejs.org> e instale com as opções padrão.
2. **Java (JDK 21)**: baixe o **Temurin 21 (LTS)** em <https://adoptium.net>. Na instalação,
   **marque a opção "Set JAVA_HOME variable"**.
3. **Feche e abra de novo** qualquer terminal depois de instalar.
4. Confira no **Prompt de Comando** (cmd):
   ```
   node -v
   java -version
   ```

> Não precisa instalar o Maven: o projeto Java traz o `mvnw.cmd`, que baixa o Maven sozinho na primeira vez.

> Use o **Prompt de Comando (cmd)**. No PowerShell, o `npm` às vezes dá o erro "a execução de scripts foi desabilitada".

---

## 2. Rodar o jogo

### Jeito mais fácil: dois cliques

1. Backend (escolha **um**): dê dois cliques em `backend-node\iniciar.cmd` **ou** em `backend-java\iniciar.cmd`.
2. Frontend: dê dois cliques em `frontend\iniciar.cmd`.
3. Abra no navegador: <http://localhost:5173>

Cada um abre uma janela preta (terminal). **Deixe as duas abertas** enquanto joga; para desligar, feche a janela.
Na primeira vez eles instalam as dependências, o que demora um pouco.

### Pelo terminal (se preferir)

Abra **dois terminais** (um para o backend, outro para o frontend).

#### Terminal 1: backend (escolha UM)

**Node.js** (principal):
```
cd "C:\Users\joca\Projeto jogo web\unidade2\backend-node"
npm install
npm start
```

**ou Java / Spring Boot**:
```
cd "C:\Users\joca\Projeto jogo web\unidade2\backend-java"
iniciar.cmd
```
Na primeira vez, o `iniciar.cmd` cria a configuração do Maven Wrapper (`.mvn\wrapper\maven-wrapper.properties`)
e baixa o Maven e as bibliotecas, o que leva alguns minutos. Depois disso, `mvnw.cmd spring-boot:run`
também funciona direto.

O terminal mostra os endereços, por exemplo `Na rede local: ws://192.168.0.15:3001/jogo`.

#### Terminal 2: frontend
```
cd "C:\Users\joca\Projeto jogo web\unidade2\frontend"
npm install
npm run dev
```
Abra no navegador: <http://localhost:5173>

> `npm install` só é necessário na primeira vez (ou se o `package.json` mudar).

---

## 3. Trocar de backend (requisito dos 3 pontos)

O frontend é **o mesmo** para os dois backends. Só muda **uma linha** em `frontend/src/config.js`:

```js
export const URL_SERVIDOR = `ws://${window.location.hostname}:3001/jogo`;  // Node.js
export const URL_SERVIDOR = `ws://${window.location.hostname}:8080/jogo`;  // Java
```

No rodapé da tela inicial aparece **"Conectado ao servidor Node.js"** ou **"Java / Spring Boot"**,
o que facilita mostrar a troca para o professor.

---

## 4. Jogar em computadores diferentes (rede local)

1. Todos os computadores no **mesmo Wi-Fi**.
2. No computador que vai hospedar, rode o backend e o frontend (passo 2).
3. Descubra o IP dele: no cmd, digite `ipconfig` e procure **"Endereço IPv4"** (ex.: `192.168.0.15`).
   O `npm run dev` também mostra a linha `Network: http://192.168.0.15:5173/`.
4. Nos outros computadores (ou celulares), abra **`http://192.168.0.15:5173`**.

O frontend descobre sozinho o endereço do backend: ele usa o mesmo computador que abriu a página.

**Se os outros não conseguirem abrir:**
- Na primeira vez que o Node/Java rodar, o Windows pergunta sobre o **Firewall**: clique em **Permitir acesso**
  (marque **Redes privadas**).
- Em *Configurações > Rede e Internet > Wi-Fi > (sua rede)*, deixe o tipo de rede como **Privada**.
- Wi-Fi da faculdade às vezes bloqueia conexões entre aparelhos. Nesse caso, use o **roteador do celular**
  (todos conectados no hotspot de um celular).

---

## 4b. Jogar pela internet (Render)

Os três serviços estão no Render (plano gratuito), criados pelo arquivo `render.yaml`:

| Serviço | Endereço |
|---|---|
| Frontend (o jogo) | https://memoria-front-joca.onrender.com |
| Backend Node.js | https://memoria-node-joca.onrender.com |
| Backend Java | https://memoria-java-joca.onrender.com |

- Qualquer pessoa, em qualquer rede, abre o endereço do frontend e joga.
- **Trocar de backend:** mude a URL em `frontend/src/config.js` (`wss://memoria-node-joca...` ↔ `wss://memoria-java-joca...`)
  e envie para o GitHub. O Render publica a nova versão sozinho em 1 ou 2 minutos.
- **Plano gratuito "dorme"** depois de 15 minutos sem uso. **Uns 5 minutos antes de apresentar**, abra os dois endereços
  dos backends no navegador e espere aparecer `{"servidor":...,"status":"ok"}`. A primeira vez pode levar perto de um minuto.
- Para rodar tudo localmente de novo, volte o `config.js` para `ws://${window.location.hostname}:3001/jogo`.

## 5. Como funciona

```
 Navegador da Ana ─┐                         ┌─ Jogo (regras, pontos, vez)
 Navegador do Beto ─┼── WebSocket (JSON) ──── Sala ─┤
 Navegador do Caio ─┘                         └─ Tabuleiro / Carta / Jogador
```

- O navegador **só avisa** o que o jogador fez (`{ "tipo": "escolherCarta", "id": 5 }`).
- O servidor valida ("Não é a sua vez.", "Essa carta já está virada."...), atualiza o jogo e manda o
  **estado completo** para todo mundo. O React desenha a tela a partir desse estado.
- O servidor **só envia a figura de uma carta depois que ela é virada**: não dá para trapacear pelo F12.
- Quando alguém erra, as cartas ficam à mostra por 1,1 s e o **próprio servidor** desvira e passa a vez.

### Regras da sala (sala única)

- O primeiro a entrar é o **anfitrião**: escolhe a dificuldade (6, 8 ou 12 pares) e inicia a partida (2 a 4 jogadores).
- Quem abrir o jogo com uma partida em andamento vê o aviso e espera ela terminar.
- Acertou um par → ganha 1 ponto e joga de novo. Errou → passa a vez.
- Se alguém sair ou cair: a vez dele é pulada. Se o anfitrião sair, o próximo vira anfitrião.
  Se sobrar só um jogador, a partida termina.
- No fim, o anfitrião abre uma **nova partida** (quem saiu é removido).

### Protocolo (igual nos dois backends, endereço `/jogo`)

| Navegador → servidor | Para quê |
|---|---|
| `{ "tipo": "entrar", "nome": "Ana" }` | entrar na sala |
| `{ "tipo": "configurar", "pares": 8 }` | anfitrião escolhe a dificuldade (6, 8 ou 12) |
| `{ "tipo": "iniciar" }` | anfitrião inicia a partida |
| `{ "tipo": "escolherCarta", "id": 5 }` | virar uma carta |
| `{ "tipo": "novaPartida" }` | anfitrião volta para a sala de espera após o fim |
| `{ "tipo": "sair" }` | sair da sala |

| Servidor → navegador | Quando |
|---|---|
| `{ "tipo": "estado", "estado": {...} }` | ao conectar e a cada mudança, para todos |
| `{ "tipo": "bemVindo", "jogadorId": 3 }` | entrada aceita |
| `{ "tipo": "recusado", "mensagem": "..." }` | entrada negada (nome repetido, sala cheia, partida em andamento...) |
| `{ "tipo": "erro", "mensagem": "..." }` | ação inválida (não é sua vez, carta já virada...) |

O objeto `estado` tem: `fase` (`aguardando`/`jogando`/`fim`), `partida`, `anfitriaoId`, `numeroPares`,
`colunas`, `maxJogadores`, `jogadores` (id, nome, cor, pontos, conectado), `vezDe`, `bloqueado`,
`cartas` (id, simbolo ou `null`, virada, encontrada, donoId), `cartasErradas`, `historico` (8 últimas
jogadas), `paresEncontrados`, `vencedores` e `motivoFim`.

---

## 6. Prova de que os dois backends são iguais

`testes/teste-protocolo.mjs` roda **o mesmo roteiro** (cerca de 85 verificações: entrada, nomes
repetidos, permissões do anfitrião, uma partida inteira, erros, quedas de conexão, sala cheia...) contra
qualquer backend. Com o backend ligado:

```
cd "C:\Users\joca\Projeto jogo web\unidade2"
node testes\teste-protocolo.mjs ws://localhost:3001/jogo
node testes\teste-protocolo.mjs ws://localhost:8080/jogo
```
Os dois terminam com `TUDO CERTO`.

---

## 7. Onde cada requisito é atendido

### Especificação do projeto (5 + 3 pontos)

| Requisito | Onde |
|---|---|
| Backend com WebSocket e controle central da jogabilidade online | `backend-node/src/Sala.js` (conexões) e `src/classes/Jogo.js` (regras) |
| Segundo backend, em outra plataforma, fazendo exatamente o mesmo | `backend-java` com as mesmas classes (`Sala`, `Jogo`, `Tabuleiro`, `Carta`, `Jogador`, `ErroJogo`), as mesmas mensagens e o mesmo teste passando |
| Trocar de backend mudando só a URL; front igual | `frontend/src/config.js` (uma linha) |
| Plataformas: Node.js e Java com Spring Boot | Node 18+ / Spring Boot 3.5 (Java 17+) |
| Funcional em ambiente de execução | Roda na máquina de um aluno e é acessado pela rede local (seção 4) |

### Especificação do jogo (React + multiplayer)

| Requisito | Onde |
|---|---|
| Jogo da unidade 1 refeito em React | `frontend/src/componentes/*.jsx` |
| **Sem usar o DOM do JS** | Nenhum `getElementById`, `querySelector`, `innerHTML`, `createElement` ou `addEventListener`. A tela é desenhada só por JSX a partir do estado. A única exceção é a linha padrão do React que monta o app na página (`createRoot(document.getElementById("root"))` em `main.jsx`), sem a qual o React não funciona |
| Multiplayer em computadores diferentes | WebSocket (`frontend/src/rede/ClienteJogo.js`) |
| Inteligência, regras, pontuação e "passar a vez" no backend | `Jogo.js` / `Jogo.java`; o front não decide nada, só envia cliques |
| Interação constante backend ↔ front | O servidor envia o estado a cada mudança; o front reconecta sozinho se a conexão cair |

### Requisitos herdados da unidade 1

| Requisito | Onde |
|---|---|
| Animação com figuras | Cartas viram em 3D, são distribuídas no início, tremem ao errar e "saem de cena" quando o par é achado (`estilos/jogo.css`) |
| Pelo menos 2 jogadores humanos | De 2 a 4, cada um no seu computador |
| Tabela dinâmica | "Últimas jogadas" (`TabelaHistorico.jsx`): entra uma linha por jogada e as mais antigas saem (máx. 8) |
| Lista dinâmica | "Pares encontrados" (`ListaPares.jsx`), jogadores na sala de espera (`SalaEspera.jsx`), ranking final em OL (`ModalFim.jsx`) |
| Estilo mudado conforme o estado | O jogador da vez ganha a classe `ativo` no placar; o aviso "Sua vez!" muda de cor e pisca; cartas mudam de classe (`virada`, `errou`, `encontrada`); quem saiu fica cinza |
| Resposta a eventos | `onClick`, `onChange` e `onSubmit` do React; eventos do WebSocket |
| Placar com nomes e pontos | `Placar.jsx` |
| Duas páginas e passagem dos nomes | Tela inicial (nome) → sala de espera → tela do jogo. O nome vai para o servidor, que o distribui a todos |
| Layout CSS caprichado | Mesmo visual da unidade 1, responsivo (funciona no celular) |
| Classes JS | Backend: `Jogo`, `Tabuleiro`, `Carta`, `Jogador`, `Sala`, `ErroJogo`. Front: `ClienteJogo` |
| Separação de HTML, CSS e JS | `index.html` só tem a `div` raiz; CSS em `src/estilos`; lógica em `.js`/`.jsx` |

---

## Estrutura

```
unidade2/
├── backend-node/
│   ├── package.json
│   └── src/
│       ├── servidor.js            servidor HTTP + WebSocket (porta 3001)
│       ├── Sala.js                recebe/envia mensagens
│       └── classes/               Jogo, Tabuleiro, Carta, Jogador, ErroJogo
├── backend-java/
│   ├── pom.xml, mvnw, mvnw.cmd, iniciar.cmd
│   └── src/main/java/jogo/memoria/
│       ├── AplicacaoJogo.java     main do Spring Boot (porta 8080)
│       ├── ConfiguracaoWebSocket.java
│       ├── Sala.java
│       ├── StatusControlador.java
│       └── classes/               Jogo, Tabuleiro, Carta, Jogador, ErroJogo
├── frontend/
│   ├── index.html
│   └── src/
│       ├── config.js              ← URL do backend
│       ├── main.jsx, App.jsx
│       ├── rede/                  ClienteJogo.js, useServidorJogo.js
│       ├── componentes/           telas e partes da interface
│       └── estilos/               CSS
└── testes/teste-protocolo.mjs
```
