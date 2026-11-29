package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Areas;
import com.example.Biblioteca_Inventario.repository.AreasRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchAreasExistsException;
import com.example.Biblioteca_Inventario.exception.AreasAlreadyExistsException;

@Service
public class AreasService {

    private final AreasRepo repo;

    public AreasService(AreasRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODAS LAS AREAS
    public List<Areas> listar() {
        return repo.findAll();
    }

    // BUSCAR AREA POR CODIGO
    public Areas obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchAreasExistsException(
                    "Area no encontrada: " + id
                )
            );
    }

    // REGISTRAR NUEVA AREA
    @Transactional
    public Areas guardar(Areas dato) {

        if (dato.getNombre() == null ||
            dato.getNombre().trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Debe ingresar el nombre del area"
            );
        }

        if (dato.getNombre().trim().length() > 40) {
            throw new IllegalArgumentException(
                "El nombre no debe superar 40 caracteres"
            );
        }

        String nombreTrimmed = dato.getNombre().trim();

        // VALIDAR QUE NO EXISTA UN AREA CON EL MISMO NOMBRE
        boolean existeNombre = repo.findAll().stream()
            .anyMatch(a -> a.getNombre() != null && a.getNombre().trim().equalsIgnoreCase(nombreTrimmed));

        if (existeNombre) {
            throw new AreasAlreadyExistsException(
                "Ya existe un área registrada con el nombre: " + nombreTrimmed
            );
        }

        Integer id = repo.findAll()
            .stream()
            .map(Areas::getCoda)
            .max(Integer::compareTo)
            .orElse(0) + 1;

        dato.setCoda(id);
        dato.setNombre(nombreTrimmed);
        dato.setEstado(1);

        if (repo.existsById(id)) {
            throw new AreasAlreadyExistsException(
                "Area ya existe con el código: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR AREA
    @Transactional
    public Areas actualizar(Integer id, Areas dato) {

        Areas existente = obtener(id);

        if (dato.getNombre() == null ||
            dato.getNombre().trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Debe ingresar el nombre del area"
            );
        }

        if (dato.getNombre().trim().length() > 40) {
            throw new IllegalArgumentException(
                "El nombre no debe superar 40 caracteres"
            );
        }

        existente.setNombre(dato.getNombre().trim());

        return repo.save(existente);
    }

    // ELIMINACION LOGICA
    @Transactional
    public void eliminar(Integer id) {
        Areas dato = obtener(id);
        dato.setEstado(0);
        repo.save(dato);
    }

    // HABILITAR AREA
    @Transactional
    public Areas habilitar(Integer id) {
        Areas dato = obtener(id);
        dato.setEstado(1);
        return repo.save(dato);
    }

    // CAMBIAR ESTADO
    @Transactional
    public Areas cambiarEstado(Integer id, Integer estado) {
        if (estado == null || (estado != 0 && estado != 1)) {
            throw new IllegalArgumentException(
                "Estado invalido"
            );
        }

        Areas dato = obtener(id);
        dato.setEstado(estado);
        return repo.save(dato);
    }
}