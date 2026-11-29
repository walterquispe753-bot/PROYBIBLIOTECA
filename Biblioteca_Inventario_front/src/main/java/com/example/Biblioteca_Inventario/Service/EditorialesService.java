package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Editoriales;
import com.example.Biblioteca_Inventario.repository.EditorialesRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchEditorialesExistsException;
import com.example.Biblioteca_Inventario.exception.EditorialesAlreadyExistsException;

@Service
public class EditorialesService {

    private final EditorialesRepo repo;

    public EditorialesService(EditorialesRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODAS LAS EDITORIALES
    public List<Editoriales> listar() {
        return repo.findAll();
    }

    // BUSCAR EDITORIAL POR CODIGO
    public Editoriales obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchEditorialesExistsException(
                    "Editorial no encontrada: " + id
                )
            );
    }

    // REGISTRAR NUEVA EDITORIAL
    @Transactional
    public Editoriales guardar(Editoriales dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos de la editorial"
            );
        }

        validarNombre(dato.getNombre());

        String nombreTrimmed = dato.getNombre().trim();

        // VALIDAR QUE NO EXISTA UNA EDITORIAL CON EL MISMO NOMBRE
        boolean existeNombre = repo.findAll().stream()
            .anyMatch(e -> e.getNombre() != null && e.getNombre().trim().equalsIgnoreCase(nombreTrimmed));

        if (existeNombre) {
            throw new EditorialesAlreadyExistsException(
                "Ya existe una editorial registrada con el nombre: " + nombreTrimmed
            );
        }

        Integer id = repo.findAll()
            .stream()
            .map(Editoriales::getCode)
            .max(Integer::compareTo)
            .orElse(0) + 1;

        if (repo.existsById(id)) {
            throw new EditorialesAlreadyExistsException(
                "Editorial ya existe con el código: " + id
            );
        }

        dato.setCode(id);
        dato.setNombre(nombreTrimmed);
        dato.setEstado(1);

        return repo.save(dato);
    }

    // MODIFICAR EDITORIAL
    @Transactional
    public Editoriales actualizar(Integer id, Editoriales dato) {

        Editoriales existente = obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        validarNombre(dato.getNombre());

        String nombreTrimmed = dato.getNombre().trim();

        // VALIDAR QUE NO EXISTA OTRA EDITORIAL CON EL MISMO NOMBRE (Excluyendo el ID actual)
        boolean existeNombre = repo.findAll().stream()
            .anyMatch(e -> !e.getCode().equals(id) && 
                           e.getNombre() != null && 
                           e.getNombre().trim().equalsIgnoreCase(nombreTrimmed));

        if (existeNombre) {
            throw new EditorialesAlreadyExistsException(
                "Ya existe otra editorial registrada con el nombre: " + nombreTrimmed
            );
        }

        existente.setNombre(nombreTrimmed);

        return repo.save(existente);
    }

    // INHABILITAR EDITORIAL - ESTADO = 0
    @Transactional
    public void eliminar(Integer id) {
        Editoriales dato = obtener(id);
        dato.setEstado(0);
        repo.save(dato);
    }

    // HABILITAR EDITORIAL - ESTADO = 1
    @Transactional
    public Editoriales habilitar(Integer id) {
        Editoriales dato = obtener(id);
        dato.setEstado(1);
        return repo.save(dato);
    }

    // CAMBIAR ESTADO DE LA EDITORIAL
    @Transactional
    public Editoriales cambiarEstado(Integer id, Integer estado) {
        if (estado == null || (estado != 0 && estado != 1)) {
            throw new IllegalArgumentException(
                "Estado invalido"
            );
        }

        Editoriales dato = obtener(id);
        dato.setEstado(estado);
        return repo.save(dato);
    }

    // VALIDAR NOMBRE
    private void validarNombre(String nombre) {
        if (nombre == null || nombre.trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Debe ingresar el nombre de la editorial"
            );
        }

        if (nombre.trim().length() > 40) {
            throw new IllegalArgumentException(
                "El nombre no puede superar 40 caracteres"
            );
        }
    }
}