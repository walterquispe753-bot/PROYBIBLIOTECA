package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "AUTORES")
public class Autores {
    @Id
    @Column(name = "CODA")
    private Integer coda;

    @Column(name = "NOMBRE")
    private String nombre;

    @Column(name = "AP")
    private String ap;

    @Column(name = "AM")
    private String am;

    @Column(name = "GENERO")
    private String genero;

    @Column(name = "ESTADO")
    private Integer estado;

}
