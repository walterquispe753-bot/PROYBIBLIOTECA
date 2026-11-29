package com.example.Biblioteca_Inventario.repository;

import com.example.Biblioteca_Inventario.model.Menus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MenusRepo extends JpaRepository<Menus, Integer> {

    @Query("SELECT DISTINCT m FROM Roles r JOIN r.menus m WHERE r.nombre IN :nombresRoles AND m.estado = 1")
    List<Menus> findMenusByRolesNames(@Param("nombresRoles") List<String> nombresRoles);
}