package com.example.Biblioteca_Inventario.exception;

public class UsuariosAlreadyExistsException  extends RuntimeException {
	private String message;

    public UsuariosAlreadyExistsException() {}

    public UsuariosAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }

}
