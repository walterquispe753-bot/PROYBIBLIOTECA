package com.example.Biblioteca_Inventario.exception;

public class DPrestamoAlreadyExistsException extends RuntimeException {
	private String message;

    public DPrestamoAlreadyExistsException() {}

    public DPrestamoAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
