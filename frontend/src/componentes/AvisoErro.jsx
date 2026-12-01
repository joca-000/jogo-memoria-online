import { useEffect, useState } from "react";

/** Mensagem flutuante quando o servidor recusa uma ação (ex.: "Não é a sua vez."). */
export default function AvisoErro({ erro }) {
    const [visivel, setVisivel] = useState(false);

    useEffect(() => {
        if (!erro) return;
        setVisivel(true);
        const temporizador = setTimeout(() => setVisivel(false), 3000);
        return () => clearTimeout(temporizador);
    }, [erro]);

    if (!erro || !visivel) return null;
    return (
        <div className="aviso-erro" role="alert" key={erro.chave}>
            {erro.mensagem}
        </div>
    );
}
