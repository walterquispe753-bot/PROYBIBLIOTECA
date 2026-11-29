package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.Biblioteca_Inventario.model.Telefonos;
import com.example.Biblioteca_Inventario.repository.TelefonosRepo;

@Service
public class TelefonosService {

    @Autowired
    private TelefonosRepo telefonosRepo;

    public List<Telefonos> listaDeTelefonos() {
        return telefonosRepo.findAll();
    }

    public Telefonos save(Telefonos telefono) {
        return telefonosRepo.save(telefono);
    }

    public void eliminarTelefono(Integer codper, String numero) {
        Telefonos.TelefonosId id = new Telefonos.TelefonosId(codper, numero);
        telefonosRepo.deleteById(id);
    }

    public Telefonos actualizarTelefono(Integer codper, String numero, Telefonos telefonoActualizado) {
        Telefonos.TelefonosId id = new Telefonos.TelefonosId(codper, numero);
        
        if (!telefonosRepo.existsById(id)) {
            throw new RuntimeException("Teléfono no encontrado para la persona con código: " + codper);
        }
        
        return telefonosRepo.save(telefonoActualizado);
    }
}