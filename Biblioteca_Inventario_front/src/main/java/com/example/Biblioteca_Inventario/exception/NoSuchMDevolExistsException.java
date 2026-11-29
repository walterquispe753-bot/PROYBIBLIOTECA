package com.example.Biblioteca_Inventario.exception;

public class NoSuchMDevolExistsException extends RuntimeException {
	private String message;

    public NoSuchMDevolExistsException() {}

    public NoSuchMDevolExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
