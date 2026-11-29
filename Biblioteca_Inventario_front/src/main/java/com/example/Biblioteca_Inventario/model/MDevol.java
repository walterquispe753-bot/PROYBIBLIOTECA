package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "MDEVOL")
public class MDevol {
    @Id
    @Column(name = "CODDEV")
    private Integer coddev;

    @Column(name = "FECHA")
    private LocalDate fecha;

    @Column(name = "ESTADO")
    private Integer estado;

    @Column(name = "LOGIN")
    private String login;

    @Column(name = "CODIP")
    private Integer codip;

}
