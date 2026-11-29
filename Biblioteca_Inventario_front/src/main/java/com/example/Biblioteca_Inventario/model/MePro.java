package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import java.io.Serializable;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "MEPRO")
public class MePro {

    @EmbeddedId
    private MeproId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codm")
    @JoinColumn(name = "CODM")
    private Menus menus;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codp")
    @JoinColumn(name = "CODP")
    private Procesos procesos;

    @Embeddable
    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    @EqualsAndHashCode
    public static class MeproId implements Serializable {
        @Column(name = "CODM")
        private Integer codm;

        @Column(name = "CODP")
        private Integer codp;
    }
}