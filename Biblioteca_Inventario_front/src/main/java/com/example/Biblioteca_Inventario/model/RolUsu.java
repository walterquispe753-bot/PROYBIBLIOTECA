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
@Table(name = "ROLUSU")
public class RolUsu {

    @EmbeddedId
    private RolusuId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("codr")
    @JoinColumn(name = "CODR")
    private Roles roles;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("login")
    @JoinColumn(name = "LOGIN")
    private Usuarios usuarios;

    @Embeddable
    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    @EqualsAndHashCode
    public static class RolusuId implements Serializable {
        @Column(name = "CODR")
        private Integer codr;

        @Column(name = "LOGIN", length = 15)
        private String login;
    }
}