package com.example.Biblioteca_Inventario.exception;

public class NoSuchDPrestamoExistsException extends RuntimeException {
	private String message;

    public NoSuchDPrestamoExistsException() {}

    public NoSuchDPrestamoExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
