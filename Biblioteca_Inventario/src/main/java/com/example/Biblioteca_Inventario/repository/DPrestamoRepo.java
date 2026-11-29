package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.DPrestamo;
import com.example.Biblioteca_Inventario.model.DPrestamoId;

@Repository
public interface DPrestamoRepo extends JpaRepository<DPrestamo, DPrestamoId> {}
