package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.Biblioteca_Inventario.model.Personas;

public interface PersonasRepo  extends JpaRepository<Personas, Integer>{

}
