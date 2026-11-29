package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.MePro;
import com.example.Biblioteca_Inventario.model.Menus;
import com.example.Biblioteca_Inventario.model.Procesos;
import com.example.Biblioteca_Inventario.repository.MeProRepo;
import com.example.Biblioteca_Inventario.repository.MenusRepo;
import com.example.Biblioteca_Inventario.repository.ProcesosRepo;

@Service
public class MeProService {

    @Autowired
    private MeProRepo meproRepo;

    @Autowired
    private MenusRepo menusRepo;

    @Autowired
    private ProcesosRepo procesosRepo;

    public List<MePro> listaDeMepro() {
        return meproRepo.findAll();
    }

    public MePro obtenerMepro(MePro.MeproId id) {
        if (id == null || id.getCodm() == null || id.getCodp() == null) {
            throw new IllegalArgumentException("Debe indicar el código del menú (codm) y del proceso (codp).");
        }
        return meproRepo.findById(id).orElseThrow(() ->
            new RuntimeException("No se encontró la asignación menú-proceso con codm=" + id.getCodm() + " y codp=" + id.getCodp() + ".")
        );
    }

    @Transactional
    public MePro save(MePro mepro) {
        if (mepro == null) {
            throw new IllegalArgumentException("Debe ingresar los datos de la asignación menú-proceso.");
        }

        Integer codm = resolverCodm(mepro);
        Integer codp = resolverCodp(mepro);

        if (codm == null || codp == null) {
            throw new IllegalArgumentException("Debe indicar un menú (codm) y un proceso (codp) válidos.");
        }

        Menus menu = menusRepo.findById(codm).orElseThrow(() ->
            new RuntimeException("No se encontró el menú con el código: " + codm)
        );
        Procesos proceso = procesosRepo.findById(codp).orElseThrow(() ->
            new RuntimeException("No se encontró el proceso con el código: " + codp)
        );

        MePro.MeproId id = new MePro.MeproId(codm, codp);
        if (meproRepo.existsById(id)) {
            throw new IllegalStateException(
                "El proceso \"" + proceso.getNombre() + "\" ya está asignado al menú \"" + menu.getNombre() + "\"."
            );
        }

        mepro.setId(id);
        mepro.setMenus(menu);
        mepro.setProcesos(proceso);

        return meproRepo.save(mepro);
    }

    @Transactional
    public void eliminarMepro(MePro.MeproId id) {
        MePro existente = obtenerMepro(id);
        meproRepo.delete(existente);
    }

    @Transactional
    public MePro actualizarMeproCompleto(MePro.MeproId id, MePro meproActualizado) {
        MePro existente = obtenerMepro(id);

        if (meproActualizado == null) {
            throw new IllegalArgumentException("Debe ingresar los datos para actualizar la asignación menú-proceso.");
        }

        Integer codm = resolverCodm(meproActualizado) != null ? resolverCodm(meproActualizado) : id.getCodm();
        Integer codp = resolverCodp(meproActualizado) != null ? resolverCodp(meproActualizado) : id.getCodp();

        Menus menu = menusRepo.findById(codm).orElseThrow(() ->
            new RuntimeException("No se encontró el menú con el código: " + codm)
        );
        Procesos proceso = procesosRepo.findById(codp).orElseThrow(() ->
            new RuntimeException("No se encontró el proceso con el código: " + codp)
        );

        MePro.MeproId nuevoId = new MePro.MeproId(codm, codp);
        if (!Objects.equals(id, nuevoId) && meproRepo.existsById(nuevoId)) {
            throw new IllegalStateException(
                "No se puede actualizar: ya existe la asignación del menú " + codm + " con el proceso " + codp + "."
            );
        }

        existente.setId(nuevoId);
        existente.setMenus(menu);
        existente.setProcesos(proceso);

        return meproRepo.save(existente);
    }

    @Transactional
    public MePro actualizarMeproParcial(MePro.MeproId id, MePro datosNuevos) {
        MePro meproExistente = obtenerMepro(id);

        if (datosNuevos == null) {
            throw new IllegalArgumentException("Debe ingresar los datos a modificar.");
        }

        Integer codm = resolverCodm(datosNuevos);
        Integer codp = resolverCodp(datosNuevos);

        if (codm != null || codp != null) {
            Integer finalCodm = codm != null ? codm : meproExistente.getMenus().getCodm();
            Integer finalCodp = codp != null ? codp : meproExistente.getProcesos().getCodp();

            Menus menu = menusRepo.findById(finalCodm).orElseThrow(() ->
                new RuntimeException("No se encontró el menú con el código: " + finalCodm)
            );
            Procesos proceso = procesosRepo.findById(finalCodp).orElseThrow(() ->
                new RuntimeException("No se encontró el proceso con el código: " + finalCodp)
            );

            MePro.MeproId nuevoId = new MePro.MeproId(finalCodm, finalCodp);
            if (!Objects.equals(id, nuevoId) && meproRepo.existsById(nuevoId)) {
                throw new IllegalStateException(
                    "No se puede modificar: ya existe la asignación del menú " + finalCodm + " con el proceso " + finalCodp + "."
                );
            }

            meproExistente.setId(nuevoId);
            meproExistente.setMenus(menu);
            meproExistente.setProcesos(proceso);
        }

        return meproRepo.save(meproExistente);
    }

    private Integer resolverCodm(MePro mepro) {
        if (mepro.getMenus() != null && mepro.getMenus().getCodm() != null) {
            return mepro.getMenus().getCodm();
        }
        if (mepro.getId() != null && mepro.getId().getCodm() != null) {
            return mepro.getId().getCodm();
        }
        return null;
    }

    private Integer resolverCodp(MePro mepro) {
        if (mepro.getProcesos() != null && mepro.getProcesos().getCodp() != null) {
            return mepro.getProcesos().getCodp();
        }
        if (mepro.getId() != null && mepro.getId().getCodp() != null) {
            return mepro.getId().getCodp();
        }
        return null;
    }
}