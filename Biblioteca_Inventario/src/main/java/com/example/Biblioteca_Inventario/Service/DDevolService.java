package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.DDevol;
import com.example.Biblioteca_Inventario.model.DDevolId;
import com.example.Biblioteca_Inventario.repository.DDevolRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchDDevolExistsException;
import com.example.Biblioteca_Inventario.exception.DDevolAlreadyExistsException;

@Service
public class DDevolService {

    private final DDevolRepo repo;

    public DDevolService(DDevolRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS DETALLES DE DEVOLUCIÓN
    public List<DDevol> listar() {
        return repo.findAll();
    }

    // BUSCAR DETALLE DE DEVOLUCIÓN POR CLAVE COMPUESTA
    public DDevol obtener(DDevolId id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchDDevolExistsException(
                    "Detalle de devolución no encontrado: " + id
                )
            );
    }

    // REGISTRAR NUEVO DETALLE DE DEVOLUCIÓN
    @Transactional
    public DDevol guardar(DDevol dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del detalle de devolución"
            );
        }

        DDevolId id = dato.getId();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar la clave primaria (DDevolId)"
            );
        }

        if (repo.existsById(id)) {
            throw new DDevolAlreadyExistsException(
                "El detalle de devolución ya existe con la clave: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR DETALLE DE DEVOLUCIÓN
    @Transactional
    public DDevol actualizar(DDevolId id, DDevol dato) {

        // Valida que el registro exista antes de actualizar
        obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setId(id);
        return repo.save(dato);
    }

    // ELIMINAR DETALLE DE DEVOLUCIÓN FÍSICAMENTE (O lógicamente si tu modelo lo soporta)
    @Transactional
    public void eliminar(DDevolId id) {
        obtener(id); // Lanza NoSuchDDevolExistsException si no existe
        repo.deleteById(id);
    }
}