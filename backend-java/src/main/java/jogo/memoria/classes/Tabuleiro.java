package jogo.memoria.classes;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * O conjunto de cartas embaralhadas de uma partida.
 */
public class Tabuleiro {
    public static final List<String> SIMBOLOS = Arrays.asList(
        "🍎", "🍌", "🍇", "🍓", "🍒", "🍍", "🥝", "🍉", "🥥",
        "🍑", "🍋", "🥕", "🌽", "🍄", "🥑", "🍔", "🍕", "🧁"
    );

    public static final Map<Integer, Integer> COLUNAS_POR_PARES = Map.of(6, 4, 8, 4, 12, 6);

    private final int numeroPares;
    private final List<Carta> cartas = new ArrayList<>();

    public Tabuleiro(int numeroPares) {
        this.numeroPares = numeroPares;

        List<String> simbolos = new ArrayList<>(SIMBOLOS);
        Collections.shuffle(simbolos);
        simbolos = simbolos.subList(0, numeroPares);

        List<String> duplicados = new ArrayList<>(simbolos);
        duplicados.addAll(simbolos);
        Collections.shuffle(duplicados); // embaralhamento de Fisher-Yates

        for (int indice = 0; indice < duplicados.size(); indice++) {
            cartas.add(new Carta(indice, duplicados.get(indice)));
        }
    }

    public int getColunas() {
        return COLUNAS_POR_PARES.getOrDefault(numeroPares, 4);
    }

    public List<Carta> getCartas() {
        return cartas;
    }

    public Carta obterCarta(int id) {
        return id >= 0 && id < cartas.size() ? cartas.get(id) : null;
    }

    public boolean todasEncontradas() {
        return cartas.stream().allMatch(Carta::isEncontrada);
    }
}
