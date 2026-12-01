package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Ejemplares;
import com.example.Biblioteca_Inventario.model.Textos;
import com.example.Biblioteca_Inventario.repository.EjemplaresRepo;
import com.example.Biblioteca_Inventario.repository.TextosRepo;
import com.example.Biblioteca_Inventario.exception.NoSuchEjemplaresExistsException;
import com.example.Biblioteca_Inventario.exception.EjemplaresAlreadyExistsException;

@Service
public class EjemplaresService {

    private final EjemplaresRepo repo;
    private final TextosRepo textosRepo;

    public EjemplaresService(EjemplaresRepo repo, TextosRepo textosRepo) {
        this.repo = repo;
        this.textosRepo = textosRepo;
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

        Ejemplares existente = obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setCodinv(id);
        Ejemplares actualizado = repo.save(dato);

        if (Integer.valueOf(0).equals(existente.getEstado())
            && Integer.valueOf(1).equals(dato.getEstado())
            && dato.getCodt() != null) {
            textosRepo.findById(dato.getCodt()).ifPresent(texto -> {
                texto.setEstado(1);
                textosRepo.save(texto);
            });
        }

        return actualizado;
    }

    // ELIMINAR EJEMPLAR
    @Transactional
    public void eliminar(Integer id) {
        obtener(id); // Lanza NoSuchEjemplaresExistsException si no se encuentra
        repo.deleteById(id);
    }
}