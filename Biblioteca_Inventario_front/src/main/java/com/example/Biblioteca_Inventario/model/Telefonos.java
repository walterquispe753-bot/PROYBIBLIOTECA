package com.example.Biblioteca_Inventario.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.io.Serializable;
import lombok.*;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "TELEFONOS")
public class Telefonos {

    @EmbeddedId
    private TelefonosId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codper")
    @JoinColumn(name = "CODPER")
    @JsonIgnore   // <-- ROMpe el ciclo: no serializar la persona desde el teléfono
    private Personas persona;

    @Embeddable
    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    @EqualsAndHashCode
    public static class TelefonosId implements Serializable {
        @Column(name = "CODPER")
        private Integer codper;

        @Column(name = "NUMERO", length = 20)
        private String numero;
    }
}