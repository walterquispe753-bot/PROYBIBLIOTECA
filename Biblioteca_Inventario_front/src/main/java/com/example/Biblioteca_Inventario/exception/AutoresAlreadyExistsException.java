package com.example.Biblioteca_Inventario.exception;

public class AutoresAlreadyExistsException extends RuntimeException {
	private String message;

    public AutoresAlreadyExistsException() {}

    public AutoresAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
