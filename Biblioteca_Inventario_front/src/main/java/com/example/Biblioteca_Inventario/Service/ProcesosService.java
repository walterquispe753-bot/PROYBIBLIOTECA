package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.example.Biblioteca_Inventario.model.Procesos;
import com.example.Biblioteca_Inventario.repository.ProcesosRepo;

@Service
public class ProcesosService {

    @Autowired
    private ProcesosRepo procesosRepo;

    public List<Procesos> listaDeProcesos() {
        return procesosRepo.findAll();
    }

    public Procesos save(Procesos proceso) {
        return procesosRepo.save(proceso);
    }

    public void eliminarProceso(int codp) {
        procesosRepo.deleteById(codp);
    }

    public Procesos actualizarProcesoCompleto(Integer codp, Procesos procesoActualizado) {
        procesoActualizado.setCodp(codp);
        return procesosRepo.save(procesoActualizado);
    }

    public Procesos actualizarProcesoParcial(Integer codp, Procesos datosNuevos) {
        Procesos procesoExistente = procesosRepo.findById(codp).orElseThrow(() -> 
            new RuntimeException("Proceso no encontrado con el código: " + codp)
        );

        if (datosNuevos.getNombre() != null) {
            procesoExistente.setNombre(datosNuevos.getNombre());
        }
        if (datosNuevos.getEnlace() != null) {
            procesoExistente.setEnlace(datosNuevos.getEnlace());
        }
        if (datosNuevos.getEstado() != null) {
            procesoExistente.setEstado(datosNuevos.getEstado());
        }

        return procesosRepo.save(procesoExistente);
    }
}