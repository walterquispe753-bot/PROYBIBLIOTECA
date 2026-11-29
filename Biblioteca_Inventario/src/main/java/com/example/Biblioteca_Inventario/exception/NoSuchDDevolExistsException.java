package com.example.Biblioteca_Inventario.exception;

public class NoSuchDDevolExistsException extends RuntimeException {
	private String message;

    public NoSuchDDevolExistsException() {}

    public NoSuchDDevolExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
