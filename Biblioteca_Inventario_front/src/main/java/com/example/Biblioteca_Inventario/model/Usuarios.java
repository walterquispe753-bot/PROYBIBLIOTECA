package com.example.Biblioteca_Inventario.model;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Table(name = "USUARIOS")
public class Usuarios implements UserDetails {

    @Id
    @Column(name = "LOGIN", length = 15)
    private String login;

    @Column(name = "PASSWD", nullable = false, length = 200)
    private String passwd;

    @Column(name = "ESTADO", nullable = false)
    private Integer estado;

    @ManyToOne
    @JoinColumn(name = "CODPER", nullable = false)
    private Personas personas;

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getPassword() {
        return passwd;
    }

    @Override
    public String getUsername() {
        return login;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return estado != null && estado == 1;
    }
}