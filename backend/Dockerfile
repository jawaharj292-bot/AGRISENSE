# Stage 1: Build Spring Boot JAR with Java 27 and Maven Wrapper
FROM eclipse-temurin:27-jdk AS build
WORKDIR /workspace

# Copy Maven wrapper and pom.xml first to leverage Docker layer caching
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw && ./mvnw -B dependency:go-offline

# Copy application source and build executable JAR
COPY src src
RUN ./mvnw -B clean package -DskipTests

# Stage 2: Lightweight Java 27 JRE runtime
FROM eclipse-temurin:27-jre
WORKDIR /app

# Run as non-root user for production security
RUN groupadd --system spring && useradd --system --gid spring spring

COPY --from=build --chown=spring:spring /workspace/target/*.jar app.jar

USER spring:spring

# Railway sets PORT dynamically; application.properties binds server.port=${PORT:8080}
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java -XX:MaxRAMPercentage=75.0 -jar /app/app.jar"]
