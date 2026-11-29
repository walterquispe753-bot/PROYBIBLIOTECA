package com.example.Biblioteca_Inventario.exception;

public class NoSuchUsuariosExistsException extends RuntimeException {
	private String message;

    public NoSuchUsuariosExistsException() {}

    public NoSuchUsuariosExistsException(String msg) {
        super(msg);
        this.message = msg;
    }

}
