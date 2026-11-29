package com.example.Biblioteca_Inventario.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String rutaLimpia = uploadDir.trim().replace("\\", "/").replaceAll("/+$", "");

        // Si file.upload-dir apunta a "uploads/personas" o "uploads/personas/", subimos un nivel a "uploads"
        if (rutaLimpia.endsWith("/personas")) {
            rutaLimpia = rutaLimpia.substring(0, rutaLimpia.length() - "/personas".length());
        }

        String basePath = rutaLimpia.startsWith("/") || rutaLimpia.contains(":")
                ? rutaLimpia
                : System.getProperty("user.dir").replace("\\", "/") + "/" + rutaLimpia;

        String location = "file:" + basePath + "/";

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location);
    }
}