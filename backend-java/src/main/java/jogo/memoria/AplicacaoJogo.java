package jogo.memoria;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.Collections;

/**
 * Ponto de entrada do backend Java do Jogo da Memória.
 */
@SpringBootApplication
public class AplicacaoJogo {

    @Value("${server.port}")
    private int porta;

    public static void main(String[] args) {
        SpringApplication.run(AplicacaoJogo.class, args);
    }

    /** Mostra no terminal os endereços para os outros computadores se conectarem. */
    @EventListener(ApplicationReadyEvent.class)
    public void mostrarEnderecos() throws SocketException {
        System.out.println("Backend Java do Jogo da Memória rodando na porta " + porta);
        System.out.println("WebSocket: ws://localhost:" + porta + "/jogo");
        for (NetworkInterface rede : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!rede.isUp() || rede.isLoopback()) continue;
            Collections.list(rede.getInetAddresses()).stream()
                .filter(endereco -> endereco instanceof Inet4Address)
                .forEach(endereco -> System.out.println(
                    "Na rede local: ws://" + endereco.getHostAddress() + ":" + porta + "/jogo"));
        }
    }
}
