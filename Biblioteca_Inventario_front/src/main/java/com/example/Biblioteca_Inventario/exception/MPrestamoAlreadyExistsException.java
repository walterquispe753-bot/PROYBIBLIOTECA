package com.example.Biblioteca_Inventario.exception;

public class MPrestamoAlreadyExistsException extends RuntimeException {
	private String message;

    public MPrestamoAlreadyExistsException() {}

    public MPrestamoAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
