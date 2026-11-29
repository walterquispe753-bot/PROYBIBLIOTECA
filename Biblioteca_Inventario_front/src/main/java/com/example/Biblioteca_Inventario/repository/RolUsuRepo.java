package com.example.Biblioteca_Inventario.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.example.Biblioteca_Inventario.model.RolUsu;

public interface RolUsuRepo extends JpaRepository<RolUsu, RolUsu.RolusuId> {
    
    // Consulta corregida usando ru.roles en lugar de ru.rol
    @Query("SELECT r.nombre FROM RolUsu ru JOIN ru.roles r WHERE ru.id.login = :login")
    List<String> findNombresRolesByLogin(@Param("login") String login);
    
}