package com.example.Biblioteca_Inventario.exception;

public class NoSuchMPrestamoExistsException extends RuntimeException {
	private String message;

    public NoSuchMPrestamoExistsException() {}

    public NoSuchMPrestamoExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
