package jogo.memoria.classes;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Um jogador conectado à sala.
 */
public class Jogador {
    private final int id;
    private final String nome;
    private final int cor;       // 0 a 3: define a cor do jogador no front
    private int pontos = 0;
    private boolean conectado = true;

    public Jogador(int id, String nome, int cor) {
        this.id = id;
        this.nome = nome;
        this.cor = cor;
    }

    public int getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public int getCor() {
        return cor;
    }

    public int getPontos() {
        return pontos;
    }

    public boolean isConectado() {
        return conectado;
    }

    public void setConectado(boolean conectado) {
        this.conectado = conectado;
    }

    public void marcarPonto() {
        pontos++;
    }

    public void zerar() {
        pontos = 0;
    }

    public Map<String, Object> paraJson() {
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("id", id);
        json.put("nome", nome);
        json.put("cor", cor);
        json.put("pontos", pontos);
        json.put("conectado", conectado);
        return json;
    }
}
