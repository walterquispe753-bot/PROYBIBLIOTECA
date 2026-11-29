package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Autores;
import com.example.Biblioteca_Inventario.repository.AutoresRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchAutoresExistsException;
import com.example.Biblioteca_Inventario.exception.AutoresAlreadyExistsException;

@Service
public class AutoresService {

    private final AutoresRepo repo;

    public AutoresService(AutoresRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS AUTORES
    public List<Autores> listar() {
        return repo.findAll();
    }

    // BUSCAR AUTOR POR CODIGO
    public Autores obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchAutoresExistsException(
                    "Autor no encontrado: " + id
                )
            );
    }

    // REGISTRAR NUEVO AUTOR
    @Transactional
    public Autores guardar(Autores dato) {

        validarDatos(dato);

        String nombreTrimmed = dato.getNombre().trim();
        String apTrimmed = limpiarTexto(dato.getAp());
        String amTrimmed = limpiarTexto(dato.getAm());

        // VALIDAR DUPLICADOS EN REGISTRO
        boolean existeAutor = repo.findAll().stream().anyMatch(a ->
            a.getNombre() != null && a.getNombre().trim().equalsIgnoreCase(nombreTrimmed) &&
            ((apTrimmed == null && (a.getAp() == null || a.getAp().trim().isEmpty())) || 
             (apTrimmed != null && a.getAp() != null && a.getAp().trim().equalsIgnoreCase(apTrimmed))) &&
            ((amTrimmed == null && (a.getAm() == null || a.getAm().trim().isEmpty())) || 
             (amTrimmed != null && a.getAm() != null && a.getAm().trim().equalsIgnoreCase(amTrimmed)))
        );

        if (existeAutor) {
            throw new AutoresAlreadyExistsException(
                "Ya existe un autor registrado con ese nombre y apellidos."
            );
        }

        Integer id = repo.findAll()
            .stream()
            .map(Autores::getCoda)
            .max(Integer::compareTo)
            .orElse(0) + 1;

        if (repo.existsById(id)) {
            throw new AutoresAlreadyExistsException(
                "Autor ya existe con el código: " + id
            );
        }

        dato.setCoda(id);
        dato.setNombre(nombreTrimmed);
        dato.setAp(apTrimmed);
        dato.setAm(amTrimmed);
        dato.setGenero(limpiarGenero(dato.getGenero()));
        dato.setEstado(1);

        return repo.save(dato);
    }

    // MODIFICAR DATOS DEL AUTOR
    @Transactional
    public Autores actualizar(Integer id, Autores dato) {

        Autores existente = obtener(id);

        validarDatos(dato);

        String nombreTrimmed = dato.getNombre().trim();
        String apTrimmed = limpiarTexto(dato.getAp());
        String amTrimmed = limpiarTexto(dato.getAm());

        // VALIDAR DUPLICADOS AL ACTUALIZAR (Excluyendo el ID actual)
        boolean existeAutor = repo.findAll().stream().anyMatch(a ->
            !a.getCoda().equals(id) &&
            a.getNombre() != null && a.getNombre().trim().equalsIgnoreCase(nombreTrimmed) &&
            ((apTrimmed == null && (a.getAp() == null || a.getAp().trim().isEmpty())) || 
             (apTrimmed != null && a.getAp() != null && a.getAp().trim().equalsIgnoreCase(apTrimmed))) &&
            ((amTrimmed == null && (a.getAm() == null || a.getAm().trim().isEmpty())) || 
             (amTrimmed != null && a.getAm() != null && a.getAm().trim().equalsIgnoreCase(amTrimmed)))
        );

        if (existeAutor) {
            throw new AutoresAlreadyExistsException(
                "Ya existe otro autor registrado con ese nombre y apellidos."
            );
        }

        existente.setNombre(nombreTrimmed);
        existente.setAp(apTrimmed);
        existente.setAm(amTrimmed);
        existente.setGenero(limpiarGenero(dato.getGenero()));

        return repo.save(existente);
    }

    // INHABILITAR AUTOR (ESTADO = 0)
    @Transactional
    public void eliminar(Integer id) {
        Autores dato = obtener(id);
        dato.setEstado(0);
        repo.save(dato);
    }

    // HABILITAR AUTOR (ESTADO = 1)
    @Transactional
    public Autores habilitar(Integer id) {
        Autores dato = obtener(id);
        dato.setEstado(1);
        return repo.save(dato);
    }

    // CAMBIAR ESTADO DEL AUTOR
    @Transactional
    public Autores cambiarEstado(Integer id, Integer estado) {
        if (estado == null || (estado != 0 && estado != 1)) {
            throw new IllegalArgumentException(
                "Estado invalido"
            );
        }

        Autores dato = obtener(id);
        dato.setEstado(estado);
        return repo.save(dato);
    }

    // VALIDAR DATOS
    private void validarDatos(Autores dato) {
        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del autor"
            );
        }

        if (dato.getNombre() == null ||
            dato.getNombre().trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Debe ingresar el nombre del autor"
            );
        }

        if (dato.getNombre().trim().length() > 60) {
            throw new IllegalArgumentException(
                "El nombre no puede superar 60 caracteres"
            );
        }

        if (dato.getAp() != null &&
            dato.getAp().trim().length() > 40) {
            throw new IllegalArgumentException(
                "El apellido paterno no puede superar 40 caracteres"
            );
        }

        if (dato.getAm() != null &&
            dato.getAm().trim().length() > 40) {
            throw new IllegalArgumentException(
                "El apellido materno no puede superar 40 caracteres"
            );
        }

        String genero = limpiarGenero(dato.getGenero());

        if (genero != null &&
            !genero.equals("M") &&
            !genero.equals("F")) {
            throw new IllegalArgumentException(
                "El genero debe ser M o F"
            );
        }
    }

    // LIMPIAR TEXTO
    private String limpiarTexto(String texto) {
        if (texto == null || texto.trim().isEmpty()) {
            return null;
        }
        return texto.trim();
    }

    // NORMALIZAR GENERO
    private String limpiarGenero(String genero) {
        if (genero == null || genero.trim().isEmpty()) {
            return null;
        }
        return genero.trim().toUpperCase();
    }
}