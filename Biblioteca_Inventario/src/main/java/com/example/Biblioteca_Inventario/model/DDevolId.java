package com.example.Biblioteca_Inventario.model;

import java.io.Serializable;
import jakarta.persistence.*;
import lombok.*;

@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @EqualsAndHashCode
public class DDevolId implements Serializable {
    private static final long serialVersionUID = 1L;
    @Column(name = "CODDEV")
    private Integer coddev;
    @Column(name = "CODINV")
    private Integer codinv;
}
