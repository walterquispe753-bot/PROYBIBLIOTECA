package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "EDITORIALES")
public class Editoriales {
    @Id
    @Column(name = "CODE")
    private Integer code;

    @Column(name = "NOMBRE")
    private String nombre;

    @Column(name = "ESTADO")
    private Integer estado;

}
