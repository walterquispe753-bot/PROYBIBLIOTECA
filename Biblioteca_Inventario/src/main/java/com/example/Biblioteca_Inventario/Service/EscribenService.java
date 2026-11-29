package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Escriben;
import com.example.Biblioteca_Inventario.model.EscribenId;
import com.example.Biblioteca_Inventario.repository.EscribenRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchEscribenExistsException;
import com.example.Biblioteca_Inventario.exception.EscribenAlreadyExistsException;

@Service
public class EscribenService {

    private final EscribenRepo repo;

    public EscribenService(EscribenRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS REGISTROS DE ESCRIBEN
    public List<Escriben> listar() {
        return repo.findAll();
    }

    // BUSCAR REGISTRO POR CLAVE COMPUESTA
    public Escriben obtener(EscribenId id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchEscribenExistsException(
                    "Registro de autoría (Escriben) no encontrado con clave: " + id
                )
            );
    }

    // REGISTRAR NUEVO VÍNCULO ESCRIBEN
    @Transactional
    public Escriben guardar(Escriben dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del registro"
            );
        }

        EscribenId id = dato.getId();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar la clave primaria compuesta (EscribenId)"
            );
        }

        if (repo.existsById(id)) {
            throw new EscribenAlreadyExistsException(
                "El registro de autoría (Escriben) ya existe con la clave: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR REGISTRO ESCRIBEN
    @Transactional
    public Escriben actualizar(EscribenId id, Escriben dato) {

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

    // ELIMINAR REGISTRO ESCRIBEN
    @Transactional
    public void eliminar(EscribenId id) {
        obtener(id); // Lanza NoSuchEscribenExistsException si no se encuentra
        repo.deleteById(id);
    }
}