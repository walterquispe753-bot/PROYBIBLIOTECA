package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "ESCRIBEN")
public class Escriben {
    @EmbeddedId
    private EscribenId id;
}
