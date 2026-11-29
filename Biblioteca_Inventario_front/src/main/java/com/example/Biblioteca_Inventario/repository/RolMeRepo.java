package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.Biblioteca_Inventario.model.RolMe;

public interface RolMeRepo extends JpaRepository<RolMe, RolMe.RolmeId> {
}