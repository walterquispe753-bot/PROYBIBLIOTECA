package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.Escriben;
import com.example.Biblioteca_Inventario.model.EscribenId;

@Repository
public interface EscribenRepo extends JpaRepository<Escriben, EscribenId> {}
