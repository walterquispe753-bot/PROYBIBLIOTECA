package com.example.Biblioteca_Inventario.exception;

public class AreasAlreadyExistsException extends RuntimeException {
	private String message;

    public AreasAlreadyExistsException() {}

    public AreasAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
