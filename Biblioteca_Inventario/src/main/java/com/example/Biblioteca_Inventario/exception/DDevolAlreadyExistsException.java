package com.example.Biblioteca_Inventario.exception;

public class DDevolAlreadyExistsException extends RuntimeException {
	private String message;

    public DDevolAlreadyExistsException() {}

    public DDevolAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
