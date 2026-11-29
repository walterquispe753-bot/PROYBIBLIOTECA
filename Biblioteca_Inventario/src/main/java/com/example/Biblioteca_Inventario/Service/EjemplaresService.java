package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Ejemplares;
import com.example.Biblioteca_Inventario.repository.EjemplaresRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchEjemplaresExistsException;
import com.example.Biblioteca_Inventario.exception.EjemplaresAlreadyExistsException;

@Service
public class EjemplaresService {

    private final EjemplaresRepo repo;

    public EjemplaresService(EjemplaresRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS EJEMPLARES
    public List<Ejemplares> listar() {
        return repo.findAll();
    }

    // BUSCAR EJEMPLAR POR CODIGO DE INVENTARIO
    public Ejemplares obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchEjemplaresExistsException(
                    "Ejemplar no encontrado con código de inventario: " + id
                )
            );
    }

    // REGISTRAR NUEVO EJEMPLAR
    @Transactional
    public Ejemplares guardar(Ejemplares dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del ejemplar"
            );
        }

        Integer id = dato.getCodinv();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar el código de inventario (codinv)"
            );
        }

        if (repo.existsById(id)) {
            throw new EjemplaresAlreadyExistsException(
                "Ya existe un ejemplar registrado con el código de inventario: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR EJEMPLAR
    @Transactional
    public Ejemplares actualizar(Integer id, Ejemplares dato) {

        // Verifica que el registro exista antes de actualizar
        obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setCodinv(id);
        return repo.save(dato);
    }

    // ELIMINAR EJEMPLAR
    @Transactional
    public void eliminar(Integer id) {
        obtener(id); // Lanza NoSuchEjemplaresExistsException si no se encuentra
        repo.deleteById(id);
    }
}