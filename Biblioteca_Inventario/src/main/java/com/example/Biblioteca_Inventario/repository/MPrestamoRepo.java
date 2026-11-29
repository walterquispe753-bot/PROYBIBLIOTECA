package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.MPrestamo;

@Repository
public interface MPrestamoRepo extends JpaRepository<MPrestamo, Integer> {}