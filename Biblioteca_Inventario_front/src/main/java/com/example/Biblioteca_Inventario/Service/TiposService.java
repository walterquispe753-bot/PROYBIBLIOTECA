package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Tipos;
import com.example.Biblioteca_Inventario.repository.TiposRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchTiposExistsException;
import com.example.Biblioteca_Inventario.exception.TiposAlreadyExistsException;

@Service
public class TiposService {

    private final TiposRepo repo;

    public TiposService(TiposRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS TIPOS
    public List<Tipos> listar() {
        return repo.findAll();
    }

    // BUSCAR TIPO POR CODIGO
    public Tipos obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchTiposExistsException(
                    "Tipo no encontrado: " + id
                )
            );
    }

    // REGISTRAR NUEVO TIPO
    @Transactional
    public Tipos guardar(Tipos dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del tipo"
            );
        }

        validarNombre(dato.getNombre());
        validarSw(dato.getSw());

        String nombreTrimmed = dato.getNombre().trim();

        // VALIDAR QUE NO EXISTA UN TIPO CON EL MISMO NOMBRE
        boolean existeNombre = repo.findAll().stream()
            .anyMatch(t -> t.getNombre() != null && t.getNombre().trim().equalsIgnoreCase(nombreTrimmed));

        if (existeNombre) {
            throw new TiposAlreadyExistsException(
                "Ya existe un tipo registrado con el nombre: " + nombreTrimmed
            );
        }

        Integer id = repo.findAll()
            .stream()
            .map(Tipos::getCodtipo)
            .max(Integer::compareTo)
            .orElse(0) + 1;

        if (repo.existsById(id)) {
            throw new TiposAlreadyExistsException(
                "Tipo ya existe con el código: " + id
            );
        }

        dato.setCodtipo(id);
        dato.setNombre(nombreTrimmed);
        dato.setEstado(1);

        return repo.save(dato);
    }

    // MODIFICAR NOMBRE Y SW
    @Transactional
    public Tipos actualizar(Integer id, Tipos dato) {

        Tipos existente = obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        validarNombre(dato.getNombre());
        validarSw(dato.getSw());

        String nombreTrimmed = dato.getNombre().trim();

        // VALIDAR QUE NO EXISTA OTRO TIPO CON EL MISMO NOMBRE (Excluyendo el ID actual)
        boolean existeNombre = repo.findAll().stream()
            .anyMatch(t -> !t.getCodtipo().equals(id) && 
                           t.getNombre() != null && 
                           t.getNombre().trim().equalsIgnoreCase(nombreTrimmed));

        if (existeNombre) {
            throw new TiposAlreadyExistsException(
                "Ya existe otro tipo registrado con el nombre: " + nombreTrimmed
            );
        }

        existente.setNombre(nombreTrimmed);
        existente.setSw(dato.getSw());

        return repo.save(existente);
    }

    // INHABILITAR TIPO (ESTADO = 0)
    @Transactional
    public void eliminar(Integer id) {
        Tipos dato = obtener(id);
        dato.setEstado(0);
        repo.save(dato);
    }

    // HABILITAR TIPO (ESTADO = 1)
    @Transactional
    public Tipos habilitar(Integer id) {
        Tipos dato = obtener(id);
        dato.setEstado(1);
        return repo.save(dato);
    }

    // CAMBIAR ESTADO
    @Transactional
    public Tipos cambiarEstado(Integer id, Integer estado) {
        if (estado == null || (estado != 0 && estado != 1)) {
            throw new IllegalArgumentException(
                "Estado invalido"
            );
        }

        Tipos dato = obtener(id);
        dato.setEstado(estado);
        return repo.save(dato);
    }

    // VALIDAR NOMBRE
    private void validarNombre(String nombre) {
        if (nombre == null || nombre.trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Debe ingresar el nombre del tipo"
            );
        }

        if (nombre.trim().length() > 40) {
            throw new IllegalArgumentException(
                "El nombre no puede superar 40 caracteres"
            );
        }
    }

    // VALIDAR SW
    private void validarSw(Integer sw) {
        if (sw == null || (sw != 0 && sw != 1)) {
            throw new IllegalArgumentException(
                "SW debe ser 0 o 1"
            );
        }
    }
}