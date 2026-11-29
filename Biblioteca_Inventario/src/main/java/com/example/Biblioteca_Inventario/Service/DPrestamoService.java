package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.DPrestamo;
import com.example.Biblioteca_Inventario.model.DPrestamoId;
import com.example.Biblioteca_Inventario.repository.DPrestamoRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchDPrestamoExistsException;
import com.example.Biblioteca_Inventario.exception.DPrestamoAlreadyExistsException;

@Service
public class DPrestamoService {

    private final DPrestamoRepo repo;

    public DPrestamoService(DPrestamoRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS DETALLES DE PRÉSTAMO
    public List<DPrestamo> listar() {
        return repo.findAll();
    }

    // BUSCAR DETALLE DE PRÉSTAMO POR CLAVE COMPUESTA
    public DPrestamo obtener(DPrestamoId id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchDPrestamoExistsException(
                    "Detalle de préstamo no encontrado: " + id
                )
            );
    }

    // REGISTRAR NUEVO DETALLE DE PRÉSTAMO
    @Transactional
    public DPrestamo guardar(DPrestamo dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del detalle de préstamo"
            );
        }

        DPrestamoId id = dato.getId();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar la clave primaria (DPrestamoId)"
            );
        }

        if (repo.existsById(id)) {
            throw new DPrestamoAlreadyExistsException(
                "El detalle de préstamo ya existe con la clave: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR DETALLE DE PRÉSTAMO
    @Transactional
    public DPrestamo actualizar(DPrestamoId id, DPrestamo dato) {

        // Verifica que el registro exista antes de actualizar
        obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setId(id);
        return repo.save(dato);
    }

    // ELIMINAR DETALLE DE PRÉSTAMO
    @Transactional
    public void eliminar(DPrestamoId id) {
        obtener(id); // Lanza NoSuchDPrestamoExistsException si no se encuentra
        repo.deleteById(id);
    }
}