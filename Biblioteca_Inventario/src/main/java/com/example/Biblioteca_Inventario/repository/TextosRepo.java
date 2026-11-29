package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.Textos;

@Repository
public interface TextosRepo extends JpaRepository<Textos, Integer> {}
