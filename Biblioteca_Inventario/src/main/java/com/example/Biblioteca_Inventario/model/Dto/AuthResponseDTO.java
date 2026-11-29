package com.example.Biblioteca_Inventario.model.Dto;

import java.util.List;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class AuthResponseDTO {
    private String fecha;
    private String cedula;
    private String user;
    private String jwt;
    private String username;
    private String message;
    private boolean status;
    private List<String> roles; 
    private List<String> menus; 
    private List<String> telefonos; 
   //private String lugar;
}