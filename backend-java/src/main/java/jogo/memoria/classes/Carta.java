package jogo.memoria.classes;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Uma carta do tabuleiro.
 */
public class Carta {
    private final int id;
    private final String simbolo;
    private boolean virada = false;
    private boolean encontrada = false;
    private Integer donoId = null; // id do jogador que encontrou o par

    public Carta(int id, String simbolo) {
        this.id = id;
        this.simbolo = simbolo;
    }

    public int getId() {
        return id;
    }

    public String getSimbolo() {
        return simbolo;
    }

    public boolean isVirada() {
        return virada;
    }

    public boolean isEncontrada() {
        return encontrada;
    }

    public void virar() {
        virada = true;
    }

    public void desvirar() {
        virada = false;
    }

    public boolean podeSerEscolhida() {
        return !virada && !encontrada;
    }

    public boolean formaParCom(Carta outra) {
        return id != outra.id && simbolo.equals(outra.simbolo);
    }

    public void marcarComoEncontrada(int jogadorId) {
        encontrada = true;
        virada = true;
        donoId = jogadorId;
    }

    /**
     * Versão enviada aos navegadores. O símbolo só vai junto se a carta
     * estiver à mostra: assim ninguém descobre as cartas olhando a rede.
     */
    public Map<String, Object> paraJson() {
        boolean visivel = virada || encontrada;
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("id", id);
        json.put("simbolo", visivel ? simbolo : null);
        json.put("virada", virada);
        json.put("encontrada", encontrada);
        json.put("donoId", donoId);
        return json;
    }
}
