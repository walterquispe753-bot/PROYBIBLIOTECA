package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.example.Biblioteca_Inventario.model.Datos;
import com.example.Biblioteca_Inventario.repository.DatosRepo;

@Service
public class DatosService {

    @Autowired
    private DatosRepo datosRepo;

    public List<Datos> listaDeDatos() {
        return datosRepo.findAll();
    }

    public Datos save(Datos datos) {
        return datosRepo.save(datos);
    }

    public void eliminarDatos(int ci) {
        datosRepo.deleteById(ci);
    }

    public Datos actualizarDatosCompleto(Integer ci, Datos datosActualizados) {
        datosActualizados.setCi(ci);
        return datosRepo.save(datosActualizados);
    }

    public Datos actualizarDatosParcial(Integer ci, Datos datosNuevos) {
        Datos datosExistentes = datosRepo.findById(ci).orElseThrow(() -> 
            new RuntimeException("Datos no encontrados con el CI: " + ci)
        );

        if (datosNuevos.getPersonas() != null) {
            datosExistentes.setPersonas(datosNuevos.getPersonas());
        }

        return datosRepo.save(datosExistentes);
    }
}