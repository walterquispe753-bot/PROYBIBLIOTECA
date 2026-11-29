package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "TEXTOS")
public class Textos {
    @Id
    @Column(name = "CODT")
    private Integer codt;

    @Column(name = "TITULO")
    private String titulo;

    @Column(name = "RESUMEN")
    private String resumen;

    @Column(name = "ISBN")
    private String isbn;

    @Column(name = "EDICION")
    private Integer edicion;

    @Column(name = "FECHAPUB")
    private LocalDate fechapub;

    @Column(name = "CODA")
    private Integer coda;

    @Column(name = "CODE")
    private Integer code;

    @Builder.Default
    @Column(name = "ESTADO", nullable = false)
    private Integer estado = 1;
}