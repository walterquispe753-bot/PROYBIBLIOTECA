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
@Table(name = "ROLME")
public class RolMe {

    @EmbeddedId
    private RolmeId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codr")
    @JoinColumn(name = "CODR")
    private Roles roles;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codm")
    @JoinColumn(name = "CODM")
    private Menus menus;

    @Embeddable
    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    @EqualsAndHashCode
    public static class RolmeId implements Serializable {
        @Column(name = "CODR")
        private Integer codr;

        @Column(name = "CODM")
        private Integer codm;
    }
}