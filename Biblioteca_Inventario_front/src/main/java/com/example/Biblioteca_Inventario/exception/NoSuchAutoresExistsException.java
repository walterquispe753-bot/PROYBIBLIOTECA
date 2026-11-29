package com.example.Biblioteca_Inventario.exception;

public class NoSuchAutoresExistsException  extends RuntimeException {
	private String message;

    public NoSuchAutoresExistsException() {}

    public NoSuchAutoresExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
