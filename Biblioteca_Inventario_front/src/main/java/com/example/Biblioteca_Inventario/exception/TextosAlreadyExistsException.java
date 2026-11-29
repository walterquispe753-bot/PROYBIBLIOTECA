package com.example.Biblioteca_Inventario.exception;

public class TextosAlreadyExistsException extends RuntimeException {
	private String message;

    public TextosAlreadyExistsException() {}

    public TextosAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
