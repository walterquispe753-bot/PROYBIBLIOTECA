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

    // LISTAR TODAS LAS MAESTRAS DE PRÉSTAMO
    public List<MPrestamo> listar() {
        return repo.findAll();
    }

    // BUSCAR MAESTRA DE PRÉSTAMO POR CÓDIGO
    public MPrestamo obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchMPrestamoExistsException(
                    "Maestra de préstamo (MPrestamo) no encontrada con código: " + id
                )
            );
    }

    // REGISTRAR NUEVA MAESTRA DE PRÉSTAMO
    @Transactional
    public MPrestamo guardar(MPrestamo dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos de la maestra de préstamo"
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
                "La maestra de préstamo ya existe con el código: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR MAESTRA DE PRÉSTAMO
    @Transactional
    public MPrestamo actualizar(Integer id, MPrestamo dato) {

        // Verifica que el registro exista antes de actualizar
        obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setCodip(id);
        return repo.save(dato);
    }

    // ELIMINAR MAESTRA DE PRÉSTAMO
    @Transactional
    public void eliminar(Integer id) {
        obtener(id); // Lanza NoSuchMPrestamoExistsException si no se encuentra
        repo.deleteById(id);
    }
}