package com.example.Biblioteca_Inventario.exception;

public class MDevolAlreadyExistsException extends RuntimeException {
	private String message;

    public MDevolAlreadyExistsException() {}

    public MDevolAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
