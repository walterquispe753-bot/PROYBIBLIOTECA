package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "ROLES")
public class Roles {

    @Id
    @Column(name = "CODR")
    private Integer codr;

    @Column(name = "NOMBRE", nullable = false, length = 40)
    private String nombre;

    @Column(name = "ESTADO", nullable = false)
    private Integer estado;

    // Relación con Menus mediante la tabla intermedia ROLME
    @ManyToMany
    @JoinTable(
        name = "ROLME",
        joinColumns = @JoinColumn(name = "CODR"),
        inverseJoinColumns = @JoinColumn(name = "CODM")
    )
    private List<Menus> menus;
}