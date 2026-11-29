package com.example.Biblioteca_Inventario.exception;

public class NoSuchPersonasExistsException  extends RuntimeException {
	private String message;

    public NoSuchPersonasExistsException() {}

    public NoSuchPersonasExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
