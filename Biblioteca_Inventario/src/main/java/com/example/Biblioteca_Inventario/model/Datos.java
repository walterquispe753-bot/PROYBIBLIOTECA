package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "DATOS")
public class Datos {

    @Id
    @Column(name = "CI")
    private Integer ci;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "CODPER", nullable = false)
    private Personas personas;
}