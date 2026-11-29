package com.example.Biblioteca_Inventario.exception;

public class EscribenAlreadyExistsException extends RuntimeException {
	private String message;

    public EscribenAlreadyExistsException() {}

    public EscribenAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
