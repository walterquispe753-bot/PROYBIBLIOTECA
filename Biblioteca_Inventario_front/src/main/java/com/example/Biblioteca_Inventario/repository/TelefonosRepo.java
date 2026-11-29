package com.example.Biblioteca_Inventario.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.Biblioteca_Inventario.model.Telefonos;

public interface TelefonosRepo extends JpaRepository<Telefonos, Telefonos.TelefonosId> {
	void deleteById_Codper(Integer codper);

}