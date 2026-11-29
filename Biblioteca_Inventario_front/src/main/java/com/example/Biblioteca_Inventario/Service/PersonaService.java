package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.example.Biblioteca_Inventario.exception.NoSuchPersonasExistsException;
import com.example.Biblioteca_Inventario.model.Personas;
import com.example.Biblioteca_Inventario.model.Telefonos;
import com.example.Biblioteca_Inventario.repository.PersonasRepo;
import com.example.Biblioteca_Inventario.repository.TelefonosRepo;

@Service
public class PersonaService {

    @Autowired
    private PersonasRepo personasRepo;
    
    @Autowired
    private TelefonosRepo telefonosRepo;
    
    @Autowired
    private FileStorageService fileStorageService; // <-- Servicio encargado de guardar la foto en disco
    
    public List<Personas> listaDePersonas() {
        return personasRepo.findAll();
    }

    public Personas save(Personas persona, MultipartFile foto) {
        if (foto != null && !foto.isEmpty()) {
            String nombreFoto = fileStorageService.guardarArchivo(foto);
            if (nombreFoto != null) {
                persona.setFoto(nombreFoto);
            }
        }
        return personasRepo.save(persona);
    }

    public void eliminarPersona(int codper) {
        if (!personasRepo.existsById(codper)) {
            throw new NoSuchPersonasExistsException("Persona no encontrada con el código: " + codper);
        }
        personasRepo.deleteById(codper);
    }

    public Personas actualizarPersonaCompleta(Integer codper, Personas personaActualizada, MultipartFile foto) {
        if (!personasRepo.existsById(codper)) {
            throw new NoSuchPersonasExistsException("Persona no encontrada con el código: " + codper);
        }
        personaActualizada.setCodper(codper);
        
        if (foto != null && !foto.isEmpty()) {
            String nombreFoto = fileStorageService.guardarArchivo(foto);
            if (nombreFoto != null) {
                personaActualizada.setFoto(nombreFoto);
            }
        }
        
        return personasRepo.save(personaActualizada);
    }

    @Transactional
    public Personas actualizarPersonaParcial(Integer codper, Personas datosNuevos, List<String> nuevosTelefonos, MultipartFile foto) {
        Personas personaExistente = personasRepo.findById(codper).orElseThrow(() -> 
            new NoSuchPersonasExistsException("Persona no encontrada con el código: " + codper)
        );

        if (datosNuevos.getNombre() != null) {
            personaExistente.setNombre(datosNuevos.getNombre());
        }
        if (datosNuevos.getAp() != null) {
            personaExistente.setAp(datosNuevos.getAp());
        }
        if (datosNuevos.getAm() != null) {
            personaExistente.setAm(datosNuevos.getAm());
        }
        if (datosNuevos.getGenero() != null) {
            personaExistente.setGenero(datosNuevos.getGenero());
        }
        if (datosNuevos.getEstado() != null) {
            personaExistente.setEstado(datosNuevos.getEstado());
        }
        if (datosNuevos.getTipoper() != null) {
            personaExistente.setTipoper(datosNuevos.getTipoper());
        }
        
        // Manejo de la foto si se adjunta un archivo nuevo
        if (foto != null && !foto.isEmpty()) {
            String nombreFoto = fileStorageService.guardarArchivo(foto);
            if (nombreFoto != null) {
                personaExistente.setFoto(nombreFoto);
            }
        } else if (datosNuevos.getFoto() != null) {
            personaExistente.setFoto(datosNuevos.getFoto());
        }

        Personas personaGuardada = personasRepo.save(personaExistente);

        // Actualización directa de los teléfonos usando la llave compuesta
        if (nuevosTelefonos != null) {
            telefonosRepo.deleteById_Codper(codper);

            for (String numero : nuevosTelefonos) {
                if (numero != null && !numero.trim().isEmpty()) {
                    Telefonos.TelefonosId id = new Telefonos.TelefonosId(codper, numero.trim());
                    Telefonos telefono = Telefonos.builder()
                            .id(id)
                            .persona(personaGuardada)
                            .build();
                    telefonosRepo.save(telefono);
                }
            }
        }

        return personaGuardada;
    }
}