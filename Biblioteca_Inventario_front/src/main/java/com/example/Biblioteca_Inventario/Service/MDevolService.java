package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.MDevol;
import com.example.Biblioteca_Inventario.repository.MDevolRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchMDevolExistsException;
import com.example.Biblioteca_Inventario.exception.MDevolAlreadyExistsException;

@Service
public class MDevolService {

    private final MDevolRepo repo;

    public MDevolService(MDevolRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODAS LAS MAESTRAS DE DEVOLUCIÓN
    public List<MDevol> listar() {
        return repo.findAll();
    }

    // BUSCAR MAESTRA DE DEVOLUCIÓN POR CÓDIGO
    public MDevol obtener(Integer id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchMDevolExistsException(
                    "Maestra de devolución (MDevol) no encontrada con código: " + id
                )
            );
    }

    // REGISTRAR NUEVA MAESTRA DE DEVOLUCIÓN
    @Transactional
    public MDevol guardar(MDevol dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos de la maestra de devolución"
            );
        }

        Integer id = dato.getCoddev();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar el código de devolución (coddev)"
            );
        }

        if (repo.existsById(id)) {
            throw new MDevolAlreadyExistsException(
                "La maestra de devolución ya existe con el código: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR MAESTRA DE DEVOLUCIÓN
    @Transactional
    public MDevol actualizar(Integer id, MDevol dato) {

        // Verifica que el registro exista antes de actualizar
        obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setCoddev(id);
        return repo.save(dato);
    }

    // ELIMINAR MAESTRA DE DEVOLUCIÓN
    @Transactional
    public void eliminar(Integer id) {
        obtener(id); // Lanza NoSuchMDevolExistsException si no se encuentra
        repo.deleteById(id);
    }
}