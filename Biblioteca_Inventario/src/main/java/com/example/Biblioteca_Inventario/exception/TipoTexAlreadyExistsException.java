package com.example.Biblioteca_Inventario.exception;

public class TipoTexAlreadyExistsException extends RuntimeException {
	private String message;

    public TipoTexAlreadyExistsException() {}

    public TipoTexAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
