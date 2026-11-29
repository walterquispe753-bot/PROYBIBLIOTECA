package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.Usuarios;
import java.util.Optional;

@Repository
public interface UsuariosRepo extends JpaRepository<Usuarios, String> {
    Optional<Usuarios> findByLogin(String login);
    boolean existsByLogin(String login);
}