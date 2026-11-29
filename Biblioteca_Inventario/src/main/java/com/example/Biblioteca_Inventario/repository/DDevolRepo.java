package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.DDevol;
import com.example.Biblioteca_Inventario.model.DDevolId;

@Repository
public interface DDevolRepo extends JpaRepository<DDevol, DDevolId> {}
