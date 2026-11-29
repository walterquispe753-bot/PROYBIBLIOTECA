package com.example.Biblioteca_Inventario.Service;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    @Value("${file.upload-dir}")
    private String uploadDir;

    @Value("${file.textos-upload-dir:uploads/documents/}")
    private String textosUploadDir;

    public String guardarArchivo(MultipartFile archivo) {
        return guardarEnDirectorio(archivo, uploadDir, false);
    }

    public String guardarDocumentoTexto(MultipartFile archivo) {
        String destino = (textosUploadDir == null || textosUploadDir.trim().isEmpty())
                ? "uploads/documents/"
                : textosUploadDir.trim();
        return guardarEnDirectorio(archivo, destino, true);
    }

    private String guardarEnDirectorio(MultipartFile archivo, String directorioDestino, boolean nombreCorto) {
        try {
            if (archivo == null || archivo.isEmpty()) {
                return null;
            }

            String rutaBase = directorioDestino.endsWith("/") || directorioDestino.endsWith("\\")
                    ? directorioDestino
                    : directorioDestino + "/";

            // Asegurar que el directorio físico exista
            File directorio = new File(rutaBase);
            if (!directorio.exists()) {
                directorio.mkdirs();
            }

            // Obtener el nombre original y extraer su extensión (ej. .jpg, .png, .pdf)
            String nombreOriginal = archivo.getOriginalFilename();
            String extension = "";
            if (nombreOriginal != null && nombreOriginal.contains(".")) {
                extension = nombreOriginal.substring(nombreOriginal.lastIndexOf(".")).toLowerCase();
            }

            String nombreArchivo;
            if (nombreCorto) {
                // Nombre corto anti-duplicados: 6 chars UUID + "_" + 5 dígitos de tiempo + extensión
                String uuidBreve = UUID.randomUUID().toString().substring(0, 6);
                long sufijoTiempo = System.currentTimeMillis() % 100000;
                nombreArchivo = uuidBreve + "_" + sufijoTiempo + extension;
            } else {
                String uuidCorto = UUID.randomUUID().toString().substring(0, 8);
                nombreArchivo = uuidCorto + "_" + System.currentTimeMillis() + extension;
            }

            // Guardar el archivo físicamente en la carpeta configurada
            Path rutaCompleta = Paths.get(rutaBase, nombreArchivo);
            Files.write(rutaCompleta, archivo.getBytes());

            // Retornamos el nombre generado que se guardará en la base de datos
            return nombreArchivo;
        } catch (IOException e) {
            e.printStackTrace();
            return null;
        }
    }
}