# Imagem usada pelo Render (o Render não tem Java nativo, então roda via Docker)

# 1) Compila o projeto com Maven
FROM maven:3.9-eclipse-temurin-21 AS compilacao
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q -DskipTests package

# 2) Imagem final, só com o Java e o .jar
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=compilacao /app/target/memoria-backend-java-1.0.0.jar app.jar
EXPOSE 8080
# Limita a memória para caber no plano gratuito (512 MB)
CMD ["java", "-XX:MaxRAMPercentage=70", "-XX:+UseSerialGC", "-jar", "app.jar"]
