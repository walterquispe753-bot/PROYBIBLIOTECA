package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.Biblioteca_Inventario.model.TipoTex;
import com.example.Biblioteca_Inventario.model.TipoTexId;

@Repository
public interface TipoTexRepo extends JpaRepository<TipoTex, TipoTexId> {}
