package com.example.Biblioteca_Inventario.exception;

public class TiposAlreadyExistsException extends RuntimeException {
	private String message;

    public TiposAlreadyExistsException() {}

    public TiposAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
