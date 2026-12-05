package com.vortiq.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Automatically adapts standard Neon/PostgreSQL DATABASE_URL (and local .env file if present)
 * into Spring Boot JDBC properties without storing credentials in source files.
 */
public class NeonDatabaseEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String existingSpringUrl = environment.getProperty("SPRING_DATASOURCE_URL");
        if (existingSpringUrl != null && !existingSpringUrl.isBlank()) {
            return;
        }

        String databaseUrl = environment.getProperty("DATABASE_URL");
        if (databaseUrl == null || databaseUrl.isBlank()) {
            databaseUrl = readDatabaseUrlFromDotEnv();
        }
        if (databaseUrl == null || databaseUrl.isBlank()) {
            return;
        }

        Map<String, Object> props = parsePostgresUrl(databaseUrl.trim());
        if (!props.isEmpty()) {
            environment.getPropertySources().addFirst(new MapPropertySource("neonDatabaseEnv", props));
        }
    }

    private String readDatabaseUrlFromDotEnv() {
        List<Path> candidates = List.of(
                Paths.get(".env"),
                Paths.get("..", ".env"),
                Paths.get(".env.local")
        );
        for (Path p : candidates) {
            if (Files.isRegularFile(p)) {
                try {
                    for (String line : Files.readAllLines(p, StandardCharsets.UTF_8)) {
                        String trimmed = line.trim();
                        if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
                        if (trimmed.startsWith("DATABASE_URL=")) {
                            String val = trimmed.substring("DATABASE_URL=".length()).trim();
                            if ((val.startsWith("\"") && val.endsWith("\"")) || (val.startsWith("'") && val.endsWith("'"))) {
                                val = val.substring(1, val.length() - 1);
                            }
                            return val;
                        }
                    }
                } catch (IOException ignored) {
                }
            }
        }
        return null;
    }

    private Map<String, Object> parsePostgresUrl(String raw) {
        Map<String, Object> props = new HashMap<>();
        try {
            if (raw.startsWith("jdbc:postgresql://")) {
                props.put("spring.datasource.url", raw);
                return props;
            }
            String normalized = raw.startsWith("postgres://")
                    ? "postgresql://" + raw.substring("postgres://".length())
                    : raw;
            if (!normalized.startsWith("postgresql://")) {
                return props;
            }

            URI uri = URI.create(normalized);
            String host = uri.getHost();
            int port = uri.getPort();
            String path = uri.getPath();
            String query = uri.getRawQuery();
            if (host == null || path == null) {
                return props;
            }

            StringBuilder jdbc = new StringBuilder("jdbc:postgresql://").append(host);
            if (port > 0) {
                jdbc.append(":").append(port);
            }
            jdbc.append(path);
            if (query != null && !query.isBlank()) {
                jdbc.append("?").append(query);
            }
            props.put("spring.datasource.url", jdbc.toString());

            String userInfo = uri.getRawUserInfo();
            if (userInfo != null && !userInfo.isBlank()) {
                String[] parts = userInfo.split(":", 2);
                props.put("spring.datasource.username", URLDecoder.decode(parts[0], StandardCharsets.UTF_8));
                if (parts.length > 1) {
                    props.put("spring.datasource.password", URLDecoder.decode(parts[1], StandardCharsets.UTF_8));
                }
            }
        } catch (Exception ignored) {
        }
        return props;
    }
}
