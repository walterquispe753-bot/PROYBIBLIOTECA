package com.example.Biblioteca_Inventario.exception;

public class NoSuchTextosExistsException extends RuntimeException {
	private String message;

    public NoSuchTextosExistsException() {}

    public NoSuchTextosExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
