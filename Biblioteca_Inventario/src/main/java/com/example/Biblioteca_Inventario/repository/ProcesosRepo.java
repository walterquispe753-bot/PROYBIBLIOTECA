package com.example.Biblioteca_Inventario.repository;

import com.example.Biblioteca_Inventario.model.Procesos;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProcesosRepo extends JpaRepository<Procesos, Integer> {
}