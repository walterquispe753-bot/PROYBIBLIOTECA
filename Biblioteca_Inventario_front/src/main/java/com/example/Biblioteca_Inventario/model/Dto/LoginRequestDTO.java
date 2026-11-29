package com.example.Biblioteca_Inventario.model.Dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginRequestDTO {

    @NotBlank(message = "El login es obligatorio.")
    private String login;

    @NotBlank(message = "La contraseña es obligatoria.")
    private String passwd;
}