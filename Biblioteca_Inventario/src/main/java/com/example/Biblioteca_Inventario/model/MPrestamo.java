package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "MPRESTAMO")
public class MPrestamo {
    @Id
    @Column(name = "CODIP")
    private Integer codip;

    @Column(name = "FECHA")
    private LocalDate fecha;

    @Column(name = "FINI")
    private LocalDate fini;

    @Column(name = "FFIN")
    private LocalDate ffin;

    @Column(name = "TIPOPRES")
    private Integer tipopres;

    @Column(name = "ESTADO")
    private Integer estado;

    @Column(name = "CI")
    private Integer ci;

    @Column(name = "LOGIN")
    private String login;

}
