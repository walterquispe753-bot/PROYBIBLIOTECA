package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.exception.NoSuchTextosExistsException;
import com.example.Biblioteca_Inventario.exception.TextosAlreadyExistsException;
import com.example.Biblioteca_Inventario.model.Textos;
import com.example.Biblioteca_Inventario.repository.TextosRepo;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Service
public class TextosService {

    private final TextosRepo repo;

    @PersistenceContext
    private EntityManager entityManager;

    public TextosService(TextosRepo repo) {
        this.repo = repo;
    }

    // LISTAR TODOS LOS TEXTOS
    public List<Textos> listar() {
        return repo.findAll();
    }

    // BUSCAR TEXTO POR CÓDIGO
    public Textos obtener(Integer id) {
        if (id == null) {
            throw new IllegalArgumentException("Debe indicar el código del texto");
        }
        return repo.findById(id)
            .orElseThrow(() ->
                new NoSuchTextosExistsException(
                    "Texto no encontrado con código: " + id
                )
            );
    }

    // REGISTRAR NUEVO TEXTO
    @Transactional
    public Textos guardar(Textos dato) {

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos del texto"
            );
        }

        Integer id = dato.getCodt();
        if (id == null) {
            id = repo.findAll().stream()
                .map(Textos::getCodt)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(0) + 1;
            dato.setCodt(id);
        }

        if (repo.existsById(id)) {
            throw new TextosAlreadyExistsException(
                "El texto ya existe con el código: " + id
            );
        }

        if (dato.getEstado() == null) {
            dato.setEstado(1);
        }

        return repo.save(dato);
    }

    // MODIFICAR TEXTO
    @Transactional
    public Textos actualizar(Integer id, Textos dato) {

        Textos existente = obtener(id);

        if (dato == null) {
            throw new IllegalArgumentException(
                "Debe ingresar los datos para actualizar"
            );
        }

        dato.setCodt(id);
        if (dato.getEstado() == null) {
            dato.setEstado(existente.getEstado() != null ? existente.getEstado() : 1);
        }

        return repo.save(dato);
    }

    // DAR DE BAJA TEXTO (CAMBIA ESTADO A 0 SI NO TIENE EJEMPLARES ACTIVOS)
    @Transactional
    public void eliminar(Integer id) {
        Textos texto = obtener(id); // Lanza NoSuchTextosExistsException si no se encuentra

        Long cantidadEjemplaresActivos = entityManager.createQuery(
                "SELECT COUNT(e) FROM Ejemplares e WHERE e.codt = :codt AND (e.estado IS NULL OR e.estado = 1)",
                Long.class
            )
            .setParameter("codt", id)
            .getSingleResult();

        if (cantidadEjemplaresActivos != null && cantidadEjemplaresActivos > 0) {
            throw new IllegalStateException(
                "No se puede eliminar el texto porque aún hay ejemplares disponibles."
            );
        }

        texto.setEstado(0);
        repo.save(texto);
    }
}