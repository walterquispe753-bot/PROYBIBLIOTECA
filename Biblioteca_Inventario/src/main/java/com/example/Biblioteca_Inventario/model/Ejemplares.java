package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "EJEMPLARES")
public class Ejemplares {
    @Id
    @Column(name = "CODINV")
    private Integer codinv;

    @Column(name = "DISPONIBLE", nullable = false)
    private Integer disponible;

    @Column(name = "ESTADO")
    private Integer estado;

    @Column(name = "CODT")
    private Integer codt;

    @Column(name = "PER_RESP")
    private String perResp;

    @Column(name = "PER_ANULA")
    private String perAnula;

}
