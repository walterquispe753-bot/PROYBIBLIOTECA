package com.example.Biblioteca_Inventario.model;

import java.io.Serializable;
import jakarta.persistence.*;
import lombok.*;

@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @EqualsAndHashCode
public class DPrestamoId implements Serializable {
    private static final long serialVersionUID = 1L;
    @Column(name = "CODIP")
    private Integer codip;
    @Column(name = "CODINV")
    private Integer codinv;
}
