package com.example.Biblioteca_Inventario.repository;

import com.example.Biblioteca_Inventario.model.Datos;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DatosRepo extends JpaRepository<Datos, Integer> {
	    Optional<Datos> findByPersonasCodper(Integer codper);
	
}