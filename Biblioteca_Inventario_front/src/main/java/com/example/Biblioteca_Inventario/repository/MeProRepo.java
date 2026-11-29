package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.Biblioteca_Inventario.model.MePro;

public interface MeProRepo extends JpaRepository<MePro, MePro.MeproId> {
}