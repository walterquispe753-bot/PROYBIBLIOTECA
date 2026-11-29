package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.Editoriales;

@Repository
public interface EditorialesRepo extends JpaRepository<Editoriales, Integer> {}
