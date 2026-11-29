package com.example.Biblioteca_Inventario.exception;

public class NoSuchTiposExistsException extends RuntimeException {
	private String message;

    public NoSuchTiposExistsException() {}

    public NoSuchTiposExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
