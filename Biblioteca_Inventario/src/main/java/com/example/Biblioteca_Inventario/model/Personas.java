package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import java.util.List;
import lombok.*;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "PERSONAS")
public class Personas {

    @Id
    @Column(name = "CODPER")
    private Integer codper;

    @Column(name = "NOMBRE", nullable = false, length = 60)
    private String nombre;

    @Column(name = "AP", length = 40)
    private String ap;

    @Column(name = "AM", length = 40)
    private String am;

    @Column(name = "GENERO", nullable = false, length = 1)
    private String genero;

    @Column(name = "ESTADO", nullable = false)
    private Integer estado;

    @Column(name = "TIPOPER", nullable = false, length = 1)
    private String tipoper;

    @Column(name = "FOTO", length = 40)
    private String foto;

    // Relación añadida para obtener los teléfonos de la persona
    @OneToMany(mappedBy = "persona", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Telefonos> telefonos;
}