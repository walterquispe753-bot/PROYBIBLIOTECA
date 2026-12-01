package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.MPrestamo;
import com.example.Biblioteca_Inventario.repository.MPrestamoRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchMPrestamoExistsException;
import com.example.Biblioteca_Inventario.exception.MPrestamoAlreadyExistsException;

@Service
public class MPrestamoService {

    private final MPrestamoRepo repo;

    public MPrestamoService(MPrestamoRepo repo) {
        this.repo = repo;
    }

    // Listar todos los registros de préstamo
    public List<MPrestamo> listar() {
        return repo.findAll();
    }

    // Buscar un préstamo por su código
    public MPrestamo obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchMPrestamoExistsException(
                    "Muestra de préstamo (MPrestamo) no encontrada con código: " + id
                )
            );
    }

    // Registrar un nuevo préstamo
    @Transactional
    public MPrestamo guardar(MPrestamo dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del préstamo"
            );
        }

        Integer id = dato.getCodip();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar el código de préstamo (codip)"
            );
        }

        if (repo.existsById(id)) {
            throw new MPrestamoAlreadyExistsException(
                "El préstamo ya existe con el código: " + id
            );
        }

        return repo.save(dato);
    }

    // Actualizar los datos de un préstamo existente
    @Transactional
    public MPrestamo actualizar(Integer id, MPrestamo dato) {

        // Valida que el registro exista antes de modificarlo
        obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

       

        dato.setCodip(id);
        return repo.save(dato);
    }

    // Eliminar un préstamo por su código
    @Transactional
    public void eliminar(Integer id) {
        obtener(id); // Lanza NoSuchMPrestamoExistsException si no existe el registro
        repo.deleteById(id);
    }
}