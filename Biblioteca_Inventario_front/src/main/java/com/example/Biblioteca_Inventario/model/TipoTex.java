package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@Table(name = "TIPOTEX")
public class TipoTex {
    @EmbeddedId
    private TipoTexId id;
    @Column(name = "DOCUM")
    private String docum;

}
