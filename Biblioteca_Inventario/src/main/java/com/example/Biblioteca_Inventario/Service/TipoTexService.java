package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.TipoTex;
import com.example.Biblioteca_Inventario.model.TipoTexId;
import com.example.Biblioteca_Inventario.repository.TipoTexRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchTipoTexExistsException;
import com.example.Biblioteca_Inventario.exception.TipoTexAlreadyExistsException;

@Service
public class TipoTexService {

    private final TipoTexRepo repo;

    public TipoTexService(TipoTexRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS REGISTROS DE TIPO-TEXTO
    public List<TipoTex> listar() {
        return repo.findAll();
    }

    // BUSCAR REGISTRO POR CLAVE COMPUESTA
    public TipoTex obtener(TipoTexId id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchTipoTexExistsException(
                    "TipoTex no encontrado con clave: " + id
                )
            );
    }

    // REGISTRAR NUEVO VÍNCULO TIPO-TEXTO
    @Transactional
    public TipoTex guardar(TipoTex dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del registro TipoTex"
            );
        }

        TipoTexId id = dato.getId();
        if (id == null) {
            throw new IllegalArgumentException(
                "Debe indicar la clave primaria compuesta (TipoTexId)"
            );
        }

        if (repo.existsById(id)) {
            throw new TipoTexAlreadyExistsException(
                "El registro TipoTex ya existe con la clave: " + id
            );
        }

        return repo.save(dato);
    }

    // MODIFICAR REGISTRO TIPO-TEXTO
    @Transactional
    public TipoTex actualizar(TipoTexId id, TipoTex dato) {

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

    // ELIMINAR REGISTRO TIPO-TEXTO
    @Transactional
    public void eliminar(TipoTexId id) {
        obtener(id); // Lanza NoSuchTipoTexExistsException si no se encuentra
        repo.deleteById(id);
    }
}