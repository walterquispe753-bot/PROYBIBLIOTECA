package com.example.Biblioteca_Inventario.model;

import java.io.Serializable;
import jakarta.persistence.*;
import lombok.*;

@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @EqualsAndHashCode
public class EscribenId implements Serializable {
    private static final long serialVersionUID = 1L;
    @Column(name = "CODA")
    private Integer coda;
    @Column(name = "CODT")
    private Integer codt;
}
