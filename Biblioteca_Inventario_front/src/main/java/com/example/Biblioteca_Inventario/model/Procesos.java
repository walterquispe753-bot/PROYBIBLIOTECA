package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "PROCESOS")
public class Procesos {

    @Id
    @Column(name = "CODP")
    private Integer codp;

    @Column(name = "NOMBRE", nullable = false, length = 40)
    private String nombre;

    @Column(name = "ENLACE", nullable = false, length = 60)
    private String enlace;

    @Column(name = "ESTADO", nullable = false)
    private Integer estado;
}