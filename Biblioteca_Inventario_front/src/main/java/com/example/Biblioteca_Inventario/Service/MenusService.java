package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Menus;
import com.example.Biblioteca_Inventario.repository.MenusRepo;

@Service
public class MenusService {

    @Autowired
    private MenusRepo menusRepo;

    public List<Menus> listaDeMenus() {
        return menusRepo.findAll();
    }

    public Menus obtenerMenu(Integer codm) {
        if (codm == null) {
            throw new IllegalArgumentException("Debe indicar el código del menú.");
        }
        return menusRepo.findById(codm).orElseThrow(() ->
            new RuntimeException("No se encontró el menú con el código: " + codm)
        );
    }

    @Transactional
    public Menus save(Menus menu) {
        if (menu == null) {
            throw new IllegalArgumentException("Debe ingresar los datos del menú.");
        }

        String nombreNormalizado = normalizarNombre(menu.getNombre());
        if (nombreNormalizado.isEmpty()) {
            throw new IllegalArgumentException("Debe ingresar el nombre del menú.");
        }

        boolean duplicado = menusRepo.findAll().stream()
            .anyMatch(m -> normalizarNombre(m.getNombre()).equals(nombreNormalizado));
        if (duplicado) {
            throw new IllegalStateException(
                "Ya existe un menú registrado con el nombre: " + menu.getNombre().trim()
            );
        }

        Integer id = menu.getCodm();
        if (id == null) {
            id = menusRepo.findAll().stream()
                .map(Menus::getCodm)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(0) + 1;
            menu.setCodm(id);
        } else if (menusRepo.existsById(id)) {
            throw new IllegalStateException(
                "Ya existe un menú con el código: " + id
            );
        }

        menu.setNombre(menu.getNombre().trim());
        if (menu.getEstado() == null) {
            menu.setEstado(1);
        }

        return menusRepo.save(menu);
    }

    @Transactional
    public void eliminarMenu(int codm) {
        Menus existente = obtenerMenu(codm);
        menusRepo.deleteById(existente.getCodm());
    }

    @Transactional
    public Menus actualizarMenuCompleto(Integer codm, Menus menuActualizado) {
        Menus existente = obtenerMenu(codm);

        if (menuActualizado == null) {
            throw new IllegalArgumentException("Debe ingresar los datos para actualizar el menú.");
        }

        String nombreNormalizado = normalizarNombre(menuActualizado.getNombre());
        if (nombreNormalizado.isEmpty()) {
            throw new IllegalArgumentException("Debe ingresar el nombre del menú.");
        }

        boolean duplicado = menusRepo.findAll().stream()
            .anyMatch(m -> !Objects.equals(m.getCodm(), codm)
                && normalizarNombre(m.getNombre()).equals(nombreNormalizado));
        if (duplicado) {
            throw new IllegalStateException(
                "No se puede actualizar: ya existe otro menú con el nombre: " + menuActualizado.getNombre().trim()
            );
        }

        menuActualizado.setCodm(codm);
        menuActualizado.setNombre(menuActualizado.getNombre().trim());
        if (menuActualizado.getEstado() == null) {
            menuActualizado.setEstado(existente.getEstado() != null ? existente.getEstado() : 1);
        }

        return menusRepo.save(menuActualizado);
    }

    @Transactional
    public Menus actualizarMenuParcial(Integer codm, Menus datosNuevos) {
        Menus menuExistente = obtenerMenu(codm);

        if (datosNuevos == null) {
            throw new IllegalArgumentException("Debe ingresar los datos a modificar.");
        }

        if (datosNuevos.getNombre() != null) {
            String nombreNormalizado = normalizarNombre(datosNuevos.getNombre());
            if (nombreNormalizado.isEmpty()) {
                throw new IllegalArgumentException("El nombre del menú no puede quedar vacío.");
            }

            boolean duplicado = menusRepo.findAll().stream()
                .anyMatch(m -> !Objects.equals(m.getCodm(), codm)
                    && normalizarNombre(m.getNombre()).equals(nombreNormalizado));
            if (duplicado) {
                throw new IllegalStateException(
                    "No se puede modificar: ya existe otro menú con el nombre: " + datosNuevos.getNombre().trim()
                );
            }

            menuExistente.setNombre(datosNuevos.getNombre().trim());
        }

        if (datosNuevos.getEstado() != null) {
            menuExistente.setEstado(datosNuevos.getEstado());
        }

        return menusRepo.save(menuExistente);
    }

    private String normalizarNombre(String nombre) {
        if (nombre == null) {
            return "";
        }
        return nombre.trim().replaceAll("\\s+", " ").toLowerCase();
    }
}