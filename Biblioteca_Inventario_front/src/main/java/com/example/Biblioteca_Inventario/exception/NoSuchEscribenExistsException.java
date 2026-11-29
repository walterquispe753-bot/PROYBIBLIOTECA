package com.example.Biblioteca_Inventario.exception;

public class NoSuchEscribenExistsException extends RuntimeException {
	
	private String message;

    public NoSuchEscribenExistsException() {}

    public NoSuchEscribenExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
