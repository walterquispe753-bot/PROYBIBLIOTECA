package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "DPRESTAMO")
public class DPrestamo {
    @EmbeddedId
    private DPrestamoId id;
    @Column(name = "ESTADO")
    private Integer estado;

}
