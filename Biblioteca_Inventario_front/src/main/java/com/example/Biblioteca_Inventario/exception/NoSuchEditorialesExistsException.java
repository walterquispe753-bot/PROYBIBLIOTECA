package com.example.Biblioteca_Inventario.exception;

public class NoSuchEditorialesExistsException extends RuntimeException {
	private String message;

    public NoSuchEditorialesExistsException() {}

    public NoSuchEditorialesExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
