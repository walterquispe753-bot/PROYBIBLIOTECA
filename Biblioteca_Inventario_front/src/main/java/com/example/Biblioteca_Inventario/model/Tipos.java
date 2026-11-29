package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "TIPOS")
public class Tipos {
    @Id
    @Column(name = "CODTIPO")
    private Integer codtipo;

    @Column(name = "NOMBRE")
    private String nombre;

    @Column(name = "ESTADO")
    private Integer estado;

    @Column(name = "SW", nullable = false)
    private Integer sw;

}
