import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./estilos/base.css";
import "./estilos/inicio.css";
import "./estilos/jogo.css";

// Única referência ao DOM no projeto: o ponto onde o React "monta" a aplicação.
// Daqui em diante, toda a tela é desenhada pelo React a partir do estado.
createRoot(document.getElementById("root")).render(<App />);
