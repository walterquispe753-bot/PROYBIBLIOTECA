package com.example.Biblioteca_Inventario.model.Dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterRequestDTO {

    @NotBlank(message = "El login es obligatorio.")
    private String login;

    @NotBlank(message = "La contraseña es obligatoria.")
    private String passwd;

    @NotNull(message = "El estado es obligatorio.")
    private Integer estado;

    @NotNull(message = "El código de persona es obligatorio.")
    private Integer codper;
}