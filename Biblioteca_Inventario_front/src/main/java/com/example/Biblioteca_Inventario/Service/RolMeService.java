package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Menus;
import com.example.Biblioteca_Inventario.model.RolMe;
import com.example.Biblioteca_Inventario.model.Roles;
import com.example.Biblioteca_Inventario.repository.MenusRepo;
import com.example.Biblioteca_Inventario.repository.RolMeRepo;
import com.example.Biblioteca_Inventario.repository.RolesRepo;

@Service
public class RolMeService {

    @Autowired
    private RolMeRepo rolmeRepo;

    @Autowired
    private RolesRepo rolesRepo;

    @Autowired
    private MenusRepo menusRepo;

    public List<RolMe> listaDeRolme() {
        return rolmeRepo.findAll();
    }

    public RolMe obtenerRolme(RolMe.RolmeId id) {
        if (id == null || id.getCodr() == null || id.getCodm() == null) {
            throw new IllegalArgumentException("Debe indicar el código del rol (codr) y del menú (codm).");
        }
        return rolmeRepo.findById(id).orElseThrow(() ->
            new RuntimeException("No se encontró la asignación rol-menú con codr=" + id.getCodr() + " y codm=" + id.getCodm() + ".")
        );
    }

    @Transactional
    public RolMe save(RolMe rolme) {
        if (rolme == null) {
            throw new IllegalArgumentException("Debe ingresar los datos de la asignación rol-menú.");
        }

        Integer codr = resolverCodr(rolme);
        Integer codm = resolverCodm(rolme);

        if (codr == null || codm == null) {
            throw new IllegalArgumentException("Debe indicar un rol (codr) y un menú (codm) válidos.");
        }

        Roles rol = rolesRepo.findById(codr).orElseThrow(() ->
            new RuntimeException("No se encontró el rol con el código: " + codr)
        );
        Menus menu = menusRepo.findById(codm).orElseThrow(() ->
            new RuntimeException("No se encontró el menú con el código: " + codm)
        );

        RolMe.RolmeId id = new RolMe.RolmeId(codr, codm);
        if (rolmeRepo.existsById(id)) {
            throw new IllegalStateException(
                "El menú \"" + menu.getNombre() + "\" ya está asignado al rol \"" + rol.getNombre() + "\"."
            );
        }

        rolme.setId(id);
        rolme.setRoles(rol);
        rolme.setMenus(menu);

        return rolmeRepo.save(rolme);
    }

    @Transactional
    public void eliminarRolme(RolMe.RolmeId id) {
        RolMe existente = obtenerRolme(id);
        rolmeRepo.delete(existente);
    }

    @Transactional
    public RolMe actualizarRolmeCompleto(RolMe.RolmeId id, RolMe rolmeActualizado) {
        obtenerRolme(id);

        if (rolmeActualizado == null) {
            throw new IllegalArgumentException("Debe ingresar los datos para actualizar la asignación rol-menú.");
        }

        Integer codr = resolverCodr(rolmeActualizado) != null ? resolverCodr(rolmeActualizado) : id.getCodr();
        Integer codm = resolverCodm(rolmeActualizado) != null ? resolverCodm(rolmeActualizado) : id.getCodm();

        Roles rol = rolesRepo.findById(codr).orElseThrow(() ->
            new RuntimeException("No se encontró el rol con el código: " + codr)
        );
        Menus menu = menusRepo.findById(codm).orElseThrow(() ->
            new RuntimeException("No se encontró el menú con el código: " + codm)
        );

        RolMe.RolmeId nuevoId = new RolMe.RolmeId(codr, codm);
        if (!Objects.equals(id, nuevoId) && rolmeRepo.existsById(nuevoId)) {
            throw new IllegalStateException(
                "No se puede actualizar: ya existe la asignación del rol " + codr + " con el menú " + codm + "."
            );
        }

        rolmeActualizado.setId(nuevoId);
        rolmeActualizado.setRoles(rol);
        rolmeActualizado.setMenus(menu);

        return rolmeRepo.save(rolmeActualizado);
    }

    @Transactional
    public RolMe actualizarRolmeParcial(RolMe.RolmeId id, RolMe datosNuevos) {
        RolMe rolmeExistente = obtenerRolme(id);

        if (datosNuevos == null) {
            throw new IllegalArgumentException("Debe ingresar los datos a modificar.");
        }

        Integer codr = resolverCodr(datosNuevos);
        Integer codm = resolverCodm(datosNuevos);

        if (codr != null || codm != null) {
            Integer finalCodr = codr != null ? codr : rolmeExistente.getRoles().getCodr();
            Integer finalCodm = codm != null ? codm : rolmeExistente.getMenus().getCodm();

            Roles rol = rolesRepo.findById(finalCodr).orElseThrow(() ->
                new RuntimeException("No se encontró el rol con el código: " + finalCodr)
            );
            Menus menu = menusRepo.findById(finalCodm).orElseThrow(() ->
                new RuntimeException("No se encontró el menú con el código: " + finalCodm)
            );

            RolMe.RolmeId nuevoId = new RolMe.RolmeId(finalCodr, finalCodm);
            if (!Objects.equals(id, nuevoId) && rolmeRepo.existsById(nuevoId)) {
                throw new IllegalStateException(
                    "No se puede modificar: ya existe la asignación del rol " + finalCodr + " con el menú " + finalCodm + "."
                );
            }

            rolmeExistente.setId(nuevoId);
            rolmeExistente.setRoles(rol);
            rolmeExistente.setMenus(menu);
        }

        return rolmeRepo.save(rolmeExistente);
    }

    private Integer resolverCodr(RolMe rolme) {
        if (rolme.getRoles() != null && rolme.getRoles().getCodr() != null) {
            return rolme.getRoles().getCodr();
        }
        if (rolme.getId() != null && rolme.getId().getCodr() != null) {
            return rolme.getId().getCodr();
        }
        return null;
    }

    private Integer resolverCodm(RolMe rolme) {
        if (rolme.getMenus() != null && rolme.getMenus().getCodm() != null) {
            return rolme.getMenus().getCodm();
        }
        if (rolme.getId() != null && rolme.getId().getCodm() != null) {
            return rolme.getId().getCodm();
        }
        return null;
    }
}