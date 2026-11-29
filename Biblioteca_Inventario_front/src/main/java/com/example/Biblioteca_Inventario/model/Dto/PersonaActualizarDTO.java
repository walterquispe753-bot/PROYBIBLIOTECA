package com.example.Biblioteca_Inventario.model.Dto;

import com.example.Biblioteca_Inventario.model.Personas;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PersonaActualizarDTO {
    private Personas persona;
    private List<String> telefonos;
}