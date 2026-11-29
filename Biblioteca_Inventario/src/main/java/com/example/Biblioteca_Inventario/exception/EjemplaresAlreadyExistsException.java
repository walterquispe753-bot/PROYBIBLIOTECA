package com.example.Biblioteca_Inventario.exception;

public class EjemplaresAlreadyExistsException extends RuntimeException {
	private String message;

    public EjemplaresAlreadyExistsException() {}

    public EjemplaresAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
